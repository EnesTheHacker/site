package warp

import (
	"bytes"
	"context"
	"crypto/sha256"
	"errors"
	"fmt"
	"io"
	"net/http"
	"net/netip"
	"os"
	"runtime"
	"slices"
	"strings"
	"sync"
	"sync/atomic"
	"testing"
	"time"

	"github.com/EnesTheHacker/site/android/core/internal/fakecf"
)

// rig, sahte Cloudflare'e bağlanan bir tünel ve onu kullanan sahte telefon.
type rig struct {
	t      *testing.T
	phone  *fakePhone
	tunnel *Tunnel
	states chan string
	cancel context.CancelFunc
	done   chan struct{}
	opened int // OpenTun kaç kez çağrıldı

	mu  sync.Mutex
	log []string
}

func newRig(t *testing.T, s *Store, paths []Path, tweak func(*Config)) *rig {
	r := &rig{t: t, phone: newFakePhone(t), states: make(chan string, 100), done: make(chan struct{})}
	cfg := Config{
		Store: s,
		Paths: paths,
		Logf: func(format string, args ...any) {
			line := fmt.Sprintf(format, args...)
			r.mu.Lock()
			r.log = append(r.log, line)
			r.mu.Unlock()
		},
		OnState: func(st State, why Reason) {
			name := [...]string{"kapalı", "bağlanıyor", "bağlı", "yeniden", "olmadı"}[st]
			if why != "" {
				name += ":" + string(why)
			}
			r.states <- name
		},
		OpenTun: func(a netip.Addr, mtu int) (io.ReadWriteCloser, error) {
			if a != fakecf.PhoneAddr || mtu != 1280 {
				return nil, fmt.Errorf("beklenmeyen tünel ayarı: %v %d", a, mtu)
			}
			r.opened++
			return r.phone, nil
		},
		OnlineWait:  300 * time.Millisecond,
		Stagger:     300 * time.Millisecond,
		PathTimeout: 4 * time.Second,
		SilentAfter: time.Second,
		CheckFor:    1500 * time.Millisecond,
	}
	if tweak != nil {
		tweak(&cfg)
	}
	r.tunnel = NewTunnel(cfg)
	return r
}

func (r *rig) start() *rig {
	ctx, cancel := context.WithCancel(context.Background())
	r.cancel = cancel
	go func() {
		defer close(r.done)
		r.tunnel.Run(ctx)
	}()
	r.t.Cleanup(func() {
		cancel()
		select {
		case <-r.done:
		case <-time.After(5 * time.Second):
			buf := make([]byte, 1<<20)
			r.t.Errorf("tünel kapanmadı:\n%s", buf[:runtime.Stack(buf, true)])
		}
		if r.t.Failed() {
			r.t.Logf("günlük:\n%s", strings.Join(r.lines(), "\n"))
		}
	})
	return r
}

func (r *rig) lines() []string {
	r.mu.Lock()
	defer r.mu.Unlock()
	return slices.Clone(r.log)
}

func (r *rig) logged(part string) bool {
	return slices.ContainsFunc(r.lines(), func(l string) bool { return strings.Contains(l, part) })
}

// expect, sıradaki durumların tam olarak bunlar olmasını bekler.
func (r *rig) expect(states ...string) {
	r.t.Helper()
	for _, want := range states {
		select {
		case got := <-r.states:
			if got != want {
				r.t.Fatalf("durum %q, beklenen %q", got, want)
			}
		case <-time.After(20 * time.Second):
			r.t.Fatalf("%q durumu gelmedi", want)
		}
	}
}

func (r *rig) quiet(d time.Duration) {
	r.t.Helper()
	select {
	case s := <-r.states:
		r.t.Fatalf("beklenmeyen durum: %q", s)
	case <-time.After(d):
	}
}

// browse, tünelin içinden büyük bir dosya indirip yükler ve içeriği karşılaştırır.
func (r *rig) browse() {
	r.t.Helper()
	begin := time.Now()
	got, err := r.phone.get("/dosya")
	check(r.t, err)
	if !bytes.Equal(got, fakecf.File) {
		r.t.Fatalf("indirilen dosya bozuk (%d bayt)", len(got))
	}
	down := time.Since(begin)
	begin = time.Now()
	rsp, err := r.phone.client().Post("http://"+fakecf.WebAddr.String()+"/yukle", "application/octet-stream", bytes.NewReader(fakecf.File))
	check(r.t, err)
	defer rsp.Body.Close()
	sum, err := io.ReadAll(rsp.Body)
	check(r.t, err)
	if want := fmt.Sprintf("%x", sha256.Sum256(fakecf.File)); string(sum) != want {
		r.t.Fatalf("yüklenen dosya bozuk: %s", sum)
	}
	mbit := func(d time.Duration) float64 { return float64(len(fakecf.File)) * 8 / 1e6 / d.Seconds() }
	r.t.Logf("indirme %.0f Mbit/sn, yükleme %.0f Mbit/sn", mbit(down), mbit(time.Since(begin)))
}

