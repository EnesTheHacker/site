package io.github.enesthehacker.tunel.vpn

import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.ServiceConnection
import android.os.IBinder
import android.os.SystemClock
import de.blinkt.openvpn.VpnProfile
import de.blinkt.openvpn.core.ConfigParser
import de.blinkt.openvpn.core.ConnectionStatus
import de.blinkt.openvpn.core.IOpenVPNServiceInternal
import de.blinkt.openvpn.core.OpenVPNService
import de.blinkt.openvpn.core.ProfileManager
import de.blinkt.openvpn.core.VPNLaunchHelper
import de.blinkt.openvpn.core.VpnStatus
import io.github.enesthehacker.tunel.data.Server
import io.github.enesthehacker.tunel.data.ServerList
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import java.io.StringReader

/** Uygulamanın gördüğü bağlantı durumu. */
data class VpnState(
    val phase: Phase = Phase.Off,
    /** Motorun kısa durum kodu (CONNECTED, WAIT, AUTH, ...). */
    val detail: String = "",
    val server: Server? = null,
    val connectedSince: Long = 0L,
    val bytesIn: Long = 0L,
    val bytesOut: Long = 0L,
    /** Uygulama yeniden açıldığında bağlı sunucunun adı (profil adından). */
    val connectedHost: String? = null,
) {
    enum class Phase { Off, Connecting, Connected, Failed }
}

/**
 * ics-openvpn (OpenVPN for Android) motorunu yönetir: VPN Gate profilini motora
 * uygun hâle getirir, bağlantıyı başlatır ve keser, durumu [state] üzerinden yayınlar.
 * Motor ayrı bir süreçte (:openvpn) çalışır; durumu ICSOpenVPNApplication'ın
 * kurduğu köprü bu sürece taşır.
 */
object VpnController : VpnStatus.StateListener, VpnStatus.ByteCountListener {
    private const val PROFILE_PREFIX = "Tünel · "

    private val _state = MutableStateFlow(VpnState())
    val state: StateFlow<VpnState> = _state.asStateFlow()

    private var app: Context? = null
    private var pendingServer: Server? = null
    private var userStopped = false
    private var connectStartedAt = 0L

    fun init(context: Context) {
        if (app != null) return
        app = context.applicationContext
        VpnStatus.addStateListener(this)
        VpnStatus.addByteCountListener(this)
    }

    /**
     * VPN Gate profilinden motorun profilini yapar ve kaydeder. VpnService izni
     * daha önce alınmış olmalı (bkz. MainActivity).
     */
    fun connect(context: Context, list: ServerList, server: Server) {
        val ctx = context.applicationContext
        val profile = buildProfile(list, server)
        val pm = ProfileManager.getInstance(ctx)
        // Eski Tünel profillerini temizle, sadece bağlanılan kalsın.
        pm.profiles.filter { it.mName?.startsWith(PROFILE_PREFIX) == true }.forEach { pm.removeProfile(ctx, it) }
        pm.addProfile(profile)
        ProfileManager.saveProfile(ctx, profile)
        pm.saveProfileList(ctx)

        userStopped = false
        connectStartedAt = SystemClock.elapsedRealtime()
        pendingServer = server
        _state.value = VpnState(VpnState.Phase.Connecting, "START", server)
        VPNLaunchHelper.startOpenVpn(profile, ctx, "Tünel", true)
    }

    fun buildProfile(list: ServerList, server: Server): VpnProfile {
        val parser = ConfigParser()
        parser.parseConfig(StringReader(list.profileText(server)))
        val p = parser.convertProfile()
        p.mName = PROFILE_PREFIX + server.host
        // VPN Gate sunucuları (SoftEther) şifreleme pazarlığı yapmaz, AES-128-CBC ister.
        // OpenVPN 2.6 bunu ancak listede görürse kabul eder.
        if (p.mDataCiphers.isNullOrEmpty() && !p.mCipher.isNullOrEmpty() &&
            p.mCipher !in setOf("AES-256-GCM", "AES-128-GCM", "CHACHA20-POLY1305")
        ) {
            p.mDataCiphers = "AES-256-GCM:AES-128-GCM:CHACHA20-POLY1305:" + p.mCipher
        }
        // Gönüllü sunucuların DNS'i bazen bozuk ya da yavaş; herkese açık DNS kullan
        // (tünelin içinden gider).
        p.mOverrideDNS = true
        p.mDNS1 = "1.1.1.1"
        p.mDNS2 = "8.8.8.8"
        // Bütün trafik tünelden; IPv6 kullanılmıyorsa sızmasın diye engellenir.
        p.mUseDefaultRoute = true
        p.mBlockUnusedAddressFamilies = true
        return p
    }

