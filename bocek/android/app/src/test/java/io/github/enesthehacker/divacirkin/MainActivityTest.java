package io.github.enesthehacker.divacirkin;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertNotSame;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;
import static org.junit.Assume.assumeTrue;
import static org.robolectric.Shadows.shadowOf;

import android.content.Intent;
import android.content.pm.ActivityInfo;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Looper;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowInsets;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.TextView;
import android.window.OnBackInvokedCallback;

import org.junit.After;
import org.junit.Before;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.Robolectric;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.android.controller.ActivityController;
import org.robolectric.annotation.Config;
import org.robolectric.shadows.ShadowWebView;

import java.util.Collections;
import java.util.Map;

/** Uygulamanın tek ekranı: en eski (7), 11, 13 ve en yeni (16) Android sürümlerinde. */
@RunWith(RobolectricTestRunner.class)
@Config(sdk = {24, 30, 33, 36})
public class MainActivityTest {
    private ActivityController<MainActivity> ac;
    private MainActivity a;

    @Before
    public void ac() {
        MainActivity.cokusSayisi = 0;
        MainActivity.sonCokus = 0;
        ac = Robolectric.buildActivity(MainActivity.class).setup();
        a = ac.get();
    }

    @After
    public void kapat() {
        if (!a.isDestroyed()) ac.pause().stop().destroy();
    }

    private ShadowWebView sw() {
        return shadowOf(a.webView());
    }

    @Test
    public void oyunAcilir() {
        WebView w = a.webView();
        assertNotNull(w);
        assertEquals("https://appassets.androidplatform.net/", sw().getLastLoadedUrl());
        WebSettings s = w.getSettings();
        assertTrue(s.getJavaScriptEnabled());
        assertTrue(s.getDomStorageEnabled());
        assertFalse(s.getAllowFileAccess());
        assertFalse(s.getAllowContentAccess());
        assertEquals(100, s.getTextZoom());
        assertTrue(sw().getJavascriptInterface("DivaApp") instanceof Kayit);
        assertEquals(MainActivity.KAGIT, sw().getBackgroundColor());
        assertFalse(a.isFinishing());
    }

    @Test
    public void oyunDosyalariWebViewdenGelir() {
        WebViewClient c = sw().getWebViewClient();
        WebResourceResponse r = c.shouldInterceptRequest(a.webView(), istek("https://appassets.androidplatform.net/"));
        assertNotNull(r);
        assertEquals(200, r.getStatusCode());
        assertEquals("text/html", r.getMimeType());
        WebResourceResponse dis = c.shouldInterceptRequest(a.webView(), istek("https://example.com/x.js"));
        assertEquals(403, dis.getStatusCode());
    }

    @Test
    public void telefondaEkranDikKalir() {
        assertEquals(ActivityInfo.SCREEN_ORIENTATION_PORTRAIT, a.getRequestedOrientation());
    }

    @Test
    @Config(qualifiers = "sw600dp-w960dp-h600dp-land")
    public void tablettaEkranDonebilir() {
        assertEquals(ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED, a.getRequestedOrientation());
    }

    // ------------------------------------------------------------------ geri tuşu

    @Test
    public void geriTusuOyunaSorar() {
        if (Build.VERSION.SDK_INT >= 33) {
            assertNotNull("Android 13+ geri çağrısı kayıtlı olmalı", a.geriCagrisi);
            ((OnBackInvokedCallback) a.geriCagrisi).onBackInvoked();
        } else {
            assertNull(a.geriCagrisi);
            a.onBackPressed();
        }
        assertTrue(sw().getLastEvaluatedJavascript().contains("androidGeri"));
        assertFalse("cevap gelmeden bir şey yapılmaz", shadowOf(a).isTaskMovedToBack());
    }

    @Test
    public void pencereAciksaGeriSadeceOnuKapatir() {
        a.geri();
        sw().getLastEvaluatedJavascriptCallback().onReceiveValue("\"handled\"");
        assertFalse(shadowOf(a).isTaskMovedToBack());
        assertFalse(a.isFinishing());
    }

    @Test
    public void pencereYoksaGeriUygulamayiArkaPlanaAlir() {
        a.geri();
        sw().getLastEvaluatedJavascriptCallback().onReceiveValue("\"exit\"");
        assertTrue(shadowOf(a).isTaskMovedToBack());
        assertFalse("kapatılmaz, arka plana alınır", a.isFinishing());
    }

    @Test
    public void sayfaHenuzYuklenmediyseGeriYineCalisir() {
        a.geri();
        sw().getLastEvaluatedJavascriptCallback().onReceiveValue("null");
        assertTrue(shadowOf(a).isTaskMovedToBack());
    }

    // ------------------------------------------------------------------ kenarlar

    @Test
    public void sistemCubuklariVeCentikAltindaKalmaz() {
        assumeTrue(Build.VERSION.SDK_INT >= 30);
        WindowInsets ins = new WindowInsets.Builder()
                .setInsets(WindowInsets.Type.statusBars(), Insets.of(0, 63, 0, 0))
                .setInsets(WindowInsets.Type.displayCutout(), Insets.of(0, 80, 0, 0))
                .setInsets(WindowInsets.Type.navigationBars(), Insets.of(0, 0, 0, 126))
                .build();
        View kok = (View) a.webView().getParent();
        WindowInsets kalan = kok.dispatchApplyWindowInsets(ins);
        assertTrue("WebView'e ayrıca kenar boşluğu gitmesin", kalan.isConsumed());
        bosluk(0, 80, 0, 126);
        assertEquals(126, a.altSerit.getLayoutParams().height);
        assertEquals(0, a.solSerit.getLayoutParams().width);
        assertEquals(0, a.sagSerit.getLayoutParams().width);

        // yatay tablet: gezinme çubuğu sağda
        WindowInsets yan = new WindowInsets.Builder()
                .setInsets(WindowInsets.Type.statusBars(), Insets.of(0, 40, 0, 0))
                .setInsets(WindowInsets.Type.navigationBars(), Insets.of(0, 0, 120, 0))
                .build();
        kok.dispatchApplyWindowInsets(yan);
        bosluk(0, 40, 120, 0);
        assertEquals(0, a.altSerit.getLayoutParams().height);
        assertEquals(120, a.sagSerit.getLayoutParams().width);
    }

