package fakecf

import (
	"crypto/ecdsa"
	"crypto/x509"
	"encoding/base64"
	"encoding/hex"
	"encoding/json"
	"encoding/pem"
	"fmt"
	"net/http"
	"net/netip"
	"strings"
)

// Kayıt sunucusunun beklediği sürüm ve başlıklar. Bilerek motordan alınmıyor:
// orada yanlışlıkla değişirse testler yakalasın.
const (
	apiPrefix     = "/v0a4471/reg"
	clientVersion = "a-6.35-4471"
	userAgent     = "WARP for Android"
)

type device struct {
	token string
	key   *ecdsa.PublicKey // MASQUE anahtarı; kaydolana kadar boş
}

func (s *Server) handleAPI(w http.ResponseWriter, r *http.Request) {
	s.mu.Lock()
	defer s.mu.Unlock()
	if s.apiReply != nil && s.apiReply(w, r) {
		return
	}
	if r.Header.Get("User-Agent") != userAgent || r.Header.Get("CF-Client-Version") != clientVersion {
		http.Error(w, "başlıklar yanlış", http.StatusForbidden)
		return
	}
	id := strings.TrimPrefix(r.URL.Path, apiPrefix+"/")
	switch {
	case r.Method == http.MethodPost && r.URL.Path == apiPrefix:
		s.register(w, r)
	case r.Method == http.MethodPatch && s.devices[id] != nil:
		s.enroll(w, r, id)
	default:
		http.NotFound(w, r)
	}
}

func (s *Server) register(w http.ResponseWriter, r *http.Request) {
	var b struct {
		Key       string `json:"key"`
		InstallID string `json:"install_id"`
		Tos       string `json:"tos"`
		KeyType   string `json:"key_type"`
		TunType   string `json:"tunnel_type"`
	}
	if err := json.NewDecoder(r.Body).Decode(&b); err != nil {
		http.Error(w, err.Error(), http.StatusBadRequest)
		return
	}
	pub, err := base64.StdEncoding.DecodeString(b.Key)
	if err != nil || len(pub) != 32 || b.Tos == "" || b.KeyType != "curve25519" || b.TunType != "wireguard" {
		http.Error(w, "kayıt eksik", http.StatusBadRequest)
		return
	}
	s.regs++
	id := fmt.Sprintf("cihaz-%d", s.regs)
	s.devices[id] = &device{token: "jeton-" + id}
	peer := fmt.Sprintf("public_key=%s\nreplace_allowed_ips=true\nallowed_ip=%s/32\n", hex.EncodeToString(pub), PhoneAddr)
	if err := s.wgDev.IpcSet(peer); err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}
	s.reply(w, id, base64.StdEncoding.EncodeToString(s.wgKey.PublicKey().Bytes()), s.cfg.WGEndpoint)
}

func (s *Server) enroll(w http.ResponseWriter, r *http.Request, id string) {
	d := s.devices[id]
	if r.Header.Get("Authorization") != "Bearer "+d.token {
		http.Error(w, "jeton yanlış", http.StatusUnauthorized)
		return
	}
	var b struct {
		Key     string `json:"key"`
		KeyType string `json:"key_type"`
		TunType string `json:"tunnel_type"`
	}
	if err := json.NewDecoder(r.Body).Decode(&b); err != nil || b.KeyType != "secp256r1" || b.TunType != "masque" {
		http.Error(w, "anahtar eksik", http.StatusBadRequest)
		return
	}
	der, err := base64.StdEncoding.DecodeString(b.Key)
	if err != nil {
		http.Error(w, err.Error(), http.StatusBadRequest)
		return
	}
	k, err := x509.ParsePKIXPublicKey(der)
	key, ok := k.(*ecdsa.PublicKey)
	if err != nil || !ok {
		http.Error(w, "anahtar okunamadı", http.StatusBadRequest)
		return
	}
	d.key = key
	s.enrolls++
	server, err := x509.MarshalPKIXPublicKey(&s.masqueKey.PublicKey)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}
	s.reply(w, id, string(pem.EncodeToMemory(&pem.Block{Type: "PUBLIC KEY", Bytes: server})), s.cfg.MasqueEndpoint)
}

func (s *Server) reply(w http.ResponseWriter, id, serverKey string, endpoint netip.Addr) {
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]any{
		"id":    id,
		"token": s.devices[id].token,
		"config": map[string]any{
			"client_id": base64.StdEncoding.EncodeToString(reserved[:]),
			"peers": []any{map[string]any{
				"public_key": serverKey,
				"endpoint":   map[string]any{"v4": endpoint.String() + ":0", "host": "engage.cloudflareclient.com:2408"},
			}},
			"interface": map[string]any{"addresses": map[string]any{"v4": PhoneAddr.String(), "v6": "2606:4700:110::2"}},
		},
	})
}