    fun disconnect(context: Context) {
        userStopped = true
        val ctx = context.applicationContext
        val intent = Intent(ctx, OpenVPNService::class.java).setAction(OpenVPNService.START_SERVICE)
        ctx.bindService(intent, object : ServiceConnection {
            override fun onServiceConnected(name: ComponentName?, binder: IBinder?) {
                runCatching { IOpenVPNServiceInternal.Stub.asInterface(binder).stopVPN(false) }
                runCatching { ctx.unbindService(this) }
            }

            override fun onServiceDisconnected(name: ComponentName?) {}
        }, Context.BIND_AUTO_CREATE)
        _state.update { it.copy(phase = VpnState.Phase.Off, detail = "NOPROCESS", connectedSince = 0L) }
    }

    override fun updateState(state: String?, logmessage: String?, localizedResId: Int, level: ConnectionStatus?, intent: Intent?) {
        val code = state.orEmpty()
        _state.update { cur ->
            val server = cur.server ?: pendingServer
            when (level) {
                ConnectionStatus.LEVEL_CONNECTED -> cur.copy(
                    phase = VpnState.Phase.Connected, detail = code, server = server,
                    connectedSince = if (cur.phase == VpnState.Phase.Connected) cur.connectedSince else SystemClock.elapsedRealtime(),
                )
                ConnectionStatus.LEVEL_START,
                ConnectionStatus.LEVEL_CONNECTING_NO_SERVER_REPLY_YET,
                ConnectionStatus.LEVEL_CONNECTING_SERVER_REPLIED,
                ConnectionStatus.LEVEL_WAITING_FOR_USER_INPUT,
                ConnectionStatus.LEVEL_NONETWORK,
                ConnectionStatus.LEVEL_VPNPAUSED ->
                    if (userStopped) cur else cur.copy(phase = VpnState.Phase.Connecting, detail = code, server = server)
                ConnectionStatus.LEVEL_AUTH_FAILED -> cur.copy(phase = VpnState.Phase.Failed, detail = code, connectedSince = 0L)
                ConnectionStatus.LEVEL_NOTCONNECTED -> when {
                    // Yeni bağlantı başlarken önceki bağlantının kapanış haberi gelebilir; yok say.
                    !userStopped && SystemClock.elapsedRealtime() - connectStartedAt < 2000 -> cur
                    // Kullanıcı kesmeden, daha bağlanamadan düştüyse "başarısız" say.
                    !userStopped && cur.phase == VpnState.Phase.Connecting ->
                        cur.copy(phase = VpnState.Phase.Failed, detail = code, connectedSince = 0L)
                    else -> cur.copy(phase = VpnState.Phase.Off, detail = code, connectedSince = 0L)
                }
                else -> cur
            }
        }
    }

    override fun setConnectedVPN(uuid: String?) {
        val ctx = app ?: return
        val name = uuid?.let { runCatching { ProfileManager.get(ctx, it, 0, 0)?.mName }.getOrNull() } ?: return
        if (name.startsWith(PROFILE_PREFIX)) _state.update { it.copy(connectedHost = name.removePrefix(PROFILE_PREFIX)) }
    }

    override fun updateByteCount(inBytes: Long, outBytes: Long, diffIn: Long, diffOut: Long) {
        _state.update { it.copy(bytesIn = inBytes, bytesOut = outBytes) }
    }

    /** Motorun durum kodunu kullanıcıya gösterilecek Türkçe metne çevirir. */
    fun describe(code: String): String = when (code) {
        "START", "" -> "Başlatılıyor…"
        "RESOLVE" -> "Sunucu adresi çözülüyor…"
        "TCP_CONNECT", "CONNECTING", "WAIT" -> "Sunucuya bağlanılıyor…"
        "AUTH", "AUTH_PENDING" -> "Kimlik doğrulanıyor…"
        "GET_CONFIG" -> "Ayarlar alınıyor…"
        "ASSIGN_IP" -> "IP adresi alınıyor…"
        "ADD_ROUTES" -> "Yönlendirmeler ekleniyor…"
        "CONNECTED" -> "Bağlandı"
        "RECONNECTING" -> "Yeniden bağlanılıyor…"
        "EXITING" -> "Kapatılıyor…"
        "NONETWORK" -> "İnternet bağlantısı bekleniyor…"
        "SCREENOFF", "USERPAUSE" -> "Duraklatıldı"
        "AUTH_FAILED" -> "Sunucu bağlantıyı reddetti"
        "USER_VPN_PERMISSION_CANCELLED" -> "VPN izni verilmedi"
        "NOPROCESS" -> "Bağlı değil"
        else -> code.lowercase().replace('_', ' ').replaceFirstChar { it.uppercase() }
    }
}
