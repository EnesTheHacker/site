package warp

import (
	"encoding/binary"
	"net"
	"time"
)

// Bağlanılan sitenin adı (SNI), TLS'in ilk paketinde (ClientHello) açık gider.
// Türkiye'deki engeller bu adı okuyup bağlantıyı keser. splitConn ilk paketi adın
// tam ortasından iki TLS kaydına böler ve kayıtları ayrı TCP paketleriyle yollar:
// ad hiçbir pakette bütün olarak görünmez. TLS standardı buna izin verir; şifreleme
// ve sertifika denetimi hiç değişmez.
type splitConn struct {
	net.Conn
	sent  bool
	pause time.Duration
}

func newSplitConn(c net.Conn) *splitConn {
	return &splitConn{Conn: c, pause: 30 * time.Millisecond}
}

func (c *splitConn) Write(p []byte) (int, error) {
	if c.sent {
		return c.Conn.Write(p)
	}
	c.sent = true
	pieces := splitClientHello(p)
	for i, piece := range pieces {
		if i > 0 {
			time.Sleep(c.pause)
		}
		if _, err := c.Conn.Write(piece); err != nil {
			return 0, err
		}
	}
	return len(p), nil
}

const (
	recordHeader    = 5
	recordHandshake = 0x16
)

// splitClientHello, bir ClientHello kaydını parçalara böler. Tanımadığı bir şey
// görürse olduğu gibi tek parça döndürür.
func splitClientHello(p []byte) [][]byte {
	if len(p) < recordHeader || p[0] != recordHandshake {
		return [][]byte{p}
	}
	body := p[recordHeader:]
	if int(binary.BigEndian.Uint16(p[3:5])) != len(body) {
		return [][]byte{p}
	}
	pos, length := findServerName(body)
	if length < 2 {
		return [][]byte{p}
	}
	cut := pos + length/2
	first := tlsRecord(p[1:3], body[:cut])
	second := tlsRecord(p[1:3], body[cut:])
	// İlk bayt da ayrı gider: yalnızca ilk pakete bakan engelleyici TLS'i hiç tanımaz.
	return [][]byte{first[:1], first[1:], second}
}

func tlsRecord(version, body []byte) []byte {
	r := make([]byte, 0, recordHeader+len(body))
	r = append(r, recordHandshake, version[0], version[1])
	r = binary.BigEndian.AppendUint16(r, uint16(len(body)))
	return append(r, body...)
}

// findServerName, ClientHello içindeki alan adının yerini ve uzunluğunu bulur.
func findServerName(b []byte) (pos, length int) {
	off := 0
	skip := func(n int) bool {
		off += n
		return off <= len(b)
	}
	u8 := func() (int, bool) {
		if off+1 > len(b) {
			return 0, false
		}
		v := int(b[off])
		off++
		return v, true
	}
	u16 := func() (int, bool) {
		if off+2 > len(b) {
			return 0, false
		}
		v := int(binary.BigEndian.Uint16(b[off:]))
		off += 2
		return v, true
	}

	if len(b) < 4 || b[0] != 1 { // 1: ClientHello
		return 0, 0
	}
	if !skip(4 + 2 + 32) { // başlık, sürüm, rastgele sayı
		return 0, 0
	}
	if n, ok := u8(); !ok || !skip(n) { // oturum kimliği
		return 0, 0
	}
	if n, ok := u16(); !ok || !skip(n) { // şifre takımları
		return 0, 0
	}
	if n, ok := u8(); !ok || !skip(n) { // sıkıştırma
		return 0, 0
	}
	if _, ok := u16(); !ok { // eklentilerin toplam uzunluğu
		return 0, 0
	}
	for {
		kind, ok := u16()
		if !ok {
			return 0, 0
		}
		size, ok := u16()
		if !ok || off+size > len(b) {
			return 0, 0
		}
		if kind == 0 { // server_name
			if size < 5 {
				return 0, 0
			}
			n := int(binary.BigEndian.Uint16(b[off+3:]))
			if 5+n > size {
				return 0, 0
			}
			return off + 5, n
		}
		off += size
	}
}
