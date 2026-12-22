package io.github.enesthehacker.divacirkin;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;

import org.junit.Test;

/** Adresin dosya adına çevrilmesi ve içerik türleri (Android gerekmez). */
public class VarliklarYolTest {
    @Test
    public void anaSayfa() {
        assertEquals("index.html", Varliklar.yol(null));
        assertEquals("index.html", Varliklar.yol(""));
        assertEquals("index.html", Varliklar.yol("/"));
        assertEquals("index.html", Varliklar.yol("/index.html"));
    }

    @Test
    public void dosyalar() {
        assertEquals("style.css", Varliklar.yol("/style.css"));
        assertEquals("fonts/nunito-latin-800-normal.woff2", Varliklar.yol("/fonts/nunito-latin-800-normal.woff2"));
        assertEquals("img/icon.png", Varliklar.yol("/img/icon.png"));
        assertEquals("fonts/index.html", Varliklar.yol("/fonts/"));
    }

    @Test
    public void klasordenCikmayaCalisanYollarReddedilir() {
        assertNull(Varliklar.yol("/../secret"));
        assertNull(Varliklar.yol("/fonts/../../x"));
        assertNull(Varliklar.yol("/./style.css"));
        assertNull(Varliklar.yol("//style.css"));
        assertNull(Varliklar.yol("/fonts//x.woff2"));
        assertNull(Varliklar.yol("/a\\b"));
        assertNull(Varliklar.yol("/a\0b"));
        assertNull(Varliklar.yol("/.."));
    }

    @Test
    public void icerikTurleri() {
        assertEquals("text/html", Varliklar.tur("index.html"));
        assertEquals("text/javascript", Varliklar.tur("oyun.js"));
        assertEquals("text/css", Varliklar.tur("style.css"));
        assertEquals("font/woff2", Varliklar.tur("fonts/a.woff2"));
        assertEquals("image/png", Varliklar.tur("img/icon.png"));
        assertEquals("image/jpeg", Varliklar.tur("img/og.JPG"));
        assertEquals("text/plain", Varliklar.tur("fonts/OFL-Nunito.txt"));
        assertEquals("application/octet-stream", Varliklar.tur("README"));
        assertTrue(Varliklar.metin("text/css"));
        assertTrue(Varliklar.metin("image/svg+xml"));
        assertFalse(Varliklar.metin("font/woff2"));
        assertFalse(Varliklar.metin("image/png"));
    }
}
