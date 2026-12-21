//go:build linux

// fakewarp, emülatör testinde Cloudflare'in yerine geçer. GitHub'ın bilgisayarında root
// olarak çalışır: emülatörün WARP'a giden bağlantılarını kendine çevirir, tünelden gelen
// trafiği internete çıkarır. Gerçek WARP'a hiçbir bağlantı gitmez.
//
//	sudo fakewarp -user runner -ca ca.pem
//
// Testler onu 8089 kapısından yönetir (emülatörden: http://10.0.2.2:8089), örnek:
//
//	/durum                 kayıt ve bağlantı sayıları
//	/sifirla               her şey olağan hâline döner
//	/engelle?ne=h3,wg      bu yolların paketleri yutulur (api, dns, doh, h2, h3, wg)
//	/kayit?cevap=429       kayıt sunucusu bu kodla cevap verir
//	/kopar /unut           açık bağlantıları keser; kimlikleri siler
//	/sustur?ac=1           bağlantılar açık kalır ama paket geçmez
package main

import (
	"context"
	"crypto/tls"
	"encoding/json"
	"encoding/pem"
	"flag"
	"fmt"
	"io"
	"log"
	"net"
	"net/http"
	"net/netip"
	"os"
	"os/exec"
	"os/signal"
	"strconv"
	"strings"
	"syscall"
	"time"

	"golang.org/x/net/dns/dnsmessage"
	"golang.zx2c4.com/wireguard/tun"

	"github.com/EnesTheHacker/site/android/core/internal/fakecf"
)

const (
	apiName = "api.cloudflareclient.com"
	// tunnelName, yalnızca tünelin içindeki DNS'te var: çözülüyorsa DNS tünelden geçiyordur.
	tunnelName = "yalniz-tunel.test"
	card       = "warp0"
	hostsFile  = "/etc/hosts"
	hostsMark  = "# TUNEL_DENEME" // eklenen satır sonra bununla bulunup silinir
)

// Sahte sunucunun kapıları.
const (
	apiPort     = 4430
	h3Port      = 4431
	h2Port      = 4432
	wgPort      = 4433
	dohPort     = 4434
	dnsPort     = 4435 // tünelin dışındaki DNS
	innerDNS    = 4436 // tünelin içindeki DNS
	controlPort = 8089
)

var (
	// apiAddr, kayıt sunucusunun uydurma adresi (belgeler için ayrılmış, internette yok).
	apiAddr = netip.MustParseAddr("192.0.2.10")
	// Bağlanınca telefonun adresi, tünelin öbür ucu ve oradan görünen web sitesi.
	gateway = netip.MustParseAddr("172.16.0.1")
	website = fakecf.WebAddr.Addr()

	masqueUDP = "162.159.198.1"
	masqueTCP = "162.159.198.2"
	wireGuard = "162.159.192.1"
	wgAlt     = "188.114.97.1"
)

// Yollar: hangi adresin hangi kapısı bize gelecek.
var redirects = []struct {
	proto, to, ports string
	port             int
}{
	{"tcp", apiAddr.String(), "443", apiPort},
	{"udp", masqueUDP, "443,4500", h3Port},
	{"tcp", masqueTCP, "443", h2Port},
	{"udp", wireGuard, "2408", wgPort},
	{"udp", wgAlt, "500", wgPort},
	{"tcp", "1.1.1.1,8.8.8.8,9.9.9.9", "443", dohPort},
	{"udp", "", "53", dnsPort},
	// Listede unutulan bir WARP adresi varsa gerçeğine gitmesin: bu kapı kapalıdır.
	{"tcp", "162.159.192.0/20,188.114.96.0/20", "1:65535", 9},
	{"udp", "162.159.192.0/20,188.114.96.0/20", "1:65535", 9},
}

var blockable = map[string][2]string{
	"api": {"tcp", strconv.Itoa(apiPort)},
	"h3":  {"udp", strconv.Itoa(h3Port)},
	"h2":  {"tcp", strconv.Itoa(h2Port)},
	"wg":  {"udp", strconv.Itoa(wgPort)},
	"doh": {"tcp", strconv.Itoa(dohPort)},
	"dns": {"udp", strconv.Itoa(dnsPort)},
}

