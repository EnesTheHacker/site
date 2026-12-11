package io.github.enesthehacker.tunel.data

import org.json.JSONObject
import java.io.ByteArrayOutputStream
import java.io.IOException
import java.io.InputStream
import java.io.OutputStream
import java.net.HttpURLConnection
import java.net.InetAddress
import java.net.InetSocketAddress
import java.net.Socket
import java.net.URL
import java.net.URLEncoder
import java.nio.Buffer
import java.nio.ByteBuffer
import java.security.cert.X509Certificate
import java.util.Locale
import javax.net.ssl.SSLContext
import javax.net.ssl.SSLEngine
import javax.net.ssl.SSLEngineResult.HandshakeStatus
import javax.net.ssl.SSLEngineResult.Status
import javax.net.ssl.SSLException
import javax.net.ssl.SSLPeerUnverifiedException

/**
 * Engel aşma: internet sağlayıcısının bir siteyi engellediği durumda sayfayı yine de indirir.
 *
 * Türkiye'deki engeller iki yolla yapılıyor: DNS sahte adres döndürür, ya da bağlantının
 * ilk paketinde (TLS ClientHello) açıkça yazan site adı (SNI) okunup bağlantı kesilir.
 * Burada adres şifreli DNS'ten (DoH) alınır ve ClientHello, site adı ortadan bölünecek
 * şekilde iki TLS kaydına ve üç TCP paketine ayrılarak gönderilir. Şifreleme ve sertifika
 * denetimi normal HTTPS ile aynıdır: sahte bir sunucuya bağlanılmaz.
 */
object Bypass {
    /** Şifreli DNS sunucuları. İlk ikisi IP ile çağrılır, yani bunlar için DNS gerekmez. */
    private val DOH = listOf(
        "https://1.1.1.1/dns-query?name=%s&type=A",
        "https://8.8.8.8/resolve?name=%s&type=A",
        "https://dns.google/resolve?name=%s&type=A",
    )
    private val IPV4 = Regex("^(25[0-5]|2[0-4]\\d|1?\\d?\\d)(\\.(25[0-5]|2[0-4]\\d|1?\\d?\\d)){3}$")
    private const val PAUSE_MS = 30L
    private const val MAX_BODY = 16 * 1024 * 1024
    private val cache = java.util.concurrent.ConcurrentHashMap<String, List<String>>()

    /** Bir alan adının IPv4 adreslerini şifreli DNS'ten bulur; olmazsa sistemin DNS'ine sorar. */
    fun resolve(host: String, timeoutMs: Int = 6_000): List<String> {
        if (IPV4.matches(host)) return listOf(host)
        cache[host]?.let { return it }
        return lookup(host, timeoutMs).also { if (it.isNotEmpty()) cache[host] = it }
    }

    private fun lookup(host: String, timeoutMs: Int): List<String> {
        for (template in DOH) {
            val ips = runCatching {
                val c = URL(template.format(URLEncoder.encode(host, "UTF-8"))).openConnection() as HttpURLConnection
                c.connectTimeout = timeoutMs
                c.readTimeout = timeoutMs
                c.setRequestProperty("Accept", "application/dns-json")
                try {
                    if (c.responseCode != 200) throw HttpError(c.responseCode)
                    parseDoh(c.inputStream.bufferedReader().use { it.readText() })
                } finally {
                    c.disconnect()
                }
            }.getOrNull()
            if (!ips.isNullOrEmpty()) return ips
        }
        return runCatching { InetAddress.getAllByName(host).mapNotNull { it.hostAddress }.filter { IPV4.matches(it) } }
            .getOrDefault(emptyList())
    }

    /** DoH JSON cevabındaki A kayıtları. */
    fun parseDoh(json: String): List<String> {
        val answers = JSONObject(json).optJSONArray("Answer") ?: return emptyList()
        return (0 until answers.length()).mapNotNull { i ->
            val a = answers.optJSONObject(i) ?: return@mapNotNull null
            a.optString("data").takeIf { a.optInt("type") == 1 && IPV4.matches(it) }
        }
    }

