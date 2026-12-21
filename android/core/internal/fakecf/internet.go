package fakecf

import (
	"crypto/sha256"
	"encoding/binary"
	"fmt"
	"io"
	mathrand "math/rand/v2"
	"net"
	"net/http"
	"net/netip"
	"slices"
	"sync"
	"sync/atomic"
	"time"

	"golang.org/x/net/dns/dnsmessage"
	"golang.zx2c4.com/wireguard/tun"
	"golang.zx2c4.com/wireguard/tun/netstack"
)

// MTU, tüneldeki en büyük paket.
const MTU = 1280

var (
	// PhoneAddr, telefonun tüneldeki adresi. Gerçek WARP da herkese bunu verir.
	PhoneAddr = netip.MustParseAddr("172.16.0.2")
	// WebAddr, bellekteki internette duran web sitesi.
	WebAddr = netip.MustParseAddrPort("198.51.100.7:80")

	dnsAddrs = []netip.AddrPort{netip.MustParseAddrPort("1.1.1.1:53"), netip.MustParseAddrPort("1.0.0.1:53")}
)

// SiteAddr, bellekteki internetteki DNS'in her ada verdiği cevap.
var SiteAddr = netip.MustParseAddr("203.0.113.9")

// File, web sitesindeki büyük dosya (/dosya).
var File = func() []byte {
	b := make([]byte, 6<<20)
	mathrand.NewChaCha8([32]byte{1}).Read(b)
	return b
}()

// internet, telefonun paketlerini bir ağ kartına verir; oradan çıkanları doğru
// bağlantıya geri yollar.
type internet struct {
	dev tun.Device

	mu    sync.Mutex
	flows map[uint16]*session // telefonun kapısı → o akışın son geldiği bağlantı
	last  *session            // en son açılan bağlantı
}

// session, telefonun açık bir bağlantısı. Kapanınca akışları en son açılana geçer:
// süren indirmeler yeni bağlantıdan devam eder.
//
// Her birinin kendi kuyruğu vardır: haber vermeden kapanmış bir telefona yazmak uzun
// sürebilir, bu sırada ötekilerin cevapları beklemesin.
type session struct {
	queue  chan []byte
	closed atomic.Bool
	done   chan struct{}
}

// newSession; send, paketi telefona yollar. Aynı anda iki kez çağrılmaz.
func newSession(send func([]byte)) *session {
	s := &session{queue: make(chan []byte, 4096), done: make(chan struct{})}
	go func() {
		for {
			select {
			case pkt := <-s.queue:
				send(pkt)
			case <-s.done:
				return
			}
		}
	}()
	return s
}

// push, paketi sıraya koyar; sıra doluysa gerçek ağ gibi atar.
func (s *session) push(pkt []byte) {
	select {
	case s.queue <- pkt:
	default:
	}
}

func (s *session) close() {
	s.closed.Store(true)
	close(s.done)
}

func newInternet(dev tun.Device) *internet {
	n := &internet{dev: dev, flows: map[uint16]*session{}}
	go n.toPhone()
	return n
}

func (n *internet) attach(s *session) {
	n.mu.Lock()
	defer n.mu.Unlock()
	n.last = s
}

func (n *internet) fromPhone(pkt []byte, s *session) {
	if port, ok := portOf(pkt, 0); ok {
		n.mu.Lock()
		n.flows[port] = s
		n.mu.Unlock()
	}
	n.dev.Write([][]byte{append(make([]byte, offset), pkt...)}, offset)
}

// offset: Linux'un ağ kartı kütüphanesi paketin önünde boşluk ister.
const offset = 16

func (n *internet) toPhone() {
	size := n.dev.BatchSize()
	bufs, sizes := make([][]byte, size), make([]int, size)
	for i := range bufs {
		bufs[i] = make([]byte, 65535+offset)
	}
	for {
		count, err := n.dev.Read(bufs, sizes, offset)
		for i := range count {
			pkt := bufs[i][offset : offset+sizes[i]]
			port, _ := portOf(pkt, 2)
			n.mu.Lock()
			s := n.flows[port]
			if s == nil || s.closed.Load() {
				s = n.last
			}
			n.mu.Unlock()
			if s != nil && !s.closed.Load() {
				s.push(slices.Clone(pkt))
			}
		}
		if err != nil {
			return
		}
	}
}

