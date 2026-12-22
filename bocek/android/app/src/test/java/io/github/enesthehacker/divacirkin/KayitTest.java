package io.github.enesthehacker.divacirkin;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertTrue;

import android.content.Context;
import android.content.res.XmlResourceParser;

import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.RuntimeEnvironment;
import org.robolectric.annotation.Config;
import org.xmlpull.v1.XmlPullParser;

import java.io.File;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

/** Oyun kaydının telefondaki kopyası. */
@RunWith(RobolectricTestRunner.class)
@Config(sdk = {24, 36})
public class KayitTest {
    private final Context c = RuntimeEnvironment.getApplication();

    @Test
    public void yazilanOkunur() {
        Kayit k = new Kayit(c);
        assertEquals("", k.oku());
        String kayit = "{\"v\":1,\"t\":1766400000000,\"coins\":120,\"name\":\"Çirkin ❤ Diva\"}";
        k.yaz(kayit);
        assertEquals(kayit, k.oku());
        assertEquals("uygulama yeniden açılınca da durur", kayit, new Kayit(c).oku());
    }

    @Test
    public void bozukYazimlarKaydiSilmez() {
        Kayit k = new Kayit(c);
        k.yaz("{\"v\":1}");
        k.yaz(null);
        k.yaz("");
        char[] dev = new char[Kayit.EN_BUYUK + 1];
        Arrays.fill(dev, 'a');
        k.yaz(new String(dev));
        assertEquals("{\"v\":1}", k.oku());
    }

    /** Yedekleme kuralları kayıt dosyasını adıyla anıyor; ad değişirse yedek boş kalır. */
    @Test
    public void yedeklemeKayitDosyasiniKapsar() throws Exception {
        new Kayit(c).yaz("{\"v\":1}");
        File dosya = new File(c.getDataDir(), "shared_prefs/" + Kayit.DOSYA + ".xml");
        assertTrue(dosya + " yazılmalı", dosya.isFile());
        for (int xml : new int[]{R.xml.backup_rules, R.xml.data_extraction_rules}) {
            List<String> yollar = new ArrayList<>();
            try (XmlResourceParser p = c.getResources().getXml(xml)) {
                for (int e = p.getEventType(); e != XmlPullParser.END_DOCUMENT; e = p.next()) {
                    if (e == XmlPullParser.START_TAG && "include".equals(p.getName())) {
                        assertEquals("sharedpref", p.getAttributeValue(null, "domain"));
                        yollar.add(p.getAttributeValue(null, "path"));
                    }
                }
            }
            assertTrue(yollar.size() >= 1);
            for (String y : yollar) assertEquals(dosya.getName(), y);
        }
    }
}
