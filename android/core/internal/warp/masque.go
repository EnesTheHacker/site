package warp

import (
	"context"
	"crypto/ecdsa"
	"crypto/rand"
	"crypto/tls"
	"crypto/x509"
	"errors"
	"fmt"
	"math/big"
	"net"
	"net/http"
	"net/netip"
	"strings"
	"sync/atomic"
	"time"

	connectip "github.com/Diniboy1123/connect-ip-go"
	"github.com/quic-go/quic-go"
	"github.com/quic-go/quic-go/http3"
	"github.com/yosida95/uritemplate/v3"
)

const (
	masqueSNI = "consumer-masque.cloudflareclient.com"
	masqueURI = "https://cloudflareaccess.com"
)

// ErrRejected: Cloudflare kimliğimizi tanımadı; yeniden kaydolmak gerekir.
var ErrRejected = errors.New("Cloudflare kimliği kabul etmedi")

var masqueTemplate = uritemplate.MustNew(masqueURI)

// Önce kuantum sonrası (melez) anahtar değişimi, sonra resmî istemcinin kullandıkları.
var masqueCurves = []tls.CurveID{
	tls.X25519MLKEM768,
	tls.SecP256r1MLKEM768,
	tls.SecP384r1MLKEM1024,
	tls.CurveP384,
	tls.CurveP521,
	tls.CurveP256,
}

// tlsConfig, istemci sertifikasıyla kendini tanıtan ve sunucunun anahtarını
// kayıttan bildiği anahtarla karşılaştıran TLS ayarını kurar.
func (m *MasqueKeys) tlsConfig(sni, alpn string) (*tls.Config, error) {
	key, err := x509.ParseECPrivateKey(m.PrivateKey)
	if err != nil {
		return nil, err
	}
	pin, err := m.peerKey()
	if err != nil {
		return nil, err
	}
	now := time.Now()
	cert, err := x509.CreateCertificate(rand.Reader, &x509.Certificate{
		SerialNumber: big.NewInt(0),
		// Telefonun saati biraz ileriyse sertifika "henüz geçersiz" sayılmasın.
		NotBefore: now.Add(-time.Hour),
		NotAfter:  now.Add(24 * time.Hour),
	}, &x509.Certificate{}, &key.PublicKey, key)
	if err != nil {
		return nil, err
	}
	return &tls.Config{
		Certificates:     []tls.Certificate{{Certificate: [][]byte{cert}, PrivateKey: key}},
		ServerName:       sni,
		NextProtos:       []string{alpn},
		CurvePreferences: masqueCurves,
		MinVersion:       tls.VersionTLS12,
		// Sunucunun sertifikası genel bir kuruma imzalatılmış değil. Onun yerine
		// anahtarı, kayıt sırasında Cloudflare'in verdiğiyle aynı mı diye bakılır.
		InsecureSkipVerify: true,
		VerifyConnection: func(cs tls.ConnectionState) error {
			if len(cs.PeerCertificates) == 0 {
				return errors.New("sunucu sertifika göndermedi")
			}
			got, ok := cs.PeerCertificates[0].PublicKey.(*ecdsa.PublicKey)
			if !ok || !got.Equal(pin) {
				return errors.New("sunucunun anahtarı Cloudflare'inki değil; araya giren olabilir")
			}
			return nil
		},
	}, nil
}

// masqueLink, CONNECT-IP üstünden IP paketi taşıyan bağlantı (QUIC ya da TCP).
type masqueLink struct {
	lifecycle
	conn    *connectip.Conn
	deliver func([]byte)
	acked   func() bool
}

func (l *masqueLink) Acked() (progress, known bool) { return l.acked(), true }

func newMasqueLink(conn *connectip.Conn, acked func() bool, release func(), deliver func([]byte)) *masqueLink {
	// Cloudflare adres ve yol bildirmez; paketler olduğu gibi geçer.
	conn.SetAllowAnyRoute(true)
	l := &masqueLink{conn: conn, deliver: deliver, acked: acked}
	l.init(func() {
		release()
		conn.Close()
	})
	go l.receive()
	return l
}

func (l *masqueLink) receive() {
	bad := 0
	for {
		pkt, err := l.conn.ReadPacketZeroCopy()
		if err == nil {
			bad = 0
			l.deliver(pkt)
			continue
		}
		// Tek bozuk paket yüzünden bağlantı kesilmesin; ama hep bozuk geliyorsa kes.
		if bad++; bad < 50 && strings.Contains(err.Error(), "malformed datagram") {
			continue
		}
		l.fail(masqueError(err))
		return
	}
}

func (l *masqueLink) Send(buf []byte, off int) error {
	icmp, err := l.conn.WritePacketBuffer(buf, off, len(buf)-off)
	if err != nil {
		if errors.Is(err, net.ErrClosed) {
			l.fail(masqueError(err))
		}
		return err
	}
	if len(icmp) > 0 {
		// Paket bu yola sığmadı: gönderen uygulamaya "daha küçük yolla" cevabı.
		l.deliver(icmp)
	}
	return nil
}

func masqueError(err error) error {
	if err == nil {
		return errClosed
	}
	if strings.Contains(err.Error(), "access denied") {
		return fmt.Errorf("%w: %v", ErrRejected, err)
	}
	return err
}

func masqueHeaders() http.Header {
	return http.Header{"User-Agent": {""}}
}

