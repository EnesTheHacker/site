package io.github.enesthehacker.tunel.data

import java.io.ByteArrayOutputStream
import java.io.Closeable
import java.net.InetAddress
import java.net.ServerSocket
import java.net.Socket
import java.security.KeyStore
import java.util.Collections
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit
import java.util.concurrent.atomic.AtomicReference
import javax.net.ssl.ExtendedSSLSession
import javax.net.ssl.KeyManagerFactory
import javax.net.ssl.SNIHostName
import javax.net.ssl.SSLContext
import javax.net.ssl.SSLServerSocket
import javax.net.ssl.SSLSocket
import javax.net.ssl.TrustManagerFactory
import kotlin.concurrent.thread

/**
 * Testler için yerel bir HTTPS sitesi (sertifikası "test.local" için) ve önünde, engelleyicinin
 * gördüğünü taklit eden bir aktarıcı: istemcinin gönderdiği her TCP okumasını [chunks]'a yazar.
 * Sunucu da istemci de o an etkin TLS sağlayıcısını kullanır: düz JVM'de JDK, Robolectric
 * altında Android'in Conscrypt'i (ikisini karıştırmak JDK'nın TLS'ini bozuyor).
 */
class FakeSite(private val respond: (request: String) -> ByteArray) : Closeable {
    /** İstemciden aktarıcıya gelen ham TCP parçaları, geldiği sırayla. */
    val chunks: MutableList<ByteArray> = Collections.synchronizedList(ArrayList())
    val sni = AtomicReference<String?>()
    val request = AtomicReference<String?>()
    private val served = CountDownLatch(1)

    private val serverContext: SSLContext = SSLContext.getInstance("TLS").apply {
        val kmf = KeyManagerFactory.getInstance(KeyManagerFactory.getDefaultAlgorithm())
        kmf.init(keyStore(), PASSWORD)
        init(kmf.keyManagers, null, null)
    }
    private val tls = serverContext.serverSocketFactory.createServerSocket(0, 5, LOOPBACK) as SSLServerSocket
    private val relay = ServerSocket(0, 5, LOOPBACK)
    val port: Int get() = relay.localPort
    val serverProvider: String get() = serverContext.provider.name

    init {
        thread(isDaemon = true, name = "fake-site") { serveOnce() }
        thread(isDaemon = true, name = "fake-relay") { relayOnce() }
    }

    private fun serveOnce() {
        runCatching {
            (tls.accept() as SSLSocket).use { s ->
                s.soTimeout = 10_000
                s.startHandshake()
                sni.set(
                    (s.session as? ExtendedSSLSession)?.requestedServerNames
                        ?.filterIsInstance<SNIHostName>()?.firstOrNull()?.asciiName,
                )
                val head = ByteArrayOutputStream()
                val input = s.getInputStream()
                while (!head.toString(Charsets.ISO_8859_1).endsWith("\r\n\r\n")) {
                    val b = input.read()
                    if (b < 0) break
                    head.write(b)
                }
                request.set(head.toString(Charsets.ISO_8859_1))
                s.getOutputStream().apply { write(respond(request.get()!!)); flush() }
            }
        }
        served.countDown()
    }

    private fun relayOnce() {
        runCatching {
            relay.accept().use { client ->
                Socket(LOOPBACK, tls.localPort).use { server ->
                    val back = thread(isDaemon = true) {
                        runCatching { server.getInputStream().copyTo(client.getOutputStream()) }
                        runCatching { client.shutdownOutput() }
                    }
                    val buf = ByteArray(64 * 1024)
                    val input = client.getInputStream()
                    while (true) {
                        val n = input.read(buf)
                        if (n < 0) break
                        chunks += buf.copyOf(n)
                        server.getOutputStream().apply { write(buf, 0, n); flush() }
                    }
                    runCatching { server.shutdownOutput() }
                    back.join(5_000)
                }
            }
        }
    }

    /** Bu sitenin sertifikasına güvenen bir istemci TLS bağlamı (varsayılan sağlayıcıyla). */
    fun clientContext(): SSLContext {
        val trust = KeyStore.getInstance(KeyStore.getDefaultType()).apply {
            load(null, null)
            setCertificateEntry("site", keyStore().getCertificate("server"))
        }
        val tmf = TrustManagerFactory.getInstance(TrustManagerFactory.getDefaultAlgorithm()).apply { init(trust) }
        return SSLContext.getInstance("TLS").apply { init(null, tmf.trustManagers, null) }
    }

    /** İstemcinin gönderdiği bayt akışı. */
    fun sentBytes(): ByteArray = synchronized(chunks) { chunks.fold(ByteArray(0)) { a, b -> a + b } }

    fun awaitServed() = served.await(10, TimeUnit.SECONDS)

    override fun close() {
        runCatching { tls.close() }
        runCatching { relay.close() }
    }

