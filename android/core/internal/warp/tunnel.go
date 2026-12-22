package warp

import (
	"context"
	"errors"
	"fmt"
	"io"
	"net/netip"
	"net/url"
	"slices"
	"sync"
	"sync/atomic"
	"time"
)

// State, uygulamanın gösterdiği durum.
type State int

const (
	Idle State = iota
	Connecting
	Connected
	Reconnecting
	Failed
)

// Reason, neden bağlanılamadığı. Uygulama bunu kullanıcının anlayacağı cümleye çevirir.
type Reason string

const (
	NoNetwork   Reason = "no_network"   // telefonun interneti yok
	RateLimited Reason = "rate_limited" // Cloudflare şimdilik yeni kayıt almıyor
	NoRegister  Reason = "register"     // kayıt sunucusuna ulaşılamadı
	Blocked     Reason = "blocked"      // hiçbir yoldan cevap gelmedi
	NoTun       Reason = "tun"          // Android tüneli kurdurmadı
)

var (
	errNetworkChanged = errors.New("internet değişti")
	errSwitchPath     = errors.New("başka yol istendi")
	errSilent         = errors.New("bağlantı cevap vermiyor")
	errNoNetwork      = errors.New("internet yok")
	errNoPath         = errors.New("hiçbir yol çalışmadı")
)

// Config, tünelin dışarıdan aldığı her şey.
type Config struct {
	Store *Store
	Paths []Path
	Logf  Logf
	// OnState, durum değişince çağrılır. Aynı anda iki kez çağrılmaz.
	OnState func(State, Reason)
	// OpenTun, ilk yol çalışınca bir kez çağrılır ve telefonun tünelini açar. Bağlanana
	// kadar açılmaz: denerken kullanıcının interneti kesilmez.
	OpenTun func(address netip.Addr, mtu int) (io.ReadWriteCloser, error)
	// Patient: ilk bağlantı kurulamasa da vazgeçme, denemeyi sürdür. Bağlanmayı o anda
	// kullanıcı istemediyse (telefon yeniden açıldı gibi) gösterilecek bir hata yoktur.
	Patient bool

	// Süreler; sıfırsa varsayılan.
	OnlineWait  time.Duration // Bağlan'a basıldığında internet yoksa ne kadar beklensin
	Stagger     time.Duration // bir yol cevap vermezse sıradaki ne zaman başlasın
	PathTimeout time.Duration // bir yola tanınan süre
	Rounds      int           // ilk bağlanmada bütün yollar kaç tur denensin
	SilentAfter time.Duration // paket gidip hiç gelmiyorsa ne zaman şüphelenilsin
	CheckFor    time.Duration // şüphelenince cevap için ne kadar beklensin
	ProveAfter  time.Duration // gidenlerin ulaştığı ne zamandır bilinmiyorsa denetlensin
	Patience    time.Duration // başka paketler gelirken cevapsız soruya ne kadar sabredilsin
	MaxBackoff  time.Duration
}

func (c *Config) defaults() {
	def := func(d *time.Duration, v time.Duration) {
		if *d == 0 {
			*d = v
		}
	}
	def(&c.OnlineWait, 3*time.Second)
	def(&c.Stagger, 1500*time.Millisecond)
	def(&c.PathTimeout, 10*time.Second)
	def(&c.SilentAfter, 4*time.Second)
	def(&c.CheckFor, 3*time.Second)
	def(&c.ProveAfter, 5*time.Second)
	def(&c.Patience, 30*time.Second)
	def(&c.MaxBackoff, 30*time.Second)
	if c.Rounds == 0 {
		c.Rounds = 2
	}
}

// Tunnel, WARP tünelini kurar ve ayakta tutar.
type Tunnel struct {
	cfg Config

	netMu   sync.Mutex
	net     network
	netPing chan struct{} // ağ değişince dolar

	switchPing chan struct{} // SwitchPath çağrılınca dolar
	avoid      string        // SwitchPath ile bırakılan yol; en son denenir

	current atomic.Pointer[candidate] // telefonun trafiğini taşıyan yol; yoksa nil
	tun     io.ReadWriteCloser
	tunAddr netip.Addr
	tunErr  chan error
}

// network, telefonun o anki interneti. Her değişiklikte gen artar.
type network struct {
	online bool
	name   string
	gen    int
}

func NewTunnel(cfg Config) *Tunnel {
	cfg.defaults()
	return &Tunnel{
		cfg:     cfg,
		net:     network{online: true},
		netPing: make(chan struct{}, 1),
		tunErr:  make(chan error, 1),

		switchPing: make(chan struct{}, 1),
	}
}

