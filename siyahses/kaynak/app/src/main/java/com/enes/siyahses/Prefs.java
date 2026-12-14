package com.enes.siyahses;

import android.content.Context;
import android.content.SharedPreferences;

/** Kullanıcının seçtiği ayarlar. */
final class Prefs {
    static final int[] BG_COLORS = {0xFF000000, 0xB3000000, 0xFF1C1C1E, 0xFF3A3A3C};
    static final String[] BG_NAMES = {"Siyah", "Saydam", "Koyu gri", "Gri"};
    static final int[] FILL_COLORS = {0xFFFFFFFF, 0xFF8E8E93, 0xFF3D8BFF, 0xFF34C759, 0xFFFF453A, 0xFFBF5AF2, 0xFFFF9F0A};
    static final String[] FILL_NAMES = {"Beyaz", "Gri", "Mavi", "Yeşil", "Kırmızı", "Mor", "Turuncu"};
    static final int[] TIMEOUTS = {1500, 2500, 4000};
    static final String[] TIMEOUT_NAMES = {"1,5 sn", "2,5 sn", "4 sn"};

    private final SharedPreferences sp;

    Prefs(Context c) {
        sp = c.getSharedPreferences("ayarlar", Context.MODE_PRIVATE);
    }

    boolean enabled() { return sp.getBoolean("enabled", true); }
    int bg() { return sp.getInt("bg", BG_COLORS[0]); }
    int fill() { return sp.getInt("fill", FILL_COLORS[0]); }
    boolean left() { return sp.getBoolean("left", false); }
    int timeout() { return sp.getInt("timeout", TIMEOUTS[0]); }
    int theme() { return sp.getInt("theme", PanelView.THEME_IOS); }
    /** En yüksek ve en kısık seste titreşim. */
    boolean haptics() { return sp.getBoolean("haptics", true); }
    /** Bar ses tuşlarının hizasında (üstte) mı, ortada mı. */
    boolean top() { return sp.getBoolean("top", true); }

    void setEnabled(boolean v) { sp.edit().putBoolean("enabled", v).apply(); }
    void setBg(int v) { sp.edit().putInt("bg", v).apply(); }
    void setFill(int v) { sp.edit().putInt("fill", v).apply(); }
    void setLeft(boolean v) { sp.edit().putBoolean("left", v).apply(); }
    void setTimeout(int v) { sp.edit().putInt("timeout", v).apply(); }
    void setTop(boolean v) { sp.edit().putBoolean("top", v).apply(); }
    void setTheme(int v) { sp.edit().putInt("theme", v).apply(); }
    void setHaptics(boolean v) { sp.edit().putBoolean("haptics", v).apply(); }
}
