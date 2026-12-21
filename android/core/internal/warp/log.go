// Package warp, Cloudflare WARP'a bağlanan motor.
//
// Bağlantı üç yoldan denenir: MASQUE (QUIC üstünde), MASQUE (TCP 443 üstünde, site
// adı bölünmüş) ve gizlenmiş WireGuard. Hangisi tünelden gerçekten cevap getirirse o
// kullanılır. MASQUE'un ayrıntıları usque projesinden öğrenildi (MIT):
// https://github.com/Diniboy1123/usque
package warp

// Logf, günlüğe bir satır yazar.
type Logf func(format string, args ...any)
