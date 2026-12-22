package io.github.enesthehacker.tunel.vpn

import android.app.Application
import android.app.Notification
import android.app.NotificationManager
import android.app.Service
import android.content.Intent
import android.net.ConnectivityManager
import android.net.VpnService
import android.os.Looper
import androidx.test.core.app.ApplicationProvider
import androidx.test.ext.junit.runners.AndroidJUnit4
import io.github.enesthehacker.tunel.core.Core
import io.github.enesthehacker.tunel.core.Listener
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.Robolectric
import org.robolectric.Shadows.shadowOf
import org.robolectric.android.controller.ServiceController
import org.robolectric.annotation.Config
import org.robolectric.shadows.ShadowNetwork
import org.robolectric.shadows.ShadowVpnService
import java.util.concurrent.CopyOnWriteArrayList
import java.util.concurrent.CountDownLatch

/** Servisin kararları: gerçek motor yerine, olayları testin gönderdiği bir sahtesi çalışır. */
@RunWith(AndroidJUnit4::class)
@Config(sdk = [24, 30, 33, 36]) // interneti izlemenin üç ayrı yolu da çalışsın (NetworkWatcher)
class TunnelServiceTest {
    private class FakeEngine(val listener: Listener) : TunnelEngine {
        val calls = CopyOnWriteArrayList<String>()
        var holdStop: CountDownLatch? = null

        override fun start(patient: Boolean) { calls += "start $patient" }
        override fun stop() {
            holdStop?.await()
            calls += "stop"
        }
        override fun setNetwork(online: Boolean, name: String) { calls += "network $online" }
        override fun switchPath() { calls += "switch" }
    }

    private val app: Application = ApplicationProvider.getApplicationContext()
    private val engines = CopyOnWriteArrayList<FakeEngine>()
    private val realEngines = TunnelService.engines
    private lateinit var controller: ServiceController<TunnelService>
    private val service get() = controller.get()
    private var startId = 0

    @Before
    fun setUp() {
        TunnelService.engines = { _, listener -> FakeEngine(listener).also { engines += it } }
        ShadowVpnService.setPrepareResult(null)
        Tunnel.publish(TunnelState.Off)
        controller = Robolectric.buildService(TunnelService::class.java).create()
    }

    @After
    fun tearDown() {
        TunnelService.engines = realEngines
        engines.forEach { it.holdStop?.countDown() }
    }

    private fun send(action: String?): Int =
        service.onStartCommand(action?.let { Tunnel.intent(app, it) }, 0, ++startId)

    private fun eventually(what: String, condition: () -> Boolean) {
        val end = System.nanoTime() + 10_000_000_000
        while (true) {
            shadowOf(Looper.getMainLooper()).idle()
            if (condition()) return
            check(System.nanoTime() < end) { "$what olmadı; durum ${Tunnel.state.value}, motorlar ${engines.map { it.calls }}" }
            Thread.sleep(2)
        }
    }

    private fun event(engine: FakeEngine, state: Int, reason: String = "") {
        engine.listener.onState(state, reason)
        shadowOf(Looper.getMainLooper()).idle()
    }

    private fun connect(): FakeEngine {
        val before = engines.size
        send(TunnelService.CONNECT)
        eventually("motor başlaması") { engines.size > before && engines.last().calls.any { it.startsWith("start") } }
        return engines.last()
    }

    private val stopped get() = shadowOf(service as Service).isStoppedBySelf
    private val notification get() = shadowOf(app.getSystemService(NotificationManager::class.java)).allNotifications.singleOrNull()
    private val title get() = notification?.extras?.getCharSequence(Notification.EXTRA_TITLE)?.toString()

    @Test
    fun connectsAndDisconnects() {
        assertEquals(Service.START_STICKY, send(TunnelService.CONNECT))
        assertEquals(TunnelState.Connecting, Tunnel.state.value)
        assertEquals("Bağlanıyor…", title)
        eventually("motor başlaması") { engines.singleOrNull()?.calls?.contains("start false") == true }
        val engine = engines.single()
        assertTrue("ağ, başlamadan önce bildirilmeli: ${engine.calls}", engine.calls.first().startsWith("network"))

        event(engine, Core.StateConnected)
        assertTrue(Tunnel.state.value is TunnelState.On)
        assertEquals("Bağlı", title)
        assertTrue(notification!!.extras.getBoolean(Notification.EXTRA_SHOW_CHRONOMETER))
        assertEquals("Bağlantıyı kes", notification!!.actions.single().title.toString())
        assertFalse(stopped)

        assertEquals(Service.START_NOT_STICKY, send(TunnelService.DISCONNECT))
        assertEquals(TunnelState.Off, Tunnel.state.value)
        eventually("servisin durması") { stopped }
        assertEquals("stop", engine.calls.last())
        assertTrue(shadowOf(service as Service).isForegroundStopped)
    }