// SwitchPath, bağlıyken o anki yolu bırakıp başka bir yoldan bağlanır. Yol çalışıyor
// ama yavaşsa bunu kendimiz anlayamayız; kullanıcı ister.
func (t *Tunnel) SwitchPath() {
	if t.current.Load() == nil {
		return
	}
	select {
	case t.switchPing <- struct{}{}:
	default:
	}
}

// SetNetwork, telefonun internetinin değiştiğini bildirir (Wi-Fi'dan mobile geçmek gibi).
func (t *Tunnel) SetNetwork(online bool, name string) {
	t.netMu.Lock()
	t.net = network{online, name, t.net.gen + 1}
	t.netMu.Unlock()
	select {
	case t.netPing <- struct{}{}:
	default:
	}
}

func (t *Tunnel) network() network {
	t.netMu.Lock()
	defer t.netMu.Unlock()
	return t.net
}

// Run, ctx iptal edilene kadar tüneli ayakta tutar. İlk bağlantı kurulamazsa durumu
// Failed yapıp döner. Bir kez bağlandıktan sonra kendiliğinden vazgeçmez: kopunca
// yeniden bağlanır, bu sırada tünel açık kalır ve trafik dışarı sızmaz.
func (t *Tunnel) Run(ctx context.Context) {
	reason := t.run(ctx)
	if t.tun != nil {
		t.tun.Close()
	}
	if ctx.Err() == nil && reason != "" {
		t.cfg.OnState(Failed, reason)
		return
	}
	t.cfg.OnState(Idle, "")
}

func (t *Tunnel) run(ctx context.Context) Reason {
	t.cfg.OnState(Connecting, "")
	fails := 0
	for {
		c, err := t.connect(ctx)
		if ctx.Err() != nil {
			if c != nil {
				c.link.Close()
			}
			return ""
		}
		if errors.Is(err, errNetworkChanged) {
			t.cfg.Logf("İnternet değişti, baştan deneniyor")
			continue
		}
		if err != nil {
			fails++
			limited := errors.Is(err, ErrRateLimited)
			if !t.committed() && (fails >= t.cfg.Rounds || limited || errors.Is(err, errNoNetwork)) {
				return reasonOf(err)
			}
			wait := min(500*time.Millisecond<<min(fails-1, 10), t.cfg.MaxBackoff)
			if limited {
				wait = rateLimitWait
			}
			if !t.pause(ctx, wait) {
				return ""
			}
			continue
		}
		fails = 0
		if t.tun == nil {
			tun, err := t.cfg.OpenTun(c.addr, tunnelMTU)
			if err != nil {
				t.cfg.Logf("Android tüneli açmadı: %v", err)
				c.link.Close()
				return NoTun
			}
			t.tun, t.tunAddr = tun, c.addr
			go t.pump(tun)
		}
		out := t.toPhone
		c.out.Store(&out)
		t.current.Store(c)
		t.cfg.Logf("Bağlandı: %s", c.path.Name)
		t.cfg.OnState(Connected, "")

		err = t.watch(ctx, c)
		if errors.Is(err, errSwitchPath) {
			t.avoid = c.path.Name
		}
		t.current.Store(nil)
		c.link.Close()
		if ctx.Err() != nil {
			return ""
		}
		if errors.Is(err, errTun) {
			t.cfg.Logf("Tünel kapandı: %v", err)
			return NoTun
		}
		t.cfg.Logf("%s koptu: %v", c.path.Name, err)
		t.cfg.OnState(Reconnecting, "")
	}
}

// rateLimitWait: Cloudflare "çok istek" dediyse bu kadar beklemeden yeniden sorma.
const rateLimitWait = 5 * time.Minute

// committed, başarısızlıkta vazgeçilmeyecek durumda mıyız?
func (t *Tunnel) committed() bool { return t.tun != nil || t.cfg.Patient }

func reasonOf(err error) Reason {
	var reg *registerError
	switch {
	case errors.Is(err, errNoNetwork):
		return NoNetwork
	case errors.Is(err, ErrRateLimited):
		return RateLimited
	case errors.As(err, &reg):
		return NoRegister
	default:
		return Blocked
	}
}

// pause, başarısız bir turdan sonra d kadar bekler; ağ değişirse beklemeyi keser.
func (t *Tunnel) pause(ctx context.Context, d time.Duration) bool {
	timer := time.NewTimer(d)
	defer timer.Stop()
	select {
	case <-ctx.Done():
		return false
	case <-timer.C:
	case <-t.netPing:
	}
	return true
}

type registerError struct{ err error }

func (e *registerError) Error() string { return "kayıt yapılamadı: " + e.err.Error() }
func (e *registerError) Unwrap() error { return e.err }

