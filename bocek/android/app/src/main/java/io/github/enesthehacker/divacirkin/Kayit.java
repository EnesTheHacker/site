package io.github.enesthehacker.divacirkin;

import android.annotation.SuppressLint;
import android.content.Context;
import android.content.SharedPreferences;
import android.webkit.JavascriptInterface;

/**
 * Oyun kaydını telefona yazar. Oyun kaydını tarayıcı belleğine (localStorage) de yazıyor;
 * bu ikinci kopya, uygulama aniden kapatılsa bile son hâlin kaybolmamasını sağlar.
 * Oyun açılırken ikisinden yeni olanı kullanır (oyun.js: loadSaved).
 * JavaScript'te window.DivaApp olarak görünür.
 */
final class Kayit {
    static final String DOSYA = "kayit";
    static final String ANAHTAR = "oyun";
    /** Bir kayıt birkaç KB; bundan büyüğü bir hatadır, yazılmaz. */
    static final int EN_BUYUK = 512 * 1024;

    private final SharedPreferences tercihler;

    Kayit(Context context) {
        tercihler = context.getApplicationContext().getSharedPreferences(DOSYA, Context.MODE_PRIVATE);
    }

    @JavascriptInterface
    public String oku() {
        return tercihler.getString(ANAHTAR, "");
    }

    // JavaScript köprüsü arka plandaki kendi iş parçacığında çalışır; commit orada güvenle beklenebilir
    @SuppressLint("ApplySharedPref")
    @JavascriptInterface
    public void yaz(String json) {
        if (json == null || json.isEmpty() || json.length() > EN_BUYUK) return;
        tercihler.edit().putString(ANAHTAR, json).commit();
    }
}