    @Test
    fun reconnectingKeepsTheTimer() {
        val engine = connect()
        event(engine, Core.StateConnected)
        val since = (Tunnel.state.value as TunnelState.On).since
        shadowOf(Looper.getMainLooper()).idleFor(java.time.Duration.ofSeconds(30))
        event(engine, Core.StateReconnecting)
        assertEquals(TunnelState.Reconnecting(since), Tunnel.state.value)
        assertEquals("Yeniden bağlanıyor…", title)
        assertFalse(stopped)
        event(engine, Core.StateConnected)
        assertEquals(TunnelState.On(since), Tunnel.state.value)
    }

    @Test
    fun failureStopsTheServiceAndTellsWhy() {
        val reasons = mapOf(
            Core.ReasonNoNetwork to Why.NoInternet,
            Core.ReasonRateLimited to Why.RateLimited,
            Core.ReasonNoRegister to Why.NoCloudflare,
            Core.ReasonBlocked to Why.Blocked,
            Core.ReasonNoTun to Why.Android,
            "bilinmeyen" to Why.Android,
        )
        for ((reason, why) in reasons) {
            controller = Robolectric.buildService(TunnelService::class.java).create()
            val engine = connect()
            event(engine, Core.StateFailed, reason)
            assertEquals(TunnelState.Failed(why), Tunnel.state.value)
            eventually("servisin durması") { stopped }
            assertEquals("stop", engine.calls.last())
        }
    }

    /** Kes'e basıldıktan sonra eski motordan gelen haberler ekranı değiştirmemeli. */
    @Test
    fun ignoresEventsOfAnEndedSession() {
        val engine = connect()
        send(TunnelService.DISCONNECT)
        event(engine, Core.StateConnected)
        event(engine, Core.StateFailed, Core.ReasonBlocked)
        assertEquals(TunnelState.Off, Tunnel.state.value)
    }

    /** Kes'in ardından hemen Bağlan: eskisi tam kapanmadan yenisi başlamaz, servis ölmez. */
    @Test
    fun reconnectRightAfterDisconnect() {
        val first = connect()
        event(first, Core.StateConnected)
        val hold = CountDownLatch(1).also { first.holdStop = it }
        send(TunnelService.DISCONNECT)
        send(TunnelService.CONNECT)
        assertEquals(TunnelState.Connecting, Tunnel.state.value)
        assertEquals("Bağlanıyor…", title)
        Thread.sleep(50)
        assertEquals("eski motor kapanmadan yenisi açıldı", 1, engines.size)
        hold.countDown()
        eventually("yeni motorun başlaması") { engines.size == 2 && "start false" in engines[1].calls }
        assertFalse(stopped)
        event(first, Core.StateFailed, Core.ReasonBlocked) // eskiden kalan haber
        event(engines[1], Core.StateConnected)
        assertTrue(Tunnel.state.value is TunnelState.On)
    }

    @Test
    fun secondConnectWhileConnectedChangesNothing() {
        val engine = connect()
        event(engine, Core.StateConnected)
        val on = Tunnel.state.value
        Tunnel.publish(TunnelState.Connecting) // Tunnel.connect'in yaptığı
        send(TunnelService.CONNECT)
        assertEquals(on, Tunnel.state.value)
        assertEquals(1, engines.size)
    }

    /** Android uygulamayı arkada öldürüp geri açarsa ya da "her zaman açık VPN" başlatırsa vazgeçmeden dener. */
    @Test
    fun startedByAndroidIsPatient() {
        send(null)
        eventually("motor başlaması") { engines.singleOrNull()?.calls?.contains("start true") == true }
        assertEquals(TunnelState.Connecting, Tunnel.state.value)
        send(TunnelService.DISCONNECT)
        eventually("servisin durması") { stopped }

        controller = Robolectric.buildService(TunnelService::class.java).create()
        send(VpnService.SERVICE_INTERFACE)
        eventually("motor başlaması") { engines.size == 2 && "start true" in engines[1].calls }
    }

