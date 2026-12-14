package com.enes.siyahses;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;

import org.junit.Test;

public class LimitsTest {
    @Test
    public void buzzesWhenReachingMax() {
        assertTrue(Limits.shouldBuzz(14, 15, 0, 15, true, false));
        assertTrue(Limits.shouldBuzz(13, 15, 0, 15, true, true));
    }

    @Test
    public void buzzesWhenReachingMin() {
        assertTrue(Limits.shouldBuzz(1, 0, 0, 15, false, false));
        assertTrue(Limits.shouldBuzz(1, 0, 0, 15, false, true));
    }

    @Test
    public void buzzesOnFreshPressAtLimitButNotWhileHolding() {
        assertTrue(Limits.shouldBuzz(15, 15, 0, 15, true, false));
        assertFalse(Limits.shouldBuzz(15, 15, 0, 15, true, true));
        assertTrue(Limits.shouldBuzz(0, 0, 0, 15, false, false));
        assertFalse(Limits.shouldBuzz(0, 0, 0, 15, false, true));
    }

    @Test
    public void silentInTheMiddle() {
        assertFalse(Limits.shouldBuzz(7, 8, 0, 15, true, false));
        assertFalse(Limits.shouldBuzz(8, 7, 0, 15, false, false));
        // Yukarı basıp en kısıkta kalmak (ör. sesi açmak engellendi) titreşim değil.
        assertFalse(Limits.shouldBuzz(0, 0, 0, 15, true, false));
    }

    @Test
    public void callVolumeMinimumIsOne() {
        assertTrue(Limits.shouldBuzz(2, 1, 1, 5, false, false));
    }

    @Test
    public void holdSweepsInAboutTwentySteps() {
        assertEquals(1, Limits.stepsPerRepeat(0, 15));
        assertEquals(2, Limits.stepsPerRepeat(0, 30));
        assertEquals(8, Limits.stepsPerRepeat(0, 150));
    }
}
