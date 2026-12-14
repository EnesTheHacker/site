package com.enes.siyahses;

import android.accessibilityservice.AccessibilityService;
import android.content.Context;
import android.graphics.PixelFormat;
import android.graphics.Point;
import android.graphics.Rect;
import android.hardware.display.DisplayManager;
import android.media.AudioManager;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.os.PowerManager;
import android.os.SystemClock;
import android.os.VibrationAttributes;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.os.VibratorManager;
import android.util.DisplayMetrics;
import android.view.Display;
import android.view.DisplayCutout;
import android.view.Gravity;
import android.view.KeyEvent;
import android.view.WindowManager;
import android.view.accessibility.AccessibilityEvent;

/**
 * Ses tuşlarını yakalar, sesi sistem barını göstermeden değiştirir
 * ve yerine kendi barını gösterir.
 */
public class VolumeService extends AccessibilityService {
    static VolumeService instance;

    /** Basılı tutunca tekrar başlamadan önceki bekleme ve tekrar aralığı. */
    private static final long HOLD_DELAY_MS = 400, REPEAT_MS = 60;
    /** Basılı tutma en fazla bu kadar sürer (tuşun bırakıldığı kaçırılırsa diye). */
    private static final long MAX_HOLD_MS = 8000;

    private final Handler handler = new Handler(Looper.getMainLooper());
    private final Runnable hideRunnable = this::hide;
    private final Runnable repeatRunnable = this::repeatTick;
    private AudioManager audio;
    private WindowManager wm;
    private PowerManager power;
    private Vibrator vibrator;
    private Prefs prefs;
    private PanelView panel;
    private boolean shown;
    private int stream = AudioManager.STREAM_MUSIC;
    private int heldKey;        // basılı tutulan, bizim aldığımız ses tuşu (0: yok)
    private long holdStart;
    private int dragIndex = -1; // parmakla sürüklerken son ses kademesi
    private long lastBuzz;

    @Override
    protected void onServiceConnected() {
        instance = this;
        audio = (AudioManager) getSystemService(Context.AUDIO_SERVICE);
        wm = (WindowManager) getSystemService(Context.WINDOW_SERVICE);
        power = (PowerManager) getSystemService(Context.POWER_SERVICE);
        if (Build.VERSION.SDK_INT >= 31) {
            VibratorManager vm = (VibratorManager) getSystemService(Context.VIBRATOR_MANAGER_SERVICE);
            vibrator = vm != null ? vm.getDefaultVibrator() : null;
        } else {
            vibrator = (Vibrator) getSystemService(Context.VIBRATOR_SERVICE);
        }
        prefs = new Prefs(this);
        panel = new PanelView(this);
        panel.setListener(new PanelView.Listener() {
            @Override public void onLevel(float level) {
                int max = maxIndex(), min = minIndex();
                int idx = min + Math.round(level * (max - min));
                if (idx == dragIndex) return;
                try {
                    audio.setStreamVolume(stream, idx, 0);
                } catch (SecurityException ignored) { }
                if (idx == max || idx == min) buzz();
                dragIndex = idx;
            }
            @Override public void onTouching(boolean down) {
                if (down) {
                    dragIndex = audio.getStreamVolume(stream);
                    handler.removeCallbacks(hideRunnable);
                } else {
                    dragIndex = -1;
                    panel.animateLevel(currentLevel());
                    scheduleHide();
                }
            }
            @Override public void onOutside() { hide(); }
        });
    }

