package io.github.enesthehacker.tunel.data

import java.util.Locale

/**
 * VPN Gate'in kendi listesini (CSV) doğrudan okur. servers.json'a ulaşılamazsa
 * ya da liste eskiyse yedek olarak kullanılır. Kurallar vpn/tools/fetch-servers.mjs
 * ile aynı: profillerde sadece bağlantı için gereken satırlar ve sertifikalar kalır.
 */
object VpnGate {
    const val URL = "https://www.vpngate.net/api/iphone/"
    private const val MAX_SERVERS = 400

    private val ALLOWED = setOf(
        "client", "dev", "dev-type", "proto", "remote", "port", "nobind", "persist-key",
        "persist-tun", "resolv-retry", "cipher", "data-ciphers", "data-ciphers-fallback",
        "ncp-ciphers", "auth", "verb", "mute", "comp-lzo", "compress", "remote-cert-tls",
        "ns-cert-type", "tls-client", "tun-mtu", "mssfix", "keepalive", "ping",
        "ping-restart", "reneg-sec", "float", "key-direction", "auth-nocache", "sndbuf",
        "rcvbuf", "explicit-exit-notify", "tls-version-min", "connect-retry",
        "connect-retry-max", "server-poll-timeout",
    )
    private val ALLOWED_BLOCKS = setOf("ca", "cert", "key", "tls-auth", "tls-crypt")
    private val SAFE_ARGS = Regex("^[A-Za-z0-9 ._:\\-]*$")
    private val PEM_LINE = Regex("^(-----(BEGIN|END) [A-Z0-9 ]+-----|[A-Za-z0-9+/=]+|#.*)$")
    private val BLOCK_OPEN = Regex("^<([A-Za-z-]+)>$")
    private val IPV4 = Regex("^(25[0-5]|2[0-4]\\d|1?\\d?\\d)(\\.(25[0-5]|2[0-4]\\d|1?\\d?\\d)){3}$")

    class Cleaned(
        val valid: Boolean,
        val conf: String,
        /** Gömülü bloklar: ad ve metin ("<ca>…</ca>"). */
        val blocks: List<Pair<String, String>>,
        val host: String?,
        val port: Int,
        val proto: String,
    )

    /** OpenVPN profilini sadeleştirir: yorumları ve izin verilmeyen satırları atar. */
    fun cleanConfig(text: String): Cleaned {
        val conf = ArrayList<String>()
        val blocks = ArrayList<Pair<String, String>>()
        var curName: String? = null
        var curOk = false
        val curLines = ArrayList<String>()
        for (raw in text.replace("\r", "").split('\n')) {
            val line = raw.trim()
            if (curName != null) {
                if (line == "</$curName>") {
                    if (curOk && curLines.isNotEmpty()) {
                        blocks += curName to (listOf("<$curName>") + curLines + "</$curName>").joinToString("\n")
                    }
                    curName = null
                } else if (line.isNotEmpty()) {
                    if (!PEM_LINE.matches(line)) curOk = false
                    if (line[0] != '#') curLines += line
                }
                continue
            }
            val open = BLOCK_OPEN.matchEntire(line)
            if (open != null) {
                val name = open.groupValues[1].lowercase(Locale.ROOT)
                curName = name
                curOk = name in ALLOWED_BLOCKS
                curLines.clear()
                continue
            }
            if (line.isEmpty() || line[0] == '#' || line[0] == ';') continue
            val parts = line.split(Regex("\\s+"))
            val key = parts[0].lowercase(Locale.ROOT)
            val rest = parts.drop(1).joinToString(" ")
            if (key !in ALLOWED || !SAFE_ARGS.matches(rest)) continue
            conf += if (rest.isEmpty()) key else "$key $rest"
        }

        fun get(k: String) = conf.firstOrNull { it == k || it.startsWith("$k ") }?.split(' ')
        val remote = get("remote")
        val host = remote?.getOrNull(1)
        val port = (remote?.getOrNull(2) ?: get("port")?.getOrNull(1))?.toIntOrNull() ?: 1194
        val protoRaw = (remote?.getOrNull(3) ?: get("proto")?.getOrNull(1) ?: "udp").lowercase(Locale.ROOT)
        val proto = if (protoRaw.startsWith("tcp")) "tcp" else "udp"
        val valid = host != null && IPV4.matches(host) && port in 1..65535 &&
            "client" in conf && blocks.any { it.first == "ca" }
        return Cleaned(valid, conf.joinToString("\n"), blocks, host, port, proto)
    }

