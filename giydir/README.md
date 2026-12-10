# Kombin Yap!

Saçını, makyajını, kıyafetini, takılarını ve arka planı seçerek bebeği giydirdiğin küçük bir tarayıcı oyunu. Ana siteden ayrı, kendi başına çalışan bir sayfa: ana sayfadan bağlantı verilmiyor ve arama motorlarına kapalı (`noindex`).

Bebek de kıyafetler de kodla çizildi (SVG); sayfada fotoğraf yok.

Adres (bu klasör `main` dalına alındıktan sonra): https://enesthehacker.github.io/site/giydir/

## Nasıl oynanır

- Sekmelerden bir bölüm seç: **Saç**, **Makyaj**, **Üst**, **Alt**, **Elbise**, **Ceket**, **Ayakkabı**, **Takı**, **Aksesuar**, **Arka plan**. Telefonda sekmeler altta, bilgisayarda sağda.
- Bir parçaya dokununca bebeğe giydirilir. Seçili parçaya tekrar dokunursan ya da **Yok**'u seçersen çıkar.
- Seçili parçanın altındaki renklerden rengini değiştirebilirsin.
- Elbise seçince üst ve alt çıkar. Elbiseyken üst ya da alt seçersen elbise çıkar, önceki kıyafetin geri gelir.
- Sağ üstteki düğmeler: **Rastgele** (R) rastgele kombin yapar, **Baştan** ilk kombine döner, **Ses** (M) efekt seslerini açıp kapatır, **Kaydet** kombinin fotoğrafını PNG olarak indirir. Telefon destekliyorsa **Paylaş** düğmesi de çıkar.
- Kombin tarayıcıda saklanır; sayfayı kapatıp açınca kaldığın yerden devam edersin.

## Neler var

- 8 saç modeli, 9 saç rengi
- 7 ruj, 7 göz farı, 3 allık, 7 oje
- 9 üst, 8 alt, 7 elbise, 6 ceket, 6 ayakkabı
- 5 kolye, 5 küpe, 3 saat ve bileklik
- 7 taç ve şapka, 3 gözlük, 4 çanta
- 6 arka plan: giyinme odası, kafe, Boğaz, parti, bahar, podyum

## Bir şeyi değiştirmek

- Kıyafetler, ayakkabılar, takılar, aksesuarlar ve ojeler `items.js` içinde. Her parçanın `name` (görünen adı), `c` (ilk rengi) ve `parts` (çizimi) var. Bir parçanın ilk rengini değiştirmek için `c` değerini değiştir.
- Saç modelleri `HAIRS`, saç renkleri `HAIR_COLORS`, ruj, far ve allık renkleri `LIPS`, `SHADOWS`, `BLUSH` adıyla `doll.js` içinde.
- Arka planlar `scenes.js` içinde.
- Oyun ilk açıldığında bebeğin üstündeki kombin `game.js` içindeki `DEFAULT`, bebeğin balonda söyledikleri `SAYINGS`.
- Oyunun adı `index.html` içinde üç yerde (`<title>`, `og:title`, `<h1>`) ve `game.js` içinde, kaydedilen fotoğrafın köşesine yazılan `Kombin Yap!` yazısında geçiyor.

## Dosyalar

| Dosya | Ne işe yarar |
| --- | --- |
| `index.html` | Sayfa |
| `style.css` | Tasarım |
| `doll.js` | Bebek: vücut, yüz, makyaj, saç modelleri |
| `wardrobe.js` | Kıyafetleri vücuda oturtan çizim yardımcıları |
| `items.js` | Kıyafetler, ayakkabılar, takılar, aksesuarlar, ojeler |
| `scenes.js` | Arka planlar |
| `game.js` | Oyun: sekmeler, seçim, renkler, rastgele kombin, konuşma balonu, sesler, fotoğraf kaydetme |
| `img/og.jpg`, `img/icon.png` | Link paylaşınca çıkan önizleme ve sekme simgesi |
| `fonts/` | Pacifico ve Baloo 2 yazı tipleri (SIL Open Font License) |

## Adres değişirse

Depo `enesarslan` adına taşınırsa `index.html` içindeki `og:image` adresini `https://enesthehacker.github.io/enesarslan/giydir/img/og.jpg` yap. Yoksa WhatsApp gibi yerlerde link paylaşılınca önizleme resmi çıkmaz.
