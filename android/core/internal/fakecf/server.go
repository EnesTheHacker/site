// Package fakecf, testler için Cloudflare WARP'ın taklidi: kayıt sunucusu, MASQUE
// (QUIC ve TCP) ve WireGuard uçları, arkasında da bir internet. Gerçek Cloudflare'e
// hiç bağlanmaz. Uygulamaya girmez.
package fakecf

import (
	"bufio"
	"context"
	"crypto/ecdh"
	"crypto/ecdsa"
	"crypto/elliptic"
	"crypto/rand"
	"crypto/tls"
	"crypto/x509"
	"crypto/x509/pkix"
	"encoding/hex"
	"io"
	"log"
	"math/big"
	"net"
	"net/http"
	"net/netip"
	"os"
	"slices"
	"sync"
	"sync/atomic"
	"time"

	connectip "github.com/Diniboy1123/connect-ip-go"
	"github.com/quic-go/quic-go"
	"github.com/quic-go/quic-go/http3"
	"github.com/quic-go/quic-go/quicvarint"
	"golang.zx2c4.com/wireguard/conn"
	wgdevice "golang.zx2c4.com/wireguard/device"
	"golang.zx2c4.com/wireguard/tun"
)

// Config; boş bırakılan adresler 127.0.0.1'de boş bir kapı alır.
type Config struct {
	API, H3, H2, WG string

	// Kayıt cevabında bildirilen adresler; boşsa sunucunun kendi adresi.
	MasqueEndpoint, WGEndpoint netip.Addr
	// APINames, kayıt sunucusunun sertifikasındaki adlar (adresi hep eklenir).
	APINames []string
	// Internet, telefonun paketlerinin çıktığı ağ kartı; boşsa bellekteki internet.
	Internet tun.Device
}

// Server, çalışan bir taklit.
type Server struct {
	APIAddr, H3, H2, WG netip.AddrPort
	// Roots, kayıt sunucusunun sertifikasını imzalayan kurum (PEM biçimi CA'da).
	Roots *x509.CertPool
	CA    *Authority
	// WGPackets, WireGuard ucuna gelen ilk paketler (yemler dahil).
	WGPackets chan []byte

	cfg       Config
	inet      *internet
	masqueKey *ecdsa.PrivateKey
	wgKey     *ecdh.PrivateKey
	wgDev     *wgdevice.Device
	mute      atomic.Bool
	closers   []func()

	mu       sync.Mutex
	devices  map[string]*device
	conns    map[*func()]bool // açık MASQUE bağlantıları → koparma işlevi
	sni      []string
	apiReply func(http.ResponseWriter, *http.Request) bool
	regs     int
	enrolls  int
}

var reserved = [3]byte{0xa1, 0xb2, 0xc3}

var quiet = log.New(io.Discard, "", 0)

// Start, taklidi çalıştırır.
func Start(cfg Config) (_ *Server, err error) {
	s := &Server{cfg: cfg, devices: map[string]*device{}, conns: map[*func()]bool{}, WGPackets: make(chan []byte, 64)}
	defer func() {
		if err != nil {
			s.Close()
		}
	}()
	if s.masqueKey, err = ecdsa.GenerateKey(elliptic.P256(), rand.Reader); err != nil {
		return nil, err
	}
	if s.wgKey, err = ecdh.X25519().GenerateKey(rand.Reader); err != nil {
		return nil, err
	}
	if s.CA, err = NewAuthority(); err != nil {
		return nil, err
	}
	s.Roots = s.CA.Pool()
	if cfg.Internet == nil {
		if cfg.Internet, err = newMemoryInternet(); err != nil {
			return nil, err
		}
	}
	s.inet = newInternet(cfg.Internet)
	s.closers = append(s.closers, func() { cfg.Internet.Close() })
	for _, serve := range []func() error{s.serveH3, s.serveH2, s.serveWireGuard, s.serveAPI} {
		if err := serve(); err != nil {
			return nil, err
		}
	}
	if !s.cfg.MasqueEndpoint.IsValid() {
		s.cfg.MasqueEndpoint = s.H3.Addr()
	}
	if !s.cfg.WGEndpoint.IsValid() {
		s.cfg.WGEndpoint = s.WG.Addr()
	}
	return s, nil
}

