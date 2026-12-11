# Tünel VPN

Ücretsiz ve hızlı VPN sunucularını listeleyen, senin internetinden en hızlısını bulan ve tek dokunuşla bağlanmanı sağlayan uygulama. Telefona uygulama gibi yüklenebilir. Ana siteden ayrı, kendi başına çalışan bir sayfa: ana sayfadan bağlantı verilmiyor ve arama motorlarına kapalı (`noindex`).

Adres (bu klasör `main` dalına alındıktan sonra): https://enesthehacker.github.io/site/vpn/

## Nasıl çalışıyor

- **Sunucular:** [VPN Gate](https://www.vpngate.net/), Japonya'daki Tsukuba Üniversitesi'nin akademik projesi. Dünyanın her yerinden gönüllülerin açtığı yüzlerce ücretsiz OpenVPN sunucusu var; üyelik, kota ya da reklam yok.
- **Liste:** `.github/workflows/vpn-servers.yml` 2 saatte bir VPN Gate'in listesini indirir, `tools/fetch-servers.mjs` ile temizler ve `vpn-data` dalına `servers.json` olarak yazar. Uygulama listeyi oradan okur. Liste alınamazsa en son kaydedilen liste gösterilir. İş akışı her sunucuya bir de OpenVPN el sıkışması dener (`tools/ovpn-probe.mjs`) ve kaçının cevap verdiğini yazar (Actions sayfasında, çalışmanın özetinde); şimdilik sadece bilgi içindir, listeden sunucu atılmaz.
- **En hızlıyı bulmak:** Tarayıcı ping atamaz. Uygulama her sunucuya kısa bir HTTPS bağlantısı açıp cevabın ne kadar sürdüğünü ölçer. Önce her ülkeden bir sunucu dener, sana en yakın 3 ülkede daha fazla sunucuya bakar, en iyileri bir kez daha ölçer. Kalabalık sunucular biraz geri düşer, hattı 10 Mbps altındakiler elenir.
- **Bağlanmak:** Bir web sayfası telefonun bütün trafiğini tünelleyemez; bunu işletim sistemi izin verdiği bir VPN uygulaması yapar. Tünel, seçilen sunucunun profilini (`.ovpn`) verir, tüneli ücretsiz **OpenVPN Connect** uygulaması kurar.

## Nasıl kullanılır

1. OpenVPN Connect'i kur: [Android](https://play.google.com/store/apps/details?id=net.openvpn.openvpn), [iPhone](https://apps.apple.com/app/openvpn-connect/id590379981), [Windows / Mac](https://openvpn.net/client/).
2. Tünel'i aç, ortadaki şimşek düğmesine dokun. Birkaç saniyede en hızlı sunucuyu bulur.
3. **Profili indir**'e dokun, indirilen dosyayı OpenVPN Connect'te aç ve **Connect**'e bas.

Bir ülke seçmek istersen aşağıdaki listeden ülkeye dokun, **gecikmesini ölç** düğmesine bas ve en üstteki sunucunun profilini indir.

- Kullanıcı adı ve şifre sorarsa ikisine de `vpn` yaz.
- Bağlanmazsa başka sunucu dene. Olmazsa OpenVPN Connect ayarlarında **Security Level**'ı **Legacy** yap.
- Linux'ta: `sudo openvpn --config dosya.ovpn --data-ciphers AES-128-CBC:AES-256-GCM`
- Uygulama gibi yüklemek için: Android Chrome'da sağ üstteki **Yükle** düğmesi ya da menüden **Ana ekrana ekle**; iPhone'da Safari'de **Paylaş → Ana Ekrana Ekle**.

## Bilmen gerekenler

- VPN Gate engelli siteleri açmak için birebir; ama gizlilik aracı değil. Bağlantı kayıtları (IP ve saat) 2 hafta tutuluyor ve sunucuyu çalıştıran gönüllü trafiğini görebilir. Şifre ve kart bilgisini sadece `https` sitelere gir.
- Gönüllü sunucuların gönderdiği profillerde bilgisayarında komut çalıştıran satırlar olabilir (`up`, `script-security` gibi). `tools/fetch-servers.mjs` bunları atar; profilde sadece bağlantı için gereken satırlar ve sertifikalar kalır.
- Tek dokunuşla bağlanan hazır ücretsiz seçenekler de var: [Cloudflare 1.1.1.1 (WARP)](https://one.one.one.one/) ve [Proton VPN Free](https://protonvpn.com/free-vpn). Sayfanın altında bağlantıları var.

## İlk kurulum

Bu klasör `main` dalına alındıktan sonra liste kendiliğinden oluşur (iş akışı `main`'e gelince bir kez çalışır). Oluşmadıysa:

1. GitHub'da depoyu aç → **Actions** → **VPN sunucu listesi** → **Run workflow**.
2. Bir dakika sonra `vpn-data` dalında `servers.json` görünür. Uygulama artık sunucuları gösterir.

İş akışı `vpn-data`'ya yazamazsa (Actions'ta kırmızı çarpı ve 403 hatası) depoda **Settings → Actions → General → Workflow permissions**'ı **Read and write** yap ve yeniden çalıştır.

GitHub, 60 gün boyunca depoya hiç değişiklik gelmezse zamanlanmış iş akışlarını durdurur. Liste eskirse (uygulamanın sağ üstünde "… gün önce" yazar) Actions sayfasından iş akışını yeniden aç ya da elle çalıştır.

## Bir şeyi değiştirmek

- Uygulamanın adı `index.html` içinde (`<title>`, `og:title`, `apple-mobile-web-app-title`, `.brand-name`) ve `manifest.webmanifest` içinde (`name`, `short_name`).
- Listenin kaç saatte bir güncelleneceği `.github/workflows/vpn-servers.yml` içindeki `cron` satırında (`17 */2 * * *` = her 2 saatte bir, saat başını 17 geçe).
- En hızlı aramasının ayarları `app.js`'in başında: `PROBE_TIMEOUT` (bir sunucuyu ne kadar bekleyeceği), `MAX_COUNTRIES`, `PER_NEAR_COUNTRY`, `MIN_SPEED`.
- Depo `enesarslan` adına taşınırsa `app.js`'in başındaki `DATA_URLS` adreslerinde ve `.github/workflows/vpn-servers.yml`'nin başındaki açıklamada `EnesTheHacker/site`'ı `EnesTheHacker/enesarslan` yap. `index.html`'deki `og:image` adresini de `https://enesthehacker.github.io/enesarslan/vpn/img/og.jpg` yap.
- Bir dosyayı değiştirdikten sonra `index.html` ve `sw.js` içindeki bütün `?v=1` yazılarını bir artır (`?v=2` gibi), `sw.js`'teki `tunel-v1`'i de `tunel-v2` yap. Böylece uygulamayı yüklemiş telefonlar yeni hâlini alır.

Listeyi bilgisayarda denemek için: `node vpn/tools/fetch-servers.mjs servers.json` (internetten indirir) ya da `node vpn/tools/fetch-servers.mjs servers.json --from liste.csv` (VPN Gate biçiminde bir dosyadan).

## Dosyalar

| Dosya | Ne işe yarar |
| --- | --- |
| `index.html` | Sayfa |
| `style.css` | Tasarım |
| `app.js` | Uygulama: listeyi alır, gecikmeyi ölçer, en hızlıyı seçer, profili indirir |
| `sw.js` | İnternet yokken de açılması için uygulama dosyalarını saklar |
| `manifest.webmanifest` | Telefona uygulama olarak yükleme bilgileri |
| `tools/fetch-servers.mjs` | VPN Gate listesini indirip temizler, `servers.json` yazar |
| `tools/ovpn-probe.mjs` | Sunucuların OpenVPN el sıkışmasına cevap verip vermediğini dener |
| `../.github/workflows/vpn-servers.yml` | Listeyi 2 saatte bir güncelleyip `vpn-data` dalına yazar |
| `img/icon.svg`, `img/icon-*.png` | Uygulama simgesi |
| `img/og.jpg` | Link paylaşınca çıkan önizleme |
| `fonts/` | Sora yazı tipi (SIL Open Font License) |
