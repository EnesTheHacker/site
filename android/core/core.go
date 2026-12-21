// Package core, Android uygulamasının motora açılan kapısı. gomobile bu paketi Java
// sınıflarına çevirir; asıl iş internal/warp içindedir.
package core

import (
	"context"
	"errors"
	"fmt"
	"io"
	"log"
	"net/netip"
	"os"
	"runtime/debug"
	"sync"
	"time"

	"golang.org/x/sys/unix"

	"github.com/EnesTheHacker/site/android/core/internal/warp"
)

// Listener.OnState'e gelen durumlar.
const (
	StateIdle         = int32(warp.Idle)
	StateConnecting   = int32(warp.Connecting)
	StateConnected    = int32(warp.Connected)
	StateReconnecting = int32(warp.Reconnecting)
	StateFailed       = int32(warp.Failed)
)

// StateFailed ile gelen nedenler.
const (
	ReasonNoNetwork   = string(warp.NoNetwork)
	ReasonRateLimited = string(warp.RateLimited)
	ReasonNoRegister  = string(warp.NoRegister)
	ReasonBlocked     = string(warp.Blocked)
	ReasonNoTun       = string(warp.NoTun)
)

// Listener'ı uygulama yazar. Motorun iş parçacıklarından çağrılır.
type Listener interface {
	OnState(state int32, reason string)
	OnLog(line string)
	// OpenTun, tüneli açıp dosya numarasını (fd) verir. Numara artık motorundur.
	OpenTun(address string, mtu int32) (int32, error)
}

func init() {
	// quic-go'nun Linux'a özgü hızlandırmaları her telefon çekirdeğinde çalışmıyor.
	for _, k := range []string{"QUIC_GO_DISABLE_GSO", "QUIC_GO_DISABLE_ECN", "QUIC_GO_DISABLE_RECEIVE_BUFFER_WARNING"} {
		os.Setenv(k, "true")
	}
	log.SetOutput(io.Discard) // kütüphaneler paket ayrıntılarını sistem günlüğüne yazmasın
}

// SaveCrashes, motor çökerse nedenini path dosyasına yazdırır.
func SaveCrashes(path string) error {
	f, err := os.OpenFile(path, os.O_CREATE|os.O_WRONLY|os.O_APPEND, 0o600)
	if err != nil {
		return err
	}
	defer f.Close() // SetCrashOutput kendi kopyasını tutar
	return debug.SetCrashOutput(f, debug.CrashOptions{})
}

// Engine, tek bir tünel. Bütün metotları her iş parçacığından çağrılabilir.
type Engine struct {
	listener Listener
	store    *warp.Store

	mu      sync.Mutex
	online  bool
	netName string
	tunnel  *warp.Tunnel
	cancel  context.CancelFunc
	done    chan struct{}
}

// NewEngine; dir, kimliğin saklanacağı klasör.
func NewEngine(dir string, l Listener) *Engine {
	e := &Engine{listener: l, online: true}
	e.store = warp.NewStore(dir, warp.NewAPI(e.logf), e.logf)
	return e
}

func (e *Engine) logf(format string, args ...any) { e.listener.OnLog(fmt.Sprintf(format, args...)) }

// Start bağlanmaya başlar ve hemen döner; sonuç OnState'e gelir. Zaten çalışıyorsa
// bir şey yapmaz. patient ise bağlanamayınca vazgeçmez, denemeyi sürdürür.
func (e *Engine) Start(patient bool) {
	e.mu.Lock()
	defer e.mu.Unlock()
	if e.running() {
		return
	}
	t := warp.NewTunnel(warp.Config{
		Store:   e.store,
		Paths:   warp.DefaultPaths(e.store),
		Logf:    e.logf,
		OnState: func(s warp.State, r warp.Reason) { e.listener.OnState(int32(s), string(r)) },
		OpenTun: e.openTun,
		Patient: patient,
	})
	t.SetNetwork(e.online, e.netName)
	ctx, cancel := context.WithCancel(context.Background())
	done := make(chan struct{})
	e.tunnel, e.cancel, e.done = t, cancel, done
	go func() {
		defer close(done)
		defer cancel()
		t.Run(ctx)
	}()
}

func (e *Engine) running() bool {
	if e.done == nil {
		return false
	}
	select {
	case <-e.done:
		return false
	default:
		return true
	}
}

// Stop bağlantıyı keser ve bitmesini (en çok 3 saniye) bekler. Ana iş parçacığından ve
// Listener'ın içinden çağrılmamalı.
func (e *Engine) Stop() {
	e.mu.Lock()
	running, cancel, done := e.running(), e.cancel, e.done
	e.mu.Unlock() // beklerken SetNetwork takılmasın: o ana iş parçacığından gelir
	if !running {
		return
	}
	cancel()
	select {
	case <-done:
	case <-time.After(3 * time.Second):
		e.logf("Motor 3 saniyede durmadı")
	}
}

// SetNetwork, telefonun internetinin değiştiğini bildirir. name "wifi", "mobil" gibi.
func (e *Engine) SetNetwork(online bool, name string) {
	e.mu.Lock()
	defer e.mu.Unlock()
	e.online, e.netName = online, name
	if e.running() {
		e.tunnel.SetNetwork(online, name)
	}
}

// SwitchPath, bağlıyken başka bir yoldan yeniden bağlanır.
func (e *Engine) SwitchPath() {
	e.mu.Lock()
	defer e.mu.Unlock()
	if e.running() {
		e.tunnel.SwitchPath()
	}
}

func (e *Engine) openTun(address netip.Addr, mtu int) (io.ReadWriteCloser, error) {
	fd, err := e.listener.OpenTun(address.String(), int32(mtu))
	if err != nil {
		return nil, err
	}
	if fd < 0 {
		return nil, errors.New("Android tünel vermedi")
	}
	// Beklemesiz kip şart: yoksa Kes'e basınca okuma takılı kalır, tünel kapanmaz.
	if err := unix.SetNonblock(int(fd), true); err != nil {
		unix.Close(int(fd))
		return nil, err
	}
	return os.NewFile(uintptr(fd), "tun"), nil
}