func (r *rig) resolve() {
	r.t.Helper()
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()
	addrs, err := r.phone.net.LookupContextHost(ctx, "ornek.com")
	check(r.t, err)
	if !slices.Contains(addrs, fakecf.SiteAddr.String()) {
		r.t.Fatalf("DNS cevabı %v", addrs)
	}
}

func TestEveryPathCarriesTraffic(t *testing.T) {
	for _, name := range []string{"QUIC", "HTTPS", "WireGuard"} {
		t.Run(name, func(t *testing.T) {
			f := newFake(t)
			s := f.store(t.TempDir())
			path := map[string]Path{"QUIC": f.quicPath(s), "HTTPS": f.httpsPath(s), "WireGuard": f.wgPath(s)}[name]
			r := newRig(t, s, []Path{path}, nil).start()
			r.expect("bağlanıyor", "bağlı")
			r.resolve()
			r.browse()

			var wg sync.WaitGroup // aynı anda birçok sayfa
			for range 8 {
				wg.Go(func() {
					got, err := r.phone.get("/dosya")
					if err != nil || !bytes.Equal(got, fakecf.File) {
						t.Errorf("eşzamanlı indirme bozuk: %d bayt, %v", len(got), err)
					}
				})
			}
			wg.Wait()
			r.quiet(100 * time.Millisecond)
			if r.opened != 1 {
				t.Errorf("tünel %d kez açıldı", r.opened)
			}

			begin := time.Now()
			r.cancel()
			r.expect("kapalı")
			if d := time.Since(begin); d > time.Second {
				t.Errorf("kapanma %v sürdü", d)
			}
		})
	}
}

// blackhole, hiç cevap gelmeyen bir yol (operatör paketleri yutuyor).
func blackhole(name string) Path {
	return Path{Name: name, dial: func(ctx context.Context, _ func([]byte)) (link, netip.Addr, error) {
		<-ctx.Done()
		return nil, netip.Addr{}, ctx.Err()
	}}
}

// refused, hemen reddedilen bir yol.
func refused(name string) Path {
	return Path{Name: name, dial: func(context.Context, func([]byte)) (link, netip.Addr, error) {
		return nil, netip.Addr{}, errors.New("connection reset by peer")
	}}
}

// connectsButDead, el sıkışması tamamlanan ama paket taşımayan bir yol.
func connectsButDead(name string) Path {
	return Path{Name: name, dial: func(context.Context, func([]byte)) (link, netip.Addr, error) {
		l := &deadLink{}
		l.init(func() {})
		return l, fakecf.PhoneAddr, nil
	}}
}

// deadLink, göndermesi hiç dönmeyen bir bağlantı: ağ ölünce gönderme kuyruğu dolar.
type deadLink struct{ lifecycle }

func (l *deadLink) Send([]byte, int) error { <-l.Done(); return l.Err() }

func TestFallsBackWhenBlocked(t *testing.T) {
	for _, tc := range []struct {
		name   string
		blocks []Path
		within time.Duration
	}{
		{"yutuluyor", []Path{blackhole("A"), blackhole("B")}, 2 * time.Second},
		{"kesiliyor", []Path{refused("A"), refused("B")}, 700 * time.Millisecond},
		{"bağlanıyor ama ölü", []Path{connectsButDead("A")}, 1500 * time.Millisecond},
	} {
		t.Run(tc.name, func(t *testing.T) {
			f := newFake(t)
			s := f.store(t.TempDir())
			_, err := s.Masque(t.Context())
			check(t, err)
			begin := time.Now()
			r := newRig(t, s, append(tc.blocks, f.httpsPath(s)), nil).start()
			r.expect("bağlanıyor", "bağlı")
			if d := time.Since(begin); d > tc.within {
				t.Errorf("yedek yola geçmek %v sürdü", d)
			}
			r.resolve()
		})
	}
}

