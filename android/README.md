# Tünel VPN — Android uygulaması

Tek düğmeli, ücretsiz VPN. Trafiği Cloudflare'in ücretsiz **WARP** ağından geçirir: sunucu seçmek, üye olmak, kota ve reklam yok.

- Android 7.0 ve üstü, ARM telefonlar (neredeyse hepsi).
- Cloudflare'in resmî uygulaması değildir; onun açık adreslerini kullanan bağımsız bir uygulamadır ([wgcf](https://github.com/ViRb3/wgcf) ve [usque](https://github.com/Diniboy1123/usque) gibi). Cloudflare isterse bu yolu kapatabilir.

2.0'a kadar uygulama VPN Gate'in gönüllü sunucularına OpenVPN ile bağlanıyordu. Web sürümü (`vpn/`) hâlâ öyle çalışır.

## Nasıl çalışıyor

Bağlan'a basınca motor (`core/`, Go) sırayla şunları yapar:

1. **Kayıt (yalnızca ilk seferde).** Telefon için bir anahtar üretip Cloudflare'e kaydeder; kimlik telefonda kalır. Kayıt sunucusunun adı operatörün DNS'inden bulunamıyorsa ya da bağlantı kesiliyorsa aynı istek engel aşma yolundan yapılır: adres şifreli DNS'ten (1.1.1.1, 8.8.8.8, 9.9.9.9) alınır, bağlantının ilk paketi site adı ortadan bölünecek biçimde gönderilir. Sertifika denetimi her iki yolda da aynıdır.
2. **Yol yarışı.** Cloudflare'e üç ayrı biçimde bağlanmayı dener: QUIC (UDP 443), HTTPS (TCP 443, site adı bölünmüş) ve gizlenmiş WireGuard. Bir yol 1,5 saniyede cevap vermezse sıradaki de başlar; tünelden ilk gerçek cevabı getiren kazanır. Her birinin başka kapı ya da site adı kullanan bir yedeği vardır. Çalışan yol ağ başına (Wi-Fi, mobil) hatırlanır, sonraki sefer önce o denenir.
3. **Tünel.** Telefonun tüneli ancak bir yol çalışınca açılır; denerken internet kesilmez. Bütün IPv4 trafiği ve DNS (1.1.1.1) tünelden geçer, IPv6 bağlıyken kapalıdır (sızıntı olmasın). Ev ağı adresleri (yazıcı, televizyon, modem) tünele girmez.
4. **Ayakta tutmak.** Wi-Fi'dan mobile geçince, internet gidip gelince ya da bağlantı cevap vermez olunca (yalnızca telefondan giden yön kesilse bile) kendiliğinden yeniden bağlanır. Bu sırada tünel açık kalır, trafik dışarı sızmaz.

## Bilmen gerekenler

