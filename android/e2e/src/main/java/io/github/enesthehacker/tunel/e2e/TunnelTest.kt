package io.github.enesthehacker.tunel.e2e

import android.net.VpnService
import android.util.Log
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.uiautomator.By
import androidx.test.uiautomator.Direction
import io.github.enesthehacker.tunel.e2e.Phone.api
import io.github.enesthehacker.tunel.e2e.Phone.appLog
import io.github.enesthehacker.tunel.e2e.Phone.device
import io.github.enesthehacker.tunel.e2e.Phone.eventually
import io.github.enesthehacker.tunel.e2e.Phone.eventuallyTunnelled
import io.github.enesthehacker.tunel.e2e.Phone.fake
import io.github.enesthehacker.tunel.e2e.Phone.find
import io.github.enesthehacker.tunel.e2e.Phone.get
import io.github.enesthehacker.tunel.e2e.Phone.internet
import io.github.enesthehacker.tunel.e2e.Phone.lookup
import io.github.enesthehacker.tunel.e2e.Phone.network
import io.github.enesthehacker.tunel.e2e.Phone.openApp
import io.github.enesthehacker.tunel.e2e.Phone.pid
import io.github.enesthehacker.tunel.e2e.Phone.post
import io.github.enesthehacker.tunel.e2e.Phone.screenshot
import io.github.enesthehacker.tunel.e2e.Phone.see
import io.github.enesthehacker.tunel.e2e.Phone.seenAs
import io.github.enesthehacker.tunel.e2e.Phone.sha256
import io.github.enesthehacker.tunel.e2e.Phone.shell
import io.github.enesthehacker.tunel.e2e.Phone.tap
import io.github.enesthehacker.tunel.e2e.Phone.vpnIsUp
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Assume.assumeTrue
import org.junit.Before
import org.junit.FixMethodOrder
import org.junit.Rule
import org.junit.Test
import org.junit.rules.RuleChain
import org.junit.rules.Timeout
import org.junit.runner.RunWith
import org.junit.runners.MethodSorters
import java.util.concurrent.Callable
import java.util.concurrent.Executors
import java.util.concurrent.TimeUnit
import java.util.regex.Pattern
import kotlin.random.Random

/** Gerçek Android'de, uygulamanın sürüm APK'sıyla. Adlardaki harf çalışma sırasıdır. */
@RunWith(AndroidJUnit4::class)
@FixMethodOrder(MethodSorters.NAME_ASCENDING)
class TunnelTest {
    /** Takılan deneme sonsuza kadar beklemesin; nerede takıldığını da söyler. */
    @get:Rule
    val rules: RuleChain = RuleChain.outerRule(OnFailure()).around(Timeout.seconds(300))

    @Before
    fun freshInstall() {
        // Önceki deneme yarıda kalmış olabilir: interneti kapalı, bildirim perdesi açık bırakmıştır.
        internet(wifi = true, mobile = true)
        val ready = { if (api > 24) network() == "wifi" else network() != "yok" } // Android 7.0 emülatöründe Wi-Fi dakikalar sonra geliyor
        val problem = { "ağ ${network()}, sahte sunucu ${runCatching { fake("/durum") }}, görünen ${seenAs()}\n${Phone.networks()}" }
        eventually("internetin gelmesi", 60, problem) { ready() && runCatching { fake("/sifirla") }.isSuccess && seenAs().startsWith("1") }
        shell("cmd statusbar collapse")
        device.setOrientationNatural()
        shell("pm clear $APP")
        // "Uygulama durduruldu" duyurusu Android 14'te saniyelerce gecikebiliyor; o sırada açılan
        // bağlantının bildirimini de siler.
        if (api >= 34) shell("timeout 30 am wait-for-broadcast-idle")
        eventually("VPN'in kapanması") { !vpnIsUp() }
        allowVpn(true)
        if (api >= 33) shell("pm grant $APP android.permission.POST_NOTIFICATIONS")
        openApp()
    }

    private fun allowVpn(yes: Boolean) = shell("appops set $APP ACTIVATE_VPN ${if (yes) "allow" else "ignore"}")