func TestRemembersWorkingPath(t *testing.T) {
	f := newFake(t)
	dir := t.TempDir()
	s := f.store(dir)
	paths := []Path{blackhole("QUIC"), f.httpsPath(s)}
	r := newRig(t, s, paths, nil)
	r.tunnel.SetNetwork(true, "mobil")
	r.start()
	r.expect("bağlanıyor", "bağlı")
	r.cancel()
	r.expect("kapalı")

	// Uygulama yeniden açıldı: kimlik ve çalışan yol dosyadan gelir.
	s = f.store(dir)
	begin := time.Now()
	r = newRig(t, s, []Path{blackhole("QUIC"), f.httpsPath(s)}, func(c *Config) { c.Stagger = 5 * time.Second })
	r.tunnel.SetNetwork(true, "mobil")
	r.start()
	r.expect("bağlanıyor", "bağlı")
	if d := time.Since(begin); d > 2*time.Second {
		t.Errorf("çalışan yol önce denenmedi: %v", d)
	}
	if st := f.Stats(); st.Registrations != 1 || st.Enrolls != 1 {
		t.Errorf("%d kayıt, %d geçiş yapıldı; ikisi de 1 olmalı", st.Registrations, st.Enrolls)
	}
}

func TestDownloadSurvivesReconnect(t *testing.T) {
	f := newFake(t)
	s := f.store(t.TempDir())
	r := newRig(t, s, []Path{f.quicPath(s), f.httpsPath(s)}, nil).start()
	r.expect("bağlanıyor", "bağlı")

	type result struct {
		body []byte
		err  error
	}
	got := make(chan result, 1)
	go func() {
		b, err := r.phone.get("/yavas")
		got <- result{b, err}
	}()
	time.Sleep(600 * time.Millisecond)
	f.KillAll()
	r.expect("yeniden", "bağlı")
	if g := <-got; g.err != nil || !bytes.Equal(g.body, fakecf.File[:30_000]) {
		t.Fatalf("süren indirme bozuldu: %d bayt, %v", len(g.body), g.err)
	}
	if r.opened != 1 {
		t.Errorf("tünel %d kez açıldı; kopunca açık kalmalı", r.opened)
	}
	r.browse()
}

func TestSilentLinkIsReplaced(t *testing.T) {
	f := newFake(t)
	s := f.store(t.TempDir())
	r := newRig(t, s, []Path{f.quicPath(s), f.wgPath(s)}, nil).start()
	r.expect("bağlanıyor", "bağlı")
	r.resolve()

	f.Mute(true) // bağlantı açık görünüyor ama paketler yok oluyor
	begin := time.Now()
	go r.phone.get("/dosya")
	r.expect("yeniden", "bağlı")
	if d := time.Since(begin); d > 6*time.Second {
		t.Errorf("ölü bağlantı %v sonra anlaşıldı", d)
	}
	if !r.logged("bağlantı cevap vermiyor") {
		t.Error("neden günlüğe yazılmadı")
	}
	r.browse() // artık WireGuard üstünden
}

// udpPaths, operatörün üstünden geçen UDP yolları.
func (f *fake) udpPaths(t *testing.T, s *Store) map[string]func() (*operator, Path) {
	return map[string]func() (*operator, Path){
		"QUIC": func() (*operator, Path) {
			o := newOperator(t, f.H3)
			return o, masquePath(s, "QUIC", func(ctx context.Context, k *MasqueKeys, deliver func([]byte)) (link, error) {
				return dialMasqueH3(ctx, o.addr(), masqueSNI, k, deliver)
			})
		},
		"WireGuard": func() (*operator, Path) {
			o := newOperator(t, f.WG)
			return o, wireGuardPath(s, "WireGuard", func(*WireGuardKeys) netip.AddrPort { return o.addr() })
		},
	}
}

// broadcast, stop çağrılana kadar internetten telefona saniyede on paket yollar.
func (f *fake) broadcast() (stop func()) {
	ctx, stop := context.WithCancel(f.t.Context())
	go func() {
		for ctx.Err() == nil {
			f.stray()
			time.Sleep(100 * time.Millisecond)
		}
	}()
	return stop
}

// stray, telefona kendiliğinden tek bir paket yollar.
func (f *fake) stray() {
	from := netip.AddrPortFrom(fakecf.WebAddr.Addr(), 9000)
	to := netip.AddrPortFrom(fakecf.PhoneAddr, 9000)
	f.ToPhone(udpPacket(from, to, []byte("canlı yayın")))
}