- **Ülken değişmez.** WARP seni bulunduğun ülkenin Cloudflare adresiyle internete çıkarır. Engelli siteleri açmak ve operatörden gizlenmek için uygundur; başka ülkeye özel içerik için değildir.
- **Trafiğini operatörün yerine Cloudflare taşır.** `https` sitelerin içeriğini o da göremez, hangi adreslere gittiğini görebilir.
- **Bağlan'a basmak Cloudflare'in [koşullarını](https://www.cloudflare.com/application/terms/) kabul etmek demektir.** Ana ekranda da yazar.
- Bazı telefonlar (Xiaomi, Huawei, Oppo) arkadaki uygulamaları kapatır. **Sorun mu var? → Uygulama ayarları**'na girip pil kısıtlamasını kaldır; Xiaomi'de otomatik başlatmayı aç, pil tasarrufunda "Kısıtlama yok"u seç.

## Kurmak

1. APK dosyasını telefona indir ve aç. Eski sürümün üstüne kurulur.
2. "Bilinmeyen uygulamalar" izni isterse ver. Play Protect uyarırsa **Yine de yükle** de; Play Store'dan gelmeyen her uygulamaya uyarı verir.
3. **Bağlan**'a dokun. İlk seferde Android VPN izni sorar: **Tamam**.

Bağlanmazsa ya da çökerse **Sorun mu var?** sayfasının altındaki günlük nedenini söyler; **Paylaş** ile gönderilebilir. Girilen siteler günlüğe yazılmaz.

## Derlemek

Gerekenler: JDK 17 ya da 21, Go 1.21+ (gereken sürümü kendisi indirir), Android SDK (platform 37.0, build-tools 37.0.0, NDK `30.0.14904198`).

```sh
android/scripts/build-core.sh              # motoru derler: app/libs/core.aar (bir kez, ~2 dakika)
cd android && ./gradlew :app:assembleRelease   # APK: app/build/outputs/apk/release/app-release.apk
```

Motorda (`core/`) bir şey değişirse `build-core.sh` yeniden çalıştırılır. Motorun kütüphaneleri değişirse `scripts/licenses.sh` lisans sayfasını yeniler.

### İmza anahtarı

Android, güncellemeyi yalnızca aynı anahtarla imzalanmışsa kabul eder. Anahtar verilmezse APK hata ayıklama anahtarıyla imzalanır: çalışır ama önceki sürümün üstüne kurulamaz. Anahtarı `android/keystore.properties` dosyasıyla ver (depoya girmez):

```properties
storeFile=/tam/yol/tunel-release.jks
storePassword=...
keyAlias=tunel
keyPassword=...
```

Ya da ortam değişkenleriyle: `TUNEL_KEYSTORE`, `TUNEL_KEYSTORE_PASSWORD`, `TUNEL_KEY_ALIAS`, `TUNEL_KEY_PASSWORD`. Anahtarı kaybetme: kaybolursa herkesin eski uygulamayı silip yenisini kurması gerekir.

## Denemeler

`.github/workflows/android.yml` her değişiklikte üçünü de çalıştırır. Hiçbiri gerçek Cloudflare'e bağlanmaz; yerinde bir taklit durur (`core/internal/fakecf`).

| Ne | Nasıl çalıştırılır | Neye bakar |
| --- | --- | --- |
| Motor | `cd android/core && go test ./...` | Üç yolun da trafiği bozmadan taşıması, engeller, kopmalar, kimliğin silinmesi, sahte sunucunun reddi, hata nedenleri |
| Ekran ve servis | `./gradlew :app:testDebugUnitTest` | Her durumda ekranda ne yazdığı, servisin kararları, izinler. Görüntüler: `app/build/outputs/screenshots/` |
| Gerçek Android | `scripts/emulator-test.sh` (Linux, KVM, sudo) | Sürüm APK'sı emülatörde: izin pencereleri, trafik, ağ değişimi, engeller, uyku, öldürülme, telefonun yeniden açılması |

## Dosyalar

| Dosya | Ne işe yarar |
| --- | --- |
| `app/.../vpn/TunnelService.kt` | VPN servisi: motoru çalıştırır, tüneli açar, bildirimi gösterir |
| `app/.../vpn/Tunnel.kt` | Bağlan, kes, durum |
| `app/.../ui/HomePage.kt`, `HelpPage.kt`, `Texts.kt` | Ekranlar ve ekranda yazanlar |
| `app/.../activities/MainActivity.kt` | Pencere, VPN ve bildirim izinleri. Adı değişmemeli: değişirse güncelleyenlerin ana ekranındaki simge kaybolur |
| `core/core.go` | Motorun uygulamaya açılan kapısı (gomobile) |
| `core/internal/warp/tunnel.go` | Yol yarışı, yeniden bağlanma |
| `core/internal/warp/paths.go` | Denenecek yollar: adresler, kapılar, site adları |
| `core/internal/warp/api.go`, `doh.go`, `split.go` | Kayıt ve engel aşma |
| `core/internal/warp/masque.go`, `wireguard.go` | Bağlantı biçimleri |
| `core/cmd/fakewarp/` | Emülatör denemesindeki sahte Cloudflare |
| `scripts/patch-quic.sh` | QUIC kütüphanesinin paket kuyruklarını büyütür (telefon meşgulken hız çökmesin); `build-core.sh` kendisi çağırır |
| `e2e/` | Emülatörde uygulamaya dokunan deneme uygulaması |

Yeni sürüm için `app/build.gradle.kts` içinde `versionCode`'u bir artır, `versionName`'i değiştir.

## Lisanslar

Motor [connect-ip-go](https://github.com/Diniboy1123/connect-ip-go), [quic-go](https://github.com/quic-go/quic-go) ve [wireguard-go](https://git.zx2c4.com/wireguard-go/) üzerine kurulu; protokolün ayrıntıları usque'den öğrenildi. Hepsinin lisansı uygulamada **Sorun mu var? → Açık kaynak lisansları** sayfasındadır (`app/src/main/assets/lisanslar.txt`).
