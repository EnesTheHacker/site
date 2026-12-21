package warp

import (
	"encoding/binary"
	"net/netip"

	"golang.org/x/net/dns/dnsmessage"
)

const protoUDP = 17

// dnsQuestion, name alan adının IPv4 adresini soran bir DNS paketi hazırlar.
func dnsQuestion(id uint16, name string) ([]byte, error) {
	n, err := dnsmessage.NewName(name + ".")
	if err != nil {
		return nil, err
	}
	b := dnsmessage.NewBuilder(nil, dnsmessage.Header{ID: id, RecursionDesired: true})
	if err := b.StartQuestions(); err != nil {
		return nil, err
	}
	q := dnsmessage.Question{Name: n, Type: dnsmessage.TypeA, Class: dnsmessage.ClassINET}
	if err := b.Question(q); err != nil {
		return nil, err
	}
	return b.Finish()
}

// udpPacket, payload'ı taşıyan eksiksiz bir IPv4/UDP paketi kurar.
func udpPacket(src, dst netip.AddrPort, payload []byte) []byte {
	const ipHeader, udpHeader = 20, 8
	pkt := make([]byte, ipHeader+udpHeader+len(payload))
	udpLen := uint16(udpHeader + len(payload))

	pkt[0] = 0x45 // IPv4, 20 baytlık başlık
	binary.BigEndian.PutUint16(pkt[2:], uint16(len(pkt)))
	pkt[6] = 0x40 // parçalama
	pkt[8] = 64   // TTL
	pkt[9] = protoUDP
	s, d := src.Addr().As4(), dst.Addr().As4()
	copy(pkt[12:16], s[:])
	copy(pkt[16:20], d[:])
	binary.BigEndian.PutUint16(pkt[10:], ^foldSum(addSum(0, pkt[:ipHeader])))

	u := pkt[ipHeader:]
	binary.BigEndian.PutUint16(u[0:], src.Port())
	binary.BigEndian.PutUint16(u[2:], dst.Port())
	binary.BigEndian.PutUint16(u[4:], udpLen)
	copy(u[udpHeader:], payload)
	sum := addSum(0, pkt[12:20]) + protoUDP + uint32(udpLen)
	c := ^foldSum(addSum(sum, u))
	if c == 0 {
		c = 0xffff // UDP'de 0 "sağlama yok" demek
	}
	binary.BigEndian.PutUint16(u[6:], c)
	return pkt
}

func addSum(sum uint32, b []byte) uint32 {
	for len(b) >= 2 {
		sum += uint32(b[0])<<8 | uint32(b[1])
		b = b[2:]
	}
	if len(b) == 1 {
		sum += uint32(b[0]) << 8
	}
	return sum
}

func foldSum(sum uint32) uint16 {
	for sum > 0xffff {
		sum = sum>>16 + sum&0xffff
	}
	return uint16(sum)
}

// dnsReplyID, pkt bir DNS sunucusundan localPort'a gelen cevapsa kimliğini döndürür.
func dnsReplyID(pkt []byte, localPort uint16) (id uint16, ok bool) {
	if len(pkt) < 20 || pkt[0]>>4 != 4 || pkt[9] != protoUDP {
		return 0, false
	}
	header := int(pkt[0]&0x0f) * 4
	if header < 20 || len(pkt) < header+8+12 {
		return 0, false
	}
	if binary.BigEndian.Uint16(pkt[6:])&0x1fff != 0 {
		return 0, false // paketin sonraki parçası
	}
	u := pkt[header:]
	if binary.BigEndian.Uint16(u[0:]) != 53 || binary.BigEndian.Uint16(u[2:]) != localPort {
		return 0, false
	}
	dns := u[8:]
	if dns[2]&0x80 == 0 {
		return 0, false // soru, cevap değil
	}
	return binary.BigEndian.Uint16(dns), true
}