func (s *Server) Close() {
	for _, c := range slices.Backward(s.closers) {
		c()
	}
	s.closers = nil
}

// Forget, bütün cihazların MASQUE anahtarını siler (Cloudflare kimliği iptal etmiş gibi).
func (s *Server) Forget() {
	s.mu.Lock()
	defer s.mu.Unlock()
	for _, d := range s.devices {
		d.key = nil
	}
}

// KillAll, açık MASQUE bağlantılarını sunucu tarafından koparır.
func (s *Server) KillAll() {
	s.mu.Lock()
	defer s.mu.Unlock()
	for kill := range s.conns {
		(*kill)()
	}
}

// Mute, MASQUE'ta paketleri yutar: bağlantı açık görünür ama ölüdür.
func (s *Server) Mute(on bool) { s.mute.Store(on) }

// ToPhone, internetten telefona kendiliğinden bir paket yollar.
func (s *Server) ToPhone(pkt []byte) {
	s.inet.mu.Lock()
	last := s.inet.last
	s.inet.mu.Unlock()
	if last != nil && !last.closed.Load() {
		last.push(slices.Clone(pkt))
	}
}

// OnAPI, kayıt isteklerine başka türlü cevap verdirir; false dönerse olağan cevap gider.
func (s *Server) OnAPI(f func(http.ResponseWriter, *http.Request) bool) {
	s.mu.Lock()
	defer s.mu.Unlock()
	s.apiReply = f
}

// Stats, o ana kadarki kayıt, MASQUE'a geçiş ve açık bağlantı sayıları.
type Stats struct {
	Registrations, Enrolls, Open int
	ServerNames                  []string // MASQUE'a gelen bağlantılardaki site adları
}

func (s *Server) Stats() Stats {
	s.mu.Lock()
	defer s.mu.Unlock()
	return Stats{s.regs, s.enrolls, len(s.conns), slices.Clone(s.sni)}
}

func (s *Server) enrolled(cs *tls.ConnectionState) bool {
	k, ok := cs.PeerCertificates[0].PublicKey.(*ecdsa.PublicKey)
	s.mu.Lock()
	defer s.mu.Unlock()
	for _, d := range s.devices {
		if ok && d.key != nil && d.key.Equal(k) {
			return true
		}
	}
	return false
}

func (s *Server) track(kill func()) (untrack func()) {
	s.mu.Lock()
	defer s.mu.Unlock()
	s.conns[&kill] = true
	return func() {
		s.mu.Lock()
		defer s.mu.Unlock()
		delete(s.conns, &kill)
	}
}

// Authority, deneme sertifikalarını imzalayan kurum.
type Authority struct {
	key  *ecdsa.PrivateKey
	cert *x509.Certificate
}

func NewAuthority() (*Authority, error) {
	key, err := ecdsa.GenerateKey(elliptic.P256(), rand.Reader)
	if err != nil {
		return nil, err
	}
	der, err := x509.CreateCertificate(rand.Reader, &x509.Certificate{
		SerialNumber:          big.NewInt(1),
		Subject:               pkix.Name{CommonName: "Tunel deneme kurumu"},
		NotBefore:             time.Now().Add(-time.Hour),
		NotAfter:              time.Now().Add(48 * time.Hour),
		IsCA:                  true,
		BasicConstraintsValid: true,
		KeyUsage:              x509.KeyUsageCertSign,
	}, &x509.Certificate{Subject: pkix.Name{CommonName: "Tunel deneme kurumu"}}, &key.PublicKey, key)
	if err != nil {
		return nil, err
	}
	cert, err := x509.ParseCertificate(der)
	return &Authority{key, cert}, err
}

// DER, kurumun sertifikası.
func (a *Authority) DER() []byte { return a.cert.Raw }

func (a *Authority) Pool() *x509.CertPool {
	p := x509.NewCertPool()
	p.AddCert(a.cert)
	return p
}

