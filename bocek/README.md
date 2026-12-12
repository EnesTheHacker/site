# Diva ile Çirkin

İki hamamböceğine baktığın küçük bir tarayıcı oyunu: besle, yıka, uyut, oyna, giydir. **Diva** kendini beğenmiş; "Ben divayım", "Divalar bunu yemez" der, çoğu şeye burun kıvırır. **Çirkin** ise herkesin kendisinden hoşlandığına inanır; "Kesin benden hoşlanıyor" der. Ana siteden ayrı, kendi başına çalışan bir sayfa: ana sayfadan bağlantı verilmiyor ve arama motorlarına kapalı (`noindex`).

Böcekler, odalar ve eşyalar kodla çizildi (SVG); sayfada fotoğraf yok.

Adres (bu klasör `main` dalına alındıktan sonra): https://enesthehacker.github.io/site/bocek/

## Nasıl oynanır

- Sol üstten böceği seç: **Diva** ya da **Çirkin**. Düğmede kırmızı nokta varsa o böceğin bir şeye ihtiyacı var, mavi nokta varsa uyuyor.
- Üstteki dört çubuk: **Tokluk**, **Temizlik**, **Enerji**, **Keyif**. Zamanla azalırlar. Sayfa kapalıyken de yavaşça azalırlar ama 8'in altına inmezler.
- Alttan odayı seç (klavyede 1–6):
  - **Mutfak**: Yiyeceği basılı tutup böceğin ağzına sürükle (yaklaşınca ağzını açar) ya da yiyeceğe dokun. Diva kırıntı, bayat simit, çöp pizza, lahmacun, kokoreç ve muz kabuğu yemez; çok acıkınca gizlice yiyebilir. Çirkin her şeyi yer, bir tek smoothie'yi sevmez. Çöp pizza, kokoreç ve muz kabuğu biraz da kirletir.
  - **Banyo**: **Sabun**'u seç, parmağınla (ya da fareyle) böceğin üstünde gezdirip köpürt, sonra **Duş**'a bas. Köpük ne kadar çoksa o kadar temizlenir. **Parfüm** keyif verir.
  - **Yatak**: Işığı kapatınca uyur, enerjisi dolar. Enerjisi dolunca kendi uyanır; erken uyandırırsan huysuzlanır.
  - **Oyun**: İki mini oyun var. Oynamak enerji harcar, enerjisi çok düşükse oynamaz.
    - **Terlik Yağmuru**: Annen terlik ve böcek ilacı atıyor. Böceği sağa sola kaydırarak (ya da ok tuşlarıyla) kaç, altın ve yemek topla. 3 canın var.
    - **Çay Doldur**: Düğmeyi basılı tut, ince belli bardağa çay dolsun; pembe çizgiye ne kadar yakın bırakırsan o kadar altın kazanırsın. Taşırırsan hiç alamazsın. 5 tur.
  - **Dolap**: Altınla aksesuar al ve tak. Takılı olana bir daha dokunursan çıkar. Diva kasket, altın zincir, inek gözlük ve parti şapkası takmaz.
  - **Buluşma**: İkisi aynı otobüste. Çirkin, Diva'nın gönlünü çalmaya çalışıyor; bir hamle seç: iltifat et, çiçek ver, çay ısmarla, şarkı söyle, mesaj at, göz kırp. Çirkin temiz ve şıksa, Diva'nın keyfi yerindeyse ilgi daha çok artar. Çirkin kirliyse Diva yanına bile yaklaşmaz. İlgi %10, %25, %50, %75 ve %100 olunca bir şey olur. Çirkin'e göre ilgi baştan beri %100.
- Böceğe dokunursan bir şey söyler. Arada öteki böcek kenardan kafasını uzatıp laf atar.
- Sağ üstteki düğme sesi açıp kapatır (M). Sesler oyunun içinde üretiliyor, ses dosyası yok.
- Her şey tarayıcıda saklanır; sayfayı kapatıp açınca kaldığın yerden devam edersin.

## Lafları değiştirmek

Bütün laflar `sozler.js` içinde. `diva` ve `cirkin` bölümlerinde:

