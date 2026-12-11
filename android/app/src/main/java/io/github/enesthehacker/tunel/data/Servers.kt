package io.github.enesthehacker.tunel.data

import org.json.JSONArray
import org.json.JSONObject
import java.text.SimpleDateFormat
import java.util.Locale
import java.util.TimeZone

/** VPN Gate'in bir gönüllü sunucusu (servers.json'daki bir satır). */
data class Server(
    val host: String,
    val ip: String,
    val countryCode: String,
    val countryEn: String,
    val score: Long,
    val speedBps: Long,
    val sessions: Int,
    val uptimeMs: Long,
    val proto: String,
    val port: Int,
    val conf: String,
    val blocks: List<Int>,
) {
    val key: String get() = "$ip:$port/$proto"

    /** Anahtar isteyen sunucularda gecikme ölçülürken bağlanılacak TCP portu. UDP sunucularında SoftEther 443'ü de dinler. */
    val probePort: Int get() = if (proto == "tcp") port else 443

    val countryName: String get() = countryName(countryCode, countryEn)
    val flag: String get() = flagEmoji(countryCode)
}

data class ServerList(
    /** Listenin oluşturulduğu an (epoch ms), bilinmiyorsa null. */
    val updated: Long?,
    val blocks: List<String>,
    val servers: List<Server>,
) {
    /** Profil tls-auth / tls-crypt anahtarı içeriyor mu (o zaman basit el sıkışma denenemez)? */
    fun needsKey(s: Server): Boolean = s.blocks.any { i ->
        blocks.getOrNull(i)?.trimStart()?.let { it.startsWith("<tls-auth>") || it.startsWith("<tls-crypt>") } == true
    }

    /** OpenVPN profil metni: ayarlar ve gömülü sertifikalar. */
    fun profileText(s: Server): String = buildString {
        append(s.conf.trim()).append('\n')
        for (i in s.blocks) append(blocks[i].trim()).append('\n')
    }

    /** servers.json biçiminde yazar (telefonda saklamak için). */
    fun toJson(): String {
        val arr = JSONArray()
        for (s in servers) {
            arr.put(JSONObject().apply {
                put("h", s.host); put("ip", s.ip); put("cc", s.countryCode); put("c", s.countryEn)
                put("score", s.score); put("speed", s.speedBps); put("sess", s.sessions); put("up", s.uptimeMs)
                put("proto", s.proto); put("port", s.port); put("conf", s.conf)
                put("b", JSONArray().apply { s.blocks.forEach { put(it) } })
            })
        }
        return JSONObject().apply {
            put("v", 1)
            updated?.let { put("updated", isoTime(it)) }
            put("blocks", JSONArray().apply { blocks.forEach { put(it) } })
            put("servers", arr)
        }.toString()
    }

    companion object {
        /** servers.json'u okur; bozuk satırları atlar. Hiç geçerli sunucu yoksa null. */
        fun parse(json: String): ServerList? {
            val root = runCatching { JSONObject(json) }.getOrNull() ?: return null
            val blocksJson = root.optJSONArray("blocks") ?: return null
            val serversJson = root.optJSONArray("servers") ?: return null
            val blocks = (0 until blocksJson.length()).map { blocksJson.optString(it, "") }
            val servers = (0 until serversJson.length()).mapNotNull { i ->
                val o = serversJson.optJSONObject(i) ?: return@mapNotNull null
                val b = o.optJSONArray("b") ?: return@mapNotNull null
                val idx = (0 until b.length()).map { b.optInt(it, -1) }
                val ip = o.optString("ip")
                val conf = o.optString("conf")
                if (ip.isEmpty() || conf.isEmpty() || idx.any { it !in blocks.indices }) return@mapNotNull null
                Server(
                    host = o.optString("h", ip),
                    ip = ip,
                    countryCode = o.optString("cc").uppercase(Locale.ROOT),
                    countryEn = o.optString("c"),
                    score = o.optLong("score").coerceAtLeast(0),
                    speedBps = o.optLong("speed").coerceAtLeast(0),
                    sessions = o.optInt("sess").coerceAtLeast(0),
                    uptimeMs = o.optLong("up").coerceAtLeast(0),
                    proto = if (o.optString("proto") == "tcp") "tcp" else "udp",
                    port = o.optInt("port", 1194).takeIf { it in 1..65535 } ?: 1194,
                    conf = conf,
                    blocks = idx,
                )
            }
            if (servers.isEmpty()) return null
            return ServerList(parseIsoTime(root.optString("updated")), blocks, servers)
        }
    }
}

private fun utcFormat() =
    SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss", Locale.US).apply { timeZone = TimeZone.getTimeZone("UTC") }

fun isoTime(ms: Long): String = utcFormat().format(java.util.Date(ms)) + "Z"

/** "2026-12-11T08:42:16.123Z" gibi bir UTC zamanını epoch ms'ye çevirir. */
fun parseIsoTime(iso: String): Long? {
    if (iso.length < 19) return null
    return runCatching { utcFormat().parse(iso.substring(0, 19))?.time }.getOrNull()
}

private val SHORT_NAMES = mapOf(
    "US" to "ABD", "AE" to "BAE", "GB" to "Birleşik Krallık", "KR" to "Güney Kore",
    "RU" to "Rusya", "TW" to "Tayvan", "TR" to "Türkiye",
)
private val TURKISH = Locale.forLanguageTag("tr")

fun countryName(code: String, fallback: String): String {
    SHORT_NAMES[code]?.let { return it }
    if (code.length == 2) {
        val name = runCatching { Locale.Builder().setRegion(code).build().getDisplayCountry(TURKISH) }.getOrNull()
        if (!name.isNullOrBlank() && name != code) return name
    }
    return fallback.ifBlank { code.ifBlank { "Bilinmiyor" } }
}

fun flagEmoji(code: String): String {
    if (code.length != 2 || !code.all { it in 'A'..'Z' }) return "🌐"
    return code.map { String(Character.toChars(0x1F1E6 + (it - 'A'))) }.joinToString("")
}

fun speedText(bps: Long): String {
    val m = bps / 1e6
    return when {
        m >= 1000 -> String.format(TURKISH, "%.1f Gbps", m / 1000)
        m >= 10 -> "${m.toInt()} Mbps"
        else -> String.format(TURKISH, "%.1f Mbps", m)
    }
}

fun uptimeText(ms: Long): String {
    val h = ms / 3_600_000
    return when {
        h >= 24 -> "${h / 24} gün"
        h >= 1 -> "$h sa"
        else -> "1 sa altı"
    }
}

fun agoText(then: Long?, now: Long = System.currentTimeMillis()): String {
    if (then == null) return ""
    val min = ((now - then) / 60_000).coerceAtLeast(0)
    return when {
        min < 2 -> "az önce"
        min < 60 -> "$min dk önce"
        min < 48 * 60 -> "${(min + 30) / 60} sa önce"
        else -> "${min / (60 * 24)} gün önce"
    }
}

fun bytesText(b: Long): String = when {
    b >= 1L shl 30 -> String.format(TURKISH, "%.2f GB", b / (1L shl 30).toDouble())
    b >= 1L shl 20 -> String.format(TURKISH, "%.1f MB", b / (1L shl 20).toDouble())
    b >= 1L shl 10 -> "${b shr 10} KB"
    else -> "$b B"
}