    @Test
    public void eskiSurumlerdeKenarYerlesimi() {
        a.yerlestir(0, 24, 0, 48, 0, 0, 48);
        bosluk(0, 24, 0, 48);
        assertEquals(48, a.altSerit.getLayoutParams().height);
        a.yerlestir(0, 0, 0, 0, 0, 0, 0);
        bosluk(0, 0, 0, 0);
        assertEquals(0, a.altSerit.getLayoutParams().height);
    }

    private void bosluk(int sol, int ust, int sag, int alt) {
        FrameLayout.LayoutParams p = (FrameLayout.LayoutParams) a.webView().getLayoutParams();
        assertEquals("sol", sol, p.leftMargin);
        assertEquals("üst", ust, p.topMargin);
        assertEquals("sağ", sag, p.rightMargin);
        assertEquals("alt", alt, p.bottomMargin);
    }

    // ------------------------------------------------------------------ yaşam döngüsü

    @Test
    public void arkaPlandaKaydederVeDurur() {
        ac.pause();
        assertTrue(sw().getLastEvaluatedJavascript().contains("androidKaydet"));
        ac.stop();
        assertTrue(sw().wasOnPauseCalled());
        ac.start().resume();
        assertTrue(sw().wasOnResumeCalled());
        assertFalse(a.isFinishing());
    }

    @Test
    public void kapanincaWebViewYokEdilir() {
        WebView w = a.webView();
        ac.pause().stop().destroy();
        assertTrue(shadowOf(w).wasDestroyCalled());
        assertNull(a.webView());
    }

    @Test
    public void disBaglantiTarayicidaAcilir() {
        WebViewClient c = sw().getWebViewClient();
        assertFalse(c.shouldOverrideUrlLoading(a.webView(), istek("https://appassets.androidplatform.net/index.html")));
        assertNull(shadowOf(a).getNextStartedActivity());

        assertTrue(c.shouldOverrideUrlLoading(a.webView(), istek("https://example.com/")));
        Intent i = shadowOf(a).getNextStartedActivity();
        assertNotNull(i);
        assertEquals(Intent.ACTION_VIEW, i.getAction());
        assertEquals("https://example.com/", i.getDataString());

        // tarayıcı adresi olmayanlar hiç açılmaz
        assertTrue(c.shouldOverrideUrlLoading(a.webView(), istek("intent://x#Intent;end")));
        assertTrue(c.shouldOverrideUrlLoading(a.webView(), istek("file:///sdcard/x.html")));
        assertNull(shadowOf(a).getNextStartedActivity());
    }

    // ------------------------------------------------------------------ WebView çökmesi

    @Test
    public void webViewCokerseOyunYenidenAcilir() {
        assumeTrue(Build.VERSION.SDK_INT >= 26);
        WebView eski = a.webView();
        assertTrue(shadowOf(eski).getWebViewClient().onRenderProcessGone(eski, null));
        assertTrue("çöken WebView bırakılmalı", shadowOf(eski).wasDestroyCalled());
        assertNull(a.webView());
        shadowOf(Looper.getMainLooper()).idle(); // Android ekranı sıradaki ilk fırsatta yeniden kurar
        MainActivity yeni = ac.get();
        assertNotSame("yeni ekran", a, yeni);
        assertNotNull("ekran yeniden kurulmalı", yeni.webView());
        assertNotSame(eski, yeni.webView());
        assertEquals("https://appassets.androidplatform.net/", shadowOf(yeni.webView()).getLastLoadedUrl());
        a = yeni;
    }

    @Test
    public void ustUsteCokerseDonguyeGirmezMesajGosterir() {
        assumeTrue(Build.VERSION.SDK_INT >= 26);
        for (int i = 0; i < 3; i++) {
            a = ac.get();
            WebView w = a.webView();
            assertNotNull("çöküş " + (i + 1) + " öncesi WebView olmalı", w);
            shadowOf(w).getWebViewClient().onRenderProcessGone(w, null);
            shadowOf(Looper.getMainLooper()).idle();
        }
        a = ac.get();
        assertNull(a.webView());
        ViewGroup kok = (ViewGroup) a.findViewById(android.R.id.content);
        TextView mesaj = (TextView) ((ViewGroup) kok.getChildAt(0)).getChildAt(0);
        assertEquals(a.getString(R.string.cokus), mesaj.getText().toString());
        // mesaj ekranında geri tuşu uygulamayı kapatır
        a.geri();
        assertTrue(a.isFinishing());
    }

    // ------------------------------------------------------------------ yardımcı

    private static WebResourceRequest istek(String adres) {
        final Uri u = Uri.parse(adres);
        return new WebResourceRequest() {
            @Override public Uri getUrl() { return u; }
            @Override public boolean isForMainFrame() { return true; }
            @Override public boolean isRedirect() { return false; }
            @Override public boolean hasGesture() { return true; }
            @Override public String getMethod() { return "GET"; }
            @Override public Map<String, String> getRequestHeaders() { return Collections.emptyMap(); }
        };
    }
}