// Sign, key için names adlarına (ya da IP adreslerine) geçerli bir sertifika üretir.
// key boşsa yeni bir anahtar yapılır.
func (a *Authority) Sign(key *ecdsa.PrivateKey, names ...string) (tls.Certificate, error) {
	if key == nil {
		var err error
		if key, err = ecdsa.GenerateKey(elliptic.P256(), rand.Reader); err != nil {
			return tls.Certificate{}, err
		}
	}
	tmpl := &x509.Certificate{
		SerialNumber: big.NewInt(time.Now().UnixNano()),
		Subject:      pkix.Name{CommonName: names[0]},
		NotBefore:    time.Now().Add(-time.Hour),
		NotAfter:     time.Now().Add(48 * time.Hour),
		KeyUsage:     x509.KeyUsageDigitalSignature,
		ExtKeyUsage:  []x509.ExtKeyUsage{x509.ExtKeyUsageServerAuth},
	}
	for _, n := range names {
		if ip := net.ParseIP(n); ip != nil {
			tmpl.IPAddresses = append(tmpl.IPAddresses, ip)
		} else {
			tmpl.DNSNames = append(tmpl.DNSNames, n)
		}
	}
	der, err := x509.CreateCertificate(rand.Reader, tmpl, a.cert, &key.PublicKey, a.key)
	return tls.Certificate{Certificate: [][]byte{der}, PrivateKey: key}, err
}

func listenTCP(addr string) (net.Listener, netip.AddrPort, error) {
	if addr == "" {
		addr = "127.0.0.1:0"
	}
	l, err := net.Listen("tcp4", addr)
	if err != nil {
		return nil, netip.AddrPort{}, err
	}
	return l, l.Addr().(*net.TCPAddr).AddrPort(), nil
}

func listenUDP(addr string) (*net.UDPConn, netip.AddrPort, error) {
	if addr == "" {
		addr = "127.0.0.1:0"
	}
	a, err := net.ResolveUDPAddr("udp4", addr)
	if err != nil {
		return nil, netip.AddrPort{}, err
	}
	c, err := net.ListenUDP("udp4", a)
	if err != nil {
		return nil, netip.AddrPort{}, err
	}
	c.SetReadBuffer(4 << 20)
	return c, c.LocalAddr().(*net.UDPAddr).AddrPort(), nil
}

func (s *Server) serveAPI() error {
	l, addr, err := listenTCP(s.cfg.API)
	if err != nil {
		return err
	}
	s.APIAddr = addr
	cert, err := s.CA.Sign(nil, append([]string{addr.Addr().String()}, s.cfg.APINames...)...)
	if err != nil {
		return err
	}
	srv := &http.Server{
		Handler:   http.HandlerFunc(s.handleAPI),
		TLSConfig: &tls.Config{Certificates: []tls.Certificate{cert}},
		ErrorLog:  quiet,
	}
	go srv.ServeTLS(l, "", "")
	s.closers = append(s.closers, func() { srv.Close() })
	return nil
}

func (s *Server) masqueTLS(alpn string) (*tls.Config, error) {
	cert, err := s.CA.Sign(s.masqueKey, "masque.invalid")
	if err != nil {
		return nil, err
	}
	return &tls.Config{
		Certificates: []tls.Certificate{cert},
		ClientAuth:   tls.RequireAnyClientCert,
		NextProtos:   []string{alpn},
		GetConfigForClient: func(h *tls.ClientHelloInfo) (*tls.Config, error) {
			s.mu.Lock()
			defer s.mu.Unlock()
			s.sni = append(s.sni, h.ServerName)
			return nil, nil
		},
	}, nil
}

type connKey struct{}

func (s *Server) serveH3() error {
	sock, addr, err := listenUDP(s.cfg.H3)
	if err != nil {
		return err
	}
	s.H3 = addr
	conf, err := s.masqueTLS(http3.NextProtoH3)
	if err != nil {
		return err
	}
	srv := &http3.Server{
		EnableDatagrams: true,
		TLSConfig:       conf,
		QUICConfig:      &quic.Config{EnableDatagrams: true, InitialPacketSize: 1350},
		ConnContext: func(ctx context.Context, c *quic.Conn) context.Context {
			return context.WithValue(ctx, connKey{}, c)
		},
		Handler: http.HandlerFunc(s.handleH3),
	}
	go srv.Serve(sock)
	s.closers = append(s.closers, func() { srv.Close(); sock.Close() })
	return nil
}

