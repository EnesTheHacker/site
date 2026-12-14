package com.enes.siyahses;

import android.accessibilityservice.AccessibilityService;
import android.content.Context;
import android.graphics.PixelFormat;
import android.media.AudioManager;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.os.PowerManager;
import android.view.Gravity;
import android.view.KeyEvent;
import android.view.WindowManager;
import android.view.accessibility.AccessibilityEvent;
import android.view.animation.PathInterpolator;

/**
 * Ses tuşlarını yakalar, sesi sistem barını göstermeden değiştirir
 * ve yerine kendi ince barını gösterir.
 */
public class VolumeService extends AccessibilityService {
    static VolumeService instance;

    private final Handler handler = new Handler(Looper.getMainLooper());
    private final Runnable hideRunnable = this::hide;
    private final PathInterpolator ease = new PathInterpolator(0.2f, 0f, 0f, 1f);
    private AudioManager audio;
    private WindowManager wm;
    private PowerManager power;
    private Prefs prefs;
    private PanelView panel;
    private boolean shown;
    private boolean left;
    private int stream = AudioManager.STREAM_MUSIC;

    @Override
    protected void onServiceConnected() {
        instance = this;
        audio = (AudioManager) getSystemService(Context.AUDIO_SERVICE);
        wm = (WindowManager) getSystemService(Context.WINDOW_SERVICE);
        power = (PowerManager) getSystemService(Context.POWER_SERVICE);
        prefs = new Prefs(this);
        panel = new PanelView(this);
        panel.setListener(new PanelView.Listener() {
            @Override public void onLevel(float level) {
                int max = audio.getStreamMaxVolume(stream);
                int min = Build.VERSION.SDK_INT >= 28 ? audio.getStreamMinVolume(stream) : 0;
                try {
                    audio.setStreamVolume(stream, min + Math.round(level * (max - min)), 0);
                } catch (SecurityException ignored) { }
            }
            @Override public void onTouching(boolean down) {
                if (down) {
                    handler.removeCallbacks(hideRunnable);
                } else {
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
        if (prefs == null || !prefs.enabled()) return false;
        // Ekran kapalıyken ve telefon çalarken sistem kendi işini yapsın
        // (çalan telefonu ses tuşuyla susturmak gibi).
        if (!power.isInteractive()) return false;
        int mode = audio.getMode();
        if (mode == AudioManager.MODE_RINGTONE) return false;

        if (e.getAction() == KeyEvent.ACTION_DOWN) {
            stream = (mode == AudioManager.MODE_IN_CALL || mode == AudioManager.MODE_IN_COMMUNICATION)
                    ? AudioManager.STREAM_VOICE_CALL : AudioManager.STREAM_MUSIC;
            boolean up = code == KeyEvent.KEYCODE_VOLUME_UP;
            int before = audio.getStreamVolume(stream);
            int max = audio.getStreamMaxVolume(stream);
            int min = Build.VERSION.SDK_INT >= 28 ? audio.getStreamMinVolume(stream) : 0;
            try {
                audio.adjustStreamVolume(stream, up ? AudioManager.ADJUST_RAISE : AudioManager.ADJUST_LOWER, 0);
            } catch (SecurityException ignored) { }
            show();
            if (up && before >= max) panel.bounce(true);
            else if (!up && before <= min) panel.bounce(false);
            else panel.press();
        }
        return true;
    }

    /** Ses tuşundan ve ayarlar ekranındaki "Dene" düğmesinden çağrılır. */
    void show() {
        if (panel == null) return;
        panel.setColors(prefs.bg(), prefs.fill());
        float dp = getResources().getDisplayMetrics().density;
        if (!shown) {
            left = prefs.left();
            panel.reset();
            panel.setAlign(left ? PanelView.ALIGN_LEFT : PanelView.ALIGN_RIGHT);
            panel.setLevel(currentLevel());

            WindowManager.LayoutParams lp = new WindowManager.LayoutParams(
                    WindowManager.LayoutParams.WRAP_CONTENT,
                    WindowManager.LayoutParams.WRAP_CONTENT,
                    WindowManager.LayoutParams.TYPE_ACCESSIBILITY_OVERLAY,
                    WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE
                            | WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL
                            | WindowManager.LayoutParams.FLAG_WATCH_OUTSIDE_TOUCH
                            | WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
                    PixelFormat.TRANSLUCENT);
            boolean top = prefs.top();
            lp.gravity = (left ? Gravity.START : Gravity.END) | (top ? Gravity.TOP : Gravity.CENTER_VERTICAL);
            lp.x = Math.round(7 * dp);
            // "Üstte": ses tuşlarının hizası, ekranın yaklaşık beşte biri.
            lp.y = top ? Math.round(getResources().getDisplayMetrics().heightPixels * 0.17f) : 0;

            panel.animate().cancel();
            panel.setAlpha(0f);
            panel.setTranslationX(edge(dp));
            try {
                wm.addView(panel, lp);
                shown = true;
            } catch (RuntimeException ex) {
                return;
            }
            panel.animate().alpha(1f).translationX(0).setDuration(220).setInterpolator(ease).start();
        } else {
            // Kapanırken tekrar basılırsa geri getir.
            panel.animate().cancel();
            panel.animate().alpha(1f).translationX(0).setDuration(120).setInterpolator(ease).start();
            panel.animateLevel(currentLevel());
        }
        scheduleHide();
    }

    private float edge(float dp) {
        return (left ? -1 : 1) * 18 * dp;
    }

    private float currentLevel() {
        int max = audio.getStreamMaxVolume(stream);
        int min = Build.VERSION.SDK_INT >= 28 ? audio.getStreamMinVolume(stream) : 0;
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
        float dp = getResources().getDisplayMetrics().density;
        panel.animate().alpha(0f).translationX(edge(dp)).setDuration(200).setInterpolator(ease)
                .withEndAction(this::removePanel).start();
    }

    private void removePanel() {
        if (!shown) return;
        try { wm.removeView(panel); } catch (RuntimeException ignored) { }
        shown = false;
        panel.reset();
    }

    @Override public void onAccessibilityEvent(AccessibilityEvent event) { }

    @Override public void onInterrupt() { }

    @Override
    public void onDestroy() {
        handler.removeCallbacks(hideRunnable);
        removePanel();
        instance = null;
        super.onDestroy();
    }
}
