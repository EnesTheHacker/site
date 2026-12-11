# 🏁 GAZLA! — Boyes vs Hasan Gardaş

Beyaz Mazda ile Siyah Alfa Romeo arasındaki efsanevi **Düzce → Ankara** yarışı.  
Tek oyunculu veya aynı ekranda iki kişilik (yüz yüze) mod.

🔗 **Oyun adresi:** https://enesthehacker.github.io/site/yaris/

---

## Nasıl oynanır?

### ⌨️ Klavye

| Eylem | Boyes (Sol / Tek oyuncu) | Hasan (Sağ) |
|---|---|---|
| Gaz | `W` | `↑` |
| Fren / Geri | `S` | `↓` |
| Direksiyon | `A` / `D` | `←` / `→` |
| Nitro | `Boşluk` / `Shift Sol` | `Enter` / `Shift Sağ` |
| Korna | `Q` / `H` | `Ctrl Sağ` |

### 📱 Dokunmatik

Ekranın sol/sağ alt köşesindeki pedaller ile oynanır.  
Portre modda iki oyuncu üst-alt şeklinde oturarak (telefonu aralarına koyarak) oynayabilir.

### 🎮 Gamepad

Sol analog: direksiyon · RT/A: gaz · LT/B: fren · X/RB: nitro · Y/LB: korna

---

## Özellikler

- **Pseudo-3D** segment tabanlı yarış motoru
- **Düzce → Bolu (kısa)** ve **Düzce → Ankara (uzun)** rotaları
- Gündüz / Akşam / Gece ışık modları
- Kar, tünel, dağ geçidi, bozkır bölümleri
- Gerçekçi trafik, korna, makas sistemi
- Nitro + taslama (çekiş) mekaniği
- Web Audio sentezlenmiş motor sesi ve müzik
- Yerel yüksek skor kaydı

---

## Oyundaki verileri değiştirmek

`js/data.js` dosyasındaki şu satırlar düzenlenebilir:

```js
// Araç istatistikleri
Y.CARS = {
  mazda: { vmax: .955, accel: 1.1, steer: 1.1, grip: 1.16, nitro: 1.14 },
  alfa:  { vmax: 1.0,  accel: 1.0, steer: 1.0, grip: 1.0,  nitro: 1.0  },
};

// AI zorluk seviyeleri
Y.DIFF = {
  kolay:  { label: 'Kolay',  base: 0.93, ... },
  normal: { label: 'Normal', base: 1.12, ... },
  zor:    { label: 'Zor',    base: 1.20, ... },
};
```

---

## Dosyalar

| Dosya | İçerik |
|---|---|
| `index.html` | Ana sayfa, menüler, HTML iskelet |
| `style.css` | Tüm stiller |
| `js/main.js` | Oyun döngüsü, giriş, menüler |
| `js/sim.js` | Fizik, yapay zeka, trafik |
| `js/render.js` | Pseudo-3D sahne renderlayıcı |
| `js/art.js` | Araç ve yol grafikleri |
| `js/track.js` | Pist ve bölüm tanımları |
| `js/hud.js` | HUD, efektler, göstergeler |
| `js/audio.js` | Web Audio motor sesi ve efektler |
| `js/data.js` | Araç/zorluk/diyalog verileri |
| `js/util.js` | Yardımcı sabitler ve fonksiyonlar |
| `img/` | Araç ve karakter görselleri |
| `fonts/` | Russo One & Chakra Petch yazı tipleri |

---

## Adres değişirse

`index.html` içindeki `og:image` meta etiketini güncelle:

```html
<meta property="og:image" content="https://YENİ-ADRES/yaris/img/og.jpg">
```