// connect, kimliği hazırlar ve yolları yarıştırır. Bu sırada internet değişirse
// yarım bırakıp errNetworkChanged döndürür: eski ağdaki denemeler boşa bekletmesin.
func (t *Tunnel) connect(parent context.Context) (*candidate, error) {
	net, err := t.waitOnline(parent)
	if err != nil {
		return nil, err
	}
	ctx, cancel := context.WithCancelCause(parent)
	defer cancel(nil)
	go func() {
		for {
			select {
			case <-ctx.Done():
				return
			case <-t.netPing:
				if t.network().gen != net.gen {
					cancel(errNetworkChanged)
					return
				}
			}
		}
	}()
	c, err := t.identifyAndRace(ctx, net.name)
	if context.Cause(ctx) == errNetworkChanged && parent.Err() == nil {
		if c != nil {
			c.link.Close()
		}
		return nil, errNetworkChanged
	}
	if err != nil {
		return nil, err
	}
	c.netGen = net.gen
	return c, nil
}

// waitOnline, internet yoksa gelmesini bekler. Bağlan'a yeni basıldıysa uzun beklemez:
// Wi-Fi o an açılmışsa bir iki saniyede hazır olur, olmuyorsa kullanıcı bilsin.
func (t *Tunnel) waitOnline(ctx context.Context) (network, error) {
	var giveUp <-chan time.Time
	if !t.committed() {
		timer := time.NewTimer(t.cfg.OnlineWait)
		defer timer.Stop()
		giveUp = timer.C
	}
	said := false
	for {
		net := t.network()
		if net.online {
			return net, nil
		}
		if !said {
			t.cfg.Logf("İnternet yok, gelmesi bekleniyor")
			said = true
		}
		select {
		case <-ctx.Done():
			return net, ctx.Err()
		case <-giveUp:
			return net, errNoNetwork
		case <-t.netPing:
		}
	}
}

func (t *Tunnel) identifyAndRace(ctx context.Context, netName string) (*candidate, error) {
	// Kimlik yarıştan önce alınır: yoksa yavaş bir kayıt sırasında bütün yollar boşuna
	// başlardı. MASQUE kimliği alınamazsa geriye WireGuard kalır.
	paths := avoidPath(preferFirst(t.cfg.Paths, t.cfg.Store.LastPath(netName)), t.avoid)
	var regErr error
	if _, err := t.cfg.Store.Masque(ctx); err != nil {
		if ctx.Err() != nil {
			return nil, ctx.Err()
		}
		regErr = &registerError{err}
		var unreachable *url.Error
		if errors.Is(err, ErrRateLimited) || errors.As(err, &unreachable) && !t.cfg.Store.HasWireGuard() {
			// WireGuard için de aynı sunucuya kaydolmak gerekir: şimdi denemek boşuna bekletir.
			return nil, regErr
		}
		paths = slices.DeleteFunc(slices.Clone(paths), func(p Path) bool { return p.NeedsMasque })
	}
	c, err := t.race(ctx, paths)
	if err != nil {
		if regErr != nil && ctx.Err() == nil {
			err = regErr
		}
		return nil, err
	}
	t.cfg.Store.SetLastPath(netName, c.path.Name)
	return c, nil
}

// race, yolları sırayla başlatır; önceki cevap vermezse sıradaki de yarışa katılır.
// Tünelden ilk cevap getiren kazanır, gerisi kapatılır.
func (t *Tunnel) race(ctx context.Context, paths []Path) (*candidate, error) {
	ctx, cancel := context.WithCancel(ctx)
	defer cancel()
	type result struct {
		c   *candidate
		err error
	}
	results := make(chan result)
	next, running := 0, 0
	start := func() {
		p := paths[next]
		next++
		running++
		go func() {
			c, err := t.try(ctx, p)
			select {
			case results <- result{c, err}:
			case <-ctx.Done():
				if c != nil {
					c.link.Close()
				}
			}
		}()
	}

	timer := time.NewTimer(0)
	defer timer.Stop()
	var errs []error
	for running > 0 || next < len(paths) {
		select {
		case <-ctx.Done():
			return nil, ctx.Err()
		case <-timer.C:
			if next < len(paths) {
				start()
				timer.Reset(t.cfg.Stagger)
			}
		case r := <-results:
			running--
			if r.err == nil {
				return r.c, nil
			}
			errs = append(errs, r.err)
			if next < len(paths) {
				timer.Reset(0)
			}
		}
	}
	return nil, joined(append(errs, errNoPath))
}

