# Diva ile Çirkin

İki hamamböceğine baktığın küçük bir tarayıcı oyunu: besle, yıka, uyut, oyna, giydir. **Diva** kendini beğenmiş; "Ben divayım", "Divalar bunu yemez" der, çoğu şeye burun kıvırır. **Çirkin** ise herkesin kendisinden hoşlandığına inanır; "Kesin benden hoşlanıyor" der. Ana siteden ayrı, kendi başına çalışan bir sayfa: ana sayfadan bağlantı verilmiyor ve arama motorlarına kapalı (`noindex`).

Böcekler, odalar ve eşyalar kodla çizildi (SVG); sayfada fotoğraf yok.

Adres (bu klasör `main` dalına alındıktan sonra): https://enesthehacker.github.io/site/bocek/

Android uygulaması da var: [aşağıda](#android-uygulaması).

## Nasıl oynanır

- Sol üstten böceği seç: **Diva** ya da **Çirkin**. Düğmede kırmızı nokta varsa o böceğin bir şeye ihtiyacı var, mavi nokta varsa uyuyor.
- **Seviye**: Her böceğin bir seviyesi var (düğmedeki sayı), adının altındaki ince çubuk bir sonraki seviyeye ne kadar kaldığını gösterir. Beslemek, yıkamak, kendi kendine uyanana kadar uyutmak, mini oyun oynamak, aksesuar almak ve buluşma hamleleri puan kazandırır. Seviye atlayınca altın kazanırsın (seviye × 5 + 10).
- **Günlük hediye**: Oyunu her gün açınca altın hediye çıkar: 10, 15, 20, 25, 30, 40, 7. gün 60. Bir gün atlarsan 1. günden başlar, 7. günden sonra baştan döner.
- Üstteki dört çubuk: **Tokluk**, **Temizlik**, **Enerji**, **Keyif**. Zamanla azalırlar. Sayfa kapalıyken de yavaşça azalırlar ama 8'in altına inmezler.
- Alttan odayı seç (klavyede 1–6):
  - **Mutfak**: Yiyeceği basılı tutup böceğin ağzına sürükle (yaklaşınca ağzını açar) ya da yiyeceğe dokun. Diva kırıntı, bayat simit, çöp pizza, lahmacun, kokoreç, muz kabuğu ve ayran (bıyık yapıyormuş) yemez; çok acıkınca gizlice yiyebilir. Çirkin her şeyi yer, bir tek smoothie'yi sevmez. Çöp pizza, kokoreç ve muz kabuğu biraz da kirletir.
  - **Banyo**: **Sabun**'u seç, parmağınla (ya da fareyle) böceğin üstünde gezdirip köpürt, sonra **Duş**'a bas. Köpük ne kadar çoksa o kadar temizlenir. **Parfüm** keyif verir.
  - **Yatak**: Işığı kapatınca uyur, enerjisi dolar. Enerjisi dolunca kendi uyanır; erken uyandırırsan huysuzlanır.
  - **Oyun**: Üç mini oyun var. Oynamak enerji harcar, enerjisi çok düşükse oynamaz. Her oyunun en iyi puanı kartında yazar.
    - **Terlik Yağmuru**: Annen terlik ve böcek ilacı atıyor. Böceği sağa sola kaydırarak (ya da ok tuşlarıyla) kaç, altın ve yemek topla. 3 canın var.
    - **Çay Doldur**: Düğmeyi basılı tut, ince belli bardağa çay dolsun; pembe çizgiye ne kadar yakın bırakırsan o kadar altın kazanırsın. Taşırırsan hiç alamazsın. 5 tur.
    - **Eşini Bul**: 12 kapalı kart, içlerinde böceğin sevdiği yiyecekler ve aksesuarlar. Aynı iki kartı bul. Ne kadar az hamlede bitirirsen o kadar altın (en çok 36). Klavyede Tab ile kartlar arasında gezip Enter ile açabilirsin.
  - **Dolap**: Altınla aksesuar al ve tak. Takılı olana bir daha dokunursan çıkar. Diva kasket, altın zincir, inek gözlük ve parti şapkası takmaz.
  - **Buluşma**: İkisi aynı otobüste. Çirkin, Diva'nın gönlünü çalmaya çalışıyor; bir hamle seç: iltifat et, çiçek ver, çay ısmarla, şarkı söyle, mesaj at, göz kırp. Çirkin temiz ve şıksa, Diva'nın keyfi yerindeyse ilgi daha çok artar. Çirkin kirliyse Diva yanına bile yaklaşmaz. İlgi %10, %25, %50, %75 ve %100 olunca bir şey olur. Çirkin'e göre ilgi baştan beri %100.
- Böceğe dokunursan bir şey söyler. Arada öteki böcek kenardan kafasını uzatıp laf atar.
- Sağ üstteki **menü**: sesi aç/kapat (klavyede M), titreşimi aç/kapat (sadece telefonda çıkar), oyunun kısa anlatımı ve **oyunu sıfırla**. Sıfırlamadan önce sorar; ses, titreşim ve günlük hediye sırası silinmez. Sesler oyunun içinde üretiliyor, ses dosyası yok.
- Açılan pencereler (hediye, menü, mini oyunlar) Esc ile ya da çarpıyla kapanır; hediye ve menü boşluğa dokununca da kapanır.
- Her şey tarayıcıda saklanır; sayfayı kapatıp açınca kaldığın yerden devam edersin.

## Lafları değiştirmek

Bütün laflar `sozler.js` içinde. `diva` ve `cirkin` bölümlerinde:

- `merhaba` oda değişince ya da böcek seçilince, `bos` boşta, `ac`, `kirli`, `yorgun`, `sikkin` bir şeye ihtiyacı olunca söyledikleri
- `dokun` dokununca, `ye` yiyecek yiyince (her yiyeceğin kendi lafı), `yemez` yemediği yiyecekler, `doydum` doyunca
- `sabun`, `dus`, `dusSabunsuz`, `parfum` banyoda, `uyu`, `uykuda`, `uyan`, `uyanSinirli` yatakta
- `giy` aksesuar takınca, `cikar` çıkarınca, Diva'nın `giymez` bölümü takmadıkları
- `oyunIyi`, `oyunKotu`, `yorgunOyun`, `paraYok`
- `seviye` seviye atlayınca, `hediye` günlük hediyeyi alınca söyledikleri
- Diva'nın `bakis` bölümü kenardan Çirkin'e baktığında, Çirkin'in `bakis` ve `cevap` bölümleri Diva'ya baktığında ve ona cevap verdiğinde söylenenler

En alttaki ortak bölümler: `bulusma` her hamle için üç satırlık sahneler (Çirkin, Diva, Çirkin'in kendi kendine yorumu), `kirliBulusma` ve `sikkinBulusma` Diva'nın kirli ya da keyifsiz olduğu zamanki cevapları, `esik` ilgi eşiklerinde söylenenler, `cayOyunu` ve `terlik` mini oyunlarda söylenenler. `esle` Eşini Bul'da her böceğin söyledikleri: `basla` oyun başında, `eslesti` eş bulununca, `yanlis` tutmayınca, `bitti` sonda. Satır ekleyip silebilirsin; aynı satır üst üste gelmez.

## Bir şeyi değiştirmek

- Yiyecekler `oyun.js` içinde `FOODS`: `price` fiyat, `tok` tokluk, `keyif` keyif, `kir` kirletme. Diva'nın yediklerinde `diva: true` yazar, Çirkin'in yemediğinde `cirkin: false`.
- Aksesuarlar `cizim.js` içinde `ACC` (ad, fiyat, çizim, böceğin neresine oturduğu). Diva'nın takmadıkları `oyun.js` içinde `DIVA_NO`, buluşmada Çirkin'e artı yazdıranlar `NICE`.
- Buluşma hamleleri `oyun.js` içinde `ACTS`: `price` fiyat, `gain` ilgiye eklenen.
- Çubukların ne kadar hızlı azaldığı `oyun.js` içinde `RATE` (saniyede). Oyun ilk açıldığındaki altın ve çubuklar `fresh()` içinde.
- Seviye için gereken puan `needXp`, seviye ödülü `lvReward`, günlük hediyeler `GIFTS` (hepsi `oyun.js` içinde). Neyin kaç puan verdiği `gainXp(...)` çağrılarında.
- Eşini Bul'daki kartlar `oyunlar.js` içinde `ESLE`, verdiği altın `esle` fonksiyonunun sonunda.
- Çizimler `cizim.js` içinde: böcekler `bug`, kafalar `head`, gözler `divaEye` ve `cirkinEye`, ağızlar `divaMouth` ve `cirkinMouth`, kol duruşları `POSES`, odalar `ROOMS`, yiyecekler `FOOD_ART`.
- Mini oyunlar `oyunlar.js` içinde.
- Kayıt anahtarı `diva-cirkin-v1`; değiştirirsen herkesin kaydı silinir.
- Bir dosyayı değiştirdikten sonra `index.html` içindeki `?v=3` yazılarının hepsini bir artır (`?v=4` gibi). Böylece oyunu daha önce açmış telefonlar eski dosyaları kullanmaz, yeni hâlini indirir. Önizleme resmini (`img/og.jpg`) değiştirdiysen onun adresindeki `?v=2`'yi de artır.
- Oyunu değiştirdiysen Android uygulamasını da yeniden derle (aşağıda); uygulama oyunun dosyalarını derlenirken içine alır.

## Dosyalar

| Dosya | Ne işe yarar |
| --- | --- |
| `index.html` | Sayfa |
| `style.css` | Tasarım |
| `oyun.js` | Oyun: çubuklar, odalar, besleme, banyo, uyku, dolap, buluşma, konuşma, kayıt, sesler |
| `oyunlar.js` | Mini oyunlar: Terlik Yağmuru, Çay Doldur, Eşini Bul |
| `sozler.js` | Diva'nın ve Çirkin'in lafları |
| `cizim.js` | Çizimler: iki böcek, yüz ifadeleri, aksesuarlar, yiyecekler, odalar, simgeler |
| `eski.js` | Tarayıcı çok eskiyse boş ekran yerine "güncelle" uyarısı |
| `img/og.jpg`, `img/icon.png` | Link paylaşınca çıkan önizleme ve sekme simgesi |
| `fonts/` | Grandstander ve Nunito yazı tipleri (SIL Open Font License) |
| `diva-ile-cirkin.apk` | Android uygulaması (telefona kurulan dosya) |
| `android/` | Android uygulamasının kaynağı |

## Adres değişirse

Depo `enesarslan` adına taşınırsa `index.html` içindeki `og:image` adresini `https://enesthehacker.github.io/enesarslan/bocek/img/og.jpg?v=2` yap. Yoksa WhatsApp gibi yerlerde link paylaşılınca önizleme resmi çıkmaz.

## Android uygulaması

Oyunun Android uygulaması: **Diva ile Çirkin**, sürüm 1.0. Android 7.0 ve üstünde çalışır.

İndirme adresi (bu klasör `main` dalına alındıktan sonra): https://enesthehacker.github.io/site/bocek/diva-ile-cirkin.apk

Uygulama bu klasördeki oyunun aynısını tam ekran açar. Oyun dosyaları uygulamanın içinde; internet gerekmez ve uygulama internete hiçbir şey göndermez. Sitedekinden farkları:

- Telefonun geri tuşu ya da geri hareketi açık pencereyi (hediye, menü, mini oyun) kapatır. Pencere yoksa oyunu kaydedip uygulamayı arka plana alır.
- Kayıt telefona ayrıca yazılır, uygulama aniden kapansa da kaybolmaz. Telefonun yedeklemesi açıksa kayıt yedeğe girer, yeni telefona geçerken de taşınır.
- Telefonda ekran dik kalır (yemek sürüklerken dönmesin), tablette döner. Telefonun karanlık modu ve yazı boyutu ayarı oyunun görünüşünü bozmaz.
- Uygulama arka plandayken oyun saati durur, ses çıkmaz, pil harcamaz. Çubuklar sitedeki gibi kapalıyken de yavaşça azalır.

### Telefona kurmak

1. APK dosyasını telefonda indir ve dokunarak aç.
2. Telefon izin isterse, indirdiğin uygulamaya (tarayıcı ya da dosyalar) "bilinmeyen uygulamaları yükleme" izni ver.
3. Play Store'dan gelmediği için Play Protect "tanınmayan uygulama" diyebilir: **Yine de yükle**'ye bas.

Yeni bir sürümü kurmak için aynı şekilde üstüne kur; kayıt silinmez.

### Derlemek

Android Studio ile `android/` klasörünü açıp derleyebilirsin. Komut satırında (JDK 17+ ve Android SDK gerekir; SDK'nın yerini `android/local.properties` içine `sdk.dir=...` diye yaz):

```
cd bocek/android
./gradlew assembleRelease   # APK: app/build/outputs/apk/release/app-release.apk
./gradlew bundleRelease     # Play Store için: app/build/outputs/bundle/release/app-release.aab
./gradlew lint test         # denetim ve testler
```

Derlerken oyunun dosyaları (`index.html`, `style.css`, `*.js`, `fonts/`, `img/icon.png`) kendiliğinden uygulamanın içine kopyalanır. Oyunu değiştirdikten sonra yeniden derlemek yeter. Yeni APK'yı bu klasördeki `diva-ile-cirkin.apk`'nın yerine koymayı unutma.

### İmza anahtarı

Telefona kurulabilmesi için APK imzalı olmalı. `android/keystore.properties.ornek` dosyasını `keystore.properties` adıyla kopyala ve anahtar dosyasının (`.jks`) yolunu ve şifresini yaz. Bu dosya yoksa da derlenir ama imzasız olur ve kurulamaz.

- `keystore.properties` ve `.jks` dosyası git'e girmez (`.gitignore`). Depo herkese açık: bunları **asla** ekleme ve şifreyi kimseyle paylaşma.
- **Anahtarı kaybetme, yedeğini sakla.** Her yeni sürüm aynı anahtarla imzalanmalı. Anahtar kaybolursa yeni sürüm eskisinin üstüne kurulmaz; eskisini silmek gerekir, kayıt da gider.

### Yeni sürüm çıkarmak

`android/app/build.gradle` içinde `versionCode`'u bir artır (1 → 2) ve `versionName`'i değiştir (1.0 → 1.1), sonra yeniden derle. `versionCode` artmazsa telefon güncellemeyi kabul etmez.

### Testler

`./gradlew test` uygulamayı bilgisayarda taklit edilen Android 7, 11, 13 ve 16'da çalıştırır (Robolectric). Açılışı, geri tuşunu, kaydı, sistem çubukları ve çentiği, WebView çökünce yeniden açılmayı, dış bağlantıların tarayıcıya gitmesini dener. Oyun dosyalarının uygulamada eksiksiz ve bu klasördekilerle birebir aynı olduğunu da kontrol eder.

| Dosya | Ne işe yarar |
| --- | --- |
| `android/app/src/main/java/.../MainActivity.java` | Uygulamanın tek ekranı: oyunu açan WebView, geri tuşu, sistem çubukları, arka plana geçince kaydetme |
| `android/app/src/main/java/.../Varliklar.java` | Oyun dosyalarını uygulamanın içinden verir, internete çıkışı kapatır |
| `android/app/src/main/java/.../Kayit.java` | Kaydın telefondaki kopyası (oyunda `window.DivaApp`) |
| `android/app/build.gradle` | Sürüm numarası, imza, oyun dosyalarını kopyalayan adım |
| `android/app/src/main/res/` | Uygulama simgeleri, renkler, yazılar, yedekleme kuralları |
| `android/app/src/test/` | Testler |
