package io.github.enesthehacker.tunel

import android.content.Context
import androidx.test.core.app.ApplicationProvider
import androidx.test.ext.junit.runners.AndroidJUnit4
import io.github.enesthehacker.tunel.vpn.VpnLog
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.annotation.Config

@RunWith(AndroidJUnit4::class)
// Birim testlerinin manifest'i motorun uygulama sınıfını alıyor; gerçek APK'da TunelApp
// olduğu derleme sonrası denetleniyor (README → Derlemek).
@Config(sdk = [36], application = TunelApp::class)
class CrashLogTest {
    @Test
    fun showsTheLastCrashAtTheTopOfTheLog() {
        val ctx = ApplicationProvider.getApplicationContext<Context>()
        assertEquals(TunelApp::class.java, ctx.javaClass)
        val e = IllegalArgumentException("requested job be persisted without holding RECEIVE_BOOT_COMPLETED")
        CrashLog.record(ctx, Thread.currentThread(), e)
        val text = VpnLog.text(ctx)
        assertTrue(text, text.startsWith("Son çökme ("))
        assertTrue(text, "IllegalArgumentException: requested job be persisted" in text)
        assertTrue(text, "at io.github.enesthehacker.tunel.CrashLogTest" in text)
    }
}