func main() {
	owner := flag.String("user", "", "bağlantıları çevrilecek kullanıcı (emülatörü çalıştıran)")
	caFile := flag.String("ca", "ca.pem", "deneme kurumunun sertifikası buraya yazılır")
	upstream := flag.String("dns", "127.0.0.53:53", "gerçek adların sorulacağı DNS")
	flag.Parse()
	if *owner == "" {
		log.Fatal("-user gerekli")
	}

	dev, err := tun.CreateTUN(card, fakecf.MTU)
	must(err)
	// Belirli bir adres şart: "bütün adresler"i dinleyen UDP sunucusunun cevabı başka
	// adresten çıkar, yönlendirme geri çevrilemez.
	local := func(port int) string { return fmt.Sprintf("127.0.0.1:%d", port) }
	srv, err := fakecf.Start(fakecf.Config{
		API: local(apiPort), H3: local(h3Port), H2: local(h2Port), WG: local(wgPort),
		MasqueEndpoint: netip.MustParseAddr(masqueUDP), WGEndpoint: netip.MustParseAddr(wireGuard),
		APINames: []string{apiName}, Internet: dev,
	})
	must(err)
	must(os.WriteFile(*caFile, pem.EncodeToMemory(&pem.Block{Type: "CERTIFICATE", Bytes: srv.CA.DER()}), 0o644))

	cleanNetwork()
	must(setupNetwork(*owner))
	defer cleanNetwork()

	go serveDNS(local(dnsPort), *upstream, map[string]netip.Addr{apiName: apiAddr})
	go serveDNS(netip.AddrPortFrom(gateway, innerDNS).String(), *upstream, map[string]netip.Addr{tunnelName: website})
	go serveDoH(srv, local(dohPort))
	go func() { log.Fatal(http.ListenAndServe(fakecf.WebAddr.String(), fakecf.Website())) }()
	go func() { log.Fatal(http.ListenAndServe(local(controlPort), control(srv))) }()
	log.Print("hazır")

	ctx, stop := signal.NotifyContext(context.Background(), syscall.SIGINT, syscall.SIGTERM)
	defer stop()
	<-ctx.Done()
}

func must(err error) {
	if err != nil {
		log.Fatal(err)
	}
}

func run(command string) error {
	args := strings.Fields(command)
	out, err := exec.Command(args[0], args[1:]...).CombinedOutput()
	if err != nil {
		return fmt.Errorf("%s: %v: %s", command, err, out)
	}
	return nil
}

// setupNetwork, ağ kartını açar ve yönlendirmeleri kurar. Kurallar kendi zincirlerinde
// durur; yalnızca owner'ın bağlantıları çevrilir, bilgisayarın geri kalanı etkilenmez.
func setupNetwork(owner string) error {
	commands := []string{
		"ip addr add " + gateway.String() + "/30 dev " + card,
		"ip addr add " + website.String() + "/32 dev " + card,
		"ip link set " + card + " up",
		"sysctl -q -w net.ipv4.ip_forward=1",
		"iptables -t nat -N TUNEL_CIKIS",
		"iptables -t nat -N TUNEL_GIRIS",
		"iptables -N TUNEL_ENGEL",
		// Yönlendirme atlanırsa (ör. telefon gerçek adresi başka yoldan öğrenirse) bağlantı
		// gerçek Cloudflare'e gitmesin. Çevrilen paketler buraya yerel adresle gelir, geçer.
		"iptables -N TUNEL_DUR",
		"iptables -A TUNEL_DUR -d 162.158.0.0/15,188.114.96.0/20 -j REJECT",
		"iptables -I OUTPUT -m owner --uid-owner " + owner + " -j TUNEL_DUR",
	}
	for _, r := range redirects {
		rule := "iptables -t nat -A TUNEL_CIKIS -p " + r.proto
		if r.to != "" {
			rule += " -d " + r.to
		}
		commands = append(commands, fmt.Sprintf("%s -m multiport --dports %s -j REDIRECT --to-ports %d", rule, r.ports, r.port))
	}
	commands = append(commands,
		"iptables -t nat -A OUTPUT -m owner --uid-owner "+owner+" -j TUNEL_CIKIS",
		// Tünelin içi: DNS bize gelir; aynı sunucuların şifreli kapıları kapalıdır ki Android
		// düz DNS kullansın. Gerisi internete çıkar.
		fmt.Sprintf("iptables -t nat -A TUNEL_GIRIS -p udp --dport 53 -j REDIRECT --to-ports %d", innerDNS),
		"iptables -t nat -A PREROUTING -i "+card+" -j TUNEL_GIRIS",
		"iptables -t nat -A POSTROUTING -s "+fakecf.PhoneAddr.String()+" ! -o "+card+" -j MASQUERADE",
		"iptables -I FORWARD -o "+card+" -j ACCEPT",
		"iptables -I FORWARD -i "+card+" -j ACCEPT",
		"iptables -I FORWARD -i "+card+" -d 1.1.1.1,1.0.0.1 -j REJECT",
		"iptables -I INPUT -j TUNEL_ENGEL",
	)
	for _, c := range commands {
		if err := run(c); err != nil {
			return err
		}
	}
	// Telefonun DNS sorusu, bilgisayardaki başka bir programın az önce kullandığı kapıdan
	// çıkarsa çekirdek onu eski bağlantının devamı sayıp çevirmez; soru bilgisayarın kendi
	// DNS'ine düşer. Orası da aynı cevabı versin.
	hosts, err := os.OpenFile(hostsFile, os.O_APPEND|os.O_WRONLY, 0)
	if err != nil {
		return err
	}
	defer hosts.Close()
	_, err = fmt.Fprintf(hosts, "%s %s %s\n", apiAddr, apiName, hostsMark)
	return err
}

