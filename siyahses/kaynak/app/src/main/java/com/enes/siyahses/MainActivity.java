package com.enes.siyahses;

import android.app.Activity;
import android.content.ComponentName;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Bundle;
import android.os.PowerManager;
import android.provider.Settings;
import android.text.TextUtils;
import android.view.Gravity;
import android.view.View;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.HorizontalScrollView;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.Switch;
import android.widget.TextView;
import android.widget.Toast;

/** Kurulum adımları ve renk seçimi. Arayüz kodla kuruluyor, XML yok. */
public class MainActivity extends Activity {
    private Prefs prefs;
    private float dp;
    private LinearLayout root;
    private PanelView preview;
    private TextView status;
    private Button accBtn;

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        prefs = new Prefs(this);
        dp = getResources().getDisplayMetrics().density;
        getWindow().setStatusBarColor(Color.BLACK);
        getWindow().setNavigationBarColor(Color.BLACK);

        ScrollView scroll = new ScrollView(this);
        scroll.setBackgroundColor(Color.BLACK);
        scroll.setFitsSystemWindows(true);
        root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        int p = px(20);
        root.setPadding(p, p, p, px(40));
        scroll.addView(root);
        setContentView(scroll);
        build();
    }

    @Override
    protected void onResume() {
        super.onResume();
        updateStatus();
    }

    private void build() {
        TextView title = text("Siyah Ses", 28, Color.WHITE);
        title.setTypeface(null, android.graphics.Typeface.BOLD);
        root.addView(title);
        root.addView(text("Ses tuşlarına basınca sistemin barı yerine sade bir ses barı çıkar.", 15, 0xFF8E8E93));

        // Önizleme
        FrameLayout box = new FrameLayout(this);
        box.setPadding(0, px(20), 0, px(8));
        int theme = prefs.theme();
        boolean island = theme == PanelView.THEME_ISLAND;
        preview = new PanelView(this);
        preview.setTheme(theme);
        preview.setAlign(PanelView.ALIGN_CENTER);
        preview.setPreview(true);
        preview.setLevel(0.6f);
        box.addView(preview, new FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.WRAP_CONTENT, FrameLayout.LayoutParams.WRAP_CONTENT, Gravity.CENTER));
        root.addView(box);
        refreshPreview();
        TextView hint = text(island ? "Önizlemeye dokunup sağa sola kaydır" : "Önizlemeye dokunup yukarı aşağı kaydır",
                13, 0xFF636366);
        hint.setGravity(Gravity.CENTER);
        root.addView(hint);

        section("Tema");
        HorizontalScrollView themeScroll = new HorizontalScrollView(this);
        themeScroll.setHorizontalScrollBarEnabled(false);
        LinearLayout themes = row();
        for (int i = 0; i < PanelView.THEME_NAMES.length; i++) {
            final int t = i;
            choice(themes, PanelView.THEME_NAMES[i], theme == t, v -> { prefs.setTheme(t); recreate(); });
        }
        themeScroll.addView(themes);
        root.addView(themeScroll);

        status = text("", 15, Color.WHITE);
        status.setGravity(Gravity.CENTER);
        status.setPadding(0, px(4), 0, px(8));
        root.addView(status);

        Switch on = new Switch(this);
        on.setText("Siyah bar açık");
        on.setTextColor(Color.WHITE);
        on.setTextSize(16);
        on.setChecked(prefs.enabled());
        on.setOnCheckedChangeListener((v, c) -> prefs.setEnabled(c));
        on.setPadding(0, px(8), 0, px(8));
        root.addView(on);

        Switch buzz = new Switch(this);
        buzz.setText("En yüksek ve en kısık seste titret");
        buzz.setTextColor(Color.WHITE);
        buzz.setTextSize(16);
        buzz.setChecked(prefs.haptics());
        buzz.setOnCheckedChangeListener((v, c) -> prefs.setHaptics(c));
        buzz.setPadding(0, px(8), 0, px(8));
        root.addView(buzz);

        section("Kurulum (bir kere)");
        root.addView(text("HyperOS'ta APK ile kurulan uygulamalarda erişilebilirlik izni ilk başta gri olur. "
                + "Öyleyse önce 1. adımı yap, sonra 2. adımı.", 14, 0xFF8E8E93));
        button("1. Kısıtlı ayarlara izin ver", v -> {
            toast("Sağ üstteki ⋮ menüsünden \"Kısıtlı ayarlara izin ver\"e bas");
            openAppDetails();
        });
        accBtn = button("2. Erişilebilirlik iznini aç", v -> {
            toast("Yüklü uygulamalar → Siyah Ses → Aç");
            startActivity(new Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS));
        });
        button("3. Pil: Kısıtlama yok", v -> askBattery());
        button("4. Otomatik başlatmayı aç", v -> openAutostart());
        button("Dene", v -> {
            if (VolumeService.instance != null) VolumeService.instance.show();
            else toast("Önce erişilebilirlik iznini aç");
        });

        section("Arka plan");
        swatches(Prefs.BG_COLORS, Prefs.BG_NAMES, true);
        section("Dolu kısım");
        swatches(Prefs.FILL_COLORS, Prefs.FILL_NAMES, false);

        section("Konum");
        if (island) {
            root.addView(text("Ada teması her zaman ekranın üstünde, ön kameranın etrafında açılır.", 14, 0xFF8E8E93));
        } else {
            addPositionChoices();
        }

        section("Kaybolma süresi");
        LinearLayout t = row();
        for (int i = 0; i < Prefs.TIMEOUTS.length; i++) {
            final int ms = Prefs.TIMEOUTS[i];
            choice(t, Prefs.TIMEOUT_NAMES[i], prefs.timeout() == ms, v -> { prefs.setTimeout(ms); recreate(); });
        }
        root.addView(t);

        section("Bilinmesi gerekenler");
        root.addView(text("• Ekran kapalıyken ve telefon çalarken ses tuşlarını sistem yönetir.\n"
                + "• Tuşu basılı tutunca ses sürekli değişir.\n"
                + "• Görüşme sırasında görüşme sesini, diğer zamanlarda medya sesini değiştirir.\n"
                + "• Uygulama internete bağlanmaz, hiçbir şey toplamaz.\n"
                + "• Bar kaybolmayı bırakırsa: 3. ve 4. adımları kontrol et, son uygulamalar ekranında "
                + "Siyah Ses'i aşağı kaydırıp kilitle.", 14, 0xFF8E8E93));
    }

    private void addPositionChoices() {
        LinearLayout pos = row();
        choice(pos, "Sağda", !prefs.left(), v -> { prefs.setLeft(false); recreate(); });
        choice(pos, "Solda", prefs.left(), v -> { prefs.setLeft(true); recreate(); });
        root.addView(pos);
        LinearLayout height = row();
        height.setPadding(0, px(10), 0, 0);
        choice(height, "Tuşların yanında", prefs.top(), v -> { prefs.setTop(true); recreate(); });
        choice(height, "Ortada", !prefs.top(), v -> { prefs.setTop(false); recreate(); });
        root.addView(height);
    }

    private void updateStatus() {
        boolean on = isServiceOn();
        status.setText(on ? "✓ Çalışıyor" : "Erişilebilirlik izni kapalı");
        status.setTextColor(on ? 0xFF34C759 : 0xFFFF9F0A);
        if (accBtn != null) accBtn.setAlpha(on ? 0.5f : 1f);
    }

    private boolean isServiceOn() {
        String list = Settings.Secure.getString(getContentResolver(), Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES);
        if (list == null) return false;
        String me = new ComponentName(this, VolumeService.class).flattenToString();
        TextUtils.SimpleStringSplitter sp = new TextUtils.SimpleStringSplitter(':');
        sp.setString(list);
        for (String s : sp) if (s.equalsIgnoreCase(me)) return true;
        return false;
    }

    private void openAppDetails() {
        Intent i = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getPackageName()));
        startActivity(i);
    }

    private void askBattery() {
        PowerManager pm = (PowerManager) getSystemService(POWER_SERVICE);
        if (pm.isIgnoringBatteryOptimizations(getPackageName())) {
            toast("Zaten kısıtlama yok. HyperOS'ta ayrıca Pil tasarrufu → Kısıtlama yok seç.");
            openAppDetails();
            return;
        }
        try {
            startActivity(new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS,
                    Uri.parse("package:" + getPackageName())));
        } catch (Exception e) {
            openAppDetails();
        }
    }

    private void openAutostart() {
        Intent i = new Intent();
        i.setComponent(new ComponentName("com.miui.securitycenter",
                "com.miui.permcenter.autostart.AutoStartManagementActivity"));
        try {
            startActivity(i);
            toast("Listede Siyah Ses'i aç");
        } catch (Exception e) {
            toast("Uygulama bilgisi → Otomatik başlat'ı aç");
            openAppDetails();
        }
    }

    // ---- küçük arayüz yardımcıları ----

    private void refreshPreview() {
        preview.setColors(prefs.bg(), prefs.fill());
    }

    private void swatches(int[] colors, String[] names, boolean isBg) {
        HorizontalScrollView hs = new HorizontalScrollView(this);
        hs.setHorizontalScrollBarEnabled(false);
        LinearLayout r = row();
        int current = isBg ? prefs.bg() : prefs.fill();
        for (int i = 0; i < colors.length; i++) {
            final int c = colors[i];
            LinearLayout cell = new LinearLayout(this);
            cell.setOrientation(LinearLayout.VERTICAL);
            cell.setGravity(Gravity.CENTER_HORIZONTAL);
            cell.setPadding(0, 0, px(14), 0);
            View dot = new View(this);
            GradientDrawable g = new GradientDrawable();
            g.setShape(GradientDrawable.OVAL);
            g.setColor(c);
            g.setStroke(px(c == current ? 3 : 1), c == current ? 0xFF3D8BFF : 0xFF48484A);
            dot.setBackground(g);
            cell.addView(dot, new LinearLayout.LayoutParams(px(44), px(44)));
            cell.addView(text(names[i], 12, c == current ? Color.WHITE : 0xFF8E8E93));
            cell.setOnClickListener(v -> {
                if (isBg) prefs.setBg(c); else prefs.setFill(c);
                recreate();
            });
            r.addView(cell);
        }
        hs.addView(r);
        root.addView(hs);
    }

    private LinearLayout row() {
        LinearLayout r = new LinearLayout(this);
        r.setOrientation(LinearLayout.HORIZONTAL);
        return r;
    }

    private void choice(LinearLayout parent, String label, boolean selected, View.OnClickListener l) {
        TextView t = text(label, 15, selected ? Color.BLACK : Color.WHITE);
        t.setGravity(Gravity.CENTER);
        t.setPadding(px(18), px(10), px(18), px(10));
        GradientDrawable g = new GradientDrawable();
        g.setCornerRadius(px(20));
        g.setColor(selected ? Color.WHITE : 0xFF1C1C1E);
        t.setBackground(g);
        t.setOnClickListener(l);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-2, -2);
        lp.rightMargin = px(10);
        parent.addView(t, lp);
    }

    private Button button(String label, View.OnClickListener l) {
        Button btn = new Button(this);
        btn.setText(label);
        btn.setAllCaps(false);
        btn.setTextColor(Color.WHITE);
        btn.setTextSize(15);
        btn.setGravity(Gravity.START | Gravity.CENTER_VERTICAL);
        btn.setPadding(px(16), 0, px(16), 0);
        btn.setStateListAnimator(null);
        GradientDrawable g = new GradientDrawable();
        g.setCornerRadius(px(14));
        g.setColor(0xFF1C1C1E);
        btn.setBackground(g);
        btn.setOnClickListener(l);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-1, px(52));
        lp.topMargin = px(8);
        root.addView(btn, lp);
        return btn;
    }

    private void section(String s) {
        TextView t = text(s, 13, 0xFF8E8E93);
        t.setAllCaps(true);
        t.setPadding(0, px(26), 0, px(10));
        root.addView(t);
    }

    private TextView text(String s, float size, int color) {
        TextView t = new TextView(this);
        t.setText(s);
        t.setTextSize(size);
        t.setTextColor(color);
        return t;
    }

    private void toast(String s) {
        Toast.makeText(this, s, Toast.LENGTH_LONG).show();
    }

    private int px(float v) {
        return Math.round(v * dp);
    }
}