    @Override
    protected boolean onKeyEvent(KeyEvent e) {
        int code = e.getKeyCode();
        if (code != KeyEvent.KEYCODE_VOLUME_UP && code != KeyEvent.KEYCODE_VOLUME_DOWN) return false;

        if (e.getAction() == KeyEvent.ACTION_UP) {
            // Basışını biz aldıysak bırakışını da biz alırız; yoksa sisteme kalsın.
            if (code != heldKey) return false;
            stopRepeat();
            return true;
        }
        if (e.getAction() != KeyEvent.ACTION_DOWN) return false;
        if (e.getRepeatCount() > 0) return code == heldKey; // tekrarı kendimiz yapıyoruz

        if (prefs == null || !prefs.enabled()) return false;
        // Ekran kapalıyken ve telefon çalarken sistem kendi işini yapsın
        // (çalan telefonu ses tuşuyla susturmak gibi).
        if (!power.isInteractive()) return false;
        int mode = audio.getMode();
        if (mode == AudioManager.MODE_RINGTONE) return false;

        stream = (mode == AudioManager.MODE_IN_CALL || mode == AudioManager.MODE_IN_COMMUNICATION)
                ? AudioManager.STREAM_VOICE_CALL : AudioManager.STREAM_MUSIC;
        heldKey = code;
        holdStart = SystemClock.uptimeMillis();
        step(code == KeyEvent.KEYCODE_VOLUME_UP, false);
        // Ses tuşunu sistemden önce aldığımız için Android basılı tutmayı tekrarlamaz;
        // tekrarı burada kendimiz yapıyoruz.
        handler.removeCallbacks(repeatRunnable);
        handler.postDelayed(repeatRunnable, HOLD_DELAY_MS);
        return true;
    }

    private void repeatTick() {
        if (heldKey == 0) return;
        boolean up = heldKey == KeyEvent.KEYCODE_VOLUME_UP;
        if (!power.isInteractive() || SystemClock.uptimeMillis() - holdStart > MAX_HOLD_MS) {
            stopRepeat();
            return;
        }
        // Sınırdaysak dur; tuşun bırakılmasını yine biz alacağız (heldKey duruyor).
        if (atLimit(up)) return;
        step(up, true);
        if (!atLimit(up)) handler.postDelayed(repeatRunnable, REPEAT_MS);
    }

    private void stopRepeat() {
        handler.removeCallbacks(repeatRunnable);
        heldKey = 0;
    }

    /** Sesi bir adım değiştirir, barı gösterir, gerekirse titreştirir. */
    private void step(boolean up, boolean repeat) {
        int max = maxIndex(), min = minIndex();
        int before = audio.getStreamVolume(stream);
        int n = repeat ? Limits.stepsPerRepeat(min, max) : 1;
        try {
            for (int i = 0; i < n; i++) {
                audio.adjustStreamVolume(stream, up ? AudioManager.ADJUST_RAISE : AudioManager.ADJUST_LOWER, 0);
            }
        } catch (SecurityException ignored) { }
        int after = audio.getStreamVolume(stream);
        show();
        if (up ? before >= max : before <= min) panel.bounce(up);
        else panel.press();
        if (Limits.shouldBuzz(before, after, min, max, up, repeat)) buzz();
    }

    private boolean atLimit(boolean up) {
        int v = audio.getStreamVolume(stream);
        return up ? v >= maxIndex() : v <= minIndex();
    }

    /** En yüksek ve en kısık seste çift kısa titreşim. */
    private void buzz() {
        if (vibrator == null || prefs == null || !prefs.haptics() || !vibrator.hasVibrator()) return;
        long now = SystemClock.uptimeMillis();
        if (now - lastBuzz < 150) return;
        lastBuzz = now;
        long[] timings = {0, 28, 70, 28};
        VibrationEffect fx = vibrator.hasAmplitudeControl()
                ? VibrationEffect.createWaveform(timings, new int[]{0, 255, 0, 255}, -1)
                : VibrationEffect.createWaveform(timings, -1);
        try {
            if (Build.VERSION.SDK_INT >= 33) {
                // "Donanım geri bildirimi": fiziksel tuş için titreşim. Sessiz modda ve
                // pil tasarrufunda da çalışır.
                vibrator.vibrate(fx, VibrationAttributes.createForUsage(VibrationAttributes.USAGE_HARDWARE_FEEDBACK));
            } else {
                vibrator.vibrate(fx);
            }
        } catch (RuntimeException ignored) { }
    }