    private fun connect(seconds: Int = 20) {
        tap("Bağlan")
        see("Bağlı", seconds)
        eventuallyTunnelled(5) // Android trafiği tünele birkaç yüz milisaniye sonra çevirebilir
        eventually("bildirim", 10, { "bildirimin başlığı: ${notificationTitle()}" }) { notificationTitle() == "Bağlı" }
        assertStayedConnected()
    }

    private fun assertStayedConnected() = assertFalse("boşuna koptu:\n${appLog()}", "koptu" in appLog())

    /** Android'in elindeki bildirimimizin başlığı (perdede çizilmesinden bağımsız); yoksa null. */
    private fun notificationTitle(): String? =
        Regex("NotificationRecord\\(0x[0-9a-f]+: pkg=${Regex.escape(APP)} .*?android\\.title=\\w+ \\((.*?)\\)", RegexOption.DOT_MATCHES_ALL)
            .find(shell("dumpsys notification --noredact"))?.groupValues?.get(1)

    /** İlk kullanım: Android'in izin pencereleri dahil, kullanıcının göreceği her adım. */
    @Test
    fun a_firstUse() {
        allowVpn(false)
        if (api >= 33) {
            shell("pm revoke $APP android.permission.POST_NOTIFICATIONS")
            shell("pm clear-permission-flags $APP android.permission.POST_NOTIFICATIONS user-set user-fixed")
            // İzni geri alınan uygulamayı Android bir an sonra kapatır.
            Thread.sleep(1_000)
            shell("am force-stop $APP")
            eventually("uygulamanın kapanması") { pid().isEmpty() }
            openApp()
        }
        see("Bağlı değil")
        screenshot("1-ilk-acilis")
        tap("Bağlan")
        val cancel = find(By.res("android:id/button2"))
        assertNotNull("VPN izni penceresi çıkmadı", cancel)
        screenshot("2-vpn-izni")
        cancel!!.click()
        see("VPN izni gerekiyor")
        screenshot("3-izin-verilmedi")

        tap("Tekrar dene")
        find(By.res("android:id/button1"))!!.click()
        if (api >= 33) {
            val allow = find(By.res("com.android.permissioncontroller:id/permission_allow_button"))
            assertNotNull("bildirim izni penceresi çıkmadı", allow)
            screenshot("4-bildirim-izni")
            allow!!.click()
        }
        see("Bağlı")
        screenshot("5-bagli")
        eventuallyTunnelled(5)
        assertTrue(vpnIsUp())
    }

    @Test
    fun b_trafficGoesThroughTheTunnel() {
        assertNotEquals("bağlanmadan tünelden geçiyor görünüyor", TUNNEL_IP, seenAs())
        assertNull("tünelin DNS'i dışarıdan görülüyor", lookup("yalniz-tunel.test"))
        connect()
        assertEquals("DNS tünelden geçmiyor", "198.51.100.7", lookup("yalniz-tunel.test"))

        val file = get("$SITE/dosya", 30_000)
        assertEquals(6 shl 20, file.size)
        val hash = sha256(file)
        val up = Random(1).nextBytes(3 shl 20)
        assertEquals("yükleme bozuldu", sha256(up), post("$SITE/yukle", up))

        val pool = Executors.newFixedThreadPool(6)
        val begin = System.nanoTime()
        val same = pool.invokeAll(List(12) { Callable { sha256(get("$SITE/dosya", 60_000)) } }, 90, TimeUnit.SECONDS).map { it.get() }
        val seconds = (System.nanoTime() - begin) / 1e9
        pool.shutdown()
        assertEquals("indirme bozuldu", setOf(hash), same.toSet())
        Log.i(TAG, "hız: %.0f Mbit/sn".format(12 * 6 * 8.39 / seconds))

        // Gerçek internet de açılmalı. Açılmazsa suçlu bu bilgisayarın internete çıkışı da
        // olabilir: o anda denemenin kendi sitesine ulaşılıp ulaşılamadığı mesajda görünsün.
        runCatching { get("https://www.google.com/generate_204", 5_000) }
            .onFailure { throw AssertionError("gerçek internet açılmıyor ($it); denemenin sitesi: ${seenAs()}") }
        val memory = Regex("TOTAL(?: PSS:)?\\s+(\\d+)").find(shell("dumpsys meminfo $APP"))!!.groupValues[1].toInt() / 1024
        Log.i(TAG, "bellek: $memory MB")
        assertTrue("bellek çok: $memory MB", memory < 300)
        assertStayedConnected()
    }

