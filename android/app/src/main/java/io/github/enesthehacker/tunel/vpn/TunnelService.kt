package io.github.enesthehacker.tunel.vpn

import android.app.Notification
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.ServiceConnection
import android.content.pm.ServiceInfo
import android.net.VpnService
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.os.SystemClock
import androidx.core.app.NotificationChannelCompat
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.app.ServiceCompat
import io.github.enesthehacker.tunel.CrashLog
import io.github.enesthehacker.tunel.R
import io.github.enesthehacker.tunel.activities.MainActivity
import io.github.enesthehacker.tunel.core.Core
import io.github.enesthehacker.tunel.core.Engine
import io.github.enesthehacker.tunel.core.Listener
import java.io.File
import java.util.concurrent.Executors

/** Bağlantı motoru. Testlerde sahtesi konur. */
interface TunnelEngine {
    fun start(patient: Boolean)
    fun stop()
    fun setNetwork(online: Boolean, name: String)
    fun switchPath()
}

/** Go motoru (android/core). İlk kullanımda yerel kütüphane yüklenir. */
private class GoEngine(context: Context, listener: Listener) : TunnelEngine {
    private val engine = Engine(context.filesDir.path, listener)

    init {
        runCatching { Core.saveCrashes(File(context.filesDir, CrashLog.ENGINE_FILE).path) }
    }

    override fun start(patient: Boolean) = engine.start(patient)
    override fun stop() = engine.stop()
    override fun setNetwork(online: Boolean, name: String) = engine.setNetwork(online, name)
    override fun switchPath() = engine.switchPath()
}

/**
 * VPN tünelini taşıyan servis. Uygulama ekranı kapansa da çalışır.
 *
 * Kararlar ana iş parçacığında verilir ([session]); beklemesi olan işler (motoru açmak,
 * durdurmak) sırayla [worker]'da yapılır.
 */
class TunnelService : VpnService() {
    companion object {
        const val CONNECT = "io.github.enesthehacker.tunel.CONNECT"
        const val DISCONNECT = "io.github.enesthehacker.tunel.DISCONNECT"
        const val SWITCH_PATH = "io.github.enesthehacker.tunel.SWITCH_PATH"
        private const val CHANNEL = "baglanti"
        private const val NOTIFICATION = 1

        internal var engines: (Context, Listener) -> TunnelEngine = ::GoEngine
    }

    private val main = Handler(Looper.getMainLooper())
    private val worker = Executors.newSingleThreadExecutor()
    private var session: Session? = null // bağlı kalınmak isteniyorsa dolu
    private var lastStartId = 0

    /**
     * Servis kendine de bağlanır; yoksa Android arkada öldürdüğü uygulamanın VPN'ini geri
     * açmıyor. Süreç ölünce sistem VPN bağını çözmek için servise seslenir, cevap alamayınca
     * servisi yeniden başlatmadan unutur (ActiveServices.removeConnectionLocked). Aynı
     * Intent ile bağlı biri daha varsa seslenmez, START_STICKY de işini yapar.
     */
    private val selfBinding = object : ServiceConnection {
        override fun onServiceConnected(name: ComponentName?, service: IBinder?) {}
        override fun onServiceDisconnected(name: ComponentName?) {}
    }

    override fun onCreate() {
        super.onCreate()
        val self = Intent(SERVICE_INTERFACE).setClass(this, TunnelService::class.java)
        runCatching { bindService(self, selfBinding, 0) }.onFailure { VpnLog.note("Servis kendine bağlanamadı: $it") }
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        lastStartId = startId
        when (intent?.action) {
            DISCONNECT -> finish(TunnelState.Off)
            SWITCH_PATH -> session?.switchPath() ?: finish(Tunnel.state.value)
            CONNECT -> start(patient = false)
            // Boş: Android uygulamayı arkada kapatmış, şimdi geri açıyor.
            // Başka: ayarlardaki "her zaman açık VPN" başlatıyor.
            else -> start(patient = true)
        }
        return if (session != null) START_STICKY else START_NOT_STICKY
    }

    private fun start(patient: Boolean) {
        val running = session
        publish(running?.state ?: TunnelState.Connecting)
        foreground()
        if (running != null) return
        // İzin hiç verilmemiş ya da başka bir VPN uygulamasına geçmişse tünel açılamaz.
        if (runCatching { prepare(this) }.getOrNull() != null) {
            finish(TunnelState.Failed(Why.NoPermission))
            return
        }
        session = Session(patient).also { worker.execute(it::open) }
    }

    /** Bağlantıyı keser ve servisi kapatır; ekranda [state] kalır. */
    private fun finish(state: TunnelState) {
        Tunnel.publish(state)
        val closing = session
        session = null
        if (closing == null) {
            leave()
            return
        }
        worker.execute {
            closing.close()
            main.post { if (session == null) leave() }
        }
    }

    private fun leave() {
        ServiceCompat.stopForeground(this, ServiceCompat.STOP_FOREGROUND_REMOVE)
        stopSelf(lastStartId) // bu arada yeniden Bağlan'a basıldıysa durmaz
    }

    /** Başka bir VPN uygulaması tüneli devraldı ya da izin ayarlardan kaldırıldı. */
    override fun onRevoke() {
        main.post { if (session != null) finish(TunnelState.Failed(Why.TakenOver)) }
    }

