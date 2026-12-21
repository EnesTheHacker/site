package io.github.enesthehacker.tunel

import android.content.Context
import androidx.test.core.app.ApplicationProvider
import androidx.test.ext.junit.runners.AndroidJUnit4
import io.github.enesthehacker.tunel.vpn.VpnLog
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.annotation.Config
import java.io.File

@RunWith(AndroidJUnit4::class)
@Config(sdk = [24, 36])
class CrashLogTest {
    private val context: Context = ApplicationProvider.getApplicationContext()
    private val engineDump = File(context.filesDir, CrashLog.ENGINE_FILE)

    @Test
    fun crashShowsUpInTheLog() {
        // Testler aynı süreçte çalışıyor: önceki testin yakalayıcısı kalmış olabilir.
        Thread.setDefaultUncaughtExceptionHandler(null)
        CrashLog.install(context)
        Thread.getDefaultUncaughtExceptionHandler()!!
            .uncaughtException(Thread.currentThread(), IllegalStateException("deneme çökmesi"))
        VpnLog.note("sonraki satır")
        val text = VpnLog.text(context)
        assertTrue(text, text.startsWith("Tünel ${BuildConfig.VERSION_NAME}, Android "))
        assertTrue(text, "Son çökme (" in text)
        assertTrue(text, "IllegalStateException: deneme çökmesi" in text)
        assertTrue(text, text.trimEnd().endsWith("sonraki satır"))
    }

    @Test
    fun engineCrashIsCollectedOnce() {
        engineDump.writeText("panic: motor\n" + "goroutine satırı\n".repeat(500))
        CrashLog.collectEngine(context)
        val text = CrashLog.read(context)!!
        assertTrue(text, ", motor):\npanic: motor" in text)
        assertTrue(text.lines().size < 100)
        assertFalse(engineDump.exists())
    }

    @Test
    fun emptyEngineFileIsNotACrash() {
        engineDump.writeText("")
        CrashLog.collectEngine(context)
        assertNull(CrashLog.read(context))
    }

    @Test
    fun oldCrashIsForgotten() {
        engineDump.writeText("panic: eski")
        CrashLog.collectEngine(context)
        File(context.filesDir, "son-cokme.txt").setLastModified(System.currentTimeMillis() - 8 * 24 * 60 * 60 * 1000L)
        assertNull(CrashLog.read(context))
    }

    @Test
    fun logStaysSmall() {
        repeat(4000) { VpnLog.note("satır $it " + "x".repeat(60)) }
        assertTrue(File(context.filesDir, "gunluk.txt").length() <= 201_000)
        val lines = VpnLog.text(context).lines()
        assertTrue(lines.last(), "satır 3999 " in lines.last())
        assertTrue(lines.size < 320)
    }

    @Test
    fun firstStartRemovesVersion1Files() {
        val prefs = context.getSharedPreferences("tunel", Context.MODE_PRIVATE)
        prefs.edit().clear().commit()
        val old = File(context.filesDir, "servers.json").apply { writeText("{}") }
        val oldDir = File(context.cacheDir, "eski/klasor").apply { mkdirs() }
        context.getSharedPreferences("VPNList", Context.MODE_PRIVATE).edit().putString("a", "b").commit()

        removeVersion1(context)
        assertFalse(old.exists())
        assertFalse(oldDir.exists())
        assertEquals(emptyMap<String, Any>(), context.getSharedPreferences("VPNList", Context.MODE_PRIVATE).all)

        val new = File(context.filesDir, "kimlik.json").apply { writeText("{}") }
        removeVersion1(context) // ikinci açılış yeni dosyalara dokunmaz
        assertTrue(new.exists())
    }
}
