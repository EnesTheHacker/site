package warp

import (
	"bytes"
	"context"
	"crypto/rand"
	"crypto/tls"
	"crypto/x509"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net"
	"net/http"
	"net/url"
	"slices"
	"strings"
	"sync/atomic"
	"time"
)

// Cloudflare'in WARP kayıt adresi. Resmî uygulama da, wgcf ve usque gibi açık
// kaynak istemciler de aynı adrese kaydolur. Sürüm ve başlıklar usque ile aynı.
const (
	apiBase       = "https://api.cloudflareclient.com"
	apiVersion    = "v0a4471"
	clientVersion = "a-6.35-4471"
	userAgent     = "WARP for Android"
)

// ErrRateLimited: Cloudflare bu internetten gelen yeni kayıtları şimdilik kabul etmiyor.
var ErrRateLimited = errors.New("Cloudflare şu an yeni kayıt kabul etmiyor (429)")

// APIError, Cloudflare'in kayıt sunucusunun geri çevirdiği bir istek.
type APIError struct {
	Status  int
	Message string
}

func (e *APIError) Error() string {
	return fmt.Sprintf("Cloudflare kayıt hatası %d: %s", e.Status, e.Message)
}

// API, kayıt sunucusuyla konuşur.
type API struct {
	base   string
	client *http.Client
}

// NewAPI, gerçek Cloudflare sunucusuna bağlanan istemciyi kurar.
func NewAPI(logf Logf) *API {
	d := &apiDialer{resolver: newDoHResolver(), patience: 2 * time.Second, logf: logf}
	return newAPI(apiBase, d)
}

func newAPI(base string, d *apiDialer) *API {
	return &API{base: base, client: &http.Client{
		Timeout: 25 * time.Second,
		Transport: &http.Transport{
			DialTLSContext:    d.dial,
			ForceAttemptHTTP2: true,
			DisableKeepAlives: true,
		},
	}}
}

const bypassRoute = "engel aşma yolu"

// apiDialer, kayıt sunucusuna iki yoldan bağlanmayı dener: normal yol ve engel aşma
// yolu (adres şifreli DNS'ten, site adı bölünmüş). TLS'i ilk tamamlayan kazanır:
// sertifika denetimi geçtiği için karşıdaki gerçekten Cloudflare'dir, engel sayfası
// değil. İstek yalnızca kazanan bağlantıdan, bir kez gider.
type apiDialer struct {
	resolver *dohResolver
	roots    *x509.CertPool // boşsa trustedRoots
	patience time.Duration  // bir yol cevap vermezse öbürü ne zaman başlasın
	logf     Logf
	bypass   atomic.Bool // son bağlantı engel aşma yolundan kuruldu; sıradaki de oradan başlasın
}

func (d *apiDialer) dial(ctx context.Context, _, addr string) (net.Conn, error) {
	host, port, err := net.SplitHostPort(addr)
	if err != nil {
		return nil, err
	}
	ctx, cancel := context.WithTimeout(ctx, 15*time.Second)
	defer cancel()

	routes := []struct {
		name string
		dial func() (net.Conn, error)
	}{
		{"normal yol", func() (net.Conn, error) {
			return d.handshake(ctx, host, addr, false)
		}},
		{bypassRoute, func() (net.Conn, error) {
			ips, err := d.resolver.Lookup(ctx, host)
			if err != nil {
				return nil, err
			}
			var errs []error
			for _, ip := range ips[:min(len(ips), 3)] {
				c, err := d.handshake(ctx, host, net.JoinHostPort(ip.String(), port), true)
				if err == nil {
					return c, nil
				}
				errs = append(errs, err)
			}
			return nil, joined(errs)
		}},
	}
	if d.bypass.Load() {
		slices.Reverse(routes)
	}
	type result struct {
		route string
		conn  net.Conn
		err   error
	}
	results := make(chan result)
	next, running := 0, 0
	timer := time.NewTimer(0)
	defer timer.Stop()
	var errs []error
	for running > 0 || next < len(routes) {
		select {
		case <-ctx.Done():
			return nil, joined(append(errs, ctx.Err()))
		case <-timer.C:
			if next == len(routes) {
				continue
			}
			r := routes[next]
			next++
			running++
			timer.Reset(d.patience)
			go func() {
				c, err := r.dial()
				select {
				case results <- result{r.name, c, err}:
				case <-ctx.Done():
					if c != nil {
						c.Close()
					}
				}
			}()
		case r := <-results:
			running--
			if r.err == nil {
				if bypass := r.route == bypassRoute; d.bypass.Swap(bypass) != bypass {
					d.logf("Kayıt sunucusuna ulaşıldı (%s)", r.route)
				}
				return r.conn, nil
			}
			d.logf("Kayıt sunucusuna ulaşılamadı (%s): %v", r.route, r.err)
			errs = append(errs, fmt.Errorf("%s: %w", r.route, r.err))
			timer.Reset(0)
		}
	}
	return nil, joined(errs)
}