    @Test
    fun c_disconnectAndReconnect() {
        connect()
        tap("Bağlantıyı kes")
        see("Bağlı değil")
        eventually("VPN'in kapanması") { !vpnIsUp() && seenAs() != TUNNEL_IP }
        eventually("servisin durması") { "TunnelService" !in shell("dumpsys activity services $APP") }
        eventually("bildirimin kalkması") { notificationTitle() == null }
        connect()
    }

    @Test
    fun d_notificationShowsStatusAndDisconnects() {
        connect()
        device.pressHome()
        device.openNotification()
        // Android 7'de bildirimin yazıları uygulamanın, sonrakilerde sistemin sayılıyor.
        val title = By.text("Bağlı").hasAncestor(By.pkg("com.android.systemui"))
        val action = By.text(Pattern.compile("Bağlantıyı kes|BAĞLANTIYI KES"))
        Phone.need("bildirim (${notificationTitle()})", title, 60) // emülatörün perdesi bazen çok geç çiziliyor
        if (find(action, 3) == null) { // kapalı duran bildirim açılınca düğmesi görünür
            val row = find(By.res("com.android.systemui:id/expandableNotificationRow").hasDescendant(By.text("Bağlı")), 3)
            row?.findObject(By.res("android:id/expand_button"))?.click() ?: find(title)!!.swipe(Direction.DOWN, 1f)
        }
        val button = Phone.need("bildirimin düğmesi", action)
        screenshot("6-bildirim")
        button.click()
        eventually("VPN'in kapanması") { !vpnIsUp() }
        shell("cmd statusbar collapse")
        openApp()
        see("Bağlı değil")
    }

    /** Sunucu bağlantıyı keserse süren indirme bile bozulmamalı. */
    @Test
    fun e_serverDropsTheConnection() {
        connect()
        val download = Executors.newSingleThreadExecutor().submit(Callable { get("$SITE/yavas", 30_000).size })
        Thread.sleep(700)
        fake("/kopar")
        assertEquals(30_000, download.get(40, TimeUnit.SECONDS))
        see("Bağlı")
        eventuallyTunnelled()
    }

    /** Bağlantı açık görünüp ölmüşse (paketler yutuluyor) kendiliğinden başka yola geçmeli. */
    @Test
    fun f_deadConnectionIsReplaced() {
        connect()
        fake("/engelle?ne=h3")
        eventuallyTunnelled(25) // yalnızca gidiş yönü kesildi: cevaplar gelirken de anlaşılmalı
        see("Bağlı")
        assertTrue(appLog(), "Bağlandı: HTTPS" in appLog())
    }

    @Test
    fun g_wifiToMobileAndBack() {
        connect()
        assumeTrue("bu emülatörde Wi-Fi yok", network() == "wifi")
        internet(wifi = false, mobile = true)
        eventually("mobile geçiş", 30) { network() == "mobil" }
        eventuallyTunnelled(30)
        see("Bağlı")
        internet(wifi = true, mobile = true)
        eventually("Wi-Fi'a dönüş", 40) { network() == "wifi" }
        eventuallyTunnelled(30)
        see("Bağlı")
    }

    /** İnternet kopunca tünel açık kalır (dışarı sızıntı olmaz), gelince kendiliğinden bağlanır. */
    @Test
    fun h_internetGoesAndComesBack() {
        connect()
        internet(wifi = false, mobile = false)
        see("Yeniden bağlanıyor…", 30)
        screenshot("7-yeniden-baglaniyor")
        assertTrue("tünel kapandı", vpnIsUp())
        internet(wifi = true, mobile = true)
        see("Bağlı", 60)
        eventuallyTunnelled()
    }

    @Test
    fun i_noInternetAtStart() {
        internet(wifi = false, mobile = false)
        eventually("internetin kapanması", 30) { network() == "yok" }
        tap("Bağlan")
        see("İnternet yok")
        screenshot("8-internet-yok")
        internet(wifi = true, mobile = true)
        eventually("internetin gelmesi", 60) { network() != "yok" }
        tap("Tekrar dene")
        see("Bağlı", 30)
        eventuallyTunnelled()
    }

