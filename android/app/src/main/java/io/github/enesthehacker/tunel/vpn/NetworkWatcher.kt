package io.github.enesthehacker.tunel.vpn

import android.content.Context
import android.net.ConnectivityManager
import android.net.Network
import android.net.NetworkCapabilities
import android.net.NetworkRequest
import android.os.Build
import android.os.Handler
import android.os.Looper

/** Telefonun internetini izler: Wi-Fi'dan mobile geçince ya da kopunca [report] çağrılır. */
class NetworkWatcher(
    context: Context,
    private val report: (online: Boolean, name: String) -> Unit,
) : ConnectivityManager.NetworkCallback() {
    private val cm = context.getSystemService(ConnectivityManager::class.java)
    private var current: Network? = null

    /**
     * Önce o anki durumu bildirir, sonra değişiklikleri.
     *
     * "Varsayılan internet"i izlemek Android 9'dan beri olmuyor: VPN'i açan uygulamaya kendi
     * tüneli de varsayılan internet diye bildirilir. Tünel açılınca internet değişmiş sanılır,
     * asıl değişiklikler de hiç gelmez. Onun yerine VPN olmayan en iyi ağ istenir.
     */
    fun start() {
        val now = cm.activeNetwork
        synchronized(this) { current = now }
        report(now != null, nameOf(now))
        val request = NetworkRequest.Builder() // kurucusu "VPN olmasın" şartını kendisi koyar
            .addCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)
            .build()
        try {
            when {
                Build.VERSION.SDK_INT >= 31 -> cm.registerBestMatchingNetworkCallback(request, this, Handler(Looper.getMainLooper()))
                Build.VERSION.SDK_INT >= 28 -> cm.requestNetwork(request, this)
                else -> cm.registerDefaultNetworkCallback(this)
            }
        } catch (e: RuntimeException) {
            // Bazı telefonlarda Android'in kendi hatası. Bağlantının koptuğunu motor da anlar.
            VpnLog.note("İnternet izlenemiyor: $e")
        }
    }

    fun stop() {
        runCatching { cm.unregisterNetworkCallback(this) }
    }

    override fun onAvailable(network: Network) = change(network)

    override fun onLost(network: Network) {
        if (synchronized(this) { current == network }) change(null)
    }

    private fun change(network: Network?) {
        synchronized(this) {
            if (network == current) return // kayıt olunca gelen ilk haber değişiklik değildir
            current = network
        }
        val name = nameOf(network)
        VpnLog.note("İnternet değişti: $name")
        report(network != null, name)
    }

    private fun nameOf(network: Network?) = if (network == null) "yok" else networkName(cm.getNetworkCapabilities(network))
}

fun networkName(caps: NetworkCapabilities?): String = when {
    caps == null -> "başka ağ"
    caps.hasTransport(NetworkCapabilities.TRANSPORT_WIFI) -> "Wi-Fi"
    caps.hasTransport(NetworkCapabilities.TRANSPORT_CELLULAR) -> "mobil veri"
    caps.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET) -> "kablolu"
    else -> "başka ağ"
}