// cleanNetwork, setupNetwork'ün (varsa önceki bir çalışmanın) kurallarını kaldırır.
func cleanNetwork() {
	exec.Command("sh", "-c", "iptables-save | grep -v -e TUNEL_ -e "+card+" | iptables-restore").Run()
	exec.Command("sed", "-i", "/"+hostsMark+"$/d", hostsFile).Run()
}

func block(what string) error {
	if err := run("iptables -F TUNEL_ENGEL"); err != nil {
		return err
	}
	for _, name := range strings.FieldsFunc(what, func(r rune) bool { return r == ',' }) {
		b, ok := blockable[name]
		if !ok {
			return fmt.Errorf("bilinmeyen yol: %s", name)
		}
		if err := run("iptables -A TUNEL_ENGEL -p " + b[0] + " --dport " + b[1] + " -j DROP"); err != nil {
			return err
		}
	}
	return nil
}

func control(srv *fakecf.Server) http.Handler {
	mux := http.NewServeMux()
	handle := func(path string, f func(r *http.Request) error) {
		mux.HandleFunc(path, func(w http.ResponseWriter, r *http.Request) {
			if err := f(r); err != nil {
				http.Error(w, err.Error(), http.StatusBadRequest)
				return
			}
			now := srv.Stats()
			log.Printf("%s (kayıt %d, MASQUE'a geçiş %d, açık %d)", r.URL, now.Registrations, now.Enrolls, now.Open)
			json.NewEncoder(w).Encode(now)
		})
	}
	reply := func(code int) {
		if code == 0 {
			srv.OnAPI(nil)
			return
		}
		srv.OnAPI(func(w http.ResponseWriter, _ *http.Request) bool {
			http.Error(w, `{"errors":[{"code":1015,"message":"deneme"}]}`, code)
			return true
		})
	}
	handle("/durum", func(*http.Request) error { return nil })
	handle("/kopar", func(*http.Request) error { srv.KillAll(); return nil })
	handle("/unut", func(*http.Request) error { srv.Forget(); return nil })
	handle("/sustur", func(r *http.Request) error { srv.Mute(r.FormValue("ac") == "1"); return nil })
	handle("/engelle", func(r *http.Request) error { return block(r.FormValue("ne")) })
	handle("/kayit", func(r *http.Request) error {
		code, err := strconv.Atoi(r.FormValue("cevap"))
		if err == nil {
			reply(code)
		}
		return err
	})
	handle("/sifirla", func(*http.Request) error {
		srv.Mute(false)
		reply(0)
		return block("")
	})
	return mux
}

// serveDNS, own'daki adlara kendi cevabını verir, gerisini gerçek DNS'e sorar.
func serveDNS(addr, upstream string, own map[string]netip.Addr) {
	c, err := net.ListenPacket("udp4", addr)
	must(err)
	buf := make([]byte, 4096)
	for {
		n, from, err := c.ReadFrom(buf)
		must(err)
		q := append([]byte(nil), buf[:n]...)
		go func() {
			if a, err := answer(q, upstream, own); err == nil {
				c.WriteTo(a, from)
			}
		}()
	}
}

func answer(q []byte, upstream string, own map[string]netip.Addr) ([]byte, error) {
	var p dnsmessage.Parser
	h, err := p.Start(q)
	if err != nil {
		return nil, err
	}
	question, err := p.Question()
	if err != nil {
		return nil, err
	}
	if ip, ok := own[strings.TrimSuffix(strings.ToLower(question.Name.String()), ".")]; ok {
		return fakecf.DNSAnswer(q, ip)
	}
	if a, err := ask(q, upstream); err == nil {
		return a, nil
	}
	b := dnsmessage.NewBuilder(nil, dnsmessage.Header{ID: h.ID, Response: true, RCode: dnsmessage.RCodeServerFailure})
	return b.Finish()
}

func ask(q []byte, upstream string) ([]byte, error) {
	c, err := net.Dial("udp", upstream)
	if err != nil {
		return nil, err
	}
	defer c.Close()
	c.SetDeadline(time.Now().Add(3 * time.Second))
	if _, err := c.Write(q); err != nil {
		return nil, err
	}
	buf := make([]byte, 4096)
	n, err := c.Read(buf)
	return buf[:n], err
}

// serveDoH, engel aşma yolunun kullandığı şifreli DNS sunucularının yerine geçer.
func serveDoH(srv *fakecf.Server, addr string) {
	cert, err := srv.CA.Sign(nil, "1.1.1.1", "8.8.8.8", "9.9.9.9")
	must(err)
	s := &http.Server{
		Addr:      addr,
		TLSConfig: &tls.Config{Certificates: []tls.Certificate{cert}},
		ErrorLog:  log.New(io.Discard, "", 0),
		Handler: http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			q, _ := io.ReadAll(io.LimitReader(r.Body, 4096))
			a, err := fakecf.DNSAnswer(q, apiAddr)
			if err != nil {
				http.Error(w, err.Error(), http.StatusBadRequest)
				return
			}
			w.Header().Set("Content-Type", "application/dns-message")
			w.Write(a)
		}),
	}
	log.Fatal(s.ListenAndServeTLS("", ""))
}
