package io.github.enesthehacker.tunel.e2e

import android.util.Log
import androidx.test.ext.junit.runners.AndroidJUnit4
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.rules.RuleChain
import org.junit.rules.Timeout
import org.junit.runner.RunWith

/**
 * Ekran kapalı ve telefon derin uykudayken bağlantı ayakta kalmalı, işlemciyi yormamalı.
 * [AfterBootTest]'in ardından, bağlı telefonda ve en son çalışır: Android 7.0 emülatörü
 * gerçekten uyuyunca bilgisayarla bağlantısı (adb) bir daha düzelmiyor.
 */
@RunWith(AndroidJUnit4::class)
class DeepSleepTest {
    @get:Rule
    val rules: RuleChain = RuleChain.outerRule(OnFailure()).around(Timeout.seconds(300))

    @Test
    fun sleepsQuietly() {
        Phone.openApp()
        Phone.see("Bağlı", 30)
        val pid = Phone.pid()
        fun cpuTicks() = Phone.shell("cat /proc/$pid/stat").substringAfterLast(')').trim().split(' ').let { it[11].toLong() + it[12].toLong() }
        Phone.device.sleep()
        Phone.shell("dumpsys battery unplug")
        Phone.shell("dumpsys deviceidle force-idle")
        val before = cpuTicks()
        Thread.sleep(20_000)
        val used = (cpuTicks() - before) * 10 // ms
        Log.i(TAG, "uykuda 20 sn'de işlemci: $used ms")
        Phone.shell("dumpsys deviceidle unforce")
        Phone.shell("dumpsys battery reset")
        Phone.device.wakeUp()
        Phone.shell("wm dismiss-keyguard")
        Phone.eventuallyTunnelled(30)
        Phone.see("Bağlı")
        assertEquals("süreç yeniden başlamış", pid, Phone.pid())
        assertTrue("uykuda çok çalışıyor: $used ms", used < 1_000)
    }
}
