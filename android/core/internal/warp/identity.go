package warp

import (
	"context"
	"crypto/ecdh"
	"crypto/ecdsa"
	"crypto/elliptic"
	"crypto/rand"
	"crypto/x509"
	"encoding/base64"
	"encoding/json"
	"encoding/pem"
	"errors"
	"fmt"
	"net/netip"
	"os"
	"path/filepath"
	"sync"
	"time"
)

// MasqueKeys, MASQUE yolunun kimliği.
type MasqueKeys struct {
	ID         string     `json:"id"`
	Token      string     `json:"token"`
	PrivateKey []byte     `json:"private_key"` // SEC1 DER, P-256
	PeerKey    []byte     `json:"peer_key"`    // sunucunun anahtarı, PKIX DER
	Address    netip.Addr `json:"address"`     // tüneldeki adresimiz
	Endpoint   netip.Addr `json:"endpoint"`
}

// WireGuardKeys, WireGuard yolunun kimliği.
type WireGuardKeys struct {
	ID         string     `json:"id"`
	Token      string     `json:"token"`
	PrivateKey []byte     `json:"private_key"` // X25519, 32 bayt
	PeerKey    []byte     `json:"peer_key"`    // sunucunun anahtarı, 32 bayt
	Address    netip.Addr `json:"address"`
	Reserved   []byte     `json:"reserved"` // paket başlıklarına konan 3 baytlık kimlik
	Endpoint   netip.Addr `json:"endpoint"`
}

type identity struct {
	Masque    *MasqueKeys    `json:"masque,omitempty"`
	WireGuard *WireGuardKeys `json:"wireguard,omitempty"`
	// Her ağda (Wi-Fi, mobil) en son çalışan yol; sonraki sefer önce o denenir.
	LastPath map[string]string `json:"last_path,omitempty"`
}

// Store, kimlikleri tek dosyada saklar; olmayanı Cloudflare'e kaydolarak alır.
type Store struct {
	path string
	api  *API
	logf Logf

	mu       sync.Mutex
	id       identity
	masqueAt time.Time // bu oturumda MASQUE kaydı yapıldıysa zamanı

	// Aynı anda tek kayıt yapılsın diye; kanal olduğu için bekleyen vazgeçebilir.
	masqueTurn, wireGuardTurn chan struct{}
}

// NewStore, dir içindeki kimlik dosyasını açar. Dosya yoksa ya da bozuksa boş başlar.
func NewStore(dir string, api *API, logf Logf) *Store {
	s := &Store{
		path:          filepath.Join(dir, "kimlik.json"),
		api:           api,
		logf:          logf,
		masqueTurn:    make(chan struct{}, 1),
		wireGuardTurn: make(chan struct{}, 1),
	}
	data, err := os.ReadFile(s.path)
	if err != nil {
		return s
	}
	if err := json.Unmarshal(data, &s.id); err != nil {
		logf("Kimlik dosyası okunamadı, yeniden kaydolunacak: %v", err)
		s.id = identity{}
	}
	if m := s.id.Masque; m != nil && m.check() != nil {
		s.id.Masque = nil
	}
	if w := s.id.WireGuard; w != nil && w.check() != nil {
		s.id.WireGuard = nil
	}
	return s
}

func (m *MasqueKeys) check() error {
	if _, err := x509.ParseECPrivateKey(m.PrivateKey); err != nil {
		return err
	}
	if _, err := m.peerKey(); err != nil {
		return err
	}
	if !m.Address.Is4() || !m.Endpoint.Is4() {
		return errors.New("adres eksik")
	}
	return nil
}

func (m *MasqueKeys) peerKey() (*ecdsa.PublicKey, error) {
	k, err := x509.ParsePKIXPublicKey(m.PeerKey)
	if err != nil {
		return nil, err
	}
	ec, ok := k.(*ecdsa.PublicKey)
	if !ok {
		return nil, fmt.Errorf("sunucu anahtarı ECDSA değil: %T", k)
	}
	return ec, nil
}