// Operatör yalnızca telefondan gideni kesiyor; internetten gelen paketler ulaşmayı
// sürdürüyor. Bağlantı sağlam görünür ama hiçbir site açılmaz.
func TestOneWayDeathIsNoticed(t *testing.T) {
	for name, within := range map[string]time.Duration{"QUIC": 6 * time.Second, "WireGuard": 9 * time.Second} {
		t.Run(name, func(t *testing.T) {
			f := newFake(t)
			s := f.store(t.TempDir())
			op, path := f.udpPaths(t, s)[name]()
			r := newRig(t, s, []Path{path, f.httpsPath(s)}, func(c *Config) {
				c.ProveAfter, c.Patience = time.Second, 5*time.Second
			}).start()
			r.expect("bağlanıyor", "bağlı")
			r.resolve()

			stop := f.broadcast()
			defer stop()
			r.quiet(3 * time.Second) // iki yön de sağlamken bağlantıya dokunulmaz

			op.cut.Store(true)
			begin := time.Now()
			go r.phone.get("/dosya")
			r.expect("yeniden", "bağlı")
			if d := time.Since(begin); d > within {
				t.Errorf("tek yönü ölü bağlantı %v sonra anlaşıldı", d)
			} else {
				t.Logf("%v sonra anlaşıldı", d)
			}
			stop()
			r.browse()
		})
	}
}

// Aynı şey tam büyük bir yükleme sürerken olursa sıra dolar: motor elindeki paketi
// veremeden bekler, yenisini hiç yollayamaz. Kopma yine de anlaşılmalı.
func TestDeathDuringUpload(t *testing.T) {
	for _, name := range []string{"QUIC", "WireGuard"} {
		t.Run(name, func(t *testing.T) {
			f := newFake(t)
			s := f.store(t.TempDir())
			op, path := f.udpPaths(t, s)[name]()
			r := newRig(t, s, []Path{path, f.httpsPath(s)}, func(c *Config) {
				c.ProveAfter, c.Patience = time.Second, 5*time.Second
			}).start()
			r.expect("bağlanıyor", "bağlı")
			defer f.broadcast()()

			op.rate.Store(1_000_000)
			go r.phone.client().Post("http://"+fakecf.WebAddr.String()+"/yukle", "application/octet-stream", bytes.NewReader(fakecf.File))
			r.quiet(2 * time.Second)
			op.cut.Store(true)
			begin := time.Now()
			r.expect("yeniden", "bağlı")
			// Yavaş hattın sırasındaki paketler kesildikten sonra da birkaç saniye akar.
			if d := time.Since(begin); d > 12*time.Second {
				t.Errorf("%v sonra anlaşıldı", d)
			}
			r.browse()
		})
	}
}

// Gönderme takılıp kaldıktan sonra karşıdan son bir paket daha geliyor, sonra sessizlik.
func TestStuckSendIsNoticed(t *testing.T) {
	for name, path := range map[string]func(*fake, *Store) Path{"QUIC": (*fake).quicPath, "HTTPS": (*fake).httpsPath} {
		t.Run(name, func(t *testing.T) {
			f := newFake(t)
			s := f.store(t.TempDir())
			stuck, gated := gatedPath(path(f, s))
			r := newRig(t, s, []Path{gated, f.wgPath(s)}, nil).start()
			r.expect("bağlanıyor", "bağlı")
			r.resolve()

			stuck.Store(true)
			begin := time.Now()
			go r.phone.get("/dosya")
			time.Sleep(300 * time.Millisecond)
			f.stray()
			r.expect("yeniden", "bağlı")
			if d := time.Since(begin); d > 6*time.Second {
				t.Errorf("takılan gönderme %v sonra anlaşıldı", d)
			}
			r.browse()
		})
	}
}

// Yavaş hatta büyük bir yükleme sırayı doldurur, bizim sorumuz da o sırada bekler.
// Bağlantı yavaştır ama yaşıyordur: koparılırsa yükleme hiç bitmez.
func TestSlowUploadIsNotDeath(t *testing.T) {
	for _, name := range []string{"QUIC", "WireGuard"} {
		t.Run(name, func(t *testing.T) {
			f := newFake(t)
			s := f.store(t.TempDir())
			op, path := f.udpPaths(t, s)[name]()
			r := newRig(t, s, []Path{path}, func(c *Config) {
				c.ProveAfter, c.CheckFor, c.Patience = 300*time.Millisecond, 200*time.Millisecond, 10*time.Second
			}).start()
			r.expect("bağlanıyor", "bağlı")
			op.rate.Store(400_000)
			body := fakecf.File[:3<<20]
			rsp, err := r.phone.client().Post("http://"+fakecf.WebAddr.String()+"/yukle", "application/octet-stream", bytes.NewReader(body))
			check(t, err)
			defer rsp.Body.Close()
			sum, err := io.ReadAll(rsp.Body)
			check(t, err)
			if want := fmt.Sprintf("%x", sha256.Sum256(body)); string(sum) != want {
				t.Fatalf("yüklenen dosya bozuk: %s", sum)
			}
			r.quiet(100 * time.Millisecond)
		})
	}
}

