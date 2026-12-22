package warp

import (
	"context"
	"errors"
	"net/netip"
	"slices"
)

// Path, Cloudflare'e giden yollardan biri.
type Path struct {
	Name string
	// NeedsMasque: bu yol MASQUE kimliği ister (yoksa WireGuard kimliği).
	NeedsMasque bool
	dial        func(ctx context.Context, deliver func([]byte)) (link, netip.Addr, error)
}

// Cloudflare'in adresleri. MASQUE'un TCP adresi ile WireGuard adresleri kayıt
// cevabında gelmez; resmî istemcinin kullandıklarıdır.
var (
	masqueTCP     = netip.MustParseAddr("162.159.198.2")
	wireGuardAlt  = netip.MustParseAddr("188.114.97.1")
	alternateSNI  = "www.cloudflare.com"
	masquePort    = uint16(443)
	masqueAltPort = uint16(4500)
)

// DefaultPaths, denenecek yolları tercih sırasıyla döndürür. Aynı türün ikinci satırı
// başka bir kapı ya da başka bir site adı kullanır: birincisi engelliyse o geçebilir.
func DefaultPaths(s *Store) []Path {
	h3 := func(name string, port uint16, sni string) Path {
		return masquePath(s, name, func(ctx context.Context, k *MasqueKeys, deliver func([]byte)) (link, error) {
			return dialMasqueH3(ctx, netip.AddrPortFrom(k.Endpoint, port), sni, k, deliver)
		})
	}
	h2 := func(name, sni string) Path {
		return masquePath(s, name, func(ctx context.Context, k *MasqueKeys, deliver func([]byte)) (link, error) {
			return dialMasqueH2(ctx, netip.AddrPortFrom(masqueTCP, masquePort), sni, k, deliver)
		})
	}
	return []Path{
		h3("QUIC", masquePort, masqueSNI),
		h2("HTTPS", masqueSNI),
		wireGuardPath(s, "WireGuard", func(k *WireGuardKeys) netip.AddrPort { return netip.AddrPortFrom(k.Endpoint, 2408) }),
		h3("QUIC-2", masqueAltPort, alternateSNI),
		h2("HTTPS-2", alternateSNI),
		wireGuardPath(s, "WireGuard-2", func(*WireGuardKeys) netip.AddrPort { return netip.AddrPortFrom(wireGuardAlt, 500) }),
	}
}

func masquePath(s *Store, name string, dial func(context.Context, *MasqueKeys, func([]byte)) (link, error)) Path {
	return Path{Name: name, NeedsMasque: true, dial: func(ctx context.Context, deliver func([]byte)) (link, netip.Addr, error) {
		k, err := s.Masque(ctx)
		if err != nil {
			return nil, netip.Addr{}, err
		}
		l, err := dial(ctx, k, deliver)
		if err != nil {
			if errors.Is(err, ErrRejected) {
				s.ForgetMasque(k)
			}
			return nil, netip.Addr{}, err
		}
		return l, k.Address, nil
	}}
}

func wireGuardPath(s *Store, name string, to func(*WireGuardKeys) netip.AddrPort) Path {
	return Path{Name: name, dial: func(ctx context.Context, deliver func([]byte)) (link, netip.Addr, error) {
		k, err := s.WireGuard(ctx)
		if err != nil {
			return nil, netip.Addr{}, err
		}
		l, err := dialWireGuard(to(k), k, deliver)
		if err != nil {
			return nil, netip.Addr{}, err
		}
		return l, k.Address, nil
	}}
}

// preferFirst, adı name olan yolu başa alır; gerisinin sırası değişmez.
func preferFirst(paths []Path, name string) []Path {
	i := slices.IndexFunc(paths, func(p Path) bool { return p.Name == name })
	if i <= 0 {
		return paths
	}
	out := []Path{paths[i]}
	out = append(out, paths[:i]...)
	return append(out, paths[i+1:]...)
}

// avoidPath, adı name olan yolu sona atar.
func avoidPath(paths []Path, name string) []Path {
	i := slices.IndexFunc(paths, func(p Path) bool { return p.Name == name })
	if i < 0 {
		return paths
	}
	return append(slices.Delete(slices.Clone(paths), i, i+1), paths[i])
}
