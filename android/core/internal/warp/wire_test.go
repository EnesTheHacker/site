package warp

import (
	"bytes"
	"context"
	"crypto/tls"
	"crypto/x509"
	"encoding/binary"
	"errors"
	"io"
	"log"
	"net"
	"net/http"
	"net/http/httptest"
	"net/netip"
	"slices"
	"strconv"
	"strings"
	"testing"
	"time"

	"github.com/EnesTheHacker/site/android/core/internal/fakecf"
)

// clientHello, Go'nun TLS kütüphanesinin name için yolladığı ilk paketi döndürür.
func clientHello(t *testing.T, name string) []byte {
	t.Helper()
	here, there := net.Pipe()
	defer there.Close()
	go tls.Client(here, &tls.Config{ServerName: name, InsecureSkipVerify: true}).Handshake()
	buf := make([]byte, 1<<16)
	n, err := there.Read(buf)
	check(t, err)
	return buf[:n]
}

func TestSplitClientHello(t *testing.T) {
	for _, name := range []string{"consumer-masque.cloudflareclient.com", "a.io", "xn--trk-hoa.com.tr"} {
		hello := clientHello(t, name)
		if !bytes.Contains(hello, []byte(name)) {
			t.Fatal("deneme paketi adı içermiyor")
		}
		pieces := splitClientHello(hello)
		if len(pieces) != 3 || len(pieces[0]) != 1 {
			t.Fatalf("%s: %d parça", name, len(pieces))
		}
		for i, p := range pieces {
			if bytes.Contains(p, []byte(name)) {
				t.Errorf("%s: ad %d. parçada bütün olarak duruyor", name, i)
			}
		}
		// Parçalar birleşince aynı mesaj, iki geçerli TLS kaydı hâlinde çıkmalı.
		wire := bytes.Join(pieces, nil)
		var body []byte
		for records := 0; len(wire) > 0; records++ {
			n := int(binary.BigEndian.Uint16(wire[3:]))
			if records == 2 || wire[0] != recordHandshake || len(wire) < recordHeader+n {
				t.Fatalf("%s: TLS kaydı bozuk", name)
			}
			body = append(body, wire[recordHeader:recordHeader+n]...)
			wire = wire[recordHeader+n:]
		}
		if !bytes.Equal(body, hello[recordHeader:]) {
			t.Errorf("%s: içerik değişti", name)
		}
	}
}

func TestSplitLeavesOthersAlone(t *testing.T) {
	hello := clientHello(t, "ornek.com")
	inputs := [][]byte{{}, {0x16}, []byte("GET / HTTP/1.1\r\n\r\n"), hello[:len(hello)-1], append(bytes.Clone(hello), 0)}
	for i := range 200 { // yarım ya da bozuk paket çökme yapmamalı
		b := bytes.Clone(hello)
		b[recordHeader+i%(len(b)-recordHeader)] ^= 0xff
		inputs = append(inputs, b)
		short := bytes.Clone(hello[:recordHeader+i])
		if len(short) >= recordHeader {
			binary.BigEndian.PutUint16(short[3:], uint16(i))
		}
		inputs = append(inputs, short)
	}
	for _, in := range inputs {
		var total int
		for _, p := range splitClientHello(in) {
			total += len(p)
		}
		if total != len(in) && total != len(in)+recordHeader {
			t.Fatalf("%d bayt girdi, %d bayt çıktı", len(in), total)
		}
	}
}

func TestUDPPacketChecksums(t *testing.T) {
	from, to := netip.MustParseAddrPort("172.16.0.2:61001"), netip.MustParseAddrPort("1.1.1.1:53")
	for n := range 40 {
		payload := bytes.Repeat([]byte{byte(n), 0xff}, n)[:n]
		p := udpPacket(from, to, payload)
		if int(binary.BigEndian.Uint16(p[2:])) != len(p) || len(p) != 28+n {
			t.Fatalf("uzunluk yanlış: %d", len(p))
		}
		// Sağlaması doğru olan bir başlığın toplamı 0xffff eder.
		if s := foldSum(addSum(0, p[:20])); s != 0xffff {
			t.Errorf("%d: IP sağlaması %#x", n, s)
		}
		pseudo := addSum(0, p[12:20]) + protoUDP + uint32(8+n)
		if s := foldSum(addSum(pseudo, p[20:])); s != 0xffff {
			t.Errorf("%d: UDP sağlaması %#x", n, s)
		}
	}
}

