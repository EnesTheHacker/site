package io.github.enesthehacker.tunel.ui

import android.app.Activity
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.Canvas
import android.os.SystemClock
import android.provider.Settings
import androidx.compose.ui.test.assertIsEnabled
import androidx.compose.ui.test.assertIsNotEnabled
import androidx.compose.ui.test.hasScrollToNodeAction
import androidx.compose.ui.test.hasText
import androidx.compose.ui.test.junit4.v2.createEmptyComposeRule
import androidx.compose.ui.test.onAllNodesWithText
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollTo
import androidx.compose.ui.test.performScrollToNode
import androidx.test.core.app.ActivityScenario
import androidx.test.core.app.ApplicationProvider
import androidx.test.ext.junit.runners.AndroidJUnit4
import io.github.enesthehacker.tunel.activities.MainActivity
import io.github.enesthehacker.tunel.vpn.Tunnel
import io.github.enesthehacker.tunel.vpn.TunnelService
import io.github.enesthehacker.tunel.vpn.TunnelState
import io.github.enesthehacker.tunel.vpn.VpnLog
import io.github.enesthehacker.tunel.vpn.Why
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RuntimeEnvironment
import org.robolectric.Shadows.shadowOf
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode
import org.robolectric.shadows.ShadowVpnService
import java.io.File

/** Gerçek MainActivity'yi açar; ekran görüntüleri app/build/outputs/screenshots/ klasörüne düşer. */
@RunWith(AndroidJUnit4::class)
@Config(sdk = [36], qualifiers = "w360dp-h760dp-xxhdpi")
@GraphicsMode(GraphicsMode.Mode.NATIVE)
class ScreensTest {
    @get:Rule val compose = createEmptyComposeRule()
    private val app: android.app.Application = ApplicationProvider.getApplicationContext()

    @Before
    fun setUp() {
        Tunnel.publish(TunnelState.Off)
        ShadowVpnService.setPrepareResult(null)
    }

    private fun open(test: ActivityScenario<MainActivity>.() -> Unit) =
        ActivityScenario.launch(MainActivity::class.java).use { it.test() }

    private fun show(state: TunnelState) {
        Tunnel.publish(state)
        compose.waitForIdle()
    }

    private fun ActivityScenario<MainActivity>.shot(name: String) {
        compose.waitForIdle()
        onActivity { a ->
            val v = a.window.decorView
            val bmp = Bitmap.createBitmap(v.width, v.height, Bitmap.Config.ARGB_8888)
            v.draw(Canvas(bmp))
            val dir = File("build/outputs/screenshots").apply { mkdirs() }
            File(dir, "$name.png").outputStream().use { bmp.compress(Bitmap.CompressFormat.PNG, 100, it) }
        }
    }

    private val nextAction get() = shadowOf(app).nextStartedService?.action

    @Test
    fun oneButtonForEveryState() = open {
        compose.onNodeWithText("Bağlı değil").assertExists()
        shot("1-kapali")
        compose.onNodeWithText("Bağlan").performClick()
        assertEquals(TunnelService.CONNECT, nextAction)
        assertEquals(TunnelState.Connecting, Tunnel.state.value)
        compose.onNodeWithText("Bağlanıyor…").assertExists()
        shot("2-baglaniyor")
        compose.onNodeWithText(SLOW).assertDoesNotExist()
        compose.mainClock.advanceTimeBy(7_000)
        compose.onNodeWithText(SLOW).assertExists()
        shot("2-baglaniyor-uzun")
        compose.onNodeWithText("Vazgeç").performClick()
        assertEquals(TunnelService.DISCONNECT, nextAction)

        show(TunnelState.On(SystemClock.elapsedRealtime() - 754_000))
        compose.onNodeWithText("Bağlı").assertExists()
        compose.onNodeWithText("12:34").assertExists()
        shot("3-bagli")
        compose.onNodeWithText("Bağlantıyı kes").performClick()
        assertEquals(TunnelService.DISCONNECT, nextAction)

        show(TunnelState.Reconnecting(0))
        compose.onNodeWithText("Yeniden bağlanıyor…").assertExists()
        shot("4-yeniden")
        compose.onNodeWithText("Bağlantıyı kes").performClick()
        assertEquals(TunnelService.DISCONNECT, nextAction)

        for (why in Why.entries) {
            show(TunnelState.Failed(why))
            shot("5-hata-${why.name}")
            compose.onNodeWithText("Tekrar dene").performClick()
            assertEquals(why.name, TunnelService.CONNECT, nextAction)
        }
    }