func TestIdleLinkIsLeftAlone(t *testing.T) {
	f := newFake(t)
	s := f.store(t.TempDir())
	r := newRig(t, s, []Path{f.quicPath(s)}, func(c *Config) { c.SilentAfter = 200 * time.Millisecond }).start()
	r.expect("bağlanıyor", "bağlı")
	r.quiet(4 * time.Second)
}

func TestNetworkChange(t *testing.T) {
	f := newFake(t)
	s := f.store(t.TempDir())
	r := newRig(t, s, []Path{f.quicPath(s)}, nil)
	r.tunnel.SetNetwork(true, "wifi")
	r.start()
	r.expect("bağlanıyor", "bağlı")

	r.tunnel.SetNetwork(true, "mobil")
	r.expect("yeniden", "bağlı")
	r.resolve()

	r.tunnel.SetNetwork(false, "")
	r.expect("yeniden")
	r.quiet(1500 * time.Millisecond) // internet yokken boşuna denenmez
	r.tunnel.SetNetwork(true, "wifi")
	r.expect("bağlı")
	r.browse()

	// Art arda gelen haberlerden sonuncusu geçerlidir.
	for range 5 {
		r.tunnel.SetNetwork(true, "mobil")
		r.tunnel.SetNetwork(true, "wifi")
		time.Sleep(20 * time.Millisecond)
	}
	r.expect("yeniden", "bağlı")
	for len(r.states) > 0 { // arada birden çok kez bağlanmış olabilir
		<-r.states
	}
	r.browse()
}

func TestNetworkChangesWhileConnecting(t *testing.T) {
	f := newFake(t)
	s := f.store(t.TempDir())
	_, err := s.Masque(t.Context())
	check(t, err)
	blocked := blackhole("QUIC")
	quic := f.quicPath(s)
	r := newRig(t, s, nil, func(c *Config) {
		tries := 0
		c.Paths = []Path{{Name: "QUIC", NeedsMasque: true, dial: func(ctx context.Context, d func([]byte)) (link, netip.Addr, error) {
			if tries++; tries == 1 {
				return blocked.dial(ctx, d)
			}
			return quic.dial(ctx, d)
		}}}
	})
	r.tunnel.SetNetwork(true, "wifi")
	begin := time.Now()
	r.start()
	r.expect("bağlanıyor")
	time.Sleep(300 * time.Millisecond)
	r.tunnel.SetNetwork(true, "mobil")
	r.expect("bağlı")
	if d := time.Since(begin); d > 2*time.Second {
		t.Errorf("eski ağdaki deneme bekletti: %v", d)
	}
}

func TestSwitchPath(t *testing.T) {
	f := newFake(t)
	s := f.store(t.TempDir())
	r := newRig(t, s, []Path{f.quicPath(s), f.httpsPath(s)}, nil)
	r.tunnel.SwitchPath() // bağlı değilken bir şey yapmaz
	r.start()
	r.expect("bağlanıyor", "bağlı")
	r.tunnel.SwitchPath()
	r.expect("yeniden", "bağlı")
	if !r.logged("Bağlandı: HTTPS") {
		t.Error("aynı yola geri dönüldü")
	}
	r.resolve()
	r.quiet(300 * time.Millisecond)
}

func TestCloudflareForgetsUs(t *testing.T) {
	f := newFake(t)
	dir := t.TempDir()
	s := f.store(dir)
	_, err := s.Masque(t.Context())
	check(t, err)
	f.Forget()

	s = f.store(dir) // uygulama yeniden açıldı, kimlik artık geçersiz
	r := newRig(t, s, []Path{f.quicPath(s)}, nil).start()
	r.expect("bağlanıyor", "bağlı")
	r.resolve()
	if n := f.Stats().Registrations; n != 2 {
		t.Errorf("%d kayıt yapıldı, 2 olmalı", n)
	}

	// Yeni kimlik de reddedilirse kayıt tekrarlanıp durmaz.
	f.Forget()
	f.KillAll()
	r.expect("yeniden")
	r.quiet(3 * time.Second)
	if n := f.Stats().Registrations; n != 2 {
		t.Errorf("%d kayıt yapıldı; art arda yeniden kaydolunmamalı", n)
	}
}

