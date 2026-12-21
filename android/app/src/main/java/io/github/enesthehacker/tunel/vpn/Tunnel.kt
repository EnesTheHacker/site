package io.github.enesthehacker.tunel.vpn

import android.content.Context
import android.content.Intent
import androidx.core.content.ContextCompat
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow

/** Ekranın ve bildirimin gösterdiği durum. */
sealed interface TunnelState {
    data object Off : TunnelState
    data object Connecting : TunnelState

    /** [since]: bağlanılan an (SystemClock.elapsedRealtime). */
    data class On(val since: Long) : TunnelState

    /** Bağlantı koptu, yenisi kuruluyor. Tünel açık kalır; bu sırada trafik dışarı sızmaz. */
    data class Reconnecting(val since: Long) : TunnelState
    data class Failed(val why: Why) : TunnelState
}

/** Neden bağlı değiliz? Ekrandaki cümleler ui/Texts.kt'de. */
enum class Why { NoInternet, RateLimited, NoCloudflare, Blocked, NoPermission, TakenOver, Android }

/** Tüneli açıp kapatan ve durumunu yayınlayan tek yer. Asıl iş [TunnelService]'te. */
object Tunnel {
    private val _state = MutableStateFlow<TunnelState>(TunnelState.Off)
    val state: StateFlow<TunnelState> = _state.asStateFlow()

    internal fun publish(state: TunnelState) {
        _state.value = state
    }

    /** Servis başlamadan olmayacağı anlaşıldı. */
    fun fail(why: Why) = publish(TunnelState.Failed(why))

    /** VPN izni önceden alınmış olmalı (MainActivity). */
    fun connect(context: Context) {
        publish(TunnelState.Connecting)
        try {
            ContextCompat.startForegroundService(context, intent(context, TunnelService.CONNECT))
        } catch (e: RuntimeException) {
            VpnLog.note("Servis başlatılamadı: $e")
            fail(Why.Android)
        }
    }

    fun disconnect(context: Context) {
        context.startService(intent(context, TunnelService.DISCONNECT))
    }

    /** Bağlıyken başka bir yoldan yeniden bağlanır. */
    fun switchPath(context: Context) {
        context.startService(intent(context, TunnelService.SWITCH_PATH))
    }

    internal fun intent(context: Context, action: String) = Intent(context, TunnelService::class.java).setAction(action)
}
