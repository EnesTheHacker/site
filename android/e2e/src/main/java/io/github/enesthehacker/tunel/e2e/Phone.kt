package io.github.enesthehacker.tunel.e2e

import android.content.Context
import android.graphics.Bitmap
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.net.VpnService
import android.os.Build
import android.util.Log
import androidx.test.platform.app.InstrumentationRegistry
import androidx.test.uiautomator.By
import androidx.test.uiautomator.BySelector
import androidx.test.uiautomator.Configurator
import androidx.test.uiautomator.UiDevice
import androidx.test.uiautomator.UiObject2
import androidx.test.uiautomator.Until
import org.json.JSONObject
import org.junit.rules.TestWatcher
import org.junit.runner.Description
import java.io.File
import java.net.HttpURLConnection
import java.net.InetAddress
import java.net.URL
import java.security.MessageDigest

const val APP = "io.github.enesthehacker.tunel"

/** Bağlıyken karşı sitenin göreceği adres: tünelin içindeki telefon. */
const val TUNNEL_IP = "172.16.0.2"

/** Tünelin ucundaki deneme sitesi; tünelsiz de açılır ama o zaman başka bir adres görür. */
const val SITE = "http://198.51.100.7"

const val TAG = "TunelDeneme"

class OtherVpn : VpnService()

/** Deneme olmazsa ekran görüntüsünü alır, uygulamanın günlüğünü sistem günlüğüne yazar. */
class OnFailure : TestWatcher() {
    override fun starting(d: Description) {
        Log.i(TAG, "=== ${d.methodName}")
    }

    override fun failed(e: Throwable, d: Description) {
        runCatching { Phone.screenshot("HATA-${d.methodName}") }
        Log.e(TAG, "${d.methodName} olmadı: $e")
        Log.e(TAG, "uygulama günlüğü:\n${runCatching { Phone.appLog() }.getOrNull()}")
    }
}

/** Emülatördeki telefon ve yanındaki sahte Cloudflare (android/core/cmd/fakewarp). */
object Phone {
    val context: Context = InstrumentationRegistry.getInstrumentation().targetContext
    val device: UiDevice = UiDevice.getInstance(InstrumentationRegistry.getInstrumentation())
    val api = Build.VERSION.SDK_INT
    private val connectivity = context.getSystemService(ConnectivityManager::class.java)

    init {
        System.setProperty("http.keepAlive", "false")
        // Bağlıyken süre her saniye değişir; ekranın durulmasını beklemek boşuna olur.
        Configurator.getInstance().waitForIdleTimeout = 0
    }

    fun shell(command: String): String {
        val begin = System.nanoTime()
        val answer = device.executeShellCommand(command).trim()
        val seconds = (System.nanoTime() - begin) / 1_000_000_000
        if (seconds >= 5) Log.w(TAG, "$seconds sn sürdü: $command")
        return answer
    }

    fun fake(path: String) = JSONObject(String(get("http://10.0.2.2:8089$path")))

    fun get(url: String, timeoutMs: Int = 10_000): ByteArray = open(url, timeoutMs).run {
        check(responseCode in 200..299) { "$url: $responseCode" }
        inputStream.use { it.readBytes() }
    }

    fun post(url: String, body: ByteArray): String = open(url, 30_000).run {
        doOutput = true
        setFixedLengthStreamingMode(body.size)
        outputStream.use { it.write(body) }
        String(inputStream.use { it.readBytes() })
    }

    private fun open(url: String, timeoutMs: Int) = (URL(url).openConnection() as HttpURLConnection).apply {
        connectTimeout = timeoutMs
        readTimeout = timeoutMs
        useCaches = false
    }

    /** Sitenin gördüğü adres; siteye ulaşılamıyorsa neden ulaşılamadığı. */
    fun seenAs(): String = runCatching { String(get("$SITE/ip", 3_000)) }.getOrElse { it.toString() }

    fun lookup(name: String): String? = runCatching { InetAddress.getByName(name).hostAddress }.getOrNull()

    fun vpnIsUp(): Boolean = @Suppress("DEPRECATION") connectivity.allNetworks.any {
        connectivity.getNetworkCapabilities(it)?.hasTransport(NetworkCapabilities.TRANSPORT_VPN) == true
    }

    /** O anki internet: "wifi", "mobil" ya da "yok". Bağlanmakta olan (doğrulanmamış) ağ sayılmaz. */
    fun network(): String {
        val caps = @Suppress("DEPRECATION") connectivity.allNetworks.mapNotNull(connectivity::getNetworkCapabilities)
            .filter { it.hasCapability(NetworkCapabilities.NET_CAPABILITY_NOT_VPN) && it.hasCapability(NetworkCapabilities.NET_CAPABILITY_VALIDATED) }
        return when {
            caps.any { it.hasTransport(NetworkCapabilities.TRANSPORT_WIFI) } -> "wifi"
            caps.isNotEmpty() -> "mobil"
            else -> "yok"
        }
    }

