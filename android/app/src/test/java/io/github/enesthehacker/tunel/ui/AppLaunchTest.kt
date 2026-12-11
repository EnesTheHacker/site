package io.github.enesthehacker.tunel.ui

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.view.View
import androidx.compose.ui.test.junit4.v2.createEmptyComposeRule
import androidx.compose.ui.test.onAllNodesWithText
import androidx.compose.ui.test.onNodeWithText
import androidx.test.core.app.ActivityScenario
import androidx.test.core.app.ApplicationProvider
import androidx.test.ext.junit.runners.AndroidJUnit4
import io.github.enesthehacker.tunel.activities.MainActivity
import org.junit.After
import org.junit.Before
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode
import java.io.File

/**
 * Uygulamanın açılış testi: gerçek MainActivity'yi (ve OpenVPN motorunun uygulama
 * sınıfını) JVM'de açar, kayıtlı bir listeyle ekranın çizildiğini kontrol eder ve
 * app/build/outputs/screenshots/ klasörüne bir ekran görüntüsü kaydeder.
 */
@RunWith(AndroidJUnit4::class)
@Config(sdk = [36], qualifiers = "w400dp-h860dp-xxhdpi")
@GraphicsMode(GraphicsMode.Mode.NATIVE)
class AppLaunchTest {
    @get:Rule val compose = createEmptyComposeRule()

    private val proxyKeys = listOf("https.proxyHost", "https.proxyPort", "http.proxyHost", "http.proxyPort")
    private val saved = HashMap<String, String?>()

    @Before fun offline() {
        // Test internete çıkmasın (sonuç ağa göre değişmesin): istekler kapalı bir
        // porta gider ve hemen düşer; uygulama kayıtlı listeyi gösterir.
        proxyKeys.forEach { saved[it] = System.getProperty(it) }
        System.setProperty("https.proxyHost", "127.0.0.1"); System.setProperty("https.proxyPort", "9")
        System.setProperty("http.proxyHost", "127.0.0.1"); System.setProperty("http.proxyPort", "9")
    }

    @After fun restore() {
        saved.forEach { (k, v) -> if (v == null) System.clearProperty(k) else System.setProperty(k, v) }
    }

    @Test fun opensWithSavedList() {
        val ctx = ApplicationProvider.getApplicationContext<Context>()
        val json = javaClass.classLoader!!.getResource("vpngate/expected.json")!!.readText()
        File(ctx.filesDir, "servers.json").writeText(json)

        ActivityScenario.launch(MainActivity::class.java).use { scenario ->
            compose.waitUntil(15_000) {
                compose.onAllNodesWithText("13 sunucu", substring = true).fetchSemanticsNodes().isNotEmpty()
            }
            compose.onNodeWithText("Tünel").assertExists()
            compose.onNodeWithText("Bağlı değil").assertExists()
            compose.onNodeWithText("Dokun: en hızlı sunucuyu bulup bağlanayım.").assertExists()
            compose.waitForIdle()
            scenario.onActivity { save(it.window.decorView, "acilis") }
        }
    }

    private fun save(v: View, name: String) {
        val bmp = Bitmap.createBitmap(v.width, v.height, Bitmap.Config.ARGB_8888)
        v.draw(Canvas(bmp))
        val dir = File("build/outputs/screenshots").apply { mkdirs() }
        File(dir, "$name.png").outputStream().use { bmp.compress(Bitmap.CompressFormat.PNG, 100, it) }
    }
}