func (s *Server) handleH3(w http.ResponseWriter, r *http.Request) {
	qc := r.Context().Value(connKey{}).(*quic.Conn)
	if !s.enrolled(r.TLS) {
		qc.CloseWithError(0x131, "tls: access denied")
		return
	}
	if r.Method != http.MethodConnect || r.Proto != "cf-connect-ip" || r.Host != "cloudflareaccess.com" || r.Header.Get("User-Agent") != "" {
		http.Error(w, "istek yanlış", http.StatusBadRequest)
		return
	}
	c, err := (&connectip.Proxy{}).Proxy(w, nil)
	if err != nil {
		return
	}
	c.SetAllowAnyRoute(true)
	defer s.track(func() { qc.CloseWithError(quic.ApplicationErrorCode(http3.ErrCodeNoError), "") })()
	ses := newSession(func(pkt []byte) {
		if !s.mute.Load() {
			c.WritePacket(pkt)
		}
	})
	s.inet.attach(ses)
	defer ses.close()
	for {
		pkt, err := c.ReadPacketZeroCopy()
		if err != nil {
			return
		}
		if !s.mute.Load() {
			s.inet.fromPhone(pkt, ses)
		}
	}
}

func (s *Server) serveH2() error {
	l, addr, err := listenTCP(s.cfg.H2)
	if err != nil {
		return err
	}
	s.H2 = addr
	conf, err := s.masqueTLS("h2")
	if err != nil {
		return err
	}
	srv := &http.Server{
		TLSConfig: conf,
		ErrorLog:  quiet,
		ConnContext: func(ctx context.Context, c net.Conn) context.Context {
			return context.WithValue(ctx, connKey{}, c)
		},
		Handler: http.HandlerFunc(s.handleH2),
	}
	go srv.ServeTLS(l, "", "")
	s.closers = append(s.closers, func() { srv.Close() })
	return nil
}

func (s *Server) handleH2(w http.ResponseWriter, r *http.Request) {
	h := r.Header
	if r.Method != http.MethodConnect || r.ProtoMajor != 2 || r.Host != "cloudflareaccess.com:443" || h.Get("cf-connect-proto") != "cf-connect-ip" || h.Get("User-Agent") != "" {
		http.Error(w, "istek yanlış", http.StatusBadRequest)
		return
	}
	if !s.enrolled(r.TLS) {
		http.Error(w, "kimlik tanınmadı", http.StatusForbidden)
		return
	}
	nc := r.Context().Value(connKey{}).(net.Conn)
	defer s.track(func() { nc.Close() })()
	w.WriteHeader(http.StatusOK)
	w.(http.Flusher).Flush()

	var mu sync.Mutex
	var sent int
	over := false
	ses := newSession(func(pkt []byte) {
		mu.Lock()
		defer mu.Unlock()
		if s.mute.Load() || over {
			return
		}
		if sent++; sent%50 == 1 { // araya, istemcinin tanımadığı bir kapsül girsin
			w.Write(capsule(7, []byte("bilinmeyen")))
		}
		w.Write(capsule(0, pkt))
		w.(http.Flusher).Flush()
	})
	s.inet.attach(ses)
	defer func() {
		ses.close()
		mu.Lock() // istek bittikten sonra yazılmasın
		over = true
		mu.Unlock()
	}()
	body := bufio.NewReader(r.Body)
	for {
		kind, err := quicvarint.Read(body)
		if err != nil {
			return
		}
		n, err := quicvarint.Read(body)
		if err != nil || n > 65535 {
			return
		}
		pkt := make([]byte, n)
		if _, err := io.ReadFull(body, pkt); err != nil {
			return
		}
		if kind == 0 && !s.mute.Load() {
			s.inet.fromPhone(pkt, ses)
		}
	}
}

func capsule(kind uint64, payload []byte) []byte {
	b := quicvarint.Append(nil, kind)
	b = quicvarint.Append(b, uint64(len(payload)))
	return append(b, payload...)
}