func TestDNSReplyID(t *testing.T) {
	question, err := dnsQuestion(0x1234, "cloudflare.com")
	check(t, err)
	answer, err := fakecf.DNSAnswer(question, netip.MustParseAddr("192.0.2.1"))
	check(t, err)
	server, us := netip.MustParseAddrPort("1.1.1.1:53"), netip.MustParseAddrPort("172.16.0.2:61001")
	good := udpPacket(server, us, answer)
	if id, ok := dnsReplyID(good, 61001); !ok || id != 0x1234 {
		t.Errorf("cevap tanınmadı: %#x %v", id, ok)
	}
	for name, p := range map[string][]byte{
		"başka kapı": udpPacket(server, netip.MustParseAddrPort("172.16.0.2:4242"), answer),
		"DNS değil":  udpPacket(netip.MustParseAddrPort("1.1.1.1:443"), us, answer),
		"soru":       udpPacket(server, us, question),
		"IPv6":       append([]byte{0x60}, good[1:]...),
		"boş":        nil,
	} {
		if _, ok := dnsReplyID(p, 61001); ok {
			t.Errorf("%s cevap sanıldı", name)
		}
	}
	for n := range good { // yarım paket çökme yapmamalı
		dnsReplyID(good[:n], 61001)
	}
}

func dohServer(t *testing.T, h http.HandlerFunc) string {
	s := httptest.NewServer(h)
	t.Cleanup(s.Close)
	return s.URL + "/dns-query"
}

func answering(ip string) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		q, _ := io.ReadAll(r.Body)
		a, err := fakecf.DNSAnswer(q, netip.MustParseAddr(ip))
		if err != nil || r.Method != http.MethodPost || r.Header.Get("Content-Type") != "application/dns-message" {
			http.Error(w, "istek yanlış", http.StatusBadRequest)
			return
		}
		w.Header().Set("Content-Type", "application/dns-message")
		w.Write(a)
	}
}

func TestDoH(t *testing.T) {
	hang := dohServer(t, func(_ http.ResponseWriter, r *http.Request) {
		io.Copy(io.Discard, r.Body)
		<-r.Context().Done()
	})
	blockPage := dohServer(t, func(w http.ResponseWriter, _ *http.Request) {
		io.WriteString(w, "<html>Bu siteye erişim engellenmiştir</html>")
	})
	broken := dohServer(t, func(w http.ResponseWriter, _ *http.Request) { w.WriteHeader(http.StatusBadGateway) })
	good := dohServer(t, answering("162.159.137.105"))

	r := newDoHResolver()
	r.servers = []string{hang, blockPage, broken, good}
	begin := time.Now()
	ips, err := r.Lookup(t.Context(), "api.cloudflareclient.com")
	check(t, err)
	if len(ips) != 1 || ips[0].String() != "162.159.137.105" {
		t.Errorf("adres %v", ips)
	}
	if d := time.Since(begin); d > time.Second {
		t.Errorf("takılan sunucu bekletti: %v", d)
	}

	r.servers = []string{blockPage, broken}
	if _, err := r.Lookup(t.Context(), "api.cloudflareclient.com"); err == nil {
		t.Error("engel sayfası adres sanıldı")
	}
}

// Normal yol engelliyken (ad çözülmüyor) kayıt engel aşma yolundan yapılır.
func TestRegisterThroughBlockedDNS(t *testing.T) {
	f := newFake(t)
	r := newDoHResolver()
	r.servers = []string{dohServer(t, answering("127.0.0.1"))}
	var lines []string
	api := newAPI("https://"+net.JoinHostPort(apiName, strconv.Itoa(int(f.APIAddr.Port()))), &apiDialer{
		resolver: r, roots: f.Roots, patience: 100 * time.Millisecond,
		logf: func(format string, _ ...any) { lines = append(lines, format) },
	})
	s := NewStore(t.TempDir(), api, t.Logf)
	if _, err := s.Masque(t.Context()); err != nil {
		t.Fatalf("%v (%q)", err, lines)
	}
	if n := f.Stats().Registrations; n != 1 {
		t.Errorf("%d kayıt yapıldı; tek istek gitmeliydi", n)
	}
	if !slices.Contains(lines, "Kayıt sunucusuna ulaşıldı (%s)") {
		t.Errorf("hangi yoldan ulaşıldığı günlükte yok: %q", lines)
	}
}

// Normal yol cevap vermiyorsa kaydın ikinci isteği onu yeniden beklememeli.
func TestRegisterRemembersTheWorkingRoute(t *testing.T) {
	f, err := fakecf.Start(fakecf.Config{API: "127.0.0.2:0", APINames: []string{"localhost"}})
	check(t, err)
	t.Cleanup(f.Close)
	// "localhost" 127.0.0.1'dir: aynı kapıda bağlantıyı kabul edip susan bir engelleyici.
	port := strconv.Itoa(int(f.APIAddr.Port()))
	mute, err := net.Listen("tcp4", "127.0.0.1:"+port)
	check(t, err)
	t.Cleanup(func() { mute.Close() })
	r := newDoHResolver()
	r.servers = []string{dohServer(t, answering("127.0.0.2"))}
	const patience = 500 * time.Millisecond
	api := newAPI("https://localhost:"+port, &apiDialer{resolver: r, roots: f.Roots, patience: patience, logf: t.Logf})
	begin := time.Now()
	if _, err := NewStore(t.TempDir(), api, t.Logf).Masque(t.Context()); err != nil {
		t.Fatal(err)
	}
	if took := time.Since(begin); took < patience || took > 2*patience {
		t.Errorf("kayıt %v sürdü; %v'yi bir kez beklemeliydi", took, patience)
	}
}

