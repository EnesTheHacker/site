package warp

import (
	"encoding/hex"
	"fmt"
	"math/rand/v2"
	"net"
	"net/netip"
	"os"
	"sync"
	"time"

	"golang.zx2c4.com/wireguard/conn"
	"golang.zx2c4.com/wireguard/device"
	"golang.zx2c4.com/wireguard/tun"
)

// tunnelMTU, WARP'ın kullandığı en büyük paket boyu.
const tunnelMTU = 1280

// wireGuardLink, WireGuard yolu. Kütüphane tünelin iki ucunu ister: bir "ağ kartı"
// (pipeTun) ve bir UDP soketi (hiddenBind).
type wireGuardLink struct {
	lifecycle
	tun *pipeTun
}

func dialWireGuard(to netip.AddrPort, keys *WireGuardKeys, deliver func([]byte)) (link, error) {
	t := newPipeTun(deliver)
	bind := &hiddenBind{to: to.Addr(), decoys: decoys}
	copy(bind.reserved[:], keys.Reserved)
	dev := device.NewDevice(t, bind, &device.Logger{Verbosef: device.DiscardLogf, Errorf: device.DiscardLogf})
	conf := fmt.Sprintf("private_key=%s\npublic_key=%s\nendpoint=%s\npersistent_keepalive_interval=%d\nallowed_ip=0.0.0.0/0\n",
		hex.EncodeToString(keys.PrivateKey), hex.EncodeToString(keys.PeerKey), to, int(keepAlive/time.Second))
	if err := dev.IpcSet(conf); err != nil {
		dev.Close()
		return nil, err
	}
	if err := dev.Up(); err != nil {
		dev.Close()
		return nil, err
	}
	l := &wireGuardLink{tun: t}
	l.init(dev.Close)
	return l, nil
}

func (l *wireGuardLink) Send(buf []byte, off int) error { return l.tun.push(buf[off:]) }

// pipeTun, wireguard-go'nun beklediği ağ kartı arayüzünün bellekteki hâli.
type pipeTun struct {
	out     chan *[]byte
	pool    sync.Pool
	events  chan tun.Event
	closed  chan struct{}
	once    sync.Once
	deliver func([]byte)
}

func newPipeTun(deliver func([]byte)) *pipeTun {
	return &pipeTun{
		out:     make(chan *[]byte, 256),
		pool:    sync.Pool{New: func() any { b := make([]byte, 0, tunnelMTU+headroom); return &b }},
		events:  make(chan tun.Event),
		closed:  make(chan struct{}),
		deliver: deliver,
	}
}

func (t *pipeTun) push(pkt []byte) error {
	b := t.pool.Get().(*[]byte)
	*b = append((*b)[:0], pkt...)
	select {
	case t.out <- b:
		return nil
	case <-t.closed:
		return errClosed
	}
}

func (t *pipeTun) Read(bufs [][]byte, sizes []int, offset int) (int, error) {
	select {
	case b := <-t.out:
		sizes[0] = copy(bufs[0][offset:], *b)
		t.pool.Put(b)
		return 1, nil
	case <-t.closed:
		return 0, os.ErrClosed
	}
}

func (t *pipeTun) Write(bufs [][]byte, offset int) (int, error) {
	for _, b := range bufs {
		t.deliver(b[offset:])
	}
	return len(bufs), nil
}

func (t *pipeTun) Close() error {
	t.once.Do(func() {
		close(t.closed)
		close(t.events)
	})
	return nil
}

func (t *pipeTun) File() *os.File           { return nil }
func (t *pipeTun) MTU() (int, error)        { return tunnelMTU, nil }
func (t *pipeTun) Name() (string, error)    { return "tunel", nil }
func (t *pipeTun) Events() <-chan tun.Event { return t.events }
func (t *pipeTun) BatchSize() int           { return 1 }

// hiddenBind, WireGuard'ın UDP soketi. İki şey ekler:
//   - Cloudflare'in her cihaza verdiği 3 baytlık kimliği paket başlığına koyar.
//   - El sıkışmadan hemen önce yem paketler yollar. Operatörler WireGuard'ı ilk
//     paketinin değişmeyen biçiminden tanır; yemler yüzünden o paket artık ilk değildir.
//     Cloudflare anlamadığı yemleri atar.
type hiddenBind struct {
	to       netip.Addr
	reserved [3]byte
	decoys   func() [][]byte

	mu   sync.Mutex
	sock *net.UDPConn
}

