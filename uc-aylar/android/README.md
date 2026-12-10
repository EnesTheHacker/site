# Üç Aylar Defteri: Android uygulaması

`../index.html` sayfasını bir WebView içinde açan küçük bir Android uygulaması. Kayıtlar telefonda saklanır, internet gerekmez. Web sürümünden farklı olarak her gün seçilen saatte günün sözüyle bir bildirim gönderir (ilk açılışta 21:00).

## Telefona kurmak

1. `../ucaylar.apk` dosyasını telefona indir ve dokun.
2. Telefon izin isterse, dosyayı açtığın uygulamaya (Chrome, Dosyalar) **bilinmeyen uygulamaları yükleme** izni ver.
3. Play Protect "tanınmayan uygulama" uyarısı gösterirse **Ayrıntılar → Yine de yükle**'ye bas.
4. İlk açılışta bildirim iznine **İzin ver** de.

Android 7.0 ve sonrasında çalışır.

## Derlemek

Gradle gerekmez. JDK 17+, python3, zip, Android build-tools 35 ve API 35 platformu yeter:

```sh
ANDROID_JAR=.../platforms/android-35/android.jar \
BUILD_TOOLS=.../build-tools/35.0.1 \
KEYSTORE=/guvenli/bir/yer/ucaylar.jks KS_PASS=... \
./build.sh
```

Sayfa (`../index.html`) her derlemede yazı tipleri içine gömülerek APK'ya kopyalanır; sayfayı değiştirip yeniden derlemek yeterli.

İmza anahtarı bu herkese açık depoda tutulmaz. Yeni bir sürüm, eskisinden farklı bir anahtarla imzalanırsa eski uygulamayı silmeden kurulmaz: önce uygulamada **Yedekle → Paylaş** ile kayıtlarını sakla, yenisini kurunca **Geri yükle**.

## Dosyalar

| Dosya | Ne işe yarar |
| --- | --- |
| `AndroidManifest.xml` | Uygulama adı, izinler (bildirim, açılışta hatırlatmayı yeniden kurma) |
| `src/.../MainActivity.java` | Sayfayı açan WebView ve sayfanın çağırdığı köprü (kopyala, paylaş, hatırlatma) |
| `src/.../Reminder.java` | Günlük bildirim: zamanlama, telefon yeniden açılınca yeniden kurma |
| `res/` | İkon, tema renkleri, bildirim ikonu |
| `fonts/` | Gömülen yazı tipleri (SIL Open Font License) |
| `make_assets.py`, `build.sh` | Derleme |