// Engelleyici, bağlantıyı kabul edip site adını görünce kesiyorsa.
func TestRegisterThroughSNIBlock(t *testing.T) {
	f := newFake(t)
	l, err := net.Listen("tcp4", "127.0.0.1:0")
	check(t, err)
	t.Cleanup(func() { l.Close() })
	go func() { // operatörün cihazı: her paketi okuyup geçirir, adı görürse keser
		for {
			c, err := l.Accept()
			if err != nil {
				return
			}
			go func() {
				defer c.Close()
				up, err := net.Dial("tcp4", f.APIAddr.String())
				if err != nil {
					return
				}
				defer up.Close()
				go func() { io.Copy(c, up); c.Close() }()
				buf := make([]byte, 1<<16)
				for {
					n, err := c.Read(buf)
					if err != nil || bytes.Contains(buf[:n], []byte(apiName)) {
						c.(*net.TCPConn).SetLinger(0) // RST
						return
					}
					up.Write(buf[:n])
				}
			}()
		}
	}()
	d := &apiDialer{roots: f.Roots, logf: t.Logf}
	ctx, cancel := context.WithTimeout(t.Context(), 5*time.Second)
	defer cancel()
	if c, err := d.handshake(ctx, apiName, l.Addr().String(), false); err == nil {
		c.Close()
		t.Error("engelleyici taklidi çalışmıyor: normal bağlantı geçti")
	}
	c, err := d.handshake(ctx, apiName, l.Addr().String(), true)
	if err != nil {
		t.Fatalf("bölünmüş bağlantı geçemedi: %v", err)
	}
	c.Close()
}

// Engel sayfasının sertifikası Cloudflare'in olamaz; oraya kayıt isteği gitmemeli.
func TestRegisterIgnoresBlockPage(t *testing.T) {
	f := newFake(t)
	stranger, err := fakecf.NewAuthority()
	check(t, err)
	cert, err := stranger.Sign(nil, "127.0.0.1", "engel.sayfasi")
	check(t, err)
	page := httptest.NewUnstartedServer(http.HandlerFunc(func(http.ResponseWriter, *http.Request) {
		t.Error("kayıt isteği engel sayfasına gitti")
	}))
	page.TLS = &tls.Config{Certificates: []tls.Certificate{cert}}
	page.Config.ErrorLog = log.New(io.Discard, "", 0)
	page.StartTLS()
	t.Cleanup(page.Close)
	r := newDoHResolver()
	r.servers = []string{dohServer(t, answering("127.0.0.1"))}
	api := newAPI(page.URL, &apiDialer{resolver: r, roots: f.Roots, patience: 10 * time.Millisecond, logf: t.Logf})
	if _, err := api.Register(t.Context(), "anahtar"); err == nil {
		t.Error("engel sayfası kayıt sanıldı")
	}
}

func TestAPIErrors(t *testing.T) {
	f := newFake(t)
	s := f.store(t.TempDir())
	var status int
	var body string
	f.OnAPI(func(w http.ResponseWriter, _ *http.Request) bool {
		w.WriteHeader(status)
		io.WriteString(w, body)
		return true
	})
	status, body = 429, ""
	if _, err := s.api.Register(t.Context(), "x"); !errors.Is(err, ErrRateLimited) {
		t.Errorf("429: %v", err)
	}
	status, body = 403, `{"success":false,"errors":[{"code":1020,"message":"erişim yok"}]}`
	var apiErr *APIError
	if _, err := s.api.Register(t.Context(), "x"); !errors.As(err, &apiErr) || apiErr.Status != 403 || !strings.Contains(err.Error(), "erişim yok (1020)") {
		t.Errorf("403: %v", err)
	}
	for _, body = range []string{"<html>", "{}", `{"id":"a","config":{"peers":[]}}`} {
		status = 200
		if _, err := s.api.Register(t.Context(), "x"); err == nil || errors.As(err, &apiErr) {
			t.Errorf("%q: %v", body, err)
		}
	}
}

// Eski Android'lerin tanımadığı kökler motorun kendi listesinde olmalı.
func TestBundledRoots(t *testing.T) {
	pool := x509.NewCertPool()
	addBundledRoots(pool)
	all := bytes.Join(pool.Subjects(), nil)
	for _, name := range []string{"GTS Root R1", "GTS Root R4", "ISRG Root X1", "DigiCert Global Root G2", "SSL.com TLS ECC Root CA 2022"} {
		if !bytes.Contains(all, []byte(name)) {
			t.Errorf("%s yok", name)
		}
	}
	if !trustedRoots().Equal(trustedRoots()) {
		t.Error("liste her seferinde değişiyor")
	}
}