    @Test
    fun asksForVpnPermissionFirst() {
        ShadowVpnService.setPrepareResult(Intent("vpn-izni"))
        open {
            fun answer(result: Int) {
                compose.onNode(hasText("Bağlan") or hasText("Tekrar dene")).performClick()
                assertNull("izin gelmeden servis başlamamalı", nextAction)
                onActivity { a ->
                    val asked = shadowOf(a).nextStartedActivityForResult
                    assertEquals("vpn-izni", asked.intent.action)
                    shadowOf(a).receiveResult(asked.intent, result, null)
                }
                compose.waitForIdle()
            }
            answer(Activity.RESULT_CANCELED)
            assertEquals(TunnelState.Failed(Why.NoPermission), Tunnel.state.value)
            compose.onNodeWithText("VPN izni gerekiyor").assertExists()
            answer(Activity.RESULT_OK)
            assertEquals(TunnelService.CONNECT, nextAction)
            assertEquals(TunnelState.Connecting, Tunnel.state.value)
        }
    }

    @Test
    fun helpPage() = open {
        VpnLog.note("örnek günlük satırı")
        compose.onNodeWithText("Sorun mu var?").performClick()
        compose.waitUntil(5_000) { compose.onAllNodesWithText("örnek günlük satırı", substring = true).fetchSemanticsNodes().isNotEmpty() }
        compose.onNodeWithText("Başka yoldan bağlan").assertDoesNotExist()
        shot("6-yardim")

        show(TunnelState.On(SystemClock.elapsedRealtime()))
        compose.onNodeWithText("Başka yoldan bağlan").assertIsEnabled().performClick()
        assertEquals(TunnelService.SWITCH_PATH, nextAction)
        show(TunnelState.Reconnecting(0))
        compose.onNodeWithText("Başka yoldan bağlan").assertIsNotEnabled()
        show(TunnelState.On(SystemClock.elapsedRealtime()))

        compose.onNodeWithText("Uygulama ayarları").performScrollTo().performClick()
        assertEquals(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, shadowOf(app).nextStartedActivity.action)

        compose.onNodeWithText("Paylaş").performScrollTo().performClick()
        val chooser = shadowOf(app).nextStartedActivity
        @Suppress("DEPRECATION")
        val sent = chooser.getParcelableExtra<Intent>(Intent.EXTRA_INTENT)!!
        assertTrue("örnek günlük satırı" in sent.getStringExtra(Intent.EXTRA_TEXT)!!)

        compose.onNodeWithText("Kopyala").performScrollTo().performClick()
        val clip = (app.getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager).primaryClip!!
        assertTrue("örnek günlük satırı" in clip.getItemAt(0).text)

        compose.onNodeWithText("Açık kaynak lisansları").performScrollTo()
        shot("7-yardim-son")
        compose.onNodeWithText("Açık kaynak lisansları").performClick()
        compose.waitUntil(5_000) { compose.onAllNodesWithText("Tünel'in bağlantı motoru", substring = true).fetchSemanticsNodes().isNotEmpty() }
        for (part in listOf("quic-go", "wireguard", "Go 1.", "Version 2.0, January 2004")) {
            compose.onNode(hasScrollToNodeAction()).performScrollToNode(hasText(part, substring = true))
        }
        shot("8-lisanslar")

        // Geri tuşu bir önceki sayfaya döner, uygulamayı kapatmaz.
        onActivity { it.onBackPressedDispatcher.onBackPressed() }
        compose.onNodeWithText("Günlük").assertExists()
        compose.onNodeWithContentDescription("Geri").performClick()
        compose.onNodeWithText("Bağlı").assertExists()
    }

    /** En dar telefon ve en büyük yazı: hiçbir şey üst üste binmemeli, düğmeye ulaşılabilmeli. */
    @Test
    @Config(sdk = [28], qualifiers = "w320dp-h480dp-xhdpi")
    fun smallPhoneWithLargeText() {
        RuntimeEnvironment.setFontScale(1.6f)
        open {
            shot("9-kucuk-kapali")
            show(TunnelState.Failed(Why.Blocked))
            shot("9-kucuk-hata")
            compose.onNodeWithText("Tekrar dene").performScrollTo().performClick()
            assertEquals(TunnelService.CONNECT, nextAction)
            compose.onNodeWithText("Sorun mu var?").performScrollTo().performClick()
            shot("9-kucuk-yardim")
        }
    }

    @Test
    @Config(sdk = [33], qualifiers = "w760dp-h360dp-land-xhdpi")
    fun landscape() = open {
        shot("9-yatay")
        compose.onNodeWithText("Bağlan").performScrollTo().performClick()
        assertEquals(TunnelService.CONNECT, nextAction)
    }
}
