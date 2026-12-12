# Erdal'ı Dövmece

“Kanka loldeyim” diyen Erdal'a kıça tekme, şaplak ve yumruk atılan, bir de cevizlerine vurulan küçük bir tarayıcı oyunu. Ana siteden ayrı, kendi başına çalışan bir sayfa: ana sayfadan bağlantı verilmiyor ve arama motorlarına kapalı (`noindex`).

Adres: https://enesthehacker.github.io/site/kanka/

## Nasıl oynanır

- Aşağıdan modu seç: **Kıça Tekme**, **Şaplak**, **Yumruk**, **Cevizlere** (klavyede 1, 2, 3, 4).
- Erdal'a tıkla ya da dokun. Her darbe borçtan biraz tahsil eder; 5.000 ₺ dolunca borç kapanır, sonra yeni borç açılır.
- Hızlı vurursan kombo yaparsın. Tekmeyle uçarken bir tekme daha atarsan havada kalır.
- **Cevizlere** modunda nereye dokunursan dokun, bot aşağıdan gelip bel altına vurur. Erdal iki büklüm olur, yüzü yeşerir, gözünden yaş gelir ve ince sesle bağırır. Bu modda kamera biraz geri çekilir ki bel altı görünsün.
- Sağ üstteki düğmeler efekt seslerini (M) ve Erdal'ın sesini (V) açıp kapatır. Cihazda Türkçe ses varsa Erdal laflarını sesli söyler.
- Boşluk tuşu rastgele bir yere vurur.

## Lafları değiştirmek

`sozler.js` dosyasını aç. `ana` durmadan tekrarladığı laflar, `ekstra` arada karışanlar, `tekme`, `saplak`, `yumruk`, `ceviz` ve diğerleri vurunca bağırdıkları. `t` balonda yazan, `s` sesli okunan hali (yoksa `t` okunur).

## Dosyalar

| Dosya | Ne işe yarar |
| --- | --- |
| `index.html` | Sayfa |
| `style.css` | Tasarım |
| `game.js` | Oyun: fizik, vuruşlar, efektler, sesler, konuşma |
| `sozler.js` | Erdal'ın lafları |
| `img/body.webp`, `img/head.webp`, `img/neck.webp` | Fotoğraftan kesilen Erdal: gövde, sallanan kafa, boyun |
| `img/bg.webp` | Erdal'ın silindiği, bulanıklaştırılmış Boğaz manzarası |
| `img/glove.svg`, `img/hand.svg`, `img/boot.svg`, `img/ceviz.svg` | Eldiven, el, bot ve ceviz simgesi |
| `img/og.jpg`, `img/icon.png` | Link paylaşınca çıkan önizleme ve sekme simgesi |
| `fonts/` | Bangers ve Patrick Hand yazı tipleri (SIL Open Font License) |

## Adres değişirse

Depo `enesarslan` adına taşınırsa `index.html` içindeki `og:image` adresini `https://enesthehacker.github.io/enesarslan/kanka/img/og.jpg` yap. Yoksa WhatsApp gibi yerlerde link paylaşılınca önizleme resmi çıkmaz.