    /** UDP engelli ağ (şirket, okul): HTTPS görünümlü yol. */
    @Test
    fun j_udpBlocked() {
        fake("/engelle?ne=h3,wg")
        connect(30)
        assertEquals(6 shl 20, get("$SITE/dosya", 30_000).size)
        assertTrue(appLog(), "Bağlandı: HTTPS" in appLog())
    }

    @Test
    fun k_onlyWireGuardLeft() {
        fake("/engelle?ne=h3,h2")
        connect(30)
        assertEquals(6 shl 20, get("$SITE/dosya", 30_000).size)
        assertTrue(appLog(), "Bağlandı: WireGuard" in appLog())
    }

    /** Operatörün DNS'i cevap vermiyor: kayıt şifreli DNS'ten bulunan adresle yapılmalı. */
    @Test
    fun l_dnsBlocked() {
        fake("/engelle?ne=dns")
        connect(40)
        assertTrue(appLog(), "engel aşma yolu" in appLog())
    }

    /** Hiçbir yol açık değilse: nedeni söylenir, denerken de telefonun interneti kesilmez. */
    @Test
    fun m_everythingBlocked() {
        fake("/engelle?ne=h3,h2,wg")
        tap("Bağlan")
        see("Bağlanıyor…")
        see("Biraz uzun sürüyor, başka yollar deneniyor. Yarım dakikayı bulabilir.", 15)
        assertFalse(vpnIsUp())
        assertTrue("denerken internet kesildi: ${seenAs()}", seenAs().startsWith("1"))
        see("Bağlanılamadı", 60)
        screenshot("9-hepsi-engelli")
        assertFalse(vpnIsUp())
        fake("/sifirla")
        tap("Tekrar dene")
        see("Bağlı", 30)
    }

    @Test
    fun n_registrationProblems() {
        fake("/kayit?cevap=429")
        tap("Bağlan")
        see("Biraz bekle", 30)
        fake("/kayit?cevap=0")
        fake("/engelle?ne=api")
        tap("Tekrar dene")
        see("Cloudflare'e ulaşılamadı", 45)
        fake("/sifirla")
        tap("Tekrar dene")
        see("Bağlı", 30)
    }

    /** Cloudflare kimliği silmişse uygulama sessizce yeniden kaydolur. */
    @Test
    fun o_identityForgotten() {
        connect()
        tap("Bağlantıyı kes")
        see("Bağlı değil")
        val before = fake("/unut").getInt("Enrolls")
        shell("am force-stop $APP")
        openApp()
        connect(40)
        assertTrue(fake("/durum").getInt("Enrolls") > before)
    }

    @Test
    fun p_helpPage() {
        connect()
        tap("Sorun mu var?")
        see("Siteler açılmıyor ya da yavaş")
        tap("Başka yoldan bağlan")
        eventually("yol değişimi", 30) { "başka yol istendi" in appLog() }
        eventuallyTunnelled()
        device.pressBack()
        see("Bağlı")
        assertTrue("geri tuşu bağlantıyı kesmemeli", vpnIsUp())
    }

    /** Android uygulamayı arkada öldürürse servis kendiliğinden geri gelir. */
    @Test
    fun q_processKilled() {
        connect()
        device.pressHome()
        val old = pid()
        shell("kill -9 $old")
        eventually("sürecin ölmesi", 10, { "eski $old, şimdi ${pid()}" }) { pid() != old }
        val services = { shell("dumpsys activity services $APP") }
        eventually("servisin geri gelmesi", 60, services) { pid().isNotEmpty() }
        eventuallyTunnelled(40)
        assertTrue("bildirimsiz çalışıyor: ${services()}\n${appLog()}", "isForeground=true" in services())
        openApp()
        see("Bağlı")
    }

    @Test
    fun r_anotherVpnTakesOver() {
        connect()
        shell("appops set ${Phone.context.packageName} ACTIVATE_VPN allow")
        assertNull("deneme uygulaması VPN iznini alamadı", VpnService.prepare(Phone.context))
        see("Bağlantı kesildi")
        eventually("VPN'in kapanması") { !vpnIsUp() }
        shell("appops set ${Phone.context.packageName} ACTIVATE_VPN ignore")
        tap("Tekrar dene")
        see("Bağlı")
    }