// try, tek bir yolu dener: bağlanır ve tünelin içinden cevap gelip gelmediğine bakar.
func (t *Tunnel) try(ctx context.Context, p Path) (*candidate, error) {
	ctx, cancel := context.WithTimeout(ctx, t.cfg.PathTimeout)
	defer cancel()
	begin := time.Now()
	c := newCandidate(p)
	l, addr, err := p.dial(ctx, c.deliver)
	if err == nil {
		c.link, c.addr = l, addr
		if t.tunAddr.IsValid() && addr != t.tunAddr {
			// Telefonun tüneli açıldığı adresle kalır; başka adresli yol onu taşıyamaz.
			err = fmt.Errorf("adres farklı (%v, tünel %v)", addr, t.tunAddr)
		} else {
			err = c.check(ctx, 500*time.Millisecond)
		}
		if err != nil {
			l.Close()
		}
	}
	if err != nil {
		if errors.Is(err, context.Canceled) {
			return nil, err // başka bir yol kazandı ya da kullanıcı vazgeçti
		}
		if errors.Is(err, context.DeadlineExceeded) {
			err = fmt.Errorf("%w (zaman aşımı)", err)
		}
		t.cfg.Logf("%s olmadı: %v", p.Name, err)
		return nil, fmt.Errorf("%s: %w", p.Name, err)
	}
	t.cfg.Logf("%s çalışıyor (%d ms)", p.Name, time.Since(begin).Milliseconds())
	return c, nil
}

var errTun = errors.New("telefonun tüneli kapandı")

// pump, telefonun paketlerini o an çalışan yola verir. Yol yokken gelen paket atılır;
// uygulamalar yeniden gönderir.
func (t *Tunnel) pump(tun io.Reader) {
	buf := make([]byte, headroom+2048)
	for {
		n, err := tun.Read(buf[headroom:])
		if err != nil {
			t.tunErr <- err
			return
		}
		if n < 20 || buf[headroom]>>4 != 4 {
			continue
		}
		if c := t.current.Load(); c != nil {
			c.send(buf[:headroom+n], headroom)
		}
	}
}

// toPhone, bağlantıdan gelen paketi telefona verir.
func (t *Tunnel) toPhone(pkt []byte) {
	t.tun.Write(pkt)
}

// watch, c koptuğunda ya da işe yaramaz hâle geldiğinde nedenini döndürür.
func (t *Tunnel) watch(ctx context.Context, c *candidate) error {
	const every = time.Second
	tick := time.NewTicker(every)
	defer tick.Stop()
	// Telefon uyuyunca Go'nun saati durur, duvar saati yürür. İkisi arasındaki fark
	// uyuduğumuzu gösterir: uyanınca bağlantı hâlâ yaşıyor mu diye hemen bakılır.
	last := time.Now()
	var sent uint64
	for {
		// Haber, biz başka işle uğraşırken gelmiş olabilir; sayaç kaçırmaz.
		if t.network().gen != c.netGen {
			return errNetworkChanged
		}
		suspicious := false
		select {
		case <-ctx.Done():
			return ctx.Err()
		case err := <-t.tunErr:
			return fmt.Errorf("%w: %v", errTun, err)
		case <-c.link.Done():
			return c.link.Err()
		case <-t.netPing:
		case <-t.switchPing:
			return errSwitchPath
		case <-tick.C:
			now := time.Now()
			slept := now.Round(0).Sub(last.Round(0)) - now.Sub(last)
			last = now
			if progress, _ := c.link.Acked(); progress {
				c.unproven.Store(0)
			}
			// Kanıt ancak telefon bir şey yollarken aranır: tek bir bildirim için radyo
			// ikinci kez uyandırılmasın. Verilemeden bekleyen paket de sayılır: ağ ölünce
			// sıra dolar ve yenisi hiç yollanamaz.
			using := c.sent.Load() != sent || c.waiting()
			sent = c.sent.Load()
			if c.waiting() {
				c.mark()
			}
			suspicious = c.silentFor() > t.cfg.SilentAfter || slept > 5*time.Second ||
				using && c.unprovenFor() > t.cfg.ProveAfter
		}
		if !suspicious {
			continue
		}
		received := c.received.Load()
		cctx, cancel := context.WithTimeout(ctx, t.cfg.CheckFor)
		err := c.check(cctx, 700*time.Millisecond)
		cancel()
		if err != nil {
			if ctx.Err() != nil {
				return ctx.Err()
			}
			if !errors.Is(err, errNoReply) {
				return err
			}
			// Sorumuz cevapsız kaldı ama başka paketler geliyor: gidiş yönü ölmüş de
			// olabilir, büyük bir yükleme sırayı doldurmuş da. Sunucu bizden bir şey
			// aldığını bildirdiyse bağlantı yaşıyordur; bildirmeyen türde sabırlı ol.
			if c.received.Load() != received {
				progress, known := c.link.Acked()
				if progress || !known && c.unprovenFor() < t.cfg.Patience {
					continue
				}
			}
			return errSilent
		}
	}
}