func (w *WireGuardKeys) check() error {
	if len(w.PrivateKey) != 32 || len(w.PeerKey) != 32 {
		return errors.New("anahtar eksik")
	}
	if len(w.Reserved) != 0 && len(w.Reserved) != 3 {
		return errors.New("kimlik baytları 3 olmalı")
	}
	if !w.Address.Is4() || !w.Endpoint.Is4() {
		return errors.New("adres eksik")
	}
	return nil
}

// Masque, MASQUE kimliğini döndürür; yoksa kaydolur.
func (s *Store) Masque(ctx context.Context) (*MasqueKeys, error) {
	return obtain(ctx, s, s.masqueTurn, func(id *identity) **MasqueKeys { return &id.Masque }, s.registerMasque)
}

// WireGuard, WireGuard kimliğini döndürür; yoksa kaydolur.
func (s *Store) WireGuard(ctx context.Context) (*WireGuardKeys, error) {
	return obtain(ctx, s, s.wireGuardTurn, func(id *identity) **WireGuardKeys { return &id.WireGuard }, s.registerWireGuard)
}

// HasWireGuard, WireGuard kimliği zaten alınmış mı?
func (s *Store) HasWireGuard() bool {
	s.mu.Lock()
	defer s.mu.Unlock()
	return s.id.WireGuard != nil
}

func obtain[T any](ctx context.Context, s *Store, turn chan struct{}, field func(*identity) **T, register func(context.Context) (*T, error)) (*T, error) {
	select {
	case turn <- struct{}{}:
		defer func() { <-turn }()
	case <-ctx.Done():
		return nil, ctx.Err()
	}
	s.mu.Lock()
	have := *field(&s.id)
	s.mu.Unlock()
	if have != nil {
		return have, nil
	}
	fresh, err := register(ctx)
	if err != nil {
		return nil, err
	}
	s.mu.Lock()
	defer s.mu.Unlock()
	*field(&s.id) = fresh
	s.save()
	return fresh, nil
}

// reregisterEvery: yeni aldığımız kimlik de reddediliyorsa sorun kimlikte değildir.
// Cloudflare'i boş yere kayıtla yormamak için bu süre dolmadan yeniden kaydolunmaz.
const reregisterEvery = 10 * time.Minute

// ForgetMasque, Cloudflare'in artık tanımadığı kimliği siler; sonraki Masque çağrısı
// yeniden kaydolur. bad, reddedilen kimliktir: bu arada yenisi alındıysa ona dokunulmaz.
func (s *Store) ForgetMasque(bad *MasqueKeys) {
	s.mu.Lock()
	defer s.mu.Unlock()
	if s.id.Masque != bad || (!s.masqueAt.IsZero() && time.Since(s.masqueAt) < reregisterEvery) {
		return
	}
	s.logf("Cloudflare eski kimliği tanımıyor, yeniden kaydolunacak")
	s.id.Masque = nil
	s.save()
}

// LastPath, bu ağda en son çalışan yolun adı; bilinmiyorsa boş.
func (s *Store) LastPath(network string) string {
	s.mu.Lock()
	defer s.mu.Unlock()
	return s.id.LastPath[network]
}

func (s *Store) SetLastPath(network, path string) {
	s.mu.Lock()
	defer s.mu.Unlock()
	if s.id.LastPath[network] == path {
		return
	}
	if s.id.LastPath == nil {
		s.id.LastPath = map[string]string{}
	}
	s.id.LastPath[network] = path
	s.save()
}

// save, dosyayı yarım kalmayacak biçimde yazar (önce geçici dosya, sonra yer değiştirme).
// s.mu tutulurken çağrılır.
func (s *Store) save() {
	data, err := json.Marshal(s.id)
	if err == nil {
		tmp := s.path + ".yeni"
		if err = os.WriteFile(tmp, data, 0o600); err == nil {
			err = os.Rename(tmp, s.path)
		}
	}
	if err != nil {
		// Bu oturumda kimlik bellekte durur; sadece sonraki açılışta yeniden kaydolunur.
		s.logf("Kimlik kaydedilemedi: %v", err)
	}
}

