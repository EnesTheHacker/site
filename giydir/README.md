# Kombin Yap!

Saçını, makyajını, ojesini, kıyafetini, takılarını ve arka planı seçerek bebeği giydirdiğin küçük bir tarayıcı oyunu. Yanında kedisi Fostır oturuyor; onu da giydirebiliyorsun. Ana siteden ayrı, kendi başına çalışan bir sayfa: ana sayfadan bağlantı verilmiyor ve arama motorlarına kapalı (`noindex`).

Bebek, Fostır ve kıyafetler kodla çizildi (SVG); sayfada fotoğraf yok.

Adres (bu klasör `main` dalına alındıktan sonra): https://enesthehacker.github.io/site/giydir/

## Nasıl oynanır

- Sekmelerden bir bölüm seç: **Saç**, **Makyaj**, **Tırnak**, **Üst**, **Alt**, **Elbise**, **Ceket**, **Ayakkabı**, **Takı**, **Aksesuar**, **Fostır**, **Arka plan**. Telefonda sekmeler altta, bilgisayarda sağda.
- Bir parçaya dokununca bebeğe giydirilir. Seçili parçaya tekrar dokunursan ya da **Yok**'u seçersen çıkar.
- Seçili parçanın altındaki renklerden rengini değiştirebilirsin.
- Elbise seçince üst ve alt çıkar. Elbiseyken üst ya da alt seçersen elbise çıkar, önceki kıyafetin geri gelir.
- Tayt ve deri pantolon botun ve çizmenin, kot pantolon çizmenin içine girer.
- **Tırnak** sekmesinde oje rengini, deseni ve tırnak şeklini seçersin. Fransız, kalpli, çiçekli gibi iki renkli desenlerde **Desen rengi** de çıkar. Bu sekme açıkken sol tarafta elin yakından görünür.
- **Fostır** sekmesinde kediye kıyafet, tasma ya da papyon, şapka ya da taç ve gözlük seçersin; her birinin rengi değişir. Bu sekme açıkken Fostır solda büyük görünür. En üstteki **Yok** onu sahneden kaldırır, bir kıyafet seçince geri gelir. Sahnedeki Fostır'a dokunursan miyavlar.
- Sağ üstteki düğmeler: **Rastgele** (R) bebeğe ve Fostır'a rastgele kombin yapar, **Baştan** ilk kombine döner, **Ses** (M) efekt seslerini açıp kapatır, **Kaydet** kombinin fotoğrafını PNG olarak indirir. Telefon destekliyorsa **Paylaş** düğmesi de çıkar.
- Kombin tarayıcıda saklanır; sayfayı kapatıp açınca kaldığın yerden devam edersin.

## Neler var

- 8 saç modeli, 9 saç rengi
- 7 ruj, 7 göz farı, 3 allık
- Tırnak: 17 oje rengi (altın ve gümüş metalik dahil), 13 desen (düz, Fransız, ombre, simli, puantiye, kalpli, yıldızlı, çiçekli, çizgili, taşlı, yarım ay, leopar, mermer), 5 şekil (oval, kısa, kare, badem, sivri)
- 9 üst, 7 elbise, 6 ceket, 6 ayakkabı
- 16 alt: 10 pantolon (kot, İspanyol paça, yırtık mom jean, kumaş, kadife, bol paça, kargo, eşofman altı, tayt, deri), kot şort ve 5 etek
- 5 kolye, 5 küpe, 3 saat ve bileklik
- 7 taç ve şapka, 3 gözlük, 4 çanta
- 6 arka plan: giyinme odası, kafe, Boğaz, parti, bahar, podyum
- Fostır için 6 kıyafet (örgü kazak, kapüşonlu, tütü elbise, yağmurluk, denizci, pelerin), 5 tasma ve papyon (zilli tasma, papyon, fular, kurdele, inci kolye), 6 şapka ve taç (taç, fiyonk, bere, parti şapkası, çiçek taç, silindir şapka), 3 gözlük

## Bir şeyi değiştirmek

- Kıyafetler, ayakkabılar, takılar ve aksesuarlar `items.js` içinde. Her parçanın `name` (görünen adı), `c` (ilk rengi) ve `parts` (çizimi) var. Bir parçanın ilk rengini değiştirmek için `c` değerini değiştir.
- Oje renkleri `NAILS`, desenler `ART`, tırnak şekilleri `SHAPES` adıyla `nails.js` içinde. Oje renginin adını ya da tonunu oradan değiştirebilirsin.
- Saç modelleri `HAIRS`, saç renkleri `HAIR_COLORS`, ruj, far ve allık renkleri `LIPS`, `SHADOWS`, `BLUSH` adıyla `doll.js` içinde.
- Fostır'ın çizimi ve kıyafetleri `pet.js` içinde. Tüy renkleri `FUR`, sahnedeki yeri `AT`, kıyafetleri `ITEMS` adıyla duruyor.
- Arka planlar `scenes.js` içinde.
- Oyun ilk açıldığında bebeğin üstündeki kombin `game.js` içindeki `DEFAULT`, bebeğin balonda söyledikleri `SAYINGS`.
- Oyunun adı `index.html` içinde üç yerde (`<title>`, `og:title`, `<h1>`) ve `game.js` içinde, kaydedilen fotoğrafın köşesine yazılan `Kombin Yap!` yazısında geçiyor.
- Bir dosyayı değiştirdikten sonra `index.html` içindeki bütün `?v=4` yazılarını bir artır (`?v=5` gibi). Böylece oyunu daha önce açmış telefonlar eski dosyaları kullanmaz, yeni hâlini indirir. Önizleme resmini (`img/og.jpg`) değiştirdiysen de bu sayıyı artır.

## Dosyalar

| Dosya | Ne işe yarar |
| --- | --- |
| `index.html` | Sayfa |
| `style.css` | Tasarım |
| `doll.js` | Bebek: vücut, yüz, makyaj, saç modelleri |
| `wardrobe.js` | Kıyafetleri vücuda oturtan çizim yardımcıları |
| `nails.js` | Tırnaklar: oje renkleri, desenler, şekiller, yakın çekim el |
| `items.js` | Kıyafetler, ayakkabılar, takılar, aksesuarlar |
| `pet.js` | Fostır: kedinin çizimi, kıyafetleri, tasmaları, şapkaları, gözlükleri |
| `scenes.js` | Arka planlar |
| `game.js` | Oyun: sekmeler, seçim, renkler, rastgele kombin, konuşma balonu, Fostır'ın miyavlaması, sesler, fotoğraf kaydetme |
| `img/og.jpg`, `img/icon.png` | Link paylaşınca çıkan önizleme ve sekme simgesi |
| `fonts/` | Pacifico ve Baloo 2 yazı tipleri (SIL Open Font License) |

## Adres değişirse

Depo `enesarslan` adına taşınırsa `index.html` içindeki `og:image` adresini `https://enesthehacker.github.io/enesarslan/giydir/img/og.jpg` yap. Yoksa WhatsApp gibi yerlerde link paylaşılınca önizleme resmi çıkmaz.