// portOf, TCP/UDP başlığının at. baytındaki kapıyı okur (0: kaynak, 2: hedef).
func portOf(pkt []byte, at int) (uint16, bool) {
	if len(pkt) < 20 || pkt[0]>>4 != 4 || (pkt[9] != 6 && pkt[9] != 17) {
		return 0, false
	}
	header := int(pkt[0]&0xf) * 4
	if len(pkt) < header+4 {
		return 0, false
	}
	return binary.BigEndian.Uint16(pkt[header+at:]), true
}

// newMemoryInternet, bellekte küçük bir internet kurar: DNS sunucuları ve bir web
// sitesi. Gerçek bir TCP/IP yığınıdır; bozuk ya da yanlış sıralı paketi yutmaz.
func newMemoryInternet() (tun.Device, error) {
	addrs := []netip.Addr{WebAddr.Addr()}
	for _, a := range dnsAddrs {
		addrs = append(addrs, a.Addr())
	}
	dev, stack, err := netstack.CreateNetTUN(addrs, nil, MTU)
	if err != nil {
		return nil, err
	}
	for _, a := range dnsAddrs {
		c, err := stack.ListenUDPAddrPort(a)
		if err != nil {
			return nil, err
		}
		go serveDNS(c, SiteAddr)
	}
	l, err := stack.ListenTCPAddrPort(WebAddr)
	if err != nil {
		return nil, err
	}
	go http.Serve(l, Website())
	return dev, nil
}

// Website, tünelin ucundaki site: indirme, yükleme ve "adresim ne" (/ip) sayfaları.
func Website() http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("/ip", func(w http.ResponseWriter, r *http.Request) {
		host, _, _ := net.SplitHostPort(r.RemoteAddr)
		io.WriteString(w, host)
	})
	mux.HandleFunc("/dosya", func(w http.ResponseWriter, _ *http.Request) { w.Write(File) })
	mux.HandleFunc("/yavas", func(w http.ResponseWriter, _ *http.Request) {
		// Yaklaşık 3 saniye süren bir indirme: ortasında bağlantı değiştirilebilsin.
		for i := range 30 {
			w.Write(File[i*1000 : (i+1)*1000])
			w.(http.Flusher).Flush()
			time.Sleep(100 * time.Millisecond)
		}
	})
	mux.HandleFunc("/yukle", func(w http.ResponseWriter, r *http.Request) {
		h := sha256.New()
		io.Copy(h, r.Body)
		fmt.Fprintf(w, "%x", h.Sum(nil))
	})
	return mux
}

func serveDNS(c net.PacketConn, ip netip.Addr) {
	buf := make([]byte, 1500)
	for {
		n, from, err := c.ReadFrom(buf)
		if err != nil {
			return
		}
		if a, err := DNSAnswer(buf[:n], ip); err == nil {
			c.WriteTo(a, from)
		}
	}
}

// DNSAnswer, sorudaki ada ip cevabını hazırlar.
func DNSAnswer(question []byte, ip netip.Addr) ([]byte, error) {
	var p dnsmessage.Parser
	h, err := p.Start(question)
	if err != nil {
		return nil, err
	}
	q, err := p.Question()
	if err != nil {
		return nil, err
	}
	b := dnsmessage.NewBuilder(nil, dnsmessage.Header{ID: h.ID, Response: true, RecursionAvailable: true})
	b.StartQuestions()
	b.Question(q)
	b.StartAnswers()
	if q.Type == dnsmessage.TypeA {
		// Telefon cevabı saklamasın: DNS engellenince bunu hemen fark etmeli.
		rh := dnsmessage.ResourceHeader{Name: q.Name, Class: q.Class, TTL: 1}
		// Gerçek cevaplarda adresten önce takma ad (CNAME) olabilir.
		b.CNAMEResource(rh, dnsmessage.CNAMEResource{CNAME: q.Name})
		b.AResource(rh, dnsmessage.AResource{A: ip.As4()})
	}
	return b.Finish()
}