    @Test
    fun withoutPermissionItStopsAtOnce() {
        ShadowVpnService.setPrepareResult(Intent("izin"))
        assertEquals(Service.START_NOT_STICKY, send(TunnelService.CONNECT))
        assertEquals(TunnelState.Failed(Why.NoPermission), Tunnel.state.value)
        assertTrue(stopped)
        assertEquals(0, engines.size)
    }

    @Test
    fun missingNativeLibraryIsAnErrorNotACrash() {
        TunnelService.engines = { _, _ -> throw UnsatisfiedLinkError("libgojni.so") }
        send(TunnelService.CONNECT)
        eventually("hata") { Tunnel.state.value == TunnelState.Failed(Why.Android) && stopped }
        assertTrue("UnsatisfiedLinkError" in VpnLog.text(app))
    }

    @Test
    fun anotherVpnTakesOver() {
        val engine = connect()
        event(engine, Core.StateConnected)
        service.onRevoke()
        eventually("servisin durması") { stopped }
        assertEquals(TunnelState.Failed(Why.TakenOver), Tunnel.state.value)
        assertEquals("stop", engine.calls.last())
    }

    @Test
    fun switchPathOnlyWhileRunning() {
        val engine = connect()
        send(TunnelService.SWITCH_PATH)
        eventually("yol değişimi") { "switch" in engine.calls }
        send(TunnelService.DISCONNECT)
        eventually("servisin durması") { stopped }

        controller = Robolectric.buildService(TunnelService::class.java).create()
        send(TunnelService.SWITCH_PATH)
        assertTrue(stopped)
        assertEquals(TunnelState.Off, Tunnel.state.value)
        assertEquals(1, engines.size)
    }

    @Test
    fun systemDestroysTheService() {
        val engine = connect()
        event(engine, Core.StateConnected)
        controller.destroy()
        assertEquals(TunnelState.Off, Tunnel.state.value)
        eventually("motorun durması") { engine.calls.last() == "stop" }
    }

    /** Öldürülünce geri gelebilmesi buna bağlı (TunnelService.selfBinding); emülatörde de denenir. */
    @Test
    fun staysBoundToItselfTheWayAndroidBinds() {
        // Sistem de tam bu Intent ile bağlanır (Vpn.establish); farklı olursa işe yaramaz.
        val intent = Intent(VpnService.SERVICE_INTERFACE).setClassName(app.packageName, TunnelService::class.java.name)
        val started = generateSequence { shadowOf(app).nextStartedService }.toList()
        assertTrue("$started", started.any(intent::filterEquals))
        assertEquals(1, shadowOf(app).boundServiceConnections.size)
        controller.destroy()
        assertEquals(0, shadowOf(app).boundServiceConnections.size)
    }

    /** Android'i değiştiren bir telefon bağlanmayı reddederse VPN yine çalışır. */
    @Test
    fun worksWhenItCannotBindToItself() {
        shadowOf(app).setThrowInBindService(SecurityException("yasak"))
        controller = Robolectric.buildService(TunnelService::class.java).create()
        val engine = connect()
        event(engine, Core.StateConnected)
        assertTrue(Tunnel.state.value is TunnelState.On)
        assertTrue("yasak" in VpnLog.text(app))
        controller.destroy()
    }

    @Test
    fun reportsNetworkChangesToTheEngine() {
        val engine = connect()
        val callback = shadowOf(app.getSystemService(ConnectivityManager::class.java)).networkCallbacks.single()
        val wifi = ShadowNetwork.newInstance(501)
        val mobile = ShadowNetwork.newInstance(502)
        engine.calls.clear()
        callback.onAvailable(wifi)
        callback.onAvailable(wifi) // aynı ağ: değişiklik değil
        callback.onAvailable(mobile)
        callback.onLost(wifi) // eski ağın kapanması: değişiklik değil
        callback.onLost(mobile)
        assertEquals(listOf("network true", "network true", "network false"), engine.calls.toList())

        send(TunnelService.DISCONNECT)
        eventually("servisin durması") { stopped }
        assertTrue(shadowOf(app.getSystemService(ConnectivityManager::class.java)).networkCallbacks.isEmpty())
    }
}
