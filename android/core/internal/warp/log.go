// Package warp, Cloudflare WARP'a bağlanan motor.
//
// Bağlantı üç yoldan denenir: MASQUE (QUIC üstünde), MASQUE (TCP 443 üstünde, site
// adı bölünmüş) ve gizlenmiş WireGuard. Hangisi tünelden gerçekten cevap getirirse o
// kullanılır. MASQUE'un ayrıntıları usque projesinden öğrenildi (MIT):
// https://github.com/Diniboy1123/usque
package warp

import "strings"

// Logf, günlüğe bir satır yazar.
type Logf func(format string, args ...any)

// joined, birden çok hatayı tek satırda birleştirir (errors.Join satır satır yazar).
type joined []error

func (j joined) Error() string {
	parts := make([]string, len(j))
	for i, e := range j {
		parts[i] = e.Error()
	}
	return strings.Join(parts, " | ")
}

func (j joined) Unwrap() []error { return j }
