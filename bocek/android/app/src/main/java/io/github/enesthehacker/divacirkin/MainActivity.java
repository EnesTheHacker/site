package io.github.enesthehacker.divacirkin;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.ActivityInfo;
import android.content.res.Configuration;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.SystemClock;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowInsets;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.TextView;
import android.window.OnBackInvokedCallback;
import android.window.OnBackInvokedDispatcher;

/**
 * Uygulamanın tek ekranı: oyunu tam ekran bir WebView'de açar.
 * Oyunun kendisi bocek/ klasöründeki web dosyalarıdır; derlemede uygulamanın içine kopyalanır.
 */
public final class MainActivity extends Activity {
    /** Oyunun renkleri: üstte kâğıt, altta mürekkep (oda menüsüyle aynı). */
    static final int KAGIT = 0xFFFFF6EA;
    static final int MUREKKEP = 0xFF3D2214;

    /** WebView'in arka plan işlemi üst üste çökerse sonsuz yeniden açma döngüsüne girmeyelim. */
    static long sonCokus;
    static int cokusSayisi;

    private FrameLayout kok;
    private WebView webView;
    // gezinme çubuğunun arkasını boyayan şeritler (testler de bakar)
    View altSerit;
    View solSerit;
    View sagSerit;
    /** Android 13+ geri hareketi için kayıtlı geri çağrı (eski sürümlerde boş). */
    Object geriCagrisi;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        yonuAyarla(getResources().getConfiguration());

        kok = new FrameLayout(this);
        kok.setBackgroundColor(KAGIT);
        setContentView(kok);

        try {
            webView = new WebView(this);
        } catch (RuntimeException e) {
            // Android System WebView yok, kapatılmış ya da o an güncelleniyor
            mesajGoster(R.string.webview_yok);
            return;
        }

        kok.addView(webView, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        // Gezinme çubuğunun arkası: oyunun alttaki oda menüsüyle aynı koyu renk
        altSerit = serit(Gravity.BOTTOM);
        solSerit = serit(Gravity.START);
        sagSerit = serit(Gravity.END);
        kok.setOnApplyWindowInsetsListener((v, insets) -> {
            kenarlariUygula(insets);
            return tuket(insets);
        });

        webViewKur();
        geriyiKaydet();
        webView.loadUrl(Varliklar.ORIGIN);
    }

    private View serit(int yer) {
        View v = new View(this);
        v.setBackgroundColor(MUREKKEP);
        kok.addView(v, new FrameLayout.LayoutParams(0, 0, yer));
        return v;
    }

    // Oyun JavaScript ile çalışır. WebView sadece uygulamanın içindeki oyun dosyalarını açar,
    // dış adresleri tarayıcıya gönderir; DivaApp köprüsü yalnızca oyun kaydını okuyup yazar.
    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    private void webViewKur() {
        WebSettings s = webView.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setTextZoom(100); // telefonun yazı boyutu ayarı oyunun yerleşimini bozmasın
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setDisplayZoomControls(false);
        s.setSupportMultipleWindows(false);
        s.setJavaScriptCanOpenWindowsAutomatically(false);
        s.setGeolocationEnabled(false);
        karanlikModuKapat(s);

        webView.setBackgroundColor(KAGIT);
        webView.setOverScrollMode(View.OVER_SCROLL_NEVER);
        webView.setVerticalScrollBarEnabled(false);
        webView.setHorizontalScrollBarEnabled(false);
        webView.addJavascriptInterface(new Kayit(this), "DivaApp");

        final Varliklar varliklar = new Varliklar(getAssets());
        webView.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                return varliklar.yanit(request.getUrl());
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri adres = request.getUrl();
                if (Varliklar.oyunAdresi(adres)) return false;
                disaridaAc(adres);
                return true;
            }

