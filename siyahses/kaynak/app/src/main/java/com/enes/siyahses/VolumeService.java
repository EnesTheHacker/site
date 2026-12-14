package com.enes.siyahses;

import android.accessibilityservice.AccessibilityService;
import android.content.Context;
import android.graphics.PixelFormat;
import android.media.AudioManager;
import android.os.Handler;
import android.os.Looper;
import android.os.PowerManager;
import android.view.Gravity;
import android.view.KeyEvent;
import android.view.WindowManager;
import android.view.accessibility.AccessibilityEvent;

/**
 * Ses tuşlarını yakalar, sesi sistem barını göstermeden değiştirir
 * ve yerine kendi siyah barını gösterir.
 */
public class VolumeService extends AccessibilityService {
    static VolumeService instance;

    private final Handler handler = new Handler(Looper.getMainLooper());
    private final Runnable hideRunnable = this::hide;
    private AudioManager audio;
    private WindowManager wm;
    private PowerManager power;
    private Prefs prefs;
    private PanelView panel;
    private boolean shown;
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
                try {
                    audio.setStreamVolume(stream, Math.round(level * max), 0);
                } catch (SecurityException ignored) { }
                refresh();
                scheduleHide();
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
            int dir = code == KeyEvent.KEYCODE_VOLUME_UP ? AudioManager.ADJUST_RAISE : AudioManager.ADJUST_LOWER;
            try {
                audio.adjustStreamVolume(stream, dir, 0);
            } catch (SecurityException ignored) { }
            show();
        }
        return true;
    }

    /** Ayarlar ekranındaki "Dene" düğmesi için. */
    void show() {
        if (panel == null) return;
        refresh();
        if (!shown) {
            WindowManager.LayoutParams lp = new WindowManager.LayoutParams(
                    WindowManager.LayoutParams.WRAP_CONTENT,
                    WindowManager.LayoutParams.WRAP_CONTENT,
                    WindowManager.LayoutParams.TYPE_ACCESSIBILITY_OVERLAY,
                    WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE
                            | WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL
                            | WindowManager.LayoutParams.FLAG_WATCH_OUTSIDE_TOUCH
                            | WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
                    PixelFormat.TRANSLUCENT);
            boolean left = prefs.left();
            lp.gravity = (left ? Gravity.START : Gravity.END) | Gravity.CENTER_VERTICAL;
            lp.x = (int) (14 * getResources().getDisplayMetrics().density);
            float from = (left ? -1 : 1) * 40 * getResources().getDisplayMetrics().density;
            panel.animate().cancel();
            panel.setAlpha(0f);
            panel.setTranslationX(from);
            try {
                wm.addView(panel, lp);
                shown = true;
            } catch (RuntimeException ex) {
                return;
            }
            panel.animate().alpha(1f).translationX(0).setDuration(160).start();
        } else {
            // Kapanma animasyonu sırasında tekrar basılırsa geri getir.
            panel.animate().cancel();
            panel.animate().alpha(1f).translationX(0).setDuration(100).start();
        }
        scheduleHide();
    }

    private void refresh() {
        panel.setColors(prefs.bg(), prefs.fill());
        int max = audio.getStreamMaxVolume(stream);
        int cur = audio.getStreamVolume(stream);
        panel.setLevel(max > 0 ? (float) cur / max : 0f);
    }

    private void scheduleHide() {
        handler.removeCallbacks(hideRunnable);
        handler.postDelayed(hideRunnable, prefs.timeout());
    }

    private void hide() {
        handler.removeCallbacks(hideRunnable);
        if (!shown) return;
        boolean left = prefs.left();
        float to = (left ? -1 : 1) * 40 * getResources().getDisplayMetrics().density;
        panel.animate().alpha(0f).translationX(to).setDuration(160).withEndAction(() -> {
            if (shown) {
                try { wm.removeView(panel); } catch (RuntimeException ignored) { }
                shown = false;
            }
        }).start();
    }

    @Override public void onAccessibilityEvent(AccessibilityEvent event) { }

    @Override public void onInterrupt() { }

    @Override
    public void onDestroy() {
        handler.removeCallbacks(hideRunnable);
        if (shown) {
            try { wm.removeView(panel); } catch (RuntimeException ignored) { }
            shown = false;
        }
        instance = null;
        super.onDestroy();
    }
}
