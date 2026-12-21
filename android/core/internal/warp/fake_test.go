package warp

import (
	"context"
	"io"
	"log"
	"net"
	"net/http"
	"net/netip"
	"os"
	"sync"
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