            // Android 8+ çağırır; eskilerde bu durum olmaz (WebView uygulamanın içinde çalışır)
            @Override
            public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
                return webViewCoktu(view);
            }
        });
    }

    @SuppressWarnings("deprecation")
    private static void karanlikModuKapat(WebSettings s) {
        // Telefon karanlık moddayken oyunun renkleri ters dönmesin
        if (Build.VERSION.SDK_INT >= 33) {
            s.setAlgorithmicDarkeningAllowed(false);
        } else if (Build.VERSION.SDK_INT >= 29) {
            s.setForceDark(WebSettings.FORCE_DARK_OFF);
        }
    }

    private void disaridaAc(Uri adres) {
        String sema = adres.getScheme();
        if (!"https".equalsIgnoreCase(sema) && !"http".equalsIgnoreCase(sema)) return;
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, adres));
        } catch (ActivityNotFoundException e) {
            // tarayıcı yok: bir şey yapma
        }
    }

    /**
     * WebView'in arka plan işlemi çöktü ya da sistem belleğe ihtiyaç duyup kapattı.
     * Eski WebView artık kullanılamaz: kaldırıp ekranı baştan kuruyoruz. Oyun kayıttan devam eder.
     */
    boolean webViewCoktu(WebView view) {
        if (view == webView) webViewiKapat();
        else {
            ViewGroup ust = (ViewGroup) view.getParent();
            if (ust != null) ust.removeView(view);
            view.destroy();
        }
        if (isFinishing() || isDestroyed()) return true;
        long simdi = SystemClock.elapsedRealtime();
        cokusSayisi = (sonCokus != 0 && simdi - sonCokus < 60_000) ? cokusSayisi + 1 : 1;
        sonCokus = simdi;
        if (cokusSayisi >= 3) mesajGoster(R.string.cokus);
        else recreate();
        return true;
    }

    /** Sistem çubukları ve çentik: oyun bunların arasına sığsın, arkaları boyansın. */
    @SuppressWarnings("deprecation")
    private void kenarlariUygula(WindowInsets insets) {
        if (webView == null) return;
        if (Build.VERSION.SDK_INT >= 30) {
            android.graphics.Insets h = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
            android.graphics.Insets n = insets.getInsets(WindowInsets.Type.navigationBars());
            yerlestir(h.left, h.top, h.right, h.bottom, n.left, n.right, n.bottom);
        } else {
            // Android 10 ve öncesinde sistem çubukları zaten oyunun dışında kalır (değerler 0 gelir)
            int b = insets.getSystemWindowInsetBottom();
            yerlestir(insets.getSystemWindowInsetLeft(), insets.getSystemWindowInsetTop(),
                    insets.getSystemWindowInsetRight(), b, 0, 0, b);
        }
    }

    @SuppressWarnings("deprecation")
    private static WindowInsets tuket(WindowInsets insets) {
        return Build.VERSION.SDK_INT >= 30 ? WindowInsets.CONSUMED : insets.consumeSystemWindowInsets();
    }

    void yerlestir(int sol, int ust, int sag, int alt, int gezSol, int gezSag, int gezAlt) {
        FrameLayout.LayoutParams w = (FrameLayout.LayoutParams) webView.getLayoutParams();
        if (w.leftMargin != sol || w.topMargin != ust || w.rightMargin != sag || w.bottomMargin != alt) {
            w.setMargins(sol, ust, sag, alt);
            webView.setLayoutParams(w);
        }
        boyutla(altSerit, ViewGroup.LayoutParams.MATCH_PARENT, gezAlt);
        boyutla(solSerit, gezSol, ViewGroup.LayoutParams.MATCH_PARENT);
        boyutla(sagSerit, gezSag, ViewGroup.LayoutParams.MATCH_PARENT);
    }

    private static void boyutla(View v, int en, int boy) {
        ViewGroup.LayoutParams p = v.getLayoutParams();
        if (p.width == en && p.height == boy) return;
        p.width = en;
        p.height = boy;
        v.setLayoutParams(p);
    }

    /** Telefonda ekran dik kalır (yemek sürüklerken dönmesin); tablette serbest. */
    @SuppressLint("SourceLockedOrientationActivity")
    private void yonuAyarla(Configuration c) {
        int istenen = c.smallestScreenWidthDp < 600
                ? ActivityInfo.SCREEN_ORIENTATION_PORTRAIT
                : ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED;
        if (getRequestedOrientation() != istenen) setRequestedOrientation(istenen);
    }

    @Override
    public void onConfigurationChanged(Configuration c) {
        super.onConfigurationChanged(c);
        yonuAyarla(c);
    }

    // ------------------------------------------------------------------ geri tuşu

    private void geriyiKaydet() {
        if (Build.VERSION.SDK_INT >= 33) {
            OnBackInvokedCallback c = this::geri;
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT, c);
            geriCagrisi = c;
        }
    }

    /**
     * Android 12 ve öncesinde geri tuşu buraya gelir. Android 13+ bunu çağırmaz; orada geriyiKaydet'teki
     * geri çağrı çalışır (manifestte enableOnBackInvokedCallback açık). İkisi aynı işi yapar.
     */
    @SuppressLint({"GestureBackNavigation", "MissingSuperCall"})
    @SuppressWarnings("deprecation")
    @Override
    public void onBackPressed() {
        geri();
    }

    /** Oyunda bir pencere açıksa onu kapatır; değilse oyunu kaydedip uygulamayı arka plana alır. */
    void geri() {
        if (webView == null) {
            finish();
            return;
        }
        webView.evaluateJavascript("window.androidGeri ? window.androidGeri() : 'exit'", this::geriSonucu);
    }

    void geriSonucu(String sonuc) {
        if ("\"handled\"".equals(sonuc) || isFinishing()) return;
        moveTaskToBack(true);
    }

    // ------------------------------------------------------------------ yaşam döngüsü

    @Override
    protected void onPause() {
        // her ihtimale karşı son hâli hemen kaydet
        if (webView != null) webView.evaluateJavascript("window.androidKaydet && window.androidKaydet()", null);
        super.onPause();
    }

    @Override
    protected void onStart() {
        super.onStart();
        if (webView != null) {
            webView.resumeTimers();
            webView.onResume();
        }
    }

    @Override
    protected void onStop() {
        // görünmüyorken oyun saati, sesler ve animasyonlar dursun (pil yemesin)
        if (webView != null) {
            webView.onPause();
            webView.pauseTimers();
        }
        super.onStop();
    }

    @Override
    protected void onDestroy() {
        if (Build.VERSION.SDK_INT >= 33 && geriCagrisi != null) {
            getOnBackInvokedDispatcher().unregisterOnBackInvokedCallback((OnBackInvokedCallback) geriCagrisi);
            geriCagrisi = null;
        }
        webViewiKapat();
        super.onDestroy();
    }

    private void webViewiKapat() {
        if (webView == null) return;
        WebView w = webView;
        webView = null;
        ViewGroup ust = (ViewGroup) w.getParent();
        if (ust != null) ust.removeView(w);
        w.destroy();
    }

    /** WebView açılamazsa boş ekran yerine ne yapılacağını yaz. */
    private void mesajGoster(int metin) {
        TextView t = new TextView(this);
        t.setText(metin);
        t.setTextColor(MUREKKEP);
        t.setTextSize(TypedValue.COMPLEX_UNIT_SP, 18);
        t.setGravity(Gravity.CENTER);
        int bosluk = Math.round(32 * getResources().getDisplayMetrics().density);
        t.setPadding(bosluk, bosluk, bosluk, bosluk);
        kok.removeAllViews();
        kok.setOnApplyWindowInsetsListener(null);
        kok.setFitsSystemWindows(true);
        kok.addView(t, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        kok.requestApplyInsets();
    }

    // testler için
    WebView webView() {
        return webView;
    }
}