// dialMasqueH3, MASQUE'u QUIC (UDP) üstünden kurar.
func dialMasqueH3(ctx context.Context, to netip.AddrPort, sni string, keys *MasqueKeys, deliver func([]byte)) (link, error) {
	conf, err := keys.tlsConfig(sni, http3.NextProtoH3)
	if err != nil {
		return nil, err
	}
	life, cancel, keep := lifetime(ctx)
	sock, err := listenUDP(to.Addr())
	if err != nil {
		cancel()
		return nil, err
	}
	// 20 baytlık bağlantı kimliği olmazsa Cloudflare arada PROTOCOL_VIOLATION veriyor.
	qt := &quic.Transport{Conn: sock, ConnectionIDLength: 20}
	conn, err := qt.Dial(ctx, net.UDPAddrFromAddrPort(to), conf, &quic.Config{
		EnableDatagrams: true,
		KeepAlivePeriod: keepAlive,
		MaxIdleTimeout:  2 * time.Minute,
		// 1280 baytlık bir paket tek parçada sığsın.
		InitialPacketSize: 1350,
	})
	if err != nil {
		cancel()
		qt.Close()
		sock.Close()
		return nil, masqueError(err)
	}
	h3 := &http3.Transport{
		EnableDatagrams: true,
		// Eski taslaktaki datagram ayarı; resmî istemci hâlâ gönderiyor.
		AdditionalSettings: map[uint64]uint64{0x276: 1},
		DisableCompression: true,
	}
	release := func() {
		cancel()
		h3.Close()
		conn.CloseWithError(0, "")
		qt.Close()
		sock.Close()
	}
	// Dial cevabı beklerken iptali dinlemez; iptal gelirse bağlantıyı biz keseriz.
	context.AfterFunc(life, func() { conn.CloseWithError(0, "") })
	req, err := connectip.NewRequest(life, masqueTemplate)
	if err != nil {
		release()
		return nil, err
	}
	req.SetProtocol("cf-connect-ip")
	req.SetIgnoreExtendedConnect(true)
	for k, v := range masqueHeaders() {
		req.Header()[k] = v
	}
	ipConn, _, err := connectip.NewClientConn(h3.NewClientConn(conn)).Dial(req)
	if err != nil {
		release()
		if ctx.Err() != nil {
			err = ctx.Err()
		}
		return nil, masqueError(err)
	}
	if !keep() {
		ipConn.Close()
		release()
		return nil, ctx.Err()
	}
	return newMasqueLink(ipConn, quicAcked(conn), release, deliver), nil
}

// quicAcked: QUIC gidiş-dönüş süresini yalnızca sunucu yeni bir paketimizi onaylayınca
// yeniden ölçer. Ölçüm değiştiyse gönderdiklerimiz ulaşıyordur.
func quicAcked(conn *quic.Conn) func() bool {
	var last [2]time.Duration
	return func() bool {
		s := conn.ConnectionStats()
		now := [2]time.Duration{s.LatestRTT, s.SmoothedRTT}
		changed := now != last
		last = now
		return changed
	}
}

// dialMasqueH2, MASQUE'u TCP üstünden kurar: dışarıdan sıradan bir HTTPS sitesi gibi
// görünür. Sunucu adı bölünerek gönderilir (split.go).
func dialMasqueH2(ctx context.Context, to netip.AddrPort, sni string, keys *MasqueKeys, deliver func([]byte)) (link, error) {
	conf, err := keys.tlsConfig(sni, "h2")
	if err != nil {
		return nil, err
	}
	raw, err := (&net.Dialer{}).DialContext(ctx, "tcp", to.String())
	if err != nil {
		return nil, err
	}
	conn := tls.Client(newSplitConn(raw), conf)
	if err := conn.HandshakeContext(ctx); err != nil {
		raw.Close()
		return nil, masqueError(err)
	}
	if p := conn.ConnectionState().NegotiatedProtocol; p != "h2" {
		raw.Close()
		return nil, fmt.Errorf("sunucu HTTP/2 konuşmuyor (%q)", p)
	}

	life, cancel, keep := lifetime(ctx)
	var used atomic.Bool
	h2 := &http.Transport{
		DisableCompression: true,
		ForceAttemptHTTP2:  true,
		// Bağlantı hazır; kütüphane kendi başına ikincisini açmasın.
		DialTLSContext: func(context.Context, string, string) (net.Conn, error) {
			if used.Swap(true) {
				return nil, errClosed
			}
			return conn, nil
		},
		HTTP2: &http.HTTP2Config{
			SendPingTimeout: keepAlive,
			PingTimeout:     10 * time.Second,
			// İndirme hızı bu pencereyle sınırlı; uzaktaki sunucuda darboğaz olmasın.
			MaxReceiveBufferPerStream:     3 << 20,
			MaxReceiveBufferPerConnection: 3 << 20,
		},
	}
	release := func() {
		cancel()
		h2.CloseIdleConnections()
		raw.Close()
	}
	headers := masqueHeaders()
	headers.Set("cf-connect-proto", "cf-connect-ip")
	headers.Set("pq-enabled", "false")
	ipConn, _, err := connectip.DialH2(life, &http.Client{Transport: h2}, masqueTemplate, headers)
	if err != nil {
		release()
		if ctx.Err() != nil {
			err = ctx.Err()
		}
		return nil, masqueError(err)
	}
	if !keep() {
		release()
		return nil, ctx.Err()
	}
	// TCP'de sunucu, gönderdiği onaylanmadan yenisini yollayamaz: karşıdan bir şey
	// geliyorsa bizden giden de ulaşıyordur.
	return newMasqueLink(ipConn, func() bool { return true }, release, deliver), nil
}
