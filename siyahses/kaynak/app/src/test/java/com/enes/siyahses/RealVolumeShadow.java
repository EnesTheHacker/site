package com.enes.siyahses;

import android.media.AudioManager;
import org.robolectric.annotation.Implementation;
import org.robolectric.annotation.Implements;
import org.robolectric.shadows.ShadowAudioManager;

/**
 * Robolectric'in ses simülasyonu kısınca 1'de duruyor ve 0'dan açmıyor.
 * Gerçek telefondaki gibi 0 ile en yüksek arasında bir adım değiştirir.
 */
@Implements(AudioManager.class)
public class RealVolumeShadow extends ShadowAudioManager {
    @Implementation
    @Override
    protected void adjustStreamVolume(int streamType, int direction, int flags) {
        int v = getStreamVolume(streamType);
        if (direction == AudioManager.ADJUST_RAISE) v = Math.min(getStreamMaxVolume(streamType), v + 1);
        else if (direction == AudioManager.ADJUST_LOWER) v = Math.max(0, v - 1);
        else return;
        setStreamVolume(streamType, v, flags);
    }
}