func TestFailuresExplainThemselves(t *testing.T) {
	for _, tc := range []struct {
		name  string
		setup func(*fake, *rig)
		paths func(*fake, *Store) []Path
		want  string
	}{
		{
			name:  "internet yok",
			setup: func(_ *fake, r *rig) { r.tunnel.SetNetwork(false, "") },
			want:  "olmadı:no_network",
		},
		{
			name: "kayıt sınırı",
			setup: func(f *fake, _ *rig) {
				asked := 0
				f.OnAPI(func(w http.ResponseWriter, _ *http.Request) bool {
					if asked++; asked > 1 {
						t.Error("sınır doluyken yeniden soruldu")
					}
					w.WriteHeader(http.StatusTooManyRequests)
					return true
				})
			},
			want: "olmadı:rate_limited",
		},
		{
			name:  "kayıt sunucusu kapalı",
			setup: func(f *fake, _ *rig) { f.Close() },
			want:  "olmadı:register",
		},
		{
			name:  "her yol engelli",
			paths: func(*fake, *Store) []Path { return []Path{blackhole("QUIC"), refused("HTTPS")} },
			want:  "olmadı:blocked",
		},
	} {
		t.Run(tc.name, func(t *testing.T) {
			f := newFake(t)
			s := f.store(t.TempDir())
			paths := []Path{f.quicPath(s), f.httpsPath(s), f.wgPath(s)}
			if tc.paths != nil {
				paths = tc.paths(f, s)
			}
			r := newRig(t, s, paths, func(c *Config) { c.PathTimeout = time.Second })
			if tc.setup != nil {
				tc.setup(f, r)
			}
			r.start()
			r.expect("bağlanıyor", tc.want)
			<-r.done
			if r.opened != 0 {
				t.Error("bağlanamadan tünel açıldı; kullanıcının interneti kesilirdi")
			}
		})
	}
}

// Telefon bir an meşgul olsa da bekleyen paketler atılmamalı: atılınca indirme hızı
// çöküyor. Kütüphanenin kendi sınırı 32 paket; scripts/patch-quic.sh büyütür.
func TestBusyPhoneLosesNothing(t *testing.T) {
	if _, err := os.Stat("../../go.work"); err != nil {
		t.Skip("önce scripts/patch-quic.sh çalıştırılmalı")
	}
	f := newFake(t)
	busy := make(chan struct{})
	var got atomic.Int32
	l, addr, err := f.quicPath(f.store(t.TempDir())).dial(t.Context(), func([]byte) {
		<-busy
		got.Add(1)
	})
	check(t, err)
	defer l.Close()
	const n = 900
	for i := range n {
		q, err := dnsQuestion(uint16(i), "cloudflare.com")
		check(t, err)
		pkt := udpPacket(netip.AddrPortFrom(addr, 61000), probeServers[0], q)
		check(t, l.Send(append(make([]byte, headroom), pkt...), headroom))
	}
	time.Sleep(500 * time.Millisecond)
	close(busy)
	for end := time.Now().Add(3 * time.Second); got.Load() < n; time.Sleep(10 * time.Millisecond) {
		if time.Now().After(end) {
			t.Fatalf("%d cevaptan yalnız %d tanesi geldi", n, got.Load())
		}
	}
}

// Uçak kipinden yeni çıkılmış: internet bir an sonra geliyorsa hata gösterilmez.
func TestInternetArrivesJustAfterConnect(t *testing.T) {
	f := newFake(t)
	s := f.store(t.TempDir())
	r := newRig(t, s, []Path{f.quicPath(s)}, func(c *Config) { c.OnlineWait = 3 * time.Second })
	r.tunnel.SetNetwork(false, "")
	r.start()
	r.expect("bağlanıyor")
	r.quiet(500 * time.Millisecond)
	r.tunnel.SetNetwork(true, "wifi")
	r.expect("bağlı")
	r.resolve()
}

