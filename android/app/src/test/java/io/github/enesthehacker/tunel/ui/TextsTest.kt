package io.github.enesthehacker.tunel.ui

import org.junit.Assert.assertEquals
import org.junit.Test

class TextsTest {
    @Test
    fun durations() {
        assertEquals("0:00", duration(-5))
        assertEquals("0:59", duration(59_999))
        assertEquals("1:05", duration(65_000))
        assertEquals("59:59", duration(3_599_000))
        assertEquals("1:01:40", duration(3_700_000))
        assertEquals("30:00:00", duration(108_000_000))
    }
}
