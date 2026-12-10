# Kankayı Döv!

“Kanka loldeyim” diyen kankaya kıça tekme, şaplak ve yumruk atılan küçük bir tarayıcı oyunu. Ana siteden ayrı, kendi başına çalışan bir sayfa: ana sayfadan bağlantı verilmiyor ve arama motorlarına kapalı (`noindex`).

Adres (bu klasör `main` dalına alındıktan sonra): https://enesthehacker.github.io/site/kanka/

## Nasıl oynanır

- Aşağıdan modu seç: **Kıça Tekme**, **Şaplak**, **Yumruk** (klavyede 1, 2, 3).
- Kankaya tıkla ya da dokun. Her darbe borçtan biraz tahsil eder; 5.000 ₺ dolunca borç kapanır, sonra yeni borç açılır.
- Hızlı vurursan kombo yaparsın. Tekmeyle uçarken bir tekme daha atarsan havada kalır.
- Sağ üstteki düğmeler efekt seslerini (M) ve kankanın sesini (V) açıp kapatır. Cihazda Türkçe ses varsa kanka laflarını sesli söyler.
- Boşluk tuşu rastgele bir yere vurur.

## Lafları değiştirmek

`sozler.js` dosyasını aç. `ana` durmadan tekrarladığı laflar, `ekstra` arada karışanlar, `tekme`, `saplak`, `yumruk` ve diğerleri vurunca bağırdıkları. `t` balonda yazan, `s` sesli okunan hali (yoksa `t` okunur).

## Dosyalar

| Dosya | Ne işe yarar |
| --- | --- |
| `index.html` | Sayfa |
| `style.css` | Tasarım |
| `game.js` | Oyun: fizik, vuruşlar, efektler, sesler, konuşma |
| `sozler.js` | Kankanın lafları |
| `img/body.webp`, `img/head.webp`, `img/neck.webp` | Fotoğraftan kesilen kanka: gövde, sallanan kafa, boyun |
| `img/bg.webp` | Kankanın silindiği, bulanıklaştırılmış Boğaz manzarası |
| `img/glove.svg`, `img/hand.svg`, `img/boot.svg` | Eldiven, el, bot |
| `img/og.jpg`, `img/icon.png` | Link paylaşınca çıkan önizleme ve sekme simgesi |
| `fonts/` | Bangers ve Patrick Hand yazı tipleri (SIL Open Font License) |

## Adres değişirse

Depo `enesarslan` adına taşınırsa `index.html` içindeki `og:image` adresini `https://enesthehacker.github.io/enesarslan/kanka/img/og.jpg` yap. Yoksa WhatsApp gibi yerlerde link paylaşılınca önizleme resmi çıkmaz.
