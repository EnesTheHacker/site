package io.github.enesthehacker.tunel.data

import android.content.Context
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.io.File
import java.net.HttpURLConnection
import java.net.URL

/**
 * Sunucu listesini indirir ve son başarılı listeyi saklar.
 *
 * Önce servers.json denenir: GitHub Actions 2 saatte bir vpn-data dalına yazar
 * (.github/workflows/vpn-servers.yml), küçüktür ve GitHub'dan hızlı gelir. O yoksa
 * ya da [STALE_MS]'den eskiyse liste doğrudan VPN Gate'ten alınır ([VpnGate]).
 */
class ServerRepository(context: Context) {
    private val cacheFile = File(context.filesDir, "servers.json")

    suspend fun cached(): ServerList? = withContext(Dispatchers.IO) {
        if (!cacheFile.exists()) null else runCatching { ServerList.parse(cacheFile.readText()) }.getOrNull()
    }

    /** İnternetten yeni listeyi alır; olmazsa null döner (eski liste korunur). */
    suspend fun fetch(): ServerList? = withContext(Dispatchers.IO) {
        val github = fromGithub()
        val updated = github?.first?.updated
        if (github != null && updated != null && System.currentTimeMillis() - updated < STALE_MS) {
            save(github.second)
            return@withContext github.first
        }
        val direct = runCatching { VpnGate.parse(download(VpnGate.URL, readTimeout = 40_000)) }.getOrNull()
        if (direct != null && direct.servers.size >= MIN_DIRECT) {
            save(direct.toJson())
            return@withContext direct
        }
        github?.let { save(it.second); it.first }
    }

    private fun fromGithub(): Pair<ServerList, String>? {
        for (url in DATA_URLS) {
            val text = runCatching { download(url) }.getOrNull() ?: continue
            val list = ServerList.parse(text) ?: continue
            return list to text
        }
        return null
    }

    private fun save(text: String) {
        runCatching {
            val tmp = File(cacheFile.path + ".tmp")
            tmp.writeText(text)
            tmp.renameTo(cacheFile)
        }
    }

    private fun download(url: String, readTimeout: Int = 20_000): String {
        val c = URL(url).openConnection() as HttpURLConnection
        c.connectTimeout = 10_000
        c.readTimeout = readTimeout
        c.useCaches = false
        c.setRequestProperty("Cache-Control", "no-cache")
        try {
            if (c.responseCode != 200) error("HTTP ${c.responseCode}")
            return c.inputStream.bufferedReader().use { it.readText() }
        } finally {
            c.disconnect()
        }
    }

    companion object {
        /** servers.json bundan eskiyse VPN Gate'e doğrudan bakılır. */
        const val STALE_MS = 12 * 60 * 60 * 1000L
        /** Doğrudan alınan listede en az bu kadar sunucu olmalı. */
        const val MIN_DIRECT = 10

        val DATA_URLS = listOf(
            "https://raw.githubusercontent.com/EnesTheHacker/site/vpn-data/servers.json",
            "https://cdn.jsdelivr.net/gh/EnesTheHacker/site@vpn-data/servers.json",
        )
    }
}
