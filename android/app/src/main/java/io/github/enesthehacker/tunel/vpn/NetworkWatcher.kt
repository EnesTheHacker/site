package io.github.enesthehacker.tunel.vpn

import android.content.Context
import android.net.ConnectivityManager
import android.net.Network
import android.net.NetworkCapabilities

/** Telefonun internetini izler: Wi-Fi'dan mobile geçince ya da kopunca [report] çağrılır. */
class NetworkWatcher(
    context: Context,
    private val report: (online: Boolean, name: String) -> Unit,
) : ConnectivityManager.NetworkCallback() {
    private val cm = context.getSystemService(ConnectivityManager::class.java)
    private var current: Network? = null

    /** Önce o anki durumu bildirir, sonra değişiklikleri. */
    fun start() {
        val now = cm.activeNetwork
        synchronized(this) { current = now }
        report(now != null, nameOf(now))
        cm.registerDefaultNetworkCallback(this)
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
        report(network != null, nameOf(network))
    }

    private fun nameOf(network: Network?) = networkName(network?.let(cm::getNetworkCapabilities))
}

fun networkName(caps: NetworkCapabilities?): String = when {
    caps == null -> "internet yok"
    caps.hasTransport(NetworkCapabilities.TRANSPORT_WIFI) -> "Wi-Fi"
    caps.hasTransport(NetworkCapabilities.TRANSPORT_CELLULAR) -> "mobil veri"
    caps.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET) -> "kablolu"
    else -> "başka ağ"
}