    /** Ses tuşundan ve ayarlar ekranındaki "Dene" düğmesinden çağrılır. */
    void show() {
        if (panel == null) return;
        panel.setColors(prefs.bg(), prefs.fill());
        if (!shown) {
            int theme = prefs.theme();
            boolean left = prefs.left();
            panel.setTheme(theme);
            panel.setAlign(left ? PanelView.ALIGN_LEFT : PanelView.ALIGN_RIGHT);
            panel.setLevel(currentLevel());
            panel.prepareIn();

            WindowManager.LayoutParams lp = new WindowManager.LayoutParams(
                    WindowManager.LayoutParams.WRAP_CONTENT,
                    WindowManager.LayoutParams.WRAP_CONTENT,
                    WindowManager.LayoutParams.TYPE_ACCESSIBILITY_OVERLAY,
                    WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE
                            | WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL
                            | WindowManager.LayoutParams.FLAG_WATCH_OUTSIDE_TOUCH
                            | WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
                    PixelFormat.TRANSLUCENT);
            // Bar durum çubuğunun ve kameranın üstüne de çıkabilsin.
            if (Build.VERSION.SDK_INT >= 30) {
                lp.setFitInsetsTypes(0);
                lp.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS;
            } else if (Build.VERSION.SDK_INT >= 28) {
                lp.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            }
            place(lp, theme, left);
            try {
                wm.addView(panel, lp);
                shown = true;
            } catch (RuntimeException ex) {
                return;
            }
            panel.animateIn();
        } else {
            panel.animateIn(); // kaybolurken basıldıysa geri getir
            panel.animateLevel(currentLevel());
        }
        scheduleHide();
    }

    private void place(WindowManager.LayoutParams lp, int theme, boolean left) {
        DisplayMetrics m = getResources().getDisplayMetrics();
        float dp = m.density;
        if (theme == PanelView.THEME_ISLAND) {
            // Ada: ekranın üstünde, ön kameranın tam etrafında.
            lp.gravity = Gravity.TOP | Gravity.CENTER_HORIZONTAL;
            lp.x = 0;
            lp.y = Math.round(8 * dp);
            Rect hole = topCutout();
            if (hole != null) {
                lp.x = hole.centerX() - displayWidth() / 2;
                lp.y = Math.max(Math.round(3 * dp), hole.centerY() - Math.round(PanelView.ISLAND_H * dp / 2));
            }
            return;
        }
        boolean top = prefs.top();
        lp.gravity = (left ? Gravity.START : Gravity.END) | (top ? Gravity.TOP : Gravity.CENTER_VERTICAL);
        lp.x = Math.round(7 * dp);
        // "Tuşların yanında": ekranın yaklaşık beşte biri.
        lp.y = top ? Math.round(m.heightPixels * 0.17f) : 0;
    }

    private Display display() {
        DisplayManager dm = (DisplayManager) getSystemService(Context.DISPLAY_SERVICE);
        return dm != null ? dm.getDisplay(Display.DEFAULT_DISPLAY) : null;
    }

    /** Ekranın üstündeki kamera deliği; yoksa null. */
    private Rect topCutout() {
        if (Build.VERSION.SDK_INT < 29) return null;
        Display d = display();
        DisplayCutout cut = d != null ? d.getCutout() : null;
        if (cut == null) return null;
        Rect r = cut.getBoundingRectTop();
        return r == null || r.isEmpty() ? null : r;
    }

    @SuppressWarnings("deprecation")
    private int displayWidth() {
        Display d = display();
        if (d == null) return getResources().getDisplayMetrics().widthPixels;
        Point p = new Point();
        d.getRealSize(p);
        return p.x;
    }

    private int maxIndex() {
        return audio.getStreamMaxVolume(stream);
    }

    private int minIndex() {
        return Build.VERSION.SDK_INT >= 28 ? audio.getStreamMinVolume(stream) : 0;
    }

    private float currentLevel() {
        int max = maxIndex(), min = minIndex();
        int cur = audio.getStreamVolume(stream);
        return max > min ? (float) (cur - min) / (max - min) : 0f;
    }

    private void scheduleHide() {
        handler.removeCallbacks(hideRunnable);
        handler.postDelayed(hideRunnable, prefs.timeout());
    }

    private void hide() {
        handler.removeCallbacks(hideRunnable);
        if (!shown) return;
        panel.animateOut(this::removePanel);
    }

    private void removePanel() {
        if (!shown) return;
        try { wm.removeView(panel); } catch (RuntimeException ignored) { }
        shown = false;
        panel.reset();
    }

    @Override public void onAccessibilityEvent(AccessibilityEvent event) { }

    @Override public void onInterrupt() {
        stopRepeat();
    }

    @Override
    public void onDestroy() {
        stopRepeat();
        handler.removeCallbacks(hideRunnable);
        removePanel();
        instance = null;
        super.onDestroy();
    }
}
