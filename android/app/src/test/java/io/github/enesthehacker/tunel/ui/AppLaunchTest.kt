package io.github.enesthehacker.tunel.ui

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.view.View
import androidx.compose.ui.test.isDialog
import androidx.compose.ui.test.junit4.v2.createEmptyComposeRule
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.onAllNodesWithText
import androidx.compose.ui.test.onNodeWithText
import androidx.test.core.app.ActivityScenario
import androidx.test.core.app.ApplicationProvider
import androidx.test.ext.junit.runners.AndroidJUnit4
import io.github.enesthehacker.tunel.activities.MainActivity
import io.github.enesthehacker.tunel.data.ServerRepository
import io.github.enesthehacker.tunel.data.VpnGate
import org.junit.After
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode
import org.robolectric.shadows.ShadowDialog
import java.io.File

/**
 * Uygulamanın açılış testi: gerçek MainActivity'yi (ve OpenVPN motorunun uygulama
 * sınıfını) JVM'de açar, kayıtlı bir listeyle ekranın çizildiğini kontrol eder ve
 * app/build/outputs/screenshots/ klasörüne bir ekran görüntüsü kaydeder.
 */
@RunWith(AndroidJUnit4::class)
@Config(sdk = [36], qualifiers = "w360dp-h760dp-xxhdpi")
@GraphicsMode(GraphicsMode.Mode.NATIVE)
class AppLaunchTest {
    @get:Rule val compose = createEmptyComposeRule()

    @Before fun offline() {
        // Test internete çıkmasın (sonuç ağa göre değişmesin): bütün adresler kapalı
        // bir yerel porta gider ve bağlantı hemen reddedilir.
        ServerRepository.githubUrls = listOf("http://127.0.0.1:9/a.json", "http://127.0.0.1:9/b.json")
        ServerRepository.vpnGateUrl = "http://127.0.0.1:9/api/iphone/"
    }

    @After fun online() {
        ServerRepository.githubUrls = ServerRepository.DATA_URLS
        ServerRepository.vpnGateUrl = VpnGate.URL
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

    @Test fun explainsWhyTheListIsMissing() {
        val ctx = ApplicationProvider.getApplicationContext<Context>()
        File(ctx.filesDir, "servers.json").delete()

        ActivityScenario.launch(MainActivity::class.java).use { scenario ->
            compose.waitUntil(15_000) {
                compose.onAllNodesWithText("VPN Gate:", substring = true).fetchSemanticsNodes().isNotEmpty()
            }
            compose.onNodeWithText("GitHub: bağlantı reddedildi", substring = true).assertExists()
            compose.onNodeWithText("VPN Gate: bağlantı reddedildi", substring = true).assertExists()
            compose.onNodeWithText("Tekrar dene").assertExists()
            assertTrue(compose.onAllNodesWithText("Liste alınamadı").fetchSemanticsNodes().size >= 2) // başlık ve üst satır
            compose.waitForIdle()
            scenario.onActivity { save(it.window.decorView, "liste-yok") }
        }
    }

    @Test fun showsConnectionLog() {
        val ctx = ApplicationProvider.getApplicationContext<Context>()
        File(ctx.filesDir, "servers.json").delete()

        ActivityScenario.launch(MainActivity::class.java).use { scenario ->
            compose.waitUntil(15_000) {
                compose.onAllNodesWithText("VPN Gate:", substring = true).fetchSemanticsNodes().isNotEmpty()
            }
            compose.onNodeWithContentDescription("Bağlantı günlüğü").performClick()
            compose.waitUntil(5_000) { compose.onAllNodesWithText("Kopyala").fetchSemanticsNodes().isNotEmpty() }
            // Liste sorunları da günlüğe düşer.
            compose.onNodeWithText("Tünel: liste: VPN Gate: bağlantı reddedildi", substring = true).assertExists()
            compose.onNodeWithText("Paylaş").assertExists()
            compose.waitForIdle()
            compose.onNode(isDialog()).assertExists()
            scenario.onActivity { activity ->
                // Ekran görüntüsü: arka plan karartılır, pencere ortaya çizilir.
                val back = activity.window.decorView
                val bmp = Bitmap.createBitmap(back.width, back.height, Bitmap.Config.ARGB_8888)
                val canvas = Canvas(bmp)
                back.draw(canvas)
                canvas.drawColor(0x99000000.toInt())
                val dialog = ShadowDialog.getLatestDialog().window!!.decorView
                canvas.save()
                canvas.translate((back.width - dialog.width) / 2f, (back.height - dialog.height) / 2f)
                dialog.draw(canvas)
                canvas.restore()
                saveBitmap(bmp, "gunluk")
            }
            compose.onNodeWithText("Kapat").performClick()
            compose.waitUntil(5_000) { compose.onAllNodesWithText("Kopyala").fetchSemanticsNodes().isEmpty() }
        }
    }

    private fun saveBitmap(bmp: Bitmap, name: String) {
        val dir = File("build/outputs/screenshots").apply { mkdirs() }
        File(dir, "$name.png").outputStream().use { bmp.compress(Bitmap.CompressFormat.PNG, 100, it) }
    }

    private fun save(v: View, name: String) {
        val bmp = Bitmap.createBitmap(v.width, v.height, Bitmap.Config.ARGB_8888)
        v.draw(Canvas(bmp))
        val dir = File("build/outputs/screenshots").apply { mkdirs() }
        File(dir, "$name.png").outputStream().use { bmp.compress(Bitmap.CompressFormat.PNG, 100, it) }
    }
}