// Telefon açılırken internet daha gelmemiş olabilir: sabırlı kip bekler.
func TestPatientWaitsForNetwork(t *testing.T) {
	f := newFake(t)
	s := f.store(t.TempDir())
	var fixed atomic.Bool
	good := f.quicPath(s)
	r := newRig(t, s, []Path{{Name: "QUIC", NeedsMasque: true, dial: func(ctx context.Context, d func([]byte)) (link, netip.Addr, error) {
		if !fixed.Load() {
			return nil, netip.Addr{}, errors.New("connection reset by peer")
		}
		return good.dial(ctx, d)
	}}}, func(c *Config) { c.Patient, c.MaxBackoff = true, 300*time.Millisecond })
	r.tunnel.SetNetwork(false, "")
	r.start()
	r.expect("bağlanıyor")
	r.quiet(500 * time.Millisecond)
	r.tunnel.SetNetwork(true, "wifi")
	r.quiet(1500 * time.Millisecond) // birkaç tur başarısız olur, yine de vazgeçmez
	fixed.Store(true)
	r.expect("bağlı")
}

// MASQUE kaydı bozuksa bile WireGuard yolu denenir.
func TestWireGuardWhenMasqueEnrollFails(t *testing.T) {
	f := newFake(t)
	f.OnAPI(func(w http.ResponseWriter, r *http.Request) bool {
		if r.Method == http.MethodPatch {
			http.Error(w, `{"errors":[{"code":1001,"message":"kapalı"}]}`, http.StatusBadRequest)
			return true
		}
		return false
	})
	s := f.store(t.TempDir())
	r := newRig(t, s, []Path{f.quicPath(s), f.httpsPath(s), f.wgPath(s)}, nil).start()
	r.expect("bağlanıyor", "bağlı")
	r.resolve()
}

func TestImpostorIsRejected(t *testing.T) {
	f := newFake(t)
	other := newFake(t) // aynı işi yapan ama anahtarı farklı bir sunucu
	s := f.store(t.TempDir())
	k, err := s.Masque(t.Context())
	check(t, err)
	ctx, cancel := context.WithTimeout(t.Context(), 5*time.Second)
	defer cancel()
	for name, dial := range map[string]func() (link, error){
		"QUIC":  func() (link, error) { return dialMasqueH3(ctx, other.H3, masqueSNI, k, func([]byte) {}) },
		"HTTPS": func() (link, error) { return dialMasqueH2(ctx, other.H2, masqueSNI, k, func([]byte) {}) },
	} {
		if l, err := dial(); err == nil {
			l.Close()
			t.Errorf("%s: sahte sunucuya bağlandı", name)
		} else if !strings.Contains(err.Error(), "araya giren") {
			t.Errorf("%s: %v", name, err)
		}
	}
}

func TestTunRefused(t *testing.T) {
	f := newFake(t)
	s := f.store(t.TempDir())
	r := newRig(t, s, []Path{f.quicPath(s)}, func(c *Config) {
		c.OpenTun = func(netip.Addr, int) (io.ReadWriteCloser, error) { return nil, errors.New("izin yok") }
	}).start()
	r.expect("bağlanıyor", "olmadı:tun")
}

func TestTunClosedByAndroid(t *testing.T) {
	f := newFake(t)
	s := f.store(t.TempDir())
	r := newRig(t, s, []Path{f.quicPath(s)}, nil).start()
	r.expect("bağlanıyor", "bağlı")
	r.phone.Close() // başka bir VPN uygulaması tüneli devraldı
	r.expect("olmadı:tun")
}

func TestStopAnytime(t *testing.T) {
	f := newFake(t)
	s := f.store(t.TempDir())
	_, err := s.Masque(t.Context())
	check(t, err)
	for _, tc := range []struct {
		name  string
		paths []Path
		after time.Duration
	}{
		{"hemen", []Path{f.quicPath(s)}, 0},
		{"bağlanırken", []Path{blackhole("A"), connectsButDead("B")}, 700 * time.Millisecond},
		{"tam bağlanınca", []Path{f.quicPath(s)}, 15 * time.Millisecond},
		{"bekleme sırasında", []Path{refused("A")}, 100 * time.Millisecond},
	} {
		t.Run(tc.name, func(t *testing.T) {
			r := newRig(t, s, tc.paths, nil).start()
			time.Sleep(tc.after)
			begin := time.Now()
			r.cancel()
			select {
			case <-r.done:
			case <-time.After(5 * time.Second):
				t.Fatal("durmadı")
			}
			if d := time.Since(begin); d > 500*time.Millisecond {
				t.Errorf("durması %v sürdü", d)
			}
			var last string
			for len(r.states) > 0 {
				last = <-r.states
			}
			if last != "kapalı" {
				t.Errorf("son durum %q", last)
			}
		})
	}
}

