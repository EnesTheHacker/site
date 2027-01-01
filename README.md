# Kişisel site

Enes Arslan'ın kişisel sitesi. Netlify ile yayınlanır: https://enesarslan81.netlify.app/

Aynı dosyalar GitHub Pages'te de açık: https://enesthehacker.github.io/site/

## Netlify

Netlify projesi (`enesarslan81`) GitHub'a bağlı değil: dosyalar Netlify'a elle yüklenir. `index.html`, `foto.jpg` ve `foto-kesik.webp` birlikte yüklenir. Admin panelinden yapılan değişiklikler Netlify'a kendiliğinden gitmez.

Otomatik olsun istenirse Netlify'da projeye girip **Project configuration** → **Build & deploy** → **Continuous deployment** → **Link repository** ile `EnesTheHacker/site` deposu bağlanır. Ayarlar `netlify.toml` dosyasından gelir. Bundan sonra GitHub'a giden her değişiklik Netlify'da da yayınlanır.

## Siteyi düzenlemek

https://enesthehacker.github.io/site/admin/ adresini aç ve GitHub anahtarınla giriş yap. Yazıları, özgeçmişi, fotoğrafı ve sosyal medya hesaplarını orada değiştirip **Kaydet ve yayınla**'ya bas. GitHub'daki site 1–2 dakika içinde güncellenir.

Anahtar (fine-grained personal access token) şöyle alınır:

1. https://github.com/settings/personal-access-tokens/new sayfasını aç.
2. **Repository access**: Only select repositories → `EnesTheHacker/site`.
3. **Permissions** → **Contents**: Read and write.
4. **Generate token**'a bas ve anahtarı admin sayfasına yapıştır.

Anahtarı kimseyle paylaşma. Kaybolursa ya da biri görürse aynı GitHub sayfasından sil ve yenisini oluştur.

## Dosyalar

| Dosya | Ne işe yarar |
| --- | --- |
| `content.json` | Sitedeki bütün yazılar ve bağlantılar |
| `render.js` | Tasarım: `content.json`'dan `index.html`'i üretir |
| `index.html` | Yayınlanan sayfa. Elle düzenleme, her kayıtta yeniden üretilir |
| `admin/index.html` | Düzenleme paneli |
| `build.js` | `node build.js` ile `index.html`'i bilgisayarda yeniden üretir |
| `foto.jpg` | Profil fotoğrafı (paylaşım önizlemesinde ve admin panelinde görünür) |
| `foto-kesik.webp` | Fotoğrafın arka planı kaldırılmış hâli. Sitenin üst bölümünde ismin önünde durur |
| `netlify.toml` | Netlify ayarları |

Admin panelinden yeni fotoğraf yüklenince `content.json`'daki `photoCut` silinir ve sitede yeni fotoğraf kendi arka planıyla görünür.

## Tasarım

Site Apple'ın tasarım diliyle yapıldı ve tamamı `render.js` içindedir. Yazı tipi Apple cihazlarında sistemin kendi yazı tipi (SF Pro), diğerlerinde Inter'dir.

**Açık ve siyah tema:** Site önce cihazın ayarını izler. Üst menüdeki ay/güneş düğmesi temayı değiştirir ve seçim o tarayıcıda hatırlanır. Düğmeye ikinci kez basınca site yeniden cihazın ayarını izler.

Bazı görseller metne göre kendiliğinden seçilir:

| Nerede | Metinde ne geçerse | Ne görünür |
| --- | --- | --- |
| Özgeçmiş | güvenlik, eğitmen, turizm, danışma, yazılım… | O işe uyan renkli simge |
| Yetenekler | Python, Flask, yazılım | Kod penceresi |
| Yetenekler | sosyal medya, video, içerik | Telefon ve kurgu şeridi |
| Yetenekler | sertifika, belge, sürücü | Cüzdan kartları. Her belgeyi virgülle ayır |
| Diller | A1–C2 ya da Ana dil | Halkanın doluluğu |

Hakkımda bölümündeki "merhaba, hallo, hello" yazısı da Diller listesinden gelir.

## Alan adı

Site daha önce `enesarslan.int.yt` adresindeydi. int.yt'nin iki ad sunucusu (dns2.int.yt, dns3.int.yt) bu adresi tanımadığı için site çoğu zaman açılmıyordu, bu yüzden taşındı. Netlify'da kendi alan adını kullanmak istersen **Domain management** bölümünden ekleyebilirsin; sonra `content.json`'daki `domain` değerini o adres yap.
