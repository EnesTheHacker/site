package warp

import (
	"context"
	"io"
	"log"
	"net"
	"net/http"
	"net/netip"
	"os"
	"slices"
	"sync"
	"sync/atomic"
	"testing"
	"time"

	"golang.zx2c4.com/wireguard/tun"
	"golang.zx2c4.com/wireguard/tun/netstack"

	"github.com/EnesTheHacker/site/android/core/internal/fakecf"
)

func TestMain(m *testing.M) {
	log.SetOutput(io.Discard) // connect-ip-go'nun paket iletileri
	os.Setenv("QUIC_GO_DISABLE_RECEIVE_BUFFER_WARNING", "true")
	os.Exit(m.Run())
}

func check(t *testing.T, err error) {
	t.Helper()
	if err != nil {
		t.Fatal(err)
	}
}

// apiName hiçbir zaman çözülmez (RFC 6761): normal yol engelliymiş gibi olur.
const apiName = "kayit.tunel.invalid"

// fake, bir testin kullandığı sahte Cloudflare.
type fake struct {
	*fakecf.Server
	t *testing.T
}

func newFake(t *testing.T) *fake {
	t.Helper()
	s, err := fakecf.Start(fakecf.Config{APINames: []string{apiName}})
	check(t, err)
	t.Cleanup(s.Close)
	return &fake{s, t}
}

// store, sahte kayıt sunucusuna bağlı bir kimlik deposu.
func (f *fake) store(dir string) *Store {
	return NewStore(dir, newAPI("https://"+f.APIAddr.String(), &apiDialer{
		resolver: &dohResolver{},
		roots:    f.Roots,
		patience: 50 * time.Millisecond,
		logf:     f.t.Logf,
	}), f.t.Logf)
}

// Sahte sunuculara giden yollar.
func (f *fake) quicPath(s *Store) Path {
	return masquePath(s, "QUIC", func(ctx context.Context, k *MasqueKeys, deliver func([]byte)) (link, error) {
		return dialMasqueH3(ctx, f.H3, masqueSNI, k, deliver)
	})
}

func (f *fake) httpsPath(s *Store) Path {
	return masquePath(s, "HTTPS", func(ctx context.Context, k *MasqueKeys, deliver func([]byte)) (link, error) {
		return dialMasqueH2(ctx, f.H2, masqueSNI, k, deliver)
	})
}

func (f *fake) wgPath(s *Store) Path {
	return wireGuardPath(s, "WireGuard", func(*WireGuardKeys) netip.AddrPort { return f.WG })
}

// operator, telefonla sunucu arasındaki UDP yolu: giden paketleri kesebilir ya da
// yavaş bir hat gibi sıraya sokabilir. Gelen paketlere dokunmaz.
type operator struct {
	sock *net.UDPConn
	to   netip.AddrPort
	cut  atomic.Bool
	rate atomic.Int64 // giden yönün hızı, bayt/sn; 0: sınırsız
}

func newOperator(t *testing.T, to netip.AddrPort) *operator {
	listen := func() *net.UDPConn {
		c, err := net.ListenUDP("udp4", &net.UDPAddr{IP: net.IPv4(127, 0, 0, 1)})
		check(t, err)
		c.SetReadBuffer(4 << 20)
		c.SetWriteBuffer(4 << 20)
		t.Cleanup(func() { c.Close() })
		return c
	}
	o := &operator{sock: listen(), to: to}
	type packet struct {
		data []byte
		via  *net.UDPConn
	}
	line := make(chan packet, 1<<14) // hattın sırası
	go func() {
		for p := range line {
			if r := o.rate.Load(); r > 0 {
				time.Sleep(time.Duration(len(p.data)) * time.Second / time.Duration(r))
			}
			p.via.WriteToUDPAddrPort(p.data, to)
		}
	}()
	go func() {
		defer close(line)
		peers := map[netip.AddrPort]*net.UDPConn{}
		buf := make([]byte, 2048)
		for {
			n, from, err := o.sock.ReadFromUDPAddrPort(buf)
			if err != nil {
				return
			}
			up := peers[from]
			if up == nil {
				up = listen()
				peers[from] = up
				go func() {
					b := make([]byte, 2048)
					for {
						n, _, err := up.ReadFromUDPAddrPort(b)
						if err != nil {
							return
						}
						o.sock.WriteToUDPAddrPort(b[:n], from)
					}
				}()
			}
			if o.cut.Load() {
				continue
			}
			select {
			case line <- packet{slices.Clone(buf[:n]), up}:
			default:
			}
		}
	}()
	return o
}

func (o *operator) addr() netip.AddrPort { return o.sock.LocalAddr().(*net.UDPAddr).AddrPort() }

// fakePhone, telefonun tünel ucu: içinde gerçek bir TCP/IP yığını var.
type fakePhone struct {
	dev  tun.Device
	net  *netstack.Net
	once sync.Once
}

func newFakePhone(t *testing.T) *fakePhone {
	dev, n, err := netstack.CreateNetTUN([]netip.Addr{fakecf.PhoneAddr}, []netip.Addr{probeServers[0].Addr()}, tunnelMTU)
	check(t, err)
	p := &fakePhone{dev: dev, net: n}
	t.Cleanup(func() { p.Close() })
	return p
}

func (p *fakePhone) Read(b []byte) (int, error) {
	sizes := []int{0}
	if _, err := p.dev.Read([][]byte{b}, sizes, 0); err != nil {
		return 0, err
	}
	return sizes[0], nil
}

func (p *fakePhone) Write(b []byte) (int, error) { return p.dev.Write([][]byte{b}, 0) }

func (p *fakePhone) Close() error {
	p.once.Do(func() { p.dev.Close() })
	return nil
}

func (p *fakePhone) client() *http.Client {
	return &http.Client{
		Timeout: 40 * time.Second,
		Transport: &http.Transport{
			DisableKeepAlives: true,
			DialContext: func(ctx context.Context, _, addr string) (net.Conn, error) {
				return p.net.DialContextTCPAddrPort(ctx, netip.MustParseAddrPort(addr))
			},
		},
	}
}

func (p *fakePhone) get(path string) ([]byte, error) {
	rsp, err := p.client().Get("http://" + fakecf.WebAddr.String() + path)
	if err != nil {
		return nil, err
	}
	defer rsp.Body.Close()
	return io.ReadAll(rsp.Body)
}