- `merhaba` oda değişince ya da böcek seçilince, `bos` boşta, `ac`, `kirli`, `yorgun`, `sikkin` bir şeye ihtiyacı olunca söyledikleri
- `dokun` dokununca, `ye` yiyecek yiyince (her yiyeceğin kendi lafı), `yemez` yemediği yiyecekler, `doydum` doyunca
- `sabun`, `dus`, `dusSabunsuz`, `parfum` banyoda, `uyu`, `uykuda`, `uyan`, `uyanSinirli` yatakta
- `giy` aksesuar takınca, `cikar` çıkarınca, Diva'nın `giymez` bölümü takmadıkları
- `oyunIyi`, `oyunKotu`, `yorgunOyun`, `paraYok`
- Diva'nın `bakis` bölümü kenardan Çirkin'e baktığında, Çirkin'in `bakis` ve `cevap` bölümleri Diva'ya baktığında ve ona cevap verdiğinde söylenenler

En alttaki ortak bölümler: `bulusma` her hamle için üç satırlık sahneler (Çirkin, Diva, Çirkin'in kendi kendine yorumu), `kirliBulusma` ve `sikkinBulusma` Diva'nın kirli ya da keyifsiz olduğu zamanki cevapları, `esik` ilgi eşiklerinde söylenenler, `cayOyunu` ve `terlik` mini oyunlarda söylenenler. Satır ekleyip silebilirsin; aynı satır üst üste gelmez.

## Bir şeyi değiştirmek

- Yiyecekler `oyun.js` içinde `FOODS`: `price` fiyat, `tok` tokluk, `keyif` keyif, `kir` kirletme. Diva'nın yediklerinde `diva: true` yazar, Çirkin'in yemediğinde `cirkin: false`.
- Aksesuarlar `cizim.js` içinde `ACC` (ad, fiyat, çizim, böceğin neresine oturduğu). Diva'nın takmadıkları `oyun.js` içinde `DIVA_NO`, buluşmada Çirkin'e artı yazdıranlar `NICE`.
- Buluşma hamleleri `oyun.js` içinde `ACTS`: `price` fiyat, `gain` ilgiye eklenen.
- Çubukların ne kadar hızlı azaldığı `oyun.js` içinde `RATE` (saniyede). Oyun ilk açıldığındaki altın ve çubuklar `fresh()` içinde.
- Çizimler `cizim.js` içinde: böcekler `bug`, kafalar `head`, gözler `divaEye` ve `cirkinEye`, ağızlar `divaMouth` ve `cirkinMouth`, kol duruşları `POSES`, odalar `ROOMS`, yiyecekler `FOOD_ART`.
- Mini oyunlar `oyunlar.js` içinde.
- Kayıt anahtarı `diva-cirkin-v1`; değiştirirsen herkesin kaydı silinir.
- Bir dosyayı değiştirdikten sonra `index.html` içindeki bütün `?v=1` yazılarını bir artır (`?v=2` gibi). Böylece oyunu daha önce açmış telefonlar eski dosyaları kullanmaz, yeni hâlini indirir. Önizleme resmini (`img/og.jpg`) değiştirdiysen de bu sayıyı artır.

## Dosyalar

| Dosya | Ne işe yarar |
| --- | --- |
| `index.html` | Sayfa |
| `style.css` | Tasarım |
| `oyun.js` | Oyun: çubuklar, odalar, besleme, banyo, uyku, dolap, buluşma, konuşma, kayıt, sesler |
| `oyunlar.js` | Mini oyunlar: Terlik Yağmuru ve Çay Doldur |
| `sozler.js` | Diva'nın ve Çirkin'in lafları |
| `cizim.js` | Çizimler: iki böcek, yüz ifadeleri, aksesuarlar, yiyecekler, odalar, simgeler |
| `img/og.jpg`, `img/icon.png` | Link paylaşınca çıkan önizleme ve sekme simgesi |
| `fonts/` | Grandstander ve Nunito yazı tipleri (SIL Open Font License) |

## Adres değişirse

Depo `enesarslan` adına taşınırsa `index.html` içindeki `og:image` adresini `https://enesthehacker.github.io/enesarslan/bocek/img/og.jpg?v=1` yap. Yoksa WhatsApp gibi yerlerde link paylaşılınca önizleme resmi çıkmaz.