// handshake, addr'a bağlanıp host adına TLS kurar. split ise site adı bölünür.
func (d *apiDialer) handshake(ctx context.Context, host, addr string, split bool) (net.Conn, error) {
	ctx, cancel := context.WithTimeout(ctx, 6*time.Second)
	defer cancel()
	raw, err := (&net.Dialer{}).DialContext(ctx, "tcp", addr)
	if err != nil {
		return nil, err
	}
	wire := raw
	if split {
		wire = newSplitConn(raw)
	}
	roots := d.roots
	if roots == nil {
		roots = trustedRoots()
	}
	conn := tls.Client(wire, &tls.Config{
		RootCAs:    roots,
		ServerName: host,
		NextProtos: []string{"h2", "http/1.1"},
	})
	if err := conn.HandshakeContext(ctx); err != nil {
		raw.Close()
		return nil, err
	}
	return conn, nil
}

// registration, POST /reg isteğinin gövdesi.
type registration struct {
	Key       string `json:"key"`
	InstallID string `json:"install_id"`
	FcmToken  string `json:"fcm_token"`
	Tos       string `json:"tos"`
	Model     string `json:"model"`
	Serial    string `json:"serial_number"`
	OsVersion string `json:"os_version"`
	KeyType   string `json:"key_type"`
	TunType   string `json:"tunnel_type"`
	Locale    string `json:"locale"`
}

// keyUpdate, PATCH /reg/{id} isteğinin gövdesi.
type keyUpdate struct {
	Key     string `json:"key"`
	KeyType string `json:"key_type"`
	TunType string `json:"tunnel_type"`
}

// account, kayıt sunucusunun cevabından kullandığımız alanlar.
type account struct {
	ID     string `json:"id"`
	Token  string `json:"token"`
	Config struct {
		ClientID string `json:"client_id"`
		Peers    []struct {
			PublicKey string `json:"public_key"`
			Endpoint  struct {
				V4    string   `json:"v4"`
				Host  string   `json:"host"`
				Ports []uint16 `json:"ports"`
			} `json:"endpoint"`
		} `json:"peers"`
		Interface struct {
			Addresses struct {
				V4 string `json:"v4"`
				V6 string `json:"v6"`
			} `json:"addresses"`
		} `json:"interface"`
	} `json:"config"`
}

// Register, WireGuard anahtarıyla yeni bir cihaz kaydeder.
// Kullanıcı koşulları uygulamada "Bağlan"a basarak kabul eder; tos alanı o andır.
func (a *API) Register(ctx context.Context, wgPublicKey string) (*account, error) {
	serial := make([]byte, 8)
	if _, err := rand.Read(serial); err != nil {
		return nil, err
	}
	return a.do(ctx, http.MethodPost, "/reg", "", registration{
		Key:     wgPublicKey,
		Tos:     time.Now().Format("2006-01-02T15:04:05.000-07:00"),
		Model:   "Android",
		Serial:  hex.EncodeToString(serial),
		KeyType: "curve25519",
		TunType: "wireguard",
		Locale:  "en_US",
	})
}

// EnrollMasque, kayıtlı cihazı verilen anahtarla MASQUE'a geçirir.
func (a *API) EnrollMasque(ctx context.Context, id, token, publicKey string) (*account, error) {
	return a.do(ctx, http.MethodPatch, "/reg/"+url.PathEscape(id), token, keyUpdate{
		Key:     publicKey,
		KeyType: "secp256r1",
		TunType: "masque",
	})
}

func (a *API) do(ctx context.Context, method, path, token string, body any) (*account, error) {
	payload, err := json.Marshal(body)
	if err != nil {
		return nil, err
	}
	req, err := http.NewRequestWithContext(ctx, method, a.base+"/"+apiVersion+path, bytes.NewReader(payload))
	if err != nil {
		return nil, err
	}
	req.Header.Set("User-Agent", userAgent)
	req.Header.Set("CF-Client-Version", clientVersion)
	req.Header.Set("Content-Type", "application/json; charset=UTF-8")
	if token != "" {
		req.Header.Set("Authorization", "Bearer "+token)
	}
	rsp, err := a.client.Do(req)
	if err != nil {
		return nil, err
	}
	defer rsp.Body.Close()
	data, err := io.ReadAll(io.LimitReader(rsp.Body, 1<<20))
	if err != nil {
		return nil, err
	}
	switch {
	case rsp.StatusCode == http.StatusTooManyRequests:
		return nil, ErrRateLimited
	case rsp.StatusCode != http.StatusOK:
		return nil, &APIError{Status: rsp.StatusCode, Message: apiMessage(data)}
	}
	var acc account
	if err := json.Unmarshal(data, &acc); err != nil {
		// Engel sayfaları HTML'dir; Cloudflare'den gelmeyen cevabı kayıt sanma.
		return nil, fmt.Errorf("beklenmeyen cevap: %w", err)
	}
	if acc.ID == "" || len(acc.Config.Peers) == 0 || acc.Config.Interface.Addresses.V4 == "" {
		return nil, errors.New("beklenmeyen cevap: kayıt bilgisi eksik")
	}
	return &acc, nil
}

func apiMessage(body []byte) string {
	var e struct {
		Errors []struct {
			Code    int    `json:"code"`
			Message string `json:"message"`
		} `json:"errors"`
	}
	if json.Unmarshal(body, &e) == nil && len(e.Errors) > 0 {
		var parts []string
		for _, x := range e.Errors {
			parts = append(parts, fmt.Sprintf("%s (%d)", x.Message, x.Code))
		}
		return strings.Join(parts, "; ")
	}
	return "açıklama yok"
}
