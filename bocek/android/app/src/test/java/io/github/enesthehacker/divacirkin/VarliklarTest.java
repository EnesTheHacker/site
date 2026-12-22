package io.github.enesthehacker.divacirkin;

import static org.junit.Assert.assertArrayEquals;
import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;

import android.content.res.AssetManager;
import android.net.Uri;
import android.webkit.WebResourceResponse;

import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.RuntimeEnvironment;
import org.robolectric.annotation.Config;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.util.ArrayList;
import java.util.List;
import java.util.TreeSet;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** Uygulamanın içine konan oyun dosyaları: eksiksiz mi, sitedekiyle aynı mı, doğru veriliyor mu. */
@RunWith(RobolectricTestRunner.class)
@Config(sdk = 36)
public class VarliklarTest {
    private static final String O = Varliklar.ORIGIN;
    private final AssetManager assets = RuntimeEnvironment.getApplication().getAssets();
    private final Varliklar v = new Varliklar(assets);

    private static byte[] oku(InputStream in) throws IOException {
        try (InputStream i = in) {
            ByteArrayOutputStream o = new ByteArrayOutputStream();
            byte[] b = new byte[8192];
            for (int n; (n = i.read(b)) > 0; ) o.write(b, 0, n);
            return o.toByteArray();
        }
    }

    private String metin(String yol) throws IOException {
        WebResourceResponse r = v.yanit(Uri.parse(O + yol));
        assertEquals(yol, 200, r.getStatusCode());
        return new String(oku(r.getData()), StandardCharsets.UTF_8);
    }

    @Test
    public void anaSayfa() throws IOException {
        WebResourceResponse r = v.yanit(Uri.parse(O));
        assertEquals(200, r.getStatusCode());
        assertEquals("text/html", r.getMimeType());
        assertEquals("utf-8", r.getEncoding());
        String html = new String(oku(r.getData()), StandardCharsets.UTF_8);
        assertTrue(html.startsWith("<!DOCTYPE html>"));
        assertTrue(html.contains("oyun.js"));
    }

    @Test
    public void sayfanınIstedigiHerDosyaUygulamada() throws IOException {
        List<String> yollar = new ArrayList<>();
        Matcher m = Pattern.compile("(?:src|href)=\"([^\"#:]+)\"").matcher(metin("index.html"));
        while (m.find()) yollar.add(m.group(1));
        Matcher c = Pattern.compile("url\\(([^)'\":]+)\\)").matcher(metin("style.css"));
        while (c.find()) yollar.add(c.group(1));
        assertTrue("beklenen dosyalar bulunmalı: " + yollar, yollar.size() >= 10);
        for (String yol : new String[]{"style.css?v=3", "eski.js?v=3", "cizim.js?v=3", "sozler.js?v=3", "oyunlar.js?v=3", "oyun.js?v=3"}) {
            assertTrue(yol, yollar.contains(yol));
        }
        for (String yol : yollar) {
            WebResourceResponse r = v.yanit(Uri.parse(O + yol));
            assertEquals(yol, 200, r.getStatusCode());
            String p = yol.replaceAll("\\?.*", "");
            assertEquals(yol, Varliklar.tur(p), r.getMimeType());
            assertTrue(yol + " boş olmamalı", oku(r.getData()).length > 100);
        }
    }

    /** Uygulamadaki oyun, bocek/ klasöründeki (sitedeki) oyunun birebir aynısı; fazlası da yok. */
    @Test
    public void dosyalarSitedekiyleAyni() throws IOException {
        File bocek = new File(System.getProperty("user.dir")).getAbsoluteFile();
        while (bocek != null && !new File(bocek, "oyun.js").isFile()) bocek = bocek.getParentFile();
        assertNotNull("bocek/ klasörü bulunamadı", bocek);

        TreeSet<String> uygulamada = new TreeSet<>();
        listele("", uygulamada);
        TreeSet<String> beklenen = new TreeSet<>();
        for (String ad : new String[]{"index.html", "style.css", "eski.js", "cizim.js", "sozler.js", "oyunlar.js", "oyun.js", "img/icon.png"}) beklenen.add(ad);
        for (File f : new File(bocek, "fonts").listFiles()) beklenen.add("fonts/" + f.getName());
        assertEquals(beklenen, uygulamada);

        for (String ad : uygulamada) {
            byte[] kaynak = Files.readAllBytes(new File(bocek, ad).toPath());
            byte[] icerde = oku(assets.open(Varliklar.KLASOR + ad));
            assertArrayEquals(ad + " sitedekinden farklı", kaynak, icerde);
        }
    }

    private void listele(String alt, TreeSet<String> out) throws IOException {
        String[] adlar = assets.list(Varliklar.KLASOR + alt);
        if (adlar == null) return;
        for (String ad : adlar) {
            String yol = alt.isEmpty() ? ad : alt + "/" + ad;
            String[] ic = assets.list(Varliklar.KLASOR + yol);
            if (ic != null && ic.length > 0) listele(yol, out);
            else out.add(yol);
        }
    }

    @Test
    public void sorguVeBuyukHarfliAdres() {
        assertEquals(200, v.yanit(Uri.parse("https://APPASSETS.androidplatform.net/style.css?v=3")).getStatusCode());
        WebResourceResponse font = v.yanit(Uri.parse(O + "fonts/nunito-latin-800-normal.woff2"));
        assertEquals("font/woff2", font.getMimeType());
        assertNull("yazı tipi metin değil", font.getEncoding());
    }

    @Test
    public void olmayanVeYasakDosyalar() {
        assertEquals(404, v.yanit(Uri.parse(O + "yok.js")).getStatusCode());
        assertEquals(404, v.yanit(Uri.parse(O + "../AndroidManifest.xml")).getStatusCode());
        assertEquals(404, v.yanit(Uri.parse(O + "%2e%2e/AndroidManifest.xml")).getStatusCode());
        assertEquals(404, v.yanit(Uri.parse(O + "README.md")).getStatusCode());
        assertEquals(404, v.yanit(Uri.parse(O + "img/og.jpg")).getStatusCode());
    }

    @Test
    public void oyunInterneteCikmaz() {
        assertEquals(403, v.yanit(Uri.parse("https://example.com/")).getStatusCode());
        assertEquals(403, v.yanit(Uri.parse("http://appassets.androidplatform.net/")).getStatusCode());
        assertEquals(403, v.yanit(Uri.parse("https://enesthehacker.github.io/site/bocek/")).getStatusCode());
        assertNull("data: adreslerini WebView kendisi açar", v.yanit(Uri.parse("data:image/svg+xml,<svg/>")));
        assertNull(v.yanit(null));
        assertTrue(Varliklar.oyunAdresi(Uri.parse(O + "x")));
        assertFalse(Varliklar.oyunAdresi(Uri.parse("https://appassets.androidplatform.net.evil.com/")));
    }
}
