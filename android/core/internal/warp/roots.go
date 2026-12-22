package warp

import (
	"crypto/x509"
	"sync"

	"golang.org/x/crypto/x509roots/fallback/bundle"
)

// trustedRoots, telefonun kök sertifikalarına Mozilla'nın güncel listesini ekler. Eski
// Android'lerdeki liste yıllar öncesinden kalmadır; Cloudflare'in bugünkü sertifikasını
// tanımayabilir. İlk kullanımda hazırlanır: kayıt gerekmiyorsa bağlanmayı geciktirmesin.
var trustedRoots = sync.OnceValue(func() *x509.CertPool {
	pool, err := x509.SystemCertPool()
	if err != nil {
		pool = x509.NewCertPool()
	}
	addBundledRoots(pool)
	return pool
})

func addBundledRoots(pool *x509.CertPool) {
	for r := range bundle.Roots() {
		c, err := x509.ParseCertificate(r.Certificate)
		switch {
		case err != nil: // tek bir bozuk kayıt diğerlerini engellemesin
		case r.Constraint == nil:
			pool.AddCert(c)
		default:
			pool.AddCertWithConstraint(c, r.Constraint)
		}
	}
}
