# Mina Giydirmece

Saçını, makyajını, ojesini, kıyafetini, takılarını ve arka planı seçerek Mina'yı giydirdiğin küçük bir tarayıcı oyunu. Yanında kedisi Fostır oturuyor; onu da giydirebiliyorsun. Ana siteden ayrı, kendi başına çalışan bir sayfa: ana sayfadan bağlantı verilmiyor ve arama motorlarına kapalı (`noindex`).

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
- Sahnenin sol altındaki **Böcek ol** (B) düğmesi Mina'yı böcek kıza çevirir: başında uzun antenler ve pembe bir fiyonk, sırtında parlak kahverengi kanatlar olur, iki yanından çıkan fazladan iki kolla bir elinde telefon, ötekinde çay bardağı tutar. Yüzü, saçı, makyajı ve kıyafetleri olduğu gibi kalır, giydirmeye devam edebilirsin. Aynı düğme (**Kız ol**) onu geri çevirir. Böcek hâli de kaydedilir; **Rastgele** onu bozmaz, **Baştan** kıza döndürür.
- Mina her şeyi beğenmez. Beğenmediği bir şey seçilince kaşlarını çatar, dudağını büzer ve "salak" der. Fostır da yağmurluğu ve silindir şapkayı sevmez, tıslar.
- Fostır arada bir çişini yapar: altında sarı bir su birikintisi yayılır, Mina da ona kızar. Birikinti birkaç saniyede kaybolur, kaydedilen fotoğrafa girmez.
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
- Böcek hâli: antenler, pembe fiyonk, sırtta kanatlar, telefon ve çay bardağı tutan fazladan iki kol
- Fostır için 6 kıyafet (örgü kazak, kapüşonlu, tütü elbise, yağmurluk, denizci, pelerin), 5 tasma ve papyon (zilli tasma, papyon, fular, kurdele, inci kolye), 6 şapka ve taç (taç, fiyonk, bere, parti şapkası, çiçek taç, silindir şapka), 3 gözlük

## Bir şeyi değiştirmek

- Kıyafetler, ayakkabılar, takılar ve aksesuarlar `items.js` içinde. Her parçanın `name` (görünen adı), `c` (ilk rengi) ve `parts` (çizimi) var. Bir parçanın ilk rengini değiştirmek için `c` değerini değiştir.
- Oje renkleri `NAILS`, desenler `ART`, tırnak şekilleri `SHAPES` adıyla `nails.js` içinde. Oje renginin adını ya da tonunu oradan değiştirebilirsin.
- Saç modelleri `HAIRS`, saç renkleri `HAIR_COLORS`, ruj, far ve allık renkleri `LIPS`, `SHADOWS`, `BLUSH` adıyla `doll.js` içinde.
- Fostır'ın çizimi ve kıyafetleri `pet.js` içinde. Tüy renkleri `FUR`, sahnedeki yeri `AT`, kıyafetleri `ITEMS` adıyla duruyor.
- Arka planlar `scenes.js` içinde.
- Böcek hâlinin çizimi `bug.js` içinde: kanatlar `wings`, fazladan kollar ve tuttukları telefonla çay bardağı `extraArms`, antenler `antennae`, fiyonk `bow`. Böcekken söyledikleri `game.js` içindeki `SAYINGS.bugOn`, `SAYINGS.bugOff` ve `SAYINGS.bug`.
- Oyun ilk açıldığında bebeğin üstündeki kombin `game.js` içindeki `DEFAULT`, bebeğin balonda söyledikleri `SAYINGS`. Kızınca söyledikleri `SAYINGS.salak`, Fostır'a kızınca söyledikleri `SAYINGS.pee`.
- Mina'nın beğenmedikleri `game.js` içindeki `DISLIKES` listesinde. Her satır `'bölüm:parça': 'söyleyeceği söz'` biçiminde (örneğin `'bottom:esofman': 'Eşofmanla mı çıkayım, salak!'`). Satır ekleyip silerek neleri beğenmeyeceğini değiştirebilirsin; parçaların adları `items.js`, `doll.js` ve `nails.js` içinde.
- Fostır'ın ne sıklıkla çişini yapacağı `game.js` içindeki `schedulePee`: ilki açılıştan 16-28 saniye sonra, sonra her 45-90 saniyede bir.
- Oyunun adı `index.html` içinde üç yerde (`<title>`, `og:title`, `<h1>`) ve `game.js` içinde, kaydedilen fotoğrafın köşesine yazılan `Mina` ve `Giydirmece` yazılarında geçiyor. Kayıt anahtarı (`kombin-yap-v1`) oyunun eski adından kaldı; değiştirirsen herkesin kayıtlı kombini silinir.
- Bir dosyayı değiştirdikten sonra `index.html` içindeki bütün `?v=5` yazılarını bir artır (`?v=6` gibi). Böylece oyunu daha önce açmış telefonlar eski dosyaları kullanmaz, yeni hâlini indirir. Önizleme resmini (`img/og.jpg`) değiştirdiysen de bu sayıyı artır.

## Dosyalar

| Dosya | Ne işe yarar |
| --- | --- |
| `index.html` | Sayfa |
| `style.css` | Tasarım |
| `doll.js` | Bebek: vücut, yüz, makyaj, saç modelleri |
| `wardrobe.js` | Kıyafetleri vücuda oturtan çizim yardımcıları |
| `nails.js` | Tırnaklar: oje renkleri, desenler, şekiller, yakın çekim el |
| `items.js` | Kıyafetler, ayakkabılar, takılar, aksesuarlar |
| `bug.js` | Böcek hâli: antenler, kanatlar, telefon ve çay bardağı tutan fazladan kollar |
| `pet.js` | Fostır: kedinin çizimi, kıyafetleri, tasmaları, şapkaları, gözlükleri |
| `scenes.js` | Arka planlar |
| `game.js` | Oyun: sekmeler, seçim, renkler, rastgele kombin, böcek ol / kız ol, konuşma balonu, Mina'nın beğenmedikleri, Fostır'ın miyavlaması ve çişi, sesler, fotoğraf kaydetme |
| `img/og.jpg`, `img/icon.png` | Link paylaşınca çıkan önizleme ve sekme simgesi |
| `fonts/` | Pacifico ve Baloo 2 yazı tipleri (SIL Open Font License) |

## Adres değişirse

Depo `enesarslan` adına taşınırsa `index.html` içindeki `og:image` adresini `https://enesthehacker.github.io/enesarslan/giydir/img/og.jpg` yap. Yoksa WhatsApp gibi yerlerde link paylaşılınca önizleme resmi çıkmaz.