    override fun onDestroy() {
        session?.let {
            session = null
            worker.execute(it::close)
            Tunnel.publish(TunnelState.Off)
        }
        worker.shutdown() // sıradaki işler yine biter
        runCatching { unbindService(selfBinding) }
        super.onDestroy()
    }

    /** Bağlan ile Kes arasındaki dönem. */
    private inner class Session(private val patient: Boolean) : Listener {
        var state: TunnelState = TunnelState.Connecting
            private set
        private var since = 0L

        // Yalnızca worker'da kullanılır.
        private var engine: TunnelEngine? = null
        private var watcher: NetworkWatcher? = null

        fun open() {
            try {
                val e = engines(applicationContext, this)
                engine = e
                watcher = NetworkWatcher(this@TunnelService, e::setNetwork).also { it.start() }
                e.start(patient)
            } catch (t: Throwable) {
                VpnLog.note("Motor açılamadı: $t")
                main.post { if (session === this) finish(TunnelState.Failed(Why.Android)) }
            }
        }

        fun close() {
            watcher?.stop()
            engine?.stop()
        }

        fun switchPath() = worker.execute { engine?.switchPath() }

        override fun onLog(line: String) = VpnLog.note(line)

        override fun onState(state: Int, reason: String) {
            main.post { if (session === this) changed(state, reason) }
        }

        private fun changed(code: Int, reason: String) {
            state = when (code) {
                Core.StateConnecting -> TunnelState.Connecting
                Core.StateConnected -> {
                    if (since == 0L) since = SystemClock.elapsedRealtime()
                    TunnelState.On(since)
                }
                Core.StateReconnecting -> TunnelState.Reconnecting(since)
                Core.StateFailed -> return finish(TunnelState.Failed(why(reason)))
                else -> return
            }
            publish(state)
        }

        override fun openTun(address: String, mtu: Int): Int {
            val tun = Builder()
                .setSession(getString(R.string.app_name))
                .setConfigureIntent(openApp())
                .addAddress(address, 32)
                .setMtu(mtu)
                .addDnsServer("1.1.1.1")
                .addDnsServer("1.0.0.1")
                // Motorun Cloudflare'e giden kendi trafiği tünele girmemeli.
                .addDisallowedApplication(packageName)
            // IPv6 adresi verilmedi: Android, bağlıyken IPv6'yı kapatır; oradan sızıntı olmaz.
            for ((net, bits) in publicRoutes) tun.addRoute(net, bits)
            if (Build.VERSION.SDK_INT >= 29) tun.setMetered(false) // Wi-Fi'da "kotalı ağ" sanılmasın
            return tun.establish()?.detachFd() ?: -1
        }
    }

    private fun why(reason: String) = when (reason) {
        Core.ReasonNoNetwork -> Why.NoInternet
        Core.ReasonRateLimited -> Why.RateLimited
        Core.ReasonNoRegister -> Why.NoCloudflare
        Core.ReasonBlocked -> Why.Blocked
        else -> Why.Android
    }

    private fun publish(state: TunnelState) {
        Tunnel.publish(state)
        if (session != null) getSystemService(NotificationManager::class.java).notify(NOTIFICATION, notification(state))
    }

    private fun foreground() {
        NotificationManagerCompat.from(this).createNotificationChannel(
            NotificationChannelCompat.Builder(CHANNEL, NotificationManagerCompat.IMPORTANCE_LOW)
                .setName("Bağlantı durumu")
                .setShowBadge(false)
                .build(),
        )
        val type = if (Build.VERSION.SDK_INT >= 34) ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE else 0
        try {
            ServiceCompat.startForeground(this, NOTIFICATION, notification(Tunnel.state.value), type)
        } catch (e: RuntimeException) {
            // Android bazen arkadan başlatılan servise izin vermez; tünel yine de denenir.
            VpnLog.note("Bildirim açılamadı: $e")
        }
    }

    private fun notification(state: TunnelState): Notification {
        val disconnect = PendingIntent.getService(this, 0, Tunnel.intent(this, DISCONNECT), PendingIntent.FLAG_IMMUTABLE)
        val b = NotificationCompat.Builder(this, CHANNEL)
            .setSmallIcon(R.drawable.ic_stat_tunel)
            .setColor(getColor(R.color.tunel_mint))
            .setContentTitle(
                when (state) {
                    is TunnelState.On -> "Bağlı"
                    is TunnelState.Reconnecting -> "Yeniden bağlanıyor…"
                    else -> "Bağlanıyor…"
                },
            )
            .setContentIntent(openApp())
            .addAction(0, "Bağlantıyı kes", disconnect)
            .setOngoing(true)
            .setSilent(true)
            .setShowWhen(false)
            .setCategory(NotificationCompat.CATEGORY_SERVICE)
            .setForegroundServiceBehavior(NotificationCompat.FOREGROUND_SERVICE_IMMEDIATE)
        if (state is TunnelState.On) {
            b.setWhen(System.currentTimeMillis() - (SystemClock.elapsedRealtime() - state.since))
                .setShowWhen(true)
                .setUsesChronometer(true)
        }
        return b.build()
    }

    private fun openApp(): PendingIntent = PendingIntent.getActivity(
        this, 0, Intent(this, MainActivity::class.java), PendingIntent.FLAG_IMMUTABLE,
    )
}