    companion object {
        const val HOST = "test.local"
        private val PASSWORD = "testpass".toCharArray()
        val LOOPBACK: InetAddress = InetAddress.getByName("127.0.0.1")

        private fun keyStore(): KeyStore = KeyStore.getInstance("PKCS12").apply {
            FakeSite::class.java.getResourceAsStream("/bypass/server.p12")!!.use { load(it, PASSWORD) }
        }

        fun ok(body: ByteArray, chunked: Boolean = false, close: Boolean = false): ByteArray {
            val head = StringBuilder("HTTP/1.1 200 OK\r\nContent-Type: text/plain\r\n")
            val out = ByteArrayOutputStream()
            when {
                chunked -> {
                    head.append("Transfer-Encoding: chunked\r\n\r\n")
                    out.write(head.toString().toByteArray())
                    body.toList().chunked(7_000).forEach { part ->
                        out.write("${Integer.toHexString(part.size)}\r\n".toByteArray())
                        out.write(part.toByteArray())
                        out.write("\r\n".toByteArray())
                    }
                    out.write("0\r\n\r\n".toByteArray())
                }
                close -> {
                    head.append("Connection: close\r\n\r\n")
                    out.write(head.toString().toByteArray())
                    out.write(body)
                }
                else -> {
                    head.append("Content-Length: ${body.size}\r\n\r\n")
                    out.write(head.toString().toByteArray())
                    out.write(body)
                }
            }
            return out.toByteArray()
        }

        fun status(code: Int): ByteArray =
            "HTTP/1.1 $code Nope\r\nContent-Length: 4\r\nConnection: close\r\n\r\nnope".toByteArray()

        /** Bayt akışını TLS kayıtlarına ayırır: (tür, içerik). */
        fun records(stream: ByteArray): List<Pair<Int, ByteArray>> {
            val out = ArrayList<Pair<Int, ByteArray>>()
            var p = 0
            while (p + 5 <= stream.size) {
                val len = ((stream[p + 3].toInt() and 0xFF) shl 8) or (stream[p + 4].toInt() and 0xFF)
                if (p + 5 + len > stream.size) break
                out += (stream[p].toInt() and 0xFF) to stream.copyOfRange(p + 5, p + 5 + len)
                p += 5 + len
            }
            return out
        }

        fun ByteArray.containsBytes(needle: ByteArray): Boolean =
            (0..size - needle.size).any { i -> needle.indices.all { this[i + it] == needle[it] } }
    }
}

/** İki test sınıfının (JDK ve Android/Conscrypt TLS'i) ortak denemeleri. */
object BypassChecks {
    private const val UA = "test-agent"

    fun hidesSiteNameAndDownloads(chunked: Boolean = false, close: Boolean = false, size: Int = 300_000): String {
        val body = ByteArray(size) { ('a' + it % 26).code.toByte() }
        FakeSite { FakeSite.ok(body, chunked, close) }.use { site ->
            val text = Bypass.get(
                "https://${FakeSite.HOST}/api/iphone/?x=1", UA,
                resolver = { listOf("127.0.0.1") }, ssl = site.clientContext(), port = site.port,
            )
            check(text == String(body)) { "gövde eksik ya da bozuk geldi (${text.length} / $size)" }
            site.awaitServed()
            check(site.sni.get() == FakeSite.HOST) { "SNI: ${site.sni.get()}" }
            val req = site.request.get()!!
            check(req.startsWith("GET /api/iphone/?x=1 HTTP/1.1\r\n")) { req }
            check("\r\nHost: ${FakeSite.HOST}\r\n" in req && "\r\nUser-Agent: $UA\r\n" in req) { req }

            val name = FakeSite.HOST.toByteArray()
            val chunks = synchronized(site.chunks) { site.chunks.toList() }
            check(chunks.none { with(FakeSite) { it.containsBytes(name) } }) { "site adı tek bir TCP paketinde göründü" }
            check(chunks.first().size == 1 && chunks.first()[0] == 0x16.toByte()) { "ilk paket 1 bayt olmalı" }
            val records = FakeSite.records(site.sentBytes())
            val hello = records.takeWhile { it.first == 0x16 }
            check(hello.size >= 2) { "ClientHello en az iki kayda bölünmeliydi: ${records.map { it.first }}" }
            check(records.none { with(FakeSite) { it.second.containsBytes(name) } }) { "site adı tek bir TLS kaydında göründü" }
            val joined = hello.fold(ByteArray(0)) { a, r -> a + r.second }
            check(with(FakeSite) { joined.containsBytes(name) }) { "ClientHello'da site adı yok" }
            return "istemci " + site.clientContext().provider.name + ", sunucu " + site.serverProvider
        }
    }

    fun rejectsWrongCertificate() {
        FakeSite { FakeSite.ok("gizli".toByteArray()) }.use { site ->
            val e = runCatching {
                Bypass.get("https://baska.local/", UA, resolver = { listOf("127.0.0.1") }, ssl = site.clientContext(), port = site.port)
            }.exceptionOrNull()
            check(e is java.io.IOException && e !is HttpError) { "başka sitenin sertifikası kabul edildi: $e" }
        }
    }

    fun reportsHttpErrors() {
        FakeSite { FakeSite.status(404) }.use { site ->
            val e = runCatching {
                Bypass.get("https://${FakeSite.HOST}/x", UA, resolver = { listOf("127.0.0.1") }, ssl = site.clientContext(), port = site.port)
            }.exceptionOrNull()
            check(e is HttpError && e.code == 404) { "404 beklendi: $e" }
        }
    }
}
