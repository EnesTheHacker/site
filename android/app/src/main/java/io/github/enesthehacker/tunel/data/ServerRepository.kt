package io.github.enesthehacker.tunel.data

import android.content.Context
import androidx.annotation.VisibleForTesting
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.io.File
import java.io.IOException
import java.net.ConnectException
import java.net.HttpURLConnection
import java.net.SocketException
import java.net.SocketTimeoutException
import java.net.URL
import java.net.UnknownHostException
import javax.net.ssl.SSLException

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

    /**
     * İnternetten yeni listeyi alır. Liste alınamazsa [FetchResult.list] null olur
     * (eski liste korunur) ve [FetchResult.problems] her kaynağın neden olmadığını söyler.
     */
    suspend fun fetch(): FetchResult = withContext(Dispatchers.IO) {
        val problems = ArrayList<String>()
        val github = fromGithub(problems)
        val updated = github?.first?.updated
        if (github != null && updated != null && System.currentTimeMillis() - updated < STALE_MS) {
            save(github.second)
            return@withContext FetchResult(github.first, problems)
        }
        val direct = try {
            VpnGate.parse(download(vpnGateUrl, readTimeout = 40_000))
                ?: throw IllegalStateException("liste okunamadı")
        } catch (e: Exception) {
            problems += "VPN Gate: " + describe(e)
            null
        }
        if (direct != null && direct.servers.size >= MIN_DIRECT) {
            save(direct.toJson())
            return@withContext FetchResult(direct, problems)
        }
        if (direct != null) problems += "VPN Gate: sadece ${direct.servers.size} sunucu geldi"
        github?.let { save(it.second) }
        FetchResult(github?.first, problems)
    }

    private fun fromGithub(problems: MutableList<String>): Pair<ServerList, String>? {
        val seen = LinkedHashSet<String>()
        for (url in githubUrls) {
            try {
                val text = download(url)
                val list = ServerList.parse(text) ?: throw IllegalStateException("liste okunamadı")
                return list to text
            } catch (e: Exception) {
                seen += if (e is HttpError && e.code == 404) "liste henüz yayınlanmamış (404)" else describe(e)
            }
        }
        problems += "GitHub: " + seen.joinToString(", ")
        return null
    }

    private fun save(text: String) {
        runCatching {
            val tmp = File(cacheFile.path + ".tmp")
            tmp.writeText(text)
            tmp.renameTo(cacheFile)
        }
    }

    /**
     * İndirir. Ağ hatasında (engel, sahte DNS, bağlantı kesilmesi) aynı adresi bir de
     * engel aşma yoluyla ([Bypass]) dener; HTTP hatalarında (404 gibi) denemez.
     */
    private fun download(url: String, readTimeout: Int = 20_000): String {
        try {
            return plainDownload(url, readTimeout)
        } catch (e: HttpError) {
            throw e
        } catch (e: IOException) {
            if (!url.startsWith("https://")) throw e
            try {
                return Bypass.get(url, USER_AGENT, readTimeoutMs = readTimeout)
            } catch (b: HttpError) {
                throw b
            } catch (b: Exception) {
                throw IOException(describe(e) + "; engel aşma da olmadı: " + describe(b), e)
            }
        }
    }

    private fun plainDownload(url: String, readTimeout: Int): String {
        val c = URL(url).openConnection() as HttpURLConnection
        c.connectTimeout = 10_000
        c.readTimeout = readTimeout
        c.useCaches = false
        c.setRequestProperty("Cache-Control", "no-cache")
        c.setRequestProperty("User-Agent", USER_AGENT)
        try {
            if (c.responseCode != 200) throw HttpError(c.responseCode)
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

        /** Web aracıyla (vpn/tools/fetch-servers.mjs) aynı tarayıcı kimliği. */
        const val USER_AGENT = "Mozilla/5.0 (compatible; tunel-vpn-list/1.0)"

        val DATA_URLS = listOf(
            "https://raw.githubusercontent.com/EnesTheHacker/site/vpn-data/servers.json",
            "https://cdn.jsdelivr.net/gh/EnesTheHacker/site@vpn-data/servers.json",
        )

        /** Testler internete çıkmasın diye adresleri değiştirebilir. */
        @VisibleForTesting var githubUrls = DATA_URLS
        @VisibleForTesting var vpnGateUrl = VpnGate.URL
    }
}

class FetchResult(val list: ServerList?, val problems: List<String>)

class HttpError(val code: Int) : IOException("HTTP $code")

/** Bir bağlantı hatasını kullanıcının anlayacağı kısa bir Türkçe cümleye çevirir. */
fun describe(e: Throwable): String = when (e) {
    is UnknownHostException -> "adres bulunamadı (DNS engeli ya da internet yok)"
    is SocketTimeoutException -> "zaman aşımı (engellenmiş olabilir)"
    is SSLException -> "güvenli bağlantı kurulamadı (engellenmiş olabilir)"
    is ConnectException -> "bağlantı reddedildi"
    is SocketException -> "bağlantı kesildi (engellenmiş olabilir)"
    is HttpError -> "HTTP ${e.code}"
    is IOException -> if (e.cause != null && e.message?.contains("engel aşma") == true) e.message!!
        else e.javaClass.simpleName + (e.message?.let { ": " + it.take(80) } ?: "")
    is IllegalStateException -> e.message ?: "liste okunamadı"
    else -> e.javaClass.simpleName + (e.message?.let { ": " + it.take(80) } ?: "")
}
