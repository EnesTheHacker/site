package com.enes.siyahses;

import static android.view.KeyEvent.ACTION_DOWN;
import static android.view.KeyEvent.ACTION_UP;
import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;
import static org.robolectric.Shadows.shadowOf;

import android.content.Context;
import android.media.AudioManager;
import android.os.Looper;
import android.os.PowerManager;
import android.os.Vibrator;
import android.view.KeyEvent;
import java.time.Duration;
import org.junit.Before;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.Robolectric;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.annotation.Config;
import org.robolectric.shadows.ShadowChoreographer;
import org.robolectric.shadows.ShadowVibrator;

/** Servisi gerçek tuş olaylarıyla dener. */
@RunWith(RobolectricTestRunner.class)
@Config(sdk = 34, shadows = RealVolumeShadow.class)
public class ServiceTest {
    private static final int UP = KeyEvent.KEYCODE_VOLUME_UP;
    private static final int DOWN = KeyEvent.KEYCODE_VOLUME_DOWN;
    private static final int MUSIC = AudioManager.STREAM_MUSIC;

    private VolumeService service;
    private AudioManager audio;
    private ShadowVibrator vibrator;
    private int max;

    @Before
    public void setUp() {
        // Animasyon kareleri saati kendiliğinden ileri sarmasın; zamanı test yönetsin.
        ShadowChoreographer.setPaused(true);
        service = Robolectric.setupService(VolumeService.class);
        shadowOf((PowerManager) service.getSystemService(Context.POWER_SERVICE)).setIsInteractive(true);
        vibrator = shadowOf((Vibrator) service.getSystemService(Context.VIBRATOR_SERVICE));
        vibrator.setHasVibrator(true);
        service.onServiceConnected();
        audio = (AudioManager) service.getSystemService(Context.AUDIO_SERVICE);
        // Telefonlardaki gibi 15 kademe (Robolectric'te varsayılan 7).
        ((RealVolumeShadow) org.robolectric.shadow.api.Shadow.extract(audio)).setStreamMaxVolume(15);
        max = audio.getStreamMaxVolume(MUSIC);
        assertEquals(15, max);
    }

    private boolean key(int action, int code) {
        return service.onKeyEvent(new KeyEvent(action, code));
    }

    private void press(int code) {
        assertTrue(key(ACTION_DOWN, code));
        assertTrue(key(ACTION_UP, code));
    }

    /** Zamanı 10 ms'lik adımlarla ilerletir; tek seferde atlarsa gecikmeli tekrarlar kaçar. */
    private void idle(long ms) {
        for (long t = 0; t < ms; t += 10) {
            shadowOf(Looper.getMainLooper()).idleFor(Duration.ofMillis(Math.min(10, ms - t)));
        }
    }

    private int volume() {
        return audio.getStreamVolume(MUSIC);
    }

    @Test
    public void singlePressMovesOneStep() {
        audio.setStreamVolume(MUSIC, 5, 0);
        press(UP);
        idle(1000);
        assertEquals(6, volume());
        press(DOWN);
        idle(1000);
        assertEquals(5, volume());
    }

    @Test
    public void holdingKeepsRaisingUntilMax() {
        audio.setStreamVolume(MUSIC, 2, 0);
        assertTrue(key(ACTION_DOWN, UP));
        assertEquals(3, volume());
        idle(300);
        assertEquals("kısa basışta tekrar başlamamalı", 3, volume());
        idle(400);
        assertTrue("basılı tutunca ses artmaya devam etmeli: " + volume(), volume() > 5);
        idle(3000);
        assertEquals(max, volume());
        assertTrue(key(ACTION_UP, UP));
    }

    @Test
    public void holdingKeepsLoweringUntilZero() {
        audio.setStreamVolume(MUSIC, max, 0);
        assertTrue(key(ACTION_DOWN, DOWN));
        idle(4000);
        assertEquals(0, volume());
        assertTrue(key(ACTION_UP, DOWN));
    }

    @Test
    public void releasingStopsTheRepeat() {
        audio.setStreamVolume(MUSIC, 2, 0);
        key(ACTION_DOWN, UP);
        idle(590); // 400 ms bekleme + 60 ms'de bir 4 adım
        assertTrue(key(ACTION_UP, UP));
        int v = volume();
        assertEquals(7, v);
        idle(3000);
        assertEquals(v, volume());
        assertTrue("ses: " + v, v > 3 && v < max);
    }

    @Test
    public void vibratesAtMaxAndMinOnly() {
        audio.setStreamVolume(MUSIC, 5, 0);
        press(UP);
        assertFalse("ortada titrememeli", vibrator.isVibrating());
        idle(1000);

        audio.setStreamVolume(MUSIC, max - 1, 0);
        press(UP);
        assertTrue("en yüksekte titremeli", vibrator.isVibrating());
        idle(1000);
        assertFalse(vibrator.isVibrating());

        press(UP); // zaten en yüksekte, yeni basış
        assertTrue("en yüksekte tekrar basınca titremeli", vibrator.isVibrating());
        idle(1000);

        audio.setStreamVolume(MUSIC, 1, 0);
        press(DOWN);
        assertTrue("en kısıkta titremeli", vibrator.isVibrating());
        idle(1000);
    }

    @Test
    public void holdingAtMaxVibratesOnce() {
        audio.setStreamVolume(MUSIC, max - 3, 0);
        assertTrue(key(ACTION_DOWN, UP));
        idle(600); // tekrarlar en yükseğe çıkardı
        assertEquals(max, volume());
        idle(1000);
        assertFalse(vibrator.isVibrating());
        idle(2000);
        assertFalse("basılı tutarken sınırda tekrar tekrar titrememeli", vibrator.isVibrating());
        assertTrue(key(ACTION_UP, UP));
    }

    @Test
    public void noVibrationWhenSwitchedOff() {
        new Prefs(service).setHaptics(false);
        audio.setStreamVolume(MUSIC, max - 1, 0);
        press(UP);
        assertFalse(vibrator.isVibrating());
    }

    @Test
    public void screenOffLeavesKeysToSystem() {
        shadowOf((PowerManager) service.getSystemService(Context.POWER_SERVICE)).setIsInteractive(false);
        assertFalse(key(ACTION_DOWN, UP));
        assertFalse(key(ACTION_UP, UP));
    }

    @Test
    public void releaseOfAKeyWeDidNotTakeGoesToSystem() {
        assertFalse(key(ACTION_UP, UP));
    }

    @Test
    public void everyThemeShowsWithoutCrashing() {
        Prefs prefs = new Prefs(service);
        for (int t = 0; t < PanelView.THEME_NAMES.length; t++) {
            prefs.setTheme(t);
            audio.setStreamVolume(MUSIC, 5, 0);
            press(UP);
            idle(300);
            press(UP);
            idle(5000); // kaybolsun
        }
        assertEquals(7, volume());
    }
}