func (s *Server) serveWireGuard() error {
	sock, addr, err := listenUDP(s.cfg.WG)
	if err != nil {
		return err
	}
	s.WG = addr
	t := &memoryTun{out: make(chan []byte, 256), events: make(chan tun.Event), closed: make(chan struct{})}
	ses := newSession(t.push)
	s.closers = append(s.closers, ses.close)
	t.deliver = func(pkt []byte) {
		s.inet.attach(ses)
		s.inet.fromPhone(pkt, ses)
	}
	s.wgDev = wgdevice.NewDevice(t, &strictBind{sock: sock, first: s.WGPackets},
		&wgdevice.Logger{Verbosef: wgdevice.DiscardLogf, Errorf: wgdevice.DiscardLogf})
	s.closers = append(s.closers, s.wgDev.Close)
	if err := s.wgDev.IpcSet("private_key=" + hex.EncodeToString(s.wgKey.Bytes()) + "\n"); err != nil {
		return err
	}
	return s.wgDev.Up()
}

// strictBind, sunucunun UDP soketi. Gerçek sunucu gibi, 3 baytlık kimliği taşımayan
// WireGuard paketini atar.
type strictBind struct {
	sock   *net.UDPConn
	first  chan []byte
	opened atomic.Bool
}

type udpPeer netip.AddrPort

func (p udpPeer) ClearSrc()           {}
func (p udpPeer) SrcToString() string { return "" }
func (p udpPeer) DstToString() string { return netip.AddrPort(p).String() }
func (p udpPeer) DstToBytes() []byte  { b, _ := netip.AddrPort(p).MarshalBinary(); return b }
func (p udpPeer) DstIP() netip.Addr   { return netip.AddrPort(p).Addr() }
func (p udpPeer) SrcIP() netip.Addr   { return netip.Addr{} }

func (b *strictBind) Open(uint16) ([]conn.ReceiveFunc, uint16, error) {
	b.opened.Store(true)
	return []conn.ReceiveFunc{func(packets [][]byte, sizes []int, eps []conn.Endpoint) (int, error) {
		for {
			n, from, err := b.sock.ReadFromUDPAddrPort(packets[0])
			if err != nil {
				return 0, err
			}
			p := packets[0][:n]
			select {
			case b.first <- slices.Clone(p):
			default:
			}
			if n < 4 || [3]byte(p[1:4]) != reserved {
				continue
			}
			clear(p[1:4])
			sizes[0], eps[0] = n, udpPeer(from)
			return 1, nil
		}
	}}, b.sock.LocalAddr().(*net.UDPAddr).AddrPort().Port(), nil
}

func (b *strictBind) Send(bufs [][]byte, ep conn.Endpoint) error {
	for _, p := range bufs {
		copy(p[1:4], reserved[:])
		if _, err := b.sock.WriteToUDPAddrPort(p, netip.AddrPort(ep.(udpPeer))); err != nil {
			return err
		}
	}
	return nil
}

// Close; kütüphane, açmadan önce de çağırır.
func (b *strictBind) Close() error {
	if !b.opened.Load() {
		return nil
	}
	return b.sock.Close()
}

func (b *strictBind) SetMark(uint32) error { return nil }
func (b *strictBind) BatchSize() int       { return 1 }
func (b *strictBind) ParseEndpoint(string) (conn.Endpoint, error) {
	return nil, conn.ErrWrongEndpointType
}

// memoryTun, WireGuard sunucusunun bellekteki ağ kartı.
type memoryTun struct {
	out     chan []byte
	events  chan tun.Event
	closed  chan struct{}
	once    sync.Once
	deliver func([]byte)
}

func (t *memoryTun) push(pkt []byte) {
	select {
	case t.out <- slices.Clone(pkt):
	case <-t.closed:
	}
}

func (t *memoryTun) Read(bufs [][]byte, sizes []int, off int) (int, error) {
	select {
	case p := <-t.out:
		sizes[0] = copy(bufs[0][off:], p)
		return 1, nil
	case <-t.closed:
		return 0, os.ErrClosed
	}
}

func (t *memoryTun) Write(bufs [][]byte, off int) (int, error) {
	for _, b := range bufs {
		t.deliver(b[off:])
	}
	return len(bufs), nil
}

func (t *memoryTun) Close() error {
	t.once.Do(func() { close(t.closed); close(t.events) })
	return nil
}

func (t *memoryTun) File() *os.File           { return nil }
func (t *memoryTun) MTU() (int, error)        { return MTU, nil }
func (t *memoryTun) Name() (string, error)    { return "sahte", nil }
func (t *memoryTun) Events() <-chan tun.Event { return t.events }
func (t *memoryTun) BatchSize() int           { return 1 }