    /**
     * [url]'yi (https) engel aşma yoluyla indirir ve gövdesini döndürür.
     * [resolver], [ssl] ve [port] testler için değiştirilebilir.
     */
    fun get(
        url: String,
        userAgent: String,
        connectTimeoutMs: Int = 10_000,
        readTimeoutMs: Int = 40_000,
        resolver: (String) -> List<String> = { resolve(it) },
        ssl: SSLContext = SSLContext.getDefault(),
        port: Int? = null,
    ): String {
        val u = URL(url)
        require(u.protocol == "https") { "sadece https" }
        val host = u.host
        val ips = resolver(host).ifEmpty { throw java.net.UnknownHostException(host) }
        var last: Exception? = null
        for (ip in ips.take(3)) {
            try {
                Socket().use { socket ->
                    socket.connect(InetSocketAddress(ip, port ?: u.port.takeIf { it > 0 } ?: 443), connectTimeoutMs)
                    socket.soTimeout = readTimeoutMs
                    socket.tcpNoDelay = true
                    val engine = ssl.createSSLEngine(host, 443).apply {
                        useClientMode = true
                        sslParameters = sslParameters.apply { endpointIdentificationAlgorithm = "HTTPS" }
                    }
                    val tls = TlsStream(socket.getInputStream(), socket.getOutputStream(), engine) { splitClientHello(it, host) }
                    tls.handshake()
                    checkHost(engine, host)
                    val path = (u.path.ifEmpty { "/" }) + (u.query?.let { "?$it" } ?: "")
                    tls.write(
                        ("GET $path HTTP/1.1\r\nHost: $host\r\nUser-Agent: $userAgent\r\n" +
                            "Accept: */*\r\nAccept-Encoding: identity\r\nConnection: close\r\n\r\n").toByteArray(Charsets.US_ASCII),
                    )
                    val response = tls.readUntil { data, closed -> HttpResponse.parse(data, complete = closed) }
                        ?: throw IOException("cevap yarım kaldı")
                    if (response.status != 200) throw HttpError(response.status)
                    return response.body.toString(Charsets.UTF_8)
                }
            } catch (e: HttpError) {
                throw e
            } catch (e: Exception) {
                last = e
            }
        }
        throw last ?: IOException("bağlanılamadı")
    }

    /** Sertifikanın gerçekten bu siteye ait olduğunu (ek olarak) denetler. */
    private fun checkHost(engine: SSLEngine, host: String) {
        val cert = engine.session.peerCertificates.firstOrNull() as? X509Certificate
            ?: throw SSLPeerUnverifiedException("sertifika yok")
        val names = cert.subjectAlternativeNames.orEmpty().filter { it[0] == 2 }.map { (it[1] as String).lowercase(Locale.ROOT) }
        val h = host.lowercase(Locale.ROOT)
        val ok = names.any { n ->
            n == h || (n.startsWith("*.") && h.endsWith(n.substring(1)) && h.indexOf('.') == h.length - n.length + 1)
        }
        if (!ok) throw SSLPeerUnverifiedException("sertifika $host için değil")
    }

    /**
     * TLS ClientHello'yu böler: site adı iki TLS kaydına yarı yarıya düşer, ilk kayıt da
     * iki TCP paketine ayrılır. Sunucu için anlamı aynıdır; tek pakete bakan engelleyici
     * site adını göremez. ClientHello değilse olduğu gibi döner.
     */
    fun splitClientHello(data: ByteArray, host: String): List<ByteArray> {
        if (data.size < 6 || data[0] != 0x16.toByte()) return listOf(data)
        val recLen = ((data[3].toInt() and 0xFF) shl 8) or (data[4].toInt() and 0xFF)
        if (recLen < 2 || 5 + recLen > data.size) return listOf(data)
        val payload = data.copyOfRange(5, 5 + recLen)
        val rest = data.copyOfRange(5 + recLen, data.size)
        val idx = indexOf(payload, host.toByteArray(Charsets.US_ASCII))
        val cut = (if (idx >= 0) idx + maxOf(1, host.length / 2) else payload.size / 2).coerceIn(1, payload.size - 1)
        fun record(part: ByteArray) = byteArrayOf(0x16, data[1], data[2], (part.size shr 8).toByte(), part.size.toByte()) + part
        val first = record(payload.copyOfRange(0, cut))
        val second = record(payload.copyOfRange(cut, payload.size)) + rest
        return listOf(first.copyOfRange(0, 1), first.copyOfRange(1, first.size), second)
    }

