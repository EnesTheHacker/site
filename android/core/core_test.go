package core

import (
	"io"
	"net/netip"
	"os"
	"path/filepath"
	"sync"
	"testing"
	"time"

	"golang.org/x/sys/unix"
)

type listener struct {
	mu     sync.Mutex
	states []int32
	reason string
	fd     int32
}

func (l *listener) OnState(s int32, reason string) {
	l.mu.Lock()
	defer l.mu.Unlock()
	l.states = append(l.states, s)
	l.reason = reason
}
func (l *listener) OnLog(string)                         {}
func (l *listener) OpenTun(string, int32) (int32, error) { return l.fd, nil }

func (l *listener) last() (int32, string) {
	l.mu.Lock()
	defer l.mu.Unlock()
	if len(l.states) == 0 {
		return -1, ""
	}
	return l.states[len(l.states)-1], l.reason
}

func TestEngineWithoutInternet(t *testing.T) {
	l := &listener{}
	e := NewEngine(t.TempDir(), l)
	e.Stop() // başlamadan durdurmak zararsız
	e.SwitchPath()
	e.SetNetwork(false, "")
	for range 2 { // başarısız olduktan sonra yeniden başlatılabilmeli
		e.Start(false)
		deadline := time.Now().Add(6 * time.Second)
		for {
			if s, why := l.last(); s == StateFailed && why == ReasonNoNetwork && !e.busy() {
				break
			}
			if time.Now().After(deadline) {
				s, why := l.last()
				t.Fatalf("durum %d %q", s, why)
			}
			time.Sleep(5 * time.Millisecond)
		}
	}
	e.Stop()
}

func (e *Engine) busy() bool {
	e.mu.Lock()
	defer e.mu.Unlock()
	return e.running()
}

// Tünelin fd'si kapanınca bekleyen okuma hemen bitmeli; yoksa Kes takılır.
func TestTunCloseUnblocksRead(t *testing.T) {
	pair, err := unix.Socketpair(unix.AF_UNIX, unix.SOCK_DGRAM, 0)
	if err != nil {
		t.Fatal(err)
	}
	defer unix.Close(pair[1])
	e := NewEngine(t.TempDir(), &listener{fd: int32(pair[0])})
	tun, err := e.openTun(netip.MustParseAddr("172.16.0.2"), 1280)
	if err != nil {
		t.Fatal(err)
	}
	if _, err := unix.Write(pair[1], []byte("paket")); err != nil {
		t.Fatal(err)
	}
	buf := make([]byte, 100)
	if n, err := tun.Read(buf); err != nil || string(buf[:n]) != "paket" {
		t.Fatalf("okunan %q, %v", buf[:n], err)
	}
	done := make(chan error, 1)
	go func() { _, err := io.ReadFull(tun, buf); done <- err }()
	time.Sleep(50 * time.Millisecond)
	tun.Close()
	select {
	case err := <-done:
		if err == nil {
			t.Error("kapanan tünelden okuma hata vermedi")
		}
	case <-time.After(2 * time.Second):
		t.Fatal("okuma takılı kaldı")
	}
}

func TestTunRefusedByAndroid(t *testing.T) {
	e := NewEngine(t.TempDir(), &listener{fd: -1})
	if _, err := e.openTun(netip.MustParseAddr("172.16.0.2"), 1280); err == nil {
		t.Error("geçersiz fd kabul edildi")
	}
}

func TestSaveCrashes(t *testing.T) {
	path := filepath.Join(t.TempDir(), "cokme.txt")
	for range 2 {
		if err := SaveCrashes(path); err != nil {
			t.Fatal(err)
		}
	}
	if _, err := os.Stat(path); err != nil {
		t.Fatal(err)
	}
}
