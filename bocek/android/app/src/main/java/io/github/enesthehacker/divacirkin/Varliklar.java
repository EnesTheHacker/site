package io.github.enesthehacker.divacirkin;

import android.content.res.AssetManager;
import android.net.Uri;
import android.webkit.WebResourceResponse;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;

/**
 * Oyunun dosyalarını (assets/www) WebView'e verir.
 * Sayfa https://appassets.androidplatform.net/ adresinden açılır: bu adres Android'in bu iş için
 * ayırdığı, internette karşılığı olmayan bir adrestir. Böylece kayıt (localStorage) ve yazı tipleri
 * normal bir sitedeki gibi çalışır, internet gerekmez.
 */
final class Varliklar {
    static final String HOST = "appassets.androidplatform.net";
    static final String ORIGIN = "https://" + HOST + "/";
    static final String KLASOR = "www/";

    private final AssetManager assets;

    Varliklar(AssetManager assets) {
        this.assets = assets;
    }

    /** Adres oyunun kendi adresi mi? */
    static boolean oyunAdresi(Uri adres) {
        return adres != null && "https".equalsIgnoreCase(adres.getScheme()) && HOST.equalsIgnoreCase(adres.getHost());
    }

    /**
     * Oyunun dosyasını verir. Oyun internete çıkmaz: başka bir sitenin adresi istenirse boş yanıt döner.
     * data: gibi ağ dışı adreslerde null döner, onları WebView kendisi halleder.
     */
    WebResourceResponse yanit(Uri adres) {
        if (adres == null) return null;
        String sema = adres.getScheme();
        if (!"https".equalsIgnoreCase(sema) && !"http".equalsIgnoreCase(sema)) return null;
        if (!oyunAdresi(adres)) return bos(403, "Forbidden");
        String yol = yol(adres.getPath());
        if (yol == null) return bos(404, "Not Found");
        try {
            InputStream veri = assets.open(KLASOR + yol);
            String tur = tur(yol);
            return new WebResourceResponse(tur, metin(tur) ? "utf-8" : null, 200, "OK", basliklar(), veri);
        } catch (IOException e) {
            return bos(404, "Not Found");
        }
    }

    private static WebResourceResponse bos(int kod, String neden) {
        return new WebResourceResponse("text/plain", "utf-8", kod, neden, basliklar(), new ByteArrayInputStream(new byte[0]));
    }

    private static Map<String, String> basliklar() {
        Map<String, String> b = new HashMap<>();
        b.put("Cache-Control", "no-cache");
        return b;
    }

    /**
     * Adresteki yolu assets içindeki dosya adına çevirir: "/" → "index.html", "/img/icon.png" → "img/icon.png".
     * "..", boş parça ya da ters bölü içeren yollar reddedilir (null).
     */
    static String yol(String path) {
        if (path == null || path.isEmpty() || path.equals("/")) return "index.html";
        String p = path.startsWith("/") ? path.substring(1) : path;
        if (p.endsWith("/")) p = p + "index.html";
        if (p.indexOf('\\') >= 0 || p.indexOf('\0') >= 0) return null;
        for (String parca : p.split("/", -1)) {
            if (parca.isEmpty() || parca.equals(".") || parca.equals("..")) return null;
        }
        return p;
    }

    /** Dosya uzantısına göre içerik türü. */
    static String tur(String yol) {
        int nokta = yol.lastIndexOf('.');
        String uz = nokta < 0 ? "" : yol.substring(nokta + 1).toLowerCase(Locale.ROOT);
        switch (uz) {
            case "html": return "text/html";
            case "js": return "text/javascript";
            case "css": return "text/css";
            case "json": return "application/json";
            case "txt": return "text/plain";
            case "svg": return "image/svg+xml";
            case "png": return "image/png";
            case "jpg":
            case "jpeg": return "image/jpeg";
            case "webp": return "image/webp";
            case "woff2": return "font/woff2";
            case "woff": return "font/woff";
            default: return "application/octet-stream";
        }
    }

    static boolean metin(String tur) {
        return tur.startsWith("text/") || tur.equals("application/json") || tur.equals("image/svg+xml");
    }
}
