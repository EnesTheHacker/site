# Tünel VPN — Android uygulaması

Ücretsiz [VPN Gate](https://www.vpngate.net/) sunucularından senin internetine en hızlı olanı bulan ve **kendi başına** bağlanan Android uygulaması. Web sürümünden (`vpn/`) farkı: başka bir uygulamaya (OpenVPN Connect) gerek yok, tüneli kendisi kurar.

- Android 6.0 ve üstü, ARM telefonlar (neredeyse hepsi). Emülatörler genelde x86 olduğu için orada çalışmaz.
- Üyelik, reklam, kota yok. İnternet izni ve VPN izni dışında bir şey istemez.

## Nasıl çalışıyor

- **Liste:** Önce web sürümüyle aynı `servers.json`'u okur (`vpn-data` dalı, 2 saatte bir güncellenir; bkz. `vpn/README.md`). O yoksa ya da 12 saatten eskiyse listeyi doğrudan VPN Gate'ten alır ve aynı kurallarla temizler (`data/VpnGate.kt`). Yani uygulama, GitHub'daki iş akışı hiç çalışmasa da çalışır. Son liste telefonda saklanır, internet yokken de açılır.
- **Engel aşma (liste):** Bir adres normal yoldan açılmazsa (sahte DNS, bağlantı kesilmesi) aynı adres bir kez de engel aşma yoluyla istenir (`data/Bypass.kt`). Adres şifreli DNS'ten (1.1.1.1, 8.8.8.8) alınır. Bağlantının ilk paketi (TLS ClientHello) ise site adı ortadan bölünecek şekilde iki TLS kaydına ve üç TCP paketine ayrılır, böylece tek pakete bakan engelleyici site adını göremez. Şifreleme ve sertifika denetimi normal HTTPS ile aynıdır. Türkiye'de siteler çoğunlukla bu iki yolla (DNS ve SNI) engellendiği için çoğu bağlantıda işe yarar, ama her internet sağlayıcısında garantisi yoktur.
- **En hızlıyı bulmak:** Her sunucuya OpenVPN'in ilk paketini gönderir ve sunucunun kendi cevabının ne kadar sürdüğünü ölçer (`data/OvpnProbe.kt`). Cevap vermeyen sunucu kapalıdır ya da senin internetinden engellidir ve seçilmez; yani sadece bağlanılabilecek sunucular kalır. Sadece TCP bağlantısı açmak yetmiyor: bazı mobil ağlarda bağlantıyı sunucu yerine ağın kendisi kabul ediyor ve her sunucu "açık", birkaç ms uzakta görünüyor (Türkiye'den Malezya'ya 18 ms gibi). Cevabın gerçek olduğu, sunucunun bizim oturum kimliğimizi geri göndermesinden anlaşılır. Önce her ülkeden bir sunucu, sonra cevap vermeyen ülkelerden bir sunucu daha, sonra en yakın 3 ülkeden 6'şar sunucu; en iyi 5'i bir kez daha ölçülür. Kalabalık sunucular biraz geri düşer, 10 Mbps altı hatlar elenir.
- **Bağlanmak:** OpenVPN motoru olarak [ics-openvpn](https://github.com/schwabe/ics-openvpn) (Play Store'daki "OpenVPN for Android"ın çekirdeği, Arne Schwabe) kullanılır. Bir sunucu 25 saniyede bağlanmazsa sıradakine geçer (en çok 4 deneme). Her denemede başka bir yol seçilir: önce TCP 443 (sıradan HTTPS trafiğine benzer), sonra UDP, sonra diğer TCP portları (`data/RetryPlan.kt`). Engel bir protokolü hedefliyorsa diğeri geçebilir.
- **Günlük:** Sağ üstteki liste simgesi bağlantı günlüğünü açar: motorun kayıtları, liste sorunları ve her deneme. Bağlanmıyorsa nedenini buradan görüp **Kopyala** ya da **Paylaş** ile gönderebilirsin. Uygulama çöktüyse son çökmenin nedeni de en başta yazar (`TunelApp.kt`).
- **DNS:** Bağlıyken DNS 1.1.1.1 ve 8.8.8.8'dir; gönüllü sunucunun DNS'ine güvenilmez. Bağlıyken bütün trafik tünelden geçer, IPv6 kapatılır (sızıntı olmasın diye).

## Kurmak

1. APK dosyasını telefona indir ve aç.
2. "Bilinmeyen uygulamalar" izni isterse ver (Ayarlar → Uygulamalar → tarayıcın ya da dosya yöneticin → **Bilinmeyen uygulamaları yükle**).
3. Tünel'i aç, ortadaki şimşeğe dokun. İlk seferde Android "VPN bağlantısı isteği" sorar: **Tamam**.

Play Protect "tanınmayan uygulama" uyarısı verebilir; Play Store'dan gelmeyen her uygulamaya verir. **Yine de yükle** de.

Güncellerken yeni APK'yı aynı şekilde aç. "Paket, mevcut paketle çakışıyor" hatası çıkarsa yeni APK farklı bir anahtarla imzalanmıştır: önce eski uygulamayı kaldır.

## Bilmen gerekenler

- VPN Gate engelli siteleri açmak için birebir; ama gizlilik aracı değil. Bağlantı kayıtları (IP ve saat) 2 hafta tutuluyor ve sunucuyu çalıştıran gönüllü trafiğini görebilir. Şifre ve kart bilgisini sadece `https` sitelere gir.
- Gönüllü sunucuların profillerindeki komut çalıştırabilen satırlar (`up`, `script-security` gibi) liste hazırlanırken atılır. Motor zaten Android'de dış komut çalıştırmaz.
- Bazı sunucular gün içinde kapanır; bağlanmazsa uygulama kendisi başka sunucuya geçer. Hiçbiri bağlanmıyorsa listeyi yenile (sağ üst) ve günlüğe bak.
- İnternet sağlayıcısı OpenVPN'i protokolünden tanıyıp engelliyorsa (port değiştirmek de işe yaramıyorsa) bu uygulama onu aşamaz; OpenVPN trafiğini gizleyen bir şey gerekir. Bütün denemelerde günlükte "TLS key negotiation failed", "TLS handshake failed" ya da "Connection reset" görünüyorsa durum büyük ihtimalle budur.

## Derlemek

Gerekenler: JDK 17 ya da 21, Android SDK (platform 37, build-tools, NDK `30.0.14904198`, CMake `3.31.6`), `swig` ve `git`. En kolayı Android Studio'dur: SDK Manager'dan NDK ve CMake'i işaretle.

```sh
cd android
scripts/setup-openvpn.sh        # OpenVPN motorunu indirir (bir kez, ~300 MB)
./gradlew :app:assembleRelease  # APK: app/build/outputs/apk/release/app-release.apk
```

`setup-openvpn.sh`, ics-openvpn'i sabit bir sürümde (`v0.7.69`) `android/ics-openvpn/` klasörüne indirir ve bu klasördeki `openvpn-lib.gradle.kts`'i onun derleme dosyası yapar. Bu klasör depoya girmez. İlk derleme OpenSSL ve OpenVPN'i C'den derlediği için birkaç dakika sürer.

Testler: `./gradlew :app:testDebugUnitTest`. Liste okuma, en hızlı sunucu araması, yeniden deneme sırası, VPN Gate listesinin web sürümüyle aynı temizlendiği (`app/src/test/resources/vpngate/`) ve uygulamanın açılıp ekranı çizdiği (Robolectric) denenir. Açılış testleri ekran görüntülerini `app/build/outputs/screenshots/` klasörüne kaydeder.

Engel aşma, yerel bir HTTPS sitesiyle uçtan uca denenir (`BypassTest`, `FakeSite.kt`). Sitenin önündeki aktarıcı engelleyicinin yerine geçer ve gelen her TCP paketine ve TLS kaydına bakar: site adı hiçbirinde bütün olarak görünmemeli, sertifika başka bir siteninse bağlantı reddedilmeli. Aynı denemeler hem JDK'nın hem Android'in (Conscrypt) TLS'iyle yapılır. Testin sertifikası (`app/src/test/resources/bypass/server.p12`, şifre `testpass`) sadece `test.local` içindir, gizli değildir.

### İmza anahtarı

Android, bir uygulamanın güncellemesini sadece aynı anahtarla imzalanmışsa kabul eder. Anahtar yoksa APK, bilgisayardaki hata ayıklama anahtarıyla imzalanır (çalışır ama başka bilgisayarda derlenen sürüm üstüne kurulamaz).

Kendi anahtarını bir kez oluştur ve **kaybetme** (depoya koyma):

```sh
keytool -genkeypair -v -keystore tunel-release.jks -alias tunel -keyalg RSA -keysize 4096 -validity 10000
```

Sonra `android/keystore.properties` dosyası oluştur (bu dosya da depoya girmez):

```properties
storeFile=/tam/yol/tunel-release.jks
storePassword=...
keyAlias=tunel
keyPassword=...
```

Ya da aynı bilgileri ortam değişkenleriyle ver: `TUNEL_KEYSTORE`, `TUNEL_KEYSTORE_PASSWORD`, `TUNEL_KEY_ALIAS`, `TUNEL_KEY_PASSWORD`.

## Bir şeyi değiştirmek

- Sürüm: `app/build.gradle.kts` içinde `versionCode` (her yeni APK'da bir artır) ve `versionName`.
- Uygulamanın adı: `app/src/main/res/values/strings.xml`.
- Liste adresleri: `app/src/main/java/io/github/enesthehacker/tunel/data/ServerRepository.kt` içinde `DATA_URLS`. Depo `enesarslan` adına taşınırsa burada da `EnesTheHacker/site`'ı değiştir.
- En hızlı aramasının ayarları: `data/LatencyProbe.kt` (`TIMEOUT_MS`, `MAX_COUNTRIES`, `PER_NEAR_COUNTRY`, `MIN_SPEED`).
- Bağlantı denemesi: `ui/MainViewModel.kt` içinde `MAX_ATTEMPTS` ve `CONNECT_TIMEOUT_MS`.
- DNS sunucuları: `vpn/VpnController.kt` içinde `mDNS1` ve `mDNS2`.
- Renkler: `ui/Theme.kt` (web sürümüyle aynı).

## Dosyalar

| Dosya | Ne işe yarar |
| --- | --- |
| `app/src/main/java/.../activities/MainActivity.kt` | Uygulama penceresi, VPN ve bildirim izinleri |
| `app/src/main/java/.../ui/MainScreen.kt` | Ekran (Jetpack Compose) |
| `app/src/main/java/.../ui/MainViewModel.kt` | Liste, ölçüm, sıralama, bağlanma ve yeniden deneme |
| `app/src/main/java/.../data/Servers.kt` | `servers.json` okuma, ülke adları, biçimlendirme |
| `app/src/main/java/.../data/ServerRepository.kt` | Listeyi indirme ve telefonda saklama |
| `app/src/main/java/.../data/VpnGate.kt` | Listeyi doğrudan VPN Gate'ten okuma ve temizleme (yedek yol) |
| `app/src/main/java/.../data/Bypass.kt` | Engel aşma: şifreli DNS ve bölünmüş TLS ClientHello ile indirme |
| `app/src/main/java/.../data/RetryPlan.kt` | Bağlanma sırası: her denemede başka yol (TCP 443, UDP, TCP) |
| `app/src/main/java/.../data/OvpnProbe.kt` | OpenVPN el sıkışması denemesi (gerçek gecikme, engelli/kapalı sunucuyu ayırmak) |
| `app/src/main/java/.../TunelApp.kt` | Uygulama sınıfı: motorunki + çökme kaydı |
| `app/src/main/java/.../data/LatencyProbe.kt` | Gecikme ölçümü ve en hızlı sunucu araması |
| `app/src/main/java/.../vpn/VpnController.kt` | OpenVPN motorunu başlatma, durdurma, durumunu izleme |
| `app/src/main/java/.../vpn/VpnLog.kt` | Bağlantı günlüğü |
| `app/src/main/AndroidManifest.xml` | İzinler; motorun dışarıya açık kumanda arayüzü burada kapatılır |
| `app/src/main/res/` | Simgeler, bildirim simgeleri, Türkçe motor metinleri |
| `openvpn-lib.gradle.kts` | OpenVPN motorunun derleme dosyası |
| `scripts/setup-openvpn.sh` | Motoru indirip hazırlayan betik |

## Lisans

Uygulama, OpenVPN motoru olarak GPLv2 lisanslı [ics-openvpn](https://github.com/schwabe/ics-openvpn)'i içerdiği için bu klasördeki kaynak kodu da **GNU GPL sürüm 2** ile lisanslıdır (`LICENSE`). APK'yı başkalarıyla paylaşırsan kaynak kodu da erişilebilir olmalı; bu klasör o işi görür. Motorun içinde OpenVPN (GPLv2), OpenSSL (Apache 2.0), LZ4 (BSD) ve fmt (MIT) de vardır.

ics-openvpn'in yazarı, motoru kullanan uygulamaların kullanıcıları "OpenVPN for Android" ile karıştırmamasını istiyor. Tünel kendi adını ve simgesini kullanır ve uygulamanın altında motoru adıyla anar.
