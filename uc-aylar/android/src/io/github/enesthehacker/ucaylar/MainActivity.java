package io.github.enesthehacker.ucaylar;

import android.app.Activity;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

/** Shows the habit notebook (assets/index.html) in a WebView and gives the page a small bridge. */
public class MainActivity extends Activity {
    static final String NOTIF = "android.permission.POST_NOTIFICATIONS";
    private WebView web;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        web = new WebView(this);
        web.setBackgroundColor(Color.TRANSPARENT);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        web.addJavascriptInterface(new Bridge(), "Android");
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                if ("file".equals(u.getScheme())) return false;
                try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception ignored) { }
                return true;
            }
        });
        setContentView(web);
        if (state != null) web.restoreState(state);
        if (web.getUrl() == null) web.loadUrl("file:///android_asset/index.html");

        Reminder.firstRun(this);
        if (Reminder.isOn(this)) {
            Reminder.schedule(this);
            askPermission();
        }
    }

    void askPermission() {
        if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(NOTIF) != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(new String[]{NOTIF}, 1);
        }
    }

    void refreshPage() {
        web.evaluateJavascript("window.onReminder&&window.onReminder()", null);
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] perms, int[] results) {
        refreshPage();
    }

    @Override
    protected void onResume() {
        super.onResume();
        web.onResume();
        refreshPage();
    }

    @Override
    protected void onPause() {
        web.onPause();
        super.onPause();
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        web.saveState(out);
    }

    @Override
    public void onBackPressed() {
        web.evaluateJavascript("window.appBack?window.appBack():false", new ValueCallback<String>() {
            @Override
            public void onReceiveValue(String v) {
                if (!"true".equals(v)) finish();
            }
        });
    }

    /** Methods the page calls as window.Android.*; they run on a background thread. */
    class Bridge {
        @JavascriptInterface
        public void copy(String text) {
            ClipboardManager cm = (ClipboardManager) getSystemService(CLIPBOARD_SERVICE);
            if (cm != null) cm.setPrimaryClip(ClipData.newPlainText("Üç aylar defteri yedeği", text));
        }

        @JavascriptInterface
        public void share(final String text) {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    Intent i = new Intent(Intent.ACTION_SEND);
                    i.setType("text/plain");
                    i.putExtra(Intent.EXTRA_SUBJECT, "Üç aylar defteri yedeği");
                    i.putExtra(Intent.EXTRA_TEXT, text);
                    try { startActivity(Intent.createChooser(i, "Yedeği paylaş")); } catch (Exception ignored) { }
                }
            });
        }

        @JavascriptInterface
        public String reminderState() {
            return Reminder.state(MainActivity.this);
        }

        @JavascriptInterface
        public void setReminder(boolean on, int hour, int minute) {
            Reminder.set(MainActivity.this, on, hour, minute);
            if (on) {
                runOnUiThread(new Runnable() {
                    @Override
                    public void run() { askPermission(); }
                });
            }
        }

        @JavascriptInterface
        public void setDays(String json) {
            Reminder.prefs(MainActivity.this).edit().putString("days", json).apply();
        }

        @JavascriptInterface
        public void setToday(String day, boolean done) {
            Reminder.prefs(MainActivity.this).edit().putString("doneDay", done ? day : "").apply();
        }
    }
}