    /** Android'in bildiği bütün ağlar; bir şey ters gidince mesaja eklenir. */
    fun networks(): String = shell("dumpsys connectivity").lines()
        .filter { "NetworkAgentInfo" in it || "Active default network" in it }.joinToString("\n") { it.trim().take(700) }

    fun internet(wifi: Boolean, mobile: Boolean) {
        shell("svc wifi ${if (wifi) "enable" else "disable"}")
        shell("svc data ${if (mobile) "enable" else "disable"}")
    }

    fun pid(): String = shell("pidof $APP")

    fun openApp() {
        // Uygulama az önce durdurulduysa Android 14, kapanan pencereyi bir saniye sonra "hâlâ
        // açık" sanıp yeni süreci öldürebiliyor. Öyle olunca "am start -W" de dakikalarca takılıyor.
        if (api >= 34) Thread.sleep(1_500)
        shell("am start -n $APP/.activities.MainActivity")
        checkNotNull(find(By.pkg(APP), 30)) { "uygulama açılmadı" }
    }

    fun sha256(data: ByteArray) = MessageDigest.getInstance("SHA-256").digest(data).joinToString("") { "%02x".format(it) }

    val folder = File(context.getExternalFilesDir(null), "ekran").apply { mkdirs() }

    /** Küçük JPEG: emulator-test.sh görüntüleri iş günlüğüne de yazar. */
    fun screenshot(name: String) {
        val full = InstrumentationRegistry.getInstrumentation().uiAutomation.takeScreenshot()!!.copy(Bitmap.Config.ARGB_8888, false)
        val scale = 900f / maxOf(full.width, full.height)
        val small = Bitmap.createScaledBitmap(full, (full.width * scale).toInt(), (full.height * scale).toInt(), true)
        File(folder, "$name.jpg").outputStream().use { small.compress(Bitmap.CompressFormat.JPEG, 80, it) }
    }

    fun find(selector: BySelector, seconds: Int = 15): UiObject2? = device.wait(Until.findObject(selector), seconds * 1000L)

    /** Ekranda çıkana kadar bekler; çıkmazsa o anda ekranda ne olduğunu söyler. */
    fun need(what: String, selector: BySelector, seconds: Int = 15): UiObject2 =
        find(selector, seconds) ?: throw AssertionError("$seconds saniyede ekranda çıkmadı: $what; ekranda: ${onScreen()}")

    /** Uygulamanın ekranında bu yazı çıkana kadar bekler. */
    fun see(text: String, seconds: Int = 15): UiObject2 = need("\"$text\"", By.pkg(APP).text(text), seconds)

    /** Yazı yerinde durunca dokunur: sayfa kayarken dokunmak yalnızca kaymayı durdurur. */
    fun tap(text: String, seconds: Int = 15) {
        fun place() = runCatching { see(text, seconds).visibleBounds }.getOrElse { if (it is AssertionError) throw it else null }
        eventually("\"$text\" yazısının yerinde durması") {
            val before = place()
            Thread.sleep(250)
            before != null && before == place()
        }
        see(text, seconds).click()
    }

    /**
     * Android'in izin penceresindeki düğmeye basar. Pencere daha açılırken gelen dokunuşu Android
     * yutabiliyor: kapanmadıysa, kullanıcının yapacağı gibi yeniden basılır.
     */
    fun answer(dialog: String, button: String, picture: String? = null) {
        need(dialog, By.res(button))
        picture?.let(::screenshot)
        eventually("kapanması: $dialog", 30) {
            runCatching { find(By.res(button), 1)?.click() } // tam o anda kapanmış olabilir
            device.wait(Until.gone(By.res(button)), 3_000) == true
        }
    }

    fun onScreen(): String = device.findObjects(By.textContains("")).mapNotNull { runCatching { it.text }.getOrNull() }
        .filter { it.isNotBlank() }.distinct().joinToString(" / ") { it.take(80) }

    fun eventually(what: String, seconds: Int = 15, detail: () -> String = { "ekranda: ${onScreen()}" }, condition: () -> Boolean) {
        val end = System.nanoTime() + seconds * 1_000_000_000L
        while (!condition()) {
            if (System.nanoTime() > end) throw AssertionError("$seconds saniyede olmadı: $what; ${detail()}")
            Thread.sleep(200)
        }
    }

    fun eventuallyTunnelled(seconds: Int = 20) {
        var seen = ""
        eventually("trafiğin tünelden geçmesi", seconds, { "görünen adres: $seen" }) {
            seen = seenAs()
            seen == TUNNEL_IP
        }
    }

    /** Uygulamanın kendi günlüğü (emülatörde adb root olduğu için okunabilir). */
    fun appLog() = shell("cat /data/data/$APP/files/gunluk.txt")
}
