package warp

import (
	"context"
	"crypto/tls"
	"errors"
	"net"
	"sync"
	"time"

	"github.com/quic-go/quic-go"
	"github.com/quic-go/quic-go/http3"
)

var errNoDecoy = errors.New("yem hazırlanamadı")

// quicInitial, sni adlı siteye giden gerçek bir QUIC bağlantısının ilk paketini üretir
// ama hiçbir yere göndermez. Yem olarak kullanılır (wireguard.go).
func quicInitial(sni string) ([]byte, error) {
	rec := &recorder{first: make(chan []byte, 1), closed: make(chan struct{})}
	qt := &quic.Transport{Conn: rec}
	ctx, cancel := context.WithTimeout(context.Background(), time.Second)
	defer cancel()
	finished := make(chan struct{})
	go func() {
		defer close(finished)
		conf := &tls.Config{
			ServerName: sni,
			NextProtos: []string{http3.NextProtoH3},
			// Küçük anahtar: ilk mesaj tek pakete sığsın.
			CurvePreferences: []tls.CurveID{tls.X25519},
		}
		if c, err := qt.Dial(ctx, &net.UDPAddr{IP: net.IPv4(192, 0, 2, 1), Port: 443}, conf, nil); err == nil {
			c.CloseWithError(0, "")
		}
	}()
	var pkt []byte
	select {
	case pkt = <-rec.first:
	case <-ctx.Done():
	}
	cancel()
	<-finished
	rec.Close()
	qt.Close()
	if pkt == nil {
		return nil, errNoDecoy
	}
	return pkt, nil
}

// recorder, yazılan ilk paketi saklayan, hiç paket gelmeyen sahte bir soket.
type recorder struct {
	first  chan []byte
	closed chan struct{}
	once   sync.Once
}

func (r *recorder) WriteTo(p []byte, _ net.Addr) (int, error) {
	select {
	case r.first <- append([]byte(nil), p...):
	default:
	}
	return len(p), nil
}

func (r *recorder) ReadFrom([]byte) (int, net.Addr, error) {
	<-r.closed
	return 0, nil, net.ErrClosed
}

func (r *recorder) Close() error {
	r.once.Do(func() { close(r.closed) })
	return nil
}

func (r *recorder) LocalAddr() net.Addr              { return &net.UDPAddr{IP: net.IPv4zero, Port: 1} }
func (r *recorder) SetDeadline(time.Time) error      { return nil }
func (r *recorder) SetReadDeadline(time.Time) error  { return nil }
func (r *recorder) SetWriteDeadline(time.Time) error { return nil }
