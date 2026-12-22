package warp

import (
	"context"
	"errors"
	"net"
	"net/netip"
	"sync"
	"time"
)

// link, Cloudflare'e kurulmuş tek bir bağlantı. IP paketi taşır.
type link interface {
	// Send, buf[off:] içindeki IP paketini yollar. buf[:off] en az 1 bayttır ve
	// başlık için kullanılabilir. Send döndükten sonra buf yeniden kullanılabilir.
	Send(buf []byte, off int) error
	// Acked, sunucunun son çağrıdan beri bizden yeni bir şey aldığını bildirip
	// bildirmediğini söyler. known false ise bu tür bağlantıda sunucu bunu bildirmez.
	Acked() (progress, known bool)
	// Close bağlantıyı kapatır. Birden çok kez çağrılabilir.
	Close()
	// Done, bağlantı kopunca kapanır; nedeni Err döndürür.
	Done() <-chan struct{}
	Err() error
}

// headroom, tünelden okunan paketin önünde bırakılan boşluk.
const headroom = 16

var errClosed = errors.New("bağlantı kapatıldı")

// lifecycle, bağlantıların ortak kapanma mantığı: ilk neden saklanır, kaynaklar bir
// kez bırakılır.
type lifecycle struct {
	once    sync.Once
	done    chan struct{}
	err     error
	release func()
}

func (l *lifecycle) init(release func()) {
	l.done = make(chan struct{})
	l.release = release
}

func (l *lifecycle) fail(err error) {
	l.once.Do(func() {
		l.err = err
		close(l.done)
		// Kapatırken karşı tarafa haber verilir; ağ ölüyse bu beklemesin.
		go l.release()
	})
}

func (l *lifecycle) Close()                        { l.fail(errClosed) }
func (l *lifecycle) Done() <-chan struct{}         { return l.done }
func (l *lifecycle) Acked() (progress, known bool) { return false, false }

func (l *lifecycle) Err() error {
	select {
	case <-l.done:
		return l.err
	default:
		return nil
	}
}

// lifetime, bağlantının ömrü boyunca yaşayan bir ctx kurar. dial iptal olursa o da
// iptal olur; ama keep çağrıldıktan sonra dial'ın bitmesi bağlantıyı etkilemez.
func lifetime(dial context.Context) (ctx context.Context, cancel context.CancelFunc, keep func() bool) {
	ctx, cancel = context.WithCancel(context.Background())
	stop := context.AfterFunc(dial, cancel)
	return ctx, cancel, stop
}

// listenUDP, hedefin türünde (IPv4/IPv6) boş bir UDP soketi açar.
func listenUDP(to netip.Addr) (*net.UDPConn, error) {
	network := "udp4"
	if to.Is6() {
		network = "udp6"
	}
	return net.ListenUDP(network, nil)
}

// keepAlive: mobil operatörler sessiz bağlantıyı 30-60 saniyede unutur. Bildirimler
// zamanında gelsin diye bundan sık bir işaret gönderilir.
const keepAlive = 25 * time.Second
