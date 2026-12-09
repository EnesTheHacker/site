# enesarslan.int.yt

Enes Arslan'ın kişisel sitesi. GitHub Pages ile yayınlanır: https://enesarslan.int.yt

## Siteyi düzenlemek

https://enesarslan.int.yt/admin/ adresini aç ve GitHub anahtarınla giriş yap. Yazıları, özgeçmişi, fotoğrafı ve sosyal medya hesaplarını orada değiştirip **Kaydet ve yayınla**'ya bas. Site 1–2 dakika içinde güncellenir.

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
| `foto.jpg` | Profil fotoğrafı |
| `CNAME` | Alan adı |