    private fun indexOf(haystack: ByteArray, needle: ByteArray): Int {
        if (needle.isEmpty()) return -1
        outer@ for (i in 0..haystack.size - needle.size) {
            for (j in needle.indices) if (haystack[i + j] != needle[j]) continue@outer
            return i
        }
        return -1
    }

    /** SSLEngine ile düz bir soket üzerinde TLS. İlk gönderilen paket [firstFlight] ile bölünür. */
    private class TlsStream(
        private val input: InputStream,
        private val output: OutputStream,
        private val engine: SSLEngine,
        private val firstFlight: (ByteArray) -> List<ByteArray>,
    ) {
        private var netIn: ByteBuffer = ByteBuffer.allocate(engine.session.packetBufferSize)
        private var appIn: ByteBuffer = ByteBuffer.allocate(engine.session.applicationBufferSize)
        private val received = ByteArrayOutputStream()
        private var firstSent = false
        private var closed = false

        fun handshake() {
            engine.beginHandshake()
            while (true) {
                when (engine.handshakeStatus) {
                    HandshakeStatus.FINISHED, HandshakeStatus.NOT_HANDSHAKING -> return
                    HandshakeStatus.NEED_WRAP -> wrap(ByteBuffer.allocate(0))
                    HandshakeStatus.NEED_TASK -> runTasks()
                    else -> if (!unwrap()) throw SSLException("sunucu bağlantıyı kapattı")
                }
            }
        }

        fun write(bytes: ByteArray) {
            val src = ByteBuffer.wrap(bytes)
            while (src.hasRemaining()) wrap(src)
        }

        /** [done] tam bir cevap bulana ya da bağlantı kapanana kadar okur. */
        fun <T> readUntil(done: (ByteArray, Boolean) -> T?): T? {
            while (true) {
                done(received.toByteArray(), false)?.let { return it }
                if (closed || received.size() > MAX_BODY) return done(received.toByteArray(), true)
                when (engine.handshakeStatus) {
                    HandshakeStatus.NEED_WRAP -> { wrap(ByteBuffer.allocate(0)); continue }
                    HandshakeStatus.NEED_TASK -> { runTasks(); continue }
                    else -> {}
                }
                if (!unwrap()) closed = true
            }
        }

        private fun runTasks() {
            while (true) (engine.delegatedTask ?: return).run()
        }

        private fun wrap(src: ByteBuffer) {
            var out = ByteBuffer.allocate(engine.session.packetBufferSize)
            while (true) {
                val r = engine.wrap(src, out)
                if (r.status == Status.BUFFER_OVERFLOW) { out = ByteBuffer.allocate(out.capacity() * 2); continue }
                if (r.status == Status.CLOSED) throw SSLException("bağlantı kapandı")
                break
            }
            out.flipB()
            if (!out.hasRemaining()) return
            val bytes = ByteArray(out.remaining()).also { out.get(it) }
            if (!firstSent) {
                firstSent = true
                for ((i, part) in firstFlight(bytes).withIndex()) {
                    if (i > 0) Thread.sleep(PAUSE_MS)
                    output.write(part)
                    output.flush()
                }
            } else {
                output.write(bytes)
                output.flush()
            }
        }

        /** Gelen veriyi çözer. false: karşı taraf kapattı. */
        private fun unwrap(): Boolean {
            while (true) {
                netIn.flipB()
                val r = engine.unwrap(netIn, appIn)
                netIn.compact()
                if (appIn.position() > 0) {
                    appIn.flipB()
                    received.write(appIn.array(), appIn.arrayOffset() + appIn.position(), appIn.remaining())
                    (appIn as Buffer).clear()
                }
                when (r.status) {
                    Status.OK -> return true
                    Status.CLOSED -> return false
                    Status.BUFFER_OVERFLOW -> appIn = ByteBuffer.allocate(appIn.capacity() * 2)
                    Status.BUFFER_UNDERFLOW -> {
                        if (!netIn.hasRemaining()) {
                            netIn = ByteBuffer.allocate(netIn.capacity() * 2).put(netIn.flipB())
                        }
                        val n = input.read(netIn.array(), netIn.arrayOffset() + netIn.position(), netIn.remaining())
                        if (n < 0) return false
                        (netIn as Buffer).position(netIn.position() + n)
                    }
                    else -> return true
                }
            }
        }
    }
}