    /** Ekran kapalı ve telefon derin uykudayken bağlantı ayakta kalmalı, işlemciyi yormamalı. */
    @Test
    fun s_deepSleep() {
        connect()
        val pid = pid()
        fun cpuTicks() = shell("cat /proc/$pid/stat").substringAfterLast(')').trim().split(' ').let { it[11].toLong() + it[12].toLong() }
        device.sleep()
        shell("dumpsys battery unplug")
        shell("dumpsys deviceidle force-idle")
        val before = cpuTicks()
        Thread.sleep(20_000)
        val used = (cpuTicks() - before) * 10 // ms
        Log.i(TAG, "uykuda 20 sn'de işlemci: $used ms")
        shell("dumpsys deviceidle unforce")
        shell("dumpsys battery reset")
        device.wakeUp()
        shell("wm dismiss-keyguard")
        eventuallyTunnelled(30)
        see("Bağlı")
        assertEquals("süreç yeniden başlamış", pid, pid())
        assertTrue("uykuda çok çalışıyor: $used ms", used < 1_000)
    }

    @Test
    fun t_rotation() {
        connect()
        device.setOrientationLeft()
        see("Bağlı")
        screenshot("11-yatay")
        device.setOrientationNatural()
        see("Bağlı")
        assertEquals(TUNNEL_IP, seenAs())
        assertStayedConnected()
    }

    /** Düğmeye üst üste, rastgele anlarda basmak: çökme ya da takılı kalma olmamalı. */
    @Test
    fun u_impatientUser() {
        val process = pid()
        val random = Random(7)
        repeat(25) {
            val button = find(By.pkg(APP).clickable(true).hasDescendant(By.text(ANY_BUTTON)), 5) ?: find(By.pkg(APP).text(ANY_BUTTON), 5)
                ?: throw AssertionError("düğme yok; ekranda: ${Phone.onScreen()}")
            runCatching { button.click() } // tam o anda ekran değişmiş olabilir
            Thread.sleep(random.nextLong(20, 900))
        }
        eventually("ekranın oturması", 20) { find(By.pkg(APP).text("Bağlı"), 1) != null || find(By.pkg(APP).text("Bağlı değil"), 1) != null }
        if (find(By.pkg(APP).text("Bağlı değil"), 1) != null) tap("Bağlan")
        see("Bağlı", 30)
        eventuallyTunnelled()
        assertEquals("süreç yeniden başlamış (çökme)", process, pid())
    }

    /** Yardım sayfası: günlük dolu, her düğme bir şey açıyor, geri dönülüyor. */
    @Test
    fun v_helpPageButtons() {
        connect()
        tap("Sorun mu var?")
        Phone.need("dolu günlük", By.pkg(APP).textContains("Bağlandı: "))
        screenshot("10-yardim")
        for (button in listOf("Uygulama ayarları", "Paylaş")) {
            tap(button)
            eventually("\"$button\" düğmesinin başka bir pencere açması") { device.currentPackageName?.equals(APP) == false }
            device.pressBack()
            see(button)
            Thread.sleep(1_500) // kapanan pencerenin canlandırması bitmeden dokunulursa dokunuş ona gider
        }
        val licenses = By.pkg(APP).text("Açık kaynak lisansları")
        for (i in 1..20) { // günlük uzunsa bağlantı ekranın altında kalır
            if (find(licenses, 1) != null) break
            device.swipe(device.displayWidth / 2, device.displayHeight * 3 / 4, device.displayWidth / 2, device.displayHeight / 4, 15)
        }
        tap("Açık kaynak lisansları")
        Phone.need("lisans metni", By.pkg(APP).textContains("açık kaynak projelerle"))
        device.pressBack()
        tap("Kopyala")
        device.pressBack()
        see("Bağlı")
        assertStayedConnected()
    }

    private companion object {
        val ANY_BUTTON: Pattern = Pattern.compile("Bağlan|Vazgeç|Bağlantıyı kes|Tekrar dene")
    }
}