// Gönderme kuyruğu tıkalıyken de ölü bağlantı anlaşılmalı ve Kes hemen çalışmalı.
func TestStopWhileSendIsStuck(t *testing.T) {
	f := newFake(t)
	s := f.store(t.TempDir())
	stuck, path := gatedPath(f.quicPath(s))
	r := newRig(t, s, []Path{path}, nil).start()
	r.expect("bağlanıyor", "bağlı")
	stuck.Store(true)
	go r.phone.get("/dosya")
	time.Sleep(1200 * time.Millisecond) // denetim başlamış olsun
	begin := time.Now()
	r.cancel()
	select {
	case <-r.done:
	case <-time.After(5 * time.Second):
		t.Fatal("durmadı")
	}
	if d := time.Since(begin); d > 500*time.Millisecond {
		t.Errorf("durması %v sürdü", d)
	}
}

// gatedLink, istenince göndermesi bağlantı kapanana kadar bekleyen bir bağlantı.
type gatedLink struct {
	link
	stuck *atomic.Bool
}

func gatedPath(p Path) (stuck *atomic.Bool, gated Path) {
	stuck, gated = new(atomic.Bool), p
	gated.dial = func(ctx context.Context, d func([]byte)) (link, netip.Addr, error) {
		l, a, err := p.dial(ctx, d)
		if err != nil {
			return nil, a, err
		}
		return &gatedLink{l, stuck}, a, nil
	}
	return stuck, gated
}

func (g *gatedLink) Send(b []byte, off int) error {
	if g.stuck.Load() {
		<-g.Done()
		return g.Err()
	}
	return g.link.Send(b, off)
}

// Yüzlerce kopmadan sonra arkada iş parçacığı birikmemeli: pil ve bellek yer.
func TestNoLeaks(t *testing.T) {
	f := newFake(t)
	s := f.store(t.TempDir())
	run := func(p Path, n int) {
		r := newRig(t, s, []Path{p}, nil).start()
		r.expect("bağlanıyor", "bağlı")
		for range n {
			r.tunnel.SetNetwork(true, "wifi")
			r.expect("yeniden", "bağlı")
		}
		r.cancel()
		r.expect("kapalı")
		r.phone.Close()
	}
	settle := func() int {
		n := runtime.NumGoroutine()
		for range 60 { // kapanan bağlantıların son işleri bitsin
			time.Sleep(100 * time.Millisecond)
			n = min(n, runtime.NumGoroutine())
		}
		return n
	}
	for _, p := range []Path{f.quicPath(s), f.httpsPath(s), f.wgPath(s)} {
		run(p, 1)
	}
	before := settle()
	for _, p := range []Path{f.quicPath(s), f.httpsPath(s), f.wgPath(s)} {
		run(p, 15)
	}
	if after := settle(); after > before+5 {
		buf := make([]byte, 4<<20)
		t.Fatalf("iş parçacığı %d → %d\n%s", before, after, buf[:runtime.Stack(buf, true)])
	}
}

func TestWireGuardIsDisguised(t *testing.T) {
	f := newFake(t)
	s := f.store(t.TempDir())
	r := newRig(t, s, []Path{f.wgPath(s)}, nil).start()
	r.expect("bağlanıyor", "bağlı")
	var kinds []string
	for len(f.WGPackets) > 0 {
		p := <-f.WGPackets
		switch {
		case len(p) >= 1200 && p[0]&0xc0 == 0xc0:
			kinds = append(kinds, "quic")
		case len(p) == 148 && p[0] == 1:
			kinds = append(kinds, "el sıkışma")
		case p[0] >= 0x40:
			kinds = append(kinds, "yem")
		default:
			kinds = append(kinds, "veri")
		}
	}
	at := slices.Index(kinds, "el sıkışma")
	if at < 4 || kinds[0] != "quic" {
		t.Errorf("el sıkışmadan önce yeterli yem yok: %v", kinds)
	}
}

func TestServerNameNeverInOnePacket(t *testing.T) {
	f := newFake(t)
	s := f.store(t.TempDir())
	r := newRig(t, s, []Path{f.httpsPath(s)}, nil).start()
	r.expect("bağlanıyor", "bağlı")
	if names := f.Stats().ServerNames; !slices.Equal(names, []string{masqueSNI}) {
		t.Errorf("sunucu site adını yanlış aldı: %q", names)
	}
}
