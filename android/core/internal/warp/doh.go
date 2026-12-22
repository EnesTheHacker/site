package warp

import (
	"bytes"
	"context"
	"crypto/tls"
	"errors"
	"fmt"
	"io"
	"net"
	"net/http"
	"net/netip"
	"time"

	"golang.org/x/net/dns/dnsmessage"
)

// Şifreli DNS (DoH) sunucuları. Adları değil adresleri yazılı: bulmak için
// operatörün DNS'ine gerek yok, ilk pakette okunacak bir site adı da gitmez.
var dohServers = []string{
	"https://1.1.1.1/dns-query",
	"https://8.8.8.8/dns-query",
	"https://9.9.9.9/dns-query",
}

type dohResolver struct {
	servers []string
	client  *http.Client
}

func newDoHResolver() *dohResolver {
	return &dohResolver{
		servers: dohServers,
		client: &http.Client{
			Timeout: 6 * time.Second,
			Transport: &http.Transport{
				DialTLSContext: func(ctx context.Context, network, addr string) (net.Conn, error) {
					d := tls.Dialer{Config: &tls.Config{RootCAs: trustedRoots(), NextProtos: []string{"h2", "http/1.1"}}}
					return d.DialContext(ctx, network, addr)
				},
				ForceAttemptHTTP2: true,
				DisableKeepAlives: true,
			},
		},
	}
}

// Lookup, adın IPv4 adreslerini bütün sunuculara aynı anda sorar; ilk cevap kazanır.
func (r *dohResolver) Lookup(ctx context.Context, host string) ([]netip.Addr, error) {
	ctx, cancel := context.WithCancel(ctx)
	defer cancel()
	type answer struct {
		ips []netip.Addr
		err error
	}
	answers := make(chan answer, len(r.servers))
	for _, s := range r.servers {
		go func() {
			ips, err := r.ask(ctx, s, host)
			answers <- answer{ips, err}
		}()
	}
	var errs []error
	for range r.servers {
		a := <-answers
		if a.err == nil {
			return a.ips, nil
		}
		errs = append(errs, a.err)
	}
	return nil, fmt.Errorf("şifreli DNS cevap vermedi: %w", joined(errs))
}

func (r *dohResolver) ask(ctx context.Context, server, host string) ([]netip.Addr, error) {
	q, err := dnsQuestion(0, host) // DoH'ta kimlik 0 olur (RFC 8484)
	if err != nil {
		return nil, err
	}
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, server, bytes.NewReader(q))
	if err != nil {
		return nil, err
	}
	req.Header.Set("Content-Type", "application/dns-message")
	req.Header.Set("Accept", "application/dns-message")
	rsp, err := r.client.Do(req)
	if err != nil {
		return nil, err
	}
	defer rsp.Body.Close()
	if rsp.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("%s: %s", server, rsp.Status)
	}
	body, err := io.ReadAll(io.LimitReader(rsp.Body, 64<<10))
	if err != nil {
		return nil, err
	}
	return parseAddrs(body)
}

func parseAddrs(msg []byte) ([]netip.Addr, error) {
	var p dnsmessage.Parser
	h, err := p.Start(msg)
	if err != nil {
		return nil, err
	}
	if h.RCode != dnsmessage.RCodeSuccess {
		return nil, fmt.Errorf("DNS cevabı: %v", h.RCode)
	}
	if err := p.SkipAllQuestions(); err != nil {
		return nil, err
	}
	var ips []netip.Addr
	for {
		rh, err := p.AnswerHeader()
		if errors.Is(err, dnsmessage.ErrSectionDone) {
			break
		}
		if err != nil {
			return nil, err
		}
		if rh.Type != dnsmessage.TypeA {
			if err := p.SkipAnswer(); err != nil {
				return nil, err
			}
			continue
		}
		a, err := p.AResource()
		if err != nil {
			return nil, err
		}
		ips = append(ips, netip.AddrFrom4(a.A))
	}
	if len(ips) == 0 {
		return nil, errors.New("DNS cevabında adres yok")
	}
	return ips, nil
}