type udpEndpoint netip.AddrPort

func (e udpEndpoint) ClearSrc()           {}
func (e udpEndpoint) SrcToString() string { return "" }
func (e udpEndpoint) DstToString() string { return netip.AddrPort(e).String() }
func (e udpEndpoint) DstToBytes() []byte  { b, _ := netip.AddrPort(e).MarshalBinary(); return b }
func (e udpEndpoint) DstIP() netip.Addr   { return netip.AddrPort(e).Addr() }
func (e udpEndpoint) SrcIP() netip.Addr   { return netip.Addr{} }

func (b *hiddenBind) Open(uint16) ([]conn.ReceiveFunc, uint16, error) {
	b.mu.Lock()
	defer b.mu.Unlock()
	if b.sock != nil {
		return nil, 0, conn.ErrBindAlreadyOpen
	}
	sock, err := listenUDP(b.to)
	if err != nil {
		return nil, 0, err
	}
	// Hızlı indirmede paketler sırada beklerken atılmasın; sistem azını verirse sorun değil.
	sock.SetReadBuffer(4 << 20)
	sock.SetWriteBuffer(4 << 20)
	b.sock = sock
	receive := func(packets [][]byte, sizes []int, eps []conn.Endpoint) (int, error) {
		n, from, err := sock.ReadFromUDPAddrPort(packets[0])
		if err != nil {
			return 0, err
		}
		if n >= 4 {
			clear(packets[0][1:4])
		}
		sizes[0] = n
		eps[0] = udpEndpoint(netip.AddrPortFrom(from.Addr().Unmap(), from.Port()))
		return 1, nil
	}
	return []conn.ReceiveFunc{receive}, uint16(sock.LocalAddr().(*net.UDPAddr).Port), nil
}

func (b *hiddenBind) Close() error {
	b.mu.Lock()
	defer b.mu.Unlock()
	if b.sock == nil {
		return nil
	}
	err := b.sock.Close()
	b.sock = nil
	return err
}

func (b *hiddenBind) Send(bufs [][]byte, ep conn.Endpoint) error {
	b.mu.Lock()
	sock := b.sock
	b.mu.Unlock()
	if sock == nil {
		return net.ErrClosed
	}
	e, ok := ep.(udpEndpoint)
	if !ok {
		return conn.ErrWrongEndpointType
	}
	to := netip.AddrPort(e)
	for _, buf := range bufs {
		if len(buf) == device.MessageInitiationSize && buf[0] == device.MessageInitiationType {
			for _, d := range b.decoys() {
				if _, err := sock.WriteToUDPAddrPort(d, to); err != nil {
					return err
				}
				time.Sleep(time.Duration(2+rand.IntN(6)) * time.Millisecond)
			}
		}
		if len(buf) >= 4 {
			copy(buf[1:4], b.reserved[:])
		}
		if _, err := sock.WriteToUDPAddrPort(buf, to); err != nil {
			return err
		}
	}
	return nil
}

func (b *hiddenBind) ParseEndpoint(s string) (conn.Endpoint, error) {
	ap, err := netip.ParseAddrPort(s)
	if err != nil {
		return nil, err
	}
	return udpEndpoint(ap), nil
}

func (b *hiddenBind) SetMark(uint32) error { return nil }
func (b *hiddenBind) BatchSize() int       { return 1 }

// decoys, el sıkışmadan önce gidecek yem paketleri üretir: önce gerçek bir QUIC
// başlangıç paketi (sıradan bir site açılıyormuş gibi), sonra rastgele içerikli birkaç
// küçük paket.
func decoys() [][]byte {
	var out [][]byte
	if q, err := quicInitial("www.cloudflare.com"); err == nil {
		out = append(out, q)
	}
	for range 3 + rand.IntN(4) {
		d := make([]byte, 40+rand.IntN(200))
		for i := range d {
			d[i] = byte(rand.Uint32())
		}
		d[0] |= 0x40 // WireGuard paketleri 1-4 ile başlar; yem ona benzemesin
		out = append(out, d)
	}
	return out
}
