package warp

import (
	"context"
	"errors"
	"math/rand/v2"
	"net/netip"
	"sync/atomic"
	"time"
)

// Tünelin çalıştığını anlamak için, tünelin içinden DNS sorusu sorulan sunucular.
var probeServers = []netip.AddrPort{
	netip.MustParseAddrPort("1.1.1.1:53"),
	netip.MustParseAddrPort("1.0.0.1:53"),
}

var errNoReply = errors.New("bağlandı ama tünelden cevap gelmedi")

// candidate, denenen bir yol. Kazanırsa telefonun trafiğini taşır.
type candidate struct {
	path Path
	link link
	addr netip.Addr // tüneldeki adresimiz

	netGen int // bağlandığımız andaki ağ (network.gen)

	probePort uint16
	probeDone chan struct{}
	probes    atomic.Uint32

	out atomic.Pointer[func([]byte)] // gelen paketlerin gideceği yer

	// Cevapsız kalan ilk paketin gönderildiği an (clock); hepsi cevaplandıysa 0.
	unanswered atomic.Int64
	// Ulaştığı bilinmeyen ilk paketin gönderildiği an; hepsi ulaştıysa 0. Karşıdan paket
	// gelmesi bunu sıfırlamaz: operatör yalnızca bizden gideni kesiyor olabilir.
	unproven atomic.Int64
	// Telefondan alınan, bağlantıya verilebilen ve telefona gelen paketlerin sayısı.
	sent, passed, received atomic.Uint64
}

func newCandidate(p Path) *candidate {
	return &candidate{
		path: p,
		// Linux'un kendiliğinden dağıttığı kapılar 61000'den küçüktür: sorumuzun
		// cevabı bir uygulamanınkiyle karışmaz.
		probePort: uint16(61000 + rand.IntN(4000)),
		probeDone: make(chan struct{}, 1),
	}
}

var clockStart = time.Now()

func clock() int64 { return int64(time.Since(clockStart)) }

// silentFor, ne zamandır paket yollayıp hiç cevap alamadığımız.
func (c *candidate) silentFor() time.Duration { return since(&c.unanswered) }

// unprovenFor, ne zamandır yolladıklarımızın ulaştığına dair bir kanıt olmadığı.
func (c *candidate) unprovenFor() time.Duration { return since(&c.unproven) }

func since(at *atomic.Int64) time.Duration {
	if t := at.Load(); t != 0 {
		return time.Duration(clock() - t)
	}
	return 0
}

// deliver, bağlantıdan gelen her paket için çağrılır.
func (c *candidate) deliver(pkt []byte) {
	c.received.Add(1)
	c.unanswered.Store(0)
	if _, ok := dnsReplyID(pkt, c.probePort); ok {
		c.unproven.Store(0)
		select {
		case c.probeDone <- struct{}{}:
		default:
		}
		return
	}
	if out := c.out.Load(); out != nil {
		(*out)(pkt)
	}
}

// send, telefondan gelen paketi yollar (buf[off:]).
func (c *candidate) send(buf []byte, off int) error {
	c.sent.Add(1)
	c.mark()
	err := c.link.Send(buf, off)
	c.passed.Add(1)
	return err
}

// mark, yolda bir paketimiz olduğunu yazar.
func (c *candidate) mark() {
	if c.unanswered.Load() == 0 {
		c.unanswered.Store(clock())
	}
	if c.unproven.Load() == 0 {
		c.unproven.Store(clock())
	}
}

// waiting, elimizdeki paketi bağlantıya henüz veremediğimizi söyler: sıra dolu.
func (c *candidate) waiting() bool { return c.passed.Load() != c.sent.Load() }

func (c *candidate) sendProbe() {
	q, err := dnsQuestion(uint16(rand.Uint32()), "cloudflare.com")
	if err != nil {
		return
	}
	server := probeServers[int(c.probes.Add(1)-1)%len(probeServers)]
	pkt := udpPacket(netip.AddrPortFrom(c.addr, c.probePort), server, q)
	c.link.Send(append(make([]byte, headroom, headroom+len(pkt)), pkt...), headroom)
}

// check, tünelden gerçekten cevap gelene kadar DNS sorusu yollar.
func (c *candidate) check(ctx context.Context, every time.Duration) error {
	select {
	case <-c.probeDone:
	default:
	}
	tick := time.NewTicker(every)
	defer tick.Stop()
	for {
		// Ağ ölüyse gönderme bekleyebilir; denetim onunla birlikte takılmasın.
		// Bağlantı kapanınca bekleyen gönderme de biter.
		go c.sendProbe()
		select {
		case <-c.probeDone:
			return nil
		case <-c.link.Done():
			return c.link.Err()
		case <-ctx.Done():
			if errors.Is(ctx.Err(), context.DeadlineExceeded) {
				return errNoReply
			}
			return ctx.Err()
		case <-tick.C:
		}
	}
}