    /** VPN Gate CSV'sini listeye çevirir. Hiç geçerli sunucu yoksa null. */
    fun parse(csv: String, now: Long = System.currentTimeMillis()): ServerList? {
        val lines = csv.split('\n').map { it.trimEnd('\r') }
        val header = lines.firstOrNull { it.startsWith("#HostName") } ?: return null
        val cols = header.substring(1).split(',')
        val fixed = cols.size - 2 // Message ve OpenVPN_ConfigData_Base64 hariç
        val blockIndex = HashMap<String, Int>()
        val blocks = ArrayList<String>()
        val servers = ArrayList<Server>()
        val seen = HashSet<String>()

        for (line in lines) {
            if (line.isEmpty() || line[0] == '*' || line[0] == '#') continue
            val p = line.split(',')
            if (p.size < cols.size) continue
            val r = HashMap<String, String>()
            for (i in 0 until fixed) r[cols[i]] = p[i]
            val text = base64Decode(p.last().trim())?.toString(Charsets.UTF_8) ?: continue
            val c = cleanConfig(text)
            if (!c.valid) continue
            val key = "${c.host}:${c.port}/${c.proto}"
            if (!seen.add(key)) continue

            val idx = c.blocks.map { (_, t) -> blockIndex.getOrPut(t) { blocks.add(t); blocks.size - 1 } }
            val cc = r["CountryShort"].orEmpty().uppercase(Locale.ROOT)
            servers += Server(
                host = r["HostName"].orEmpty().replace(Regex("[^A-Za-z0-9._-]"), "").take(63).ifEmpty { c.host!! },
                ip = c.host!!,
                countryCode = if (Regex("^[A-Z]{2}$").matches(cc)) cc else "",
                countryEn = r["CountryLong"].orEmpty().replace(Regex("[^A-Za-z .'()-]"), "").take(60),
                score = num(r["Score"]),
                speedBps = num(r["Speed"]),
                sessions = num(r["NumVpnSessions"]).coerceAtMost(Int.MAX_VALUE.toLong()).toInt(),
                uptimeMs = num(r["Uptime"]),
                proto = c.proto,
                port = c.port,
                conf = c.conf,
                blocks = idx,
            )
        }
        if (servers.isEmpty()) return null
        return ServerList(now, blocks, servers.sortedByDescending { it.score }.take(MAX_SERVERS))
    }

    private fun num(v: String?): Long = v?.trim()?.toDoubleOrNull()?.takeIf { it.isFinite() && it >= 0 }?.toLong() ?: 0L

    /** Basit Base64 çözücü (java.util.Base64 Android 8'den önce yok). Geçersizse null. */
    fun base64Decode(s: String): ByteArray? {
        val clean = s.filterNot { it.isWhitespace() }.trimEnd('=')
        if (clean.isEmpty()) return null
        val out = java.io.ByteArrayOutputStream(clean.length * 3 / 4)
        var buf = 0
        var bits = 0
        for (ch in clean) {
            val v = when (ch) {
                in 'A'..'Z' -> ch - 'A'
                in 'a'..'z' -> ch - 'a' + 26
                in '0'..'9' -> ch - '0' + 52
                '+', '-' -> 62
                '/', '_' -> 63
                else -> return null
            }
            buf = (buf shl 6) or v
            bits += 6
            if (bits >= 8) {
                bits -= 8
                out.write((buf shr bits) and 0xFF)
            }
        }
        return out.toByteArray()
    }
}