func (s *Store) registerMasque(ctx context.Context) (*MasqueKeys, error) {
	s.logf("Cloudflare WARP'a kaydolunuyor (MASQUE)")
	// Kayıt WireGuard anahtarıyla açılır, sonra MASQUE anahtarına geçirilir. Bu ilk
	// anahtar bir daha kullanılmaz; resmî uygulama da böyle yapar.
	throwaway, err := ecdh.X25519().GenerateKey(rand.Reader)
	if err != nil {
		return nil, err
	}
	reg, err := s.api.Register(ctx, base64.StdEncoding.EncodeToString(throwaway.PublicKey().Bytes()))
	if err != nil {
		return nil, err
	}
	key, err := ecdsa.GenerateKey(elliptic.P256(), rand.Reader)
	if err != nil {
		return nil, err
	}
	private, err := x509.MarshalECPrivateKey(key)
	if err != nil {
		return nil, err
	}
	public, err := x509.MarshalPKIXPublicKey(&key.PublicKey)
	if err != nil {
		return nil, err
	}
	acc, err := s.api.EnrollMasque(ctx, reg.ID, reg.Token, base64.StdEncoding.EncodeToString(public))
	if err != nil {
		return nil, err
	}
	block, _ := pem.Decode([]byte(acc.Config.Peers[0].PublicKey))
	if block == nil {
		return nil, errors.New("beklenmeyen cevap: sunucu anahtarı okunamadı")
	}
	m := &MasqueKeys{ID: reg.ID, Token: reg.Token, PrivateKey: private, PeerKey: block.Bytes}
	if m.Address, m.Endpoint, err = acc.addresses(); err != nil {
		return nil, err
	}
	if err := m.check(); err != nil {
		return nil, fmt.Errorf("beklenmeyen cevap: %w", err)
	}
	s.logf("Kayıt tamam (MASQUE)")
	s.mu.Lock()
	s.masqueAt = time.Now()
	s.mu.Unlock()
	return m, nil
}

func (s *Store) registerWireGuard(ctx context.Context) (*WireGuardKeys, error) {
	s.logf("Cloudflare WARP'a kaydolunuyor (WireGuard)")
	key, err := ecdh.X25519().GenerateKey(rand.Reader)
	if err != nil {
		return nil, err
	}
	acc, err := s.api.Register(ctx, base64.StdEncoding.EncodeToString(key.PublicKey().Bytes()))
	if err != nil {
		return nil, err
	}
	peer, err := base64.StdEncoding.DecodeString(acc.Config.Peers[0].PublicKey)
	if err != nil {
		return nil, fmt.Errorf("beklenmeyen cevap: sunucu anahtarı okunamadı: %w", err)
	}
	reserved, err := base64.StdEncoding.DecodeString(acc.Config.ClientID)
	if err != nil {
		return nil, fmt.Errorf("beklenmeyen cevap: kimlik baytları okunamadı: %w", err)
	}
	w := &WireGuardKeys{ID: acc.ID, Token: acc.Token, PrivateKey: key.Bytes(), PeerKey: peer, Reserved: reserved}
	if w.Address, w.Endpoint, err = acc.addresses(); err != nil {
		return nil, err
	}
	if err := w.check(); err != nil {
		return nil, fmt.Errorf("beklenmeyen cevap: %w", err)
	}
	s.logf("Kayıt tamam (WireGuard)")
	return w, nil
}

// addresses, tüneldeki adresimizi ve sunucunun adresini okur. Sunucu adresi "1.2.3.4:0"
// biçiminde gelir; kapıyı (port) biz seçeriz.
func (a *account) addresses() (own, endpoint netip.Addr, err error) {
	if own, err = netip.ParseAddr(a.Config.Interface.Addresses.V4); err != nil {
		return own, endpoint, fmt.Errorf("beklenmeyen cevap: %w", err)
	}
	raw := a.Config.Peers[0].Endpoint.V4
	if ap, perr := netip.ParseAddrPort(raw); perr == nil {
		return own, ap.Addr(), nil
	}
	if endpoint, err = netip.ParseAddr(raw); err != nil {
		return own, endpoint, fmt.Errorf("beklenmeyen cevap: %w", err)
	}
	return own, endpoint, nil
}
