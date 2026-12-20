# Kişisel site

Enes Arslan'ın kişisel sitesi. Netlify ile yayınlanır: https://enesarslan.netlify.app/

Aynı dosyalar GitHub Pages'te de açık: https://enesthehacker.github.io/site/

## Netlify'a bağlamak (bir kere yapılır)

1. https://app.netlify.com adresinde **GitHub ile giriş yap**.
2. **Add new project** → **Import an existing project** → **GitHub**'ı seç ve `EnesTheHacker/site` deposuna izin ver.
3. Ayarlar `netlify.toml` dosyasından gelir: derleme komutu yok, yayın klasörü deponun kökü. Proje adına `enesarslan` yazıp **Deploy**'a bas.

Bundan sonra GitHub'a giden her değişiklik, admin panelinden yapılanlar da, Netlify'da kendiliğinden yayınlanır.

## Siteyi düzenlemek

https://enesarslan.netlify.app/admin/ adresini aç ve GitHub anahtarınla giriş yap. Yazıları, özgeçmişi, fotoğrafı ve sosyal medya hesaplarını orada değiştirip **Kaydet ve yayınla**'ya bas. Site 1–2 dakika içinde güncellenir.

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

## Alan adı

Site daha önce `enesarslan.int.yt` adresindeydi. int.yt'nin iki ad sunucusu (dns2.int.yt, dns3.int.yt) bu adresi tanımadığı için site çoğu zaman açılmıyordu, bu yüzden taşındı. Netlify'da kendi alan adını kullanmak istersen **Domain management** bölümünden ekleyebilirsin; sonra `content.json`'daki `domain` değerini o adres yap.