/** Basit HTTP/1.1 cevabı: durum kodu ve gövde. */
class HttpResponse(val status: Int, val body: ByteArray) {
    companion object {
        /** Tam bir cevap varsa çözer, yoksa null (daha veri gerekir). */
        fun parse(data: ByteArray, complete: Boolean = false): HttpResponse? {
            val headerEnd = indexOfCrlfCrlf(data)
            if (headerEnd < 0) return null
            val head = String(data, 0, headerEnd, Charsets.ISO_8859_1).split("\r\n")
            val status = head.first().split(' ').getOrNull(1)?.toIntOrNull() ?: throw IOException("geçersiz HTTP cevabı")
            val headers = head.drop(1).mapNotNull { line ->
                val i = line.indexOf(':')
                if (i <= 0) null else line.substring(0, i).trim().lowercase(Locale.ROOT) to line.substring(i + 1).trim()
            }.toMap()
            val body = data.copyOfRange(headerEnd + 4, data.size)
            return when {
                headers["transfer-encoding"]?.lowercase(Locale.ROOT)?.contains("chunked") == true ->
                    dechunk(body)?.let { HttpResponse(status, it) }
                headers["content-length"] != null -> {
                    val len = headers["content-length"]!!.toIntOrNull() ?: throw IOException("geçersiz uzunluk")
                    if (body.size >= len) HttpResponse(status, body.copyOf(len)) else null
                }
                complete -> HttpResponse(status, body)
                else -> null
            }
        }

        private fun indexOfCrlfCrlf(d: ByteArray): Int {
            for (i in 0..d.size - 4) {
                if (d[i] == '\r'.code.toByte() && d[i + 1] == '\n'.code.toByte() &&
                    d[i + 2] == '\r'.code.toByte() && d[i + 3] == '\n'.code.toByte()
                ) return i
            }
            return -1
        }

        /** "chunked" gövdeyi birleştirir; son parça henüz gelmediyse null. */
        private fun dechunk(b: ByteArray): ByteArray? {
            val out = ByteArrayOutputStream()
            var p = 0
            while (true) {
                var e = p
                while (e + 1 < b.size && !(b[e] == '\r'.code.toByte() && b[e + 1] == '\n'.code.toByte())) e++
                if (e + 1 >= b.size) return null
                val size = String(b, p, e - p, Charsets.ISO_8859_1).substringBefore(';').trim().toIntOrNull(16)
                    ?: throw IOException("geçersiz parça")
                p = e + 2
                if (size == 0) return out.toByteArray()
                if (p + size + 2 > b.size) return null
                out.write(b, p, size)
                p += size + 2
            }
        }
    }
}

// Android 14 öncesinde ByteBuffer.flip() yok (sadece Buffer.flip() var); her sürümde çalışsın diye.
private fun ByteBuffer.flipB(): ByteBuffer { (this as Buffer).flip(); return this }
