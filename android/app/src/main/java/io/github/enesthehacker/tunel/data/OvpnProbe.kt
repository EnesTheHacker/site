package io.github.enesthehacker.tunel.data

import java.io.DataInputStream
import java.net.DatagramPacket
import java.net.DatagramSocket
import java.net.InetSocketAddress
import java.net.Socket
import java.net.SocketTimeoutException
import java.security.SecureRandom

/**
 * OpenVPN el sıkışması denemesi: sunucuya OpenVPN'in ilk paketini (P_CONTROL_HARD_RESET_CLIENT_V2)
 * gönderir ve sunucunun kendi cevabını (P_CONTROL_HARD_RESET_SERVER_V2) bekler.
 *
 * Sadece TCP bağlantısı açmak yetmez: bazı ağlarda (mobil operatörlerin ara sunucuları,
 * engelleyiciler) bağlantıyı sunucu yerine ağın kendisi kabul eder; her sunucu "açık" ve
 * birkaç ms uzakta görünür (Türkiye'den Malezya'ya 18 ms gibi). Cevabın gerçekten o sunucudan
 * geldiği, bizim oturum kimliğimizi geri göndermesinden anlaşılır; süre de paketi gönderdikten
 * cevaba kadar ölçülür. Cevap gelmiyorsa sunucu kapalıdır ya da senin internetinden engellidir.
 *
 * Paket (tls-auth / tls-crypt yokken), OpenVPN kaynağındaki ssl_pkt.h / reliable.c'ye göre:
 *   opcode<<3 | key_id (1) · oturum kimliği (8) · onay sayısı (1) [onaylar (4×n) · karşı oturum (8)] · paket no (4)
 * TCP'de başa 2 baytlık uzunluk eklenir. Web aracındaki karşılığı: vpn/tools/ovpn-probe.mjs.
 */
object OvpnProbe {
    private const val P_ACK_V1 = 5
    private const val HARD_RESET_CLIENT_V2 = 7
    private const val HARD_RESET_SERVER_V2 = 8
    private val random = SecureRandom()

    fun resetPacket(sid: ByteArray): ByteArray =
        byteArrayOf((HARD_RESET_CLIENT_V2 shl 3).toByte()) + sid + ByteArray(5)

    /** Cevap, bizim oturumumuza bir OpenVPN sunucusundan mı geliyor? */
    fun isReply(pkt: ByteArray, sid: ByteArray): Boolean {
        if (pkt.size < 14) return false
        val op = (pkt[0].toInt() and 0xFF) shr 3
        if (op != HARD_RESET_SERVER_V2 && op != P_ACK_V1) return false
        val acks = pkt[9].toInt() and 0xFF
        if (acks == 0) return op == HARD_RESET_SERVER_V2
        val at = 10 + acks * 4
        return pkt.size >= at + 8 && pkt.copyOfRange(at, at + 8).contentEquals(sid)
    }

    /** [proto] "tcp" ya da "udp". Engelleyen (bloklayan) çağrı; IO iş parçacığında çalıştır. */
    fun probe(ip: String, port: Int, proto: String, timeoutMs: Int): Latency {
        val sid = ByteArray(8).also { random.nextBytes(it) }
        return try {
            if (proto == "udp") udp(ip, port, sid, timeoutMs) else tcp(ip, port, sid, timeoutMs)
        } catch (e: Exception) {
            Latency.Unreachable
        }
    }

    private fun tcp(ip: String, port: Int, sid: ByteArray, timeoutMs: Int): Latency {
        Socket().use { s ->
            s.connect(InetSocketAddress(ip, port), timeoutMs)
            s.soTimeout = timeoutMs
            s.tcpNoDelay = true
            val pkt = resetPacket(sid)
            val input = DataInputStream(s.getInputStream())
            val t0 = System.nanoTime()
            s.getOutputStream().apply { write(byteArrayOf(0, pkt.size.toByte()) + pkt); flush() }
            val len = input.readUnsignedShort()
            val ms = elapsedMs(t0)
            if (len < 14 || len > 2048) return Latency.Unreachable
            val body = ByteArray(len).also { input.readFully(it) }
            return if (isReply(body, sid)) Latency.Ms(ms) else Latency.Unreachable
        }
    }

    /** UDP'de paket kaybolabilir: yarı sürede cevap yoksa bir kez daha gönderilir. */
    private fun udp(ip: String, port: Int, sid: ByteArray, timeoutMs: Int): Latency {
        DatagramSocket().use { s ->
            s.connect(InetSocketAddress(ip, port))
            val pkt = resetPacket(sid)
            val buf = ByteArray(2048)
            repeat(2) {
                val t0 = System.nanoTime()
                val deadline = t0 + timeoutMs / 2 * 1_000_000L
                s.send(DatagramPacket(pkt, pkt.size))
                while (true) {
                    val left = ((deadline - System.nanoTime()) / 1_000_000L).toInt()
                    if (left <= 0) break
                    s.soTimeout = left
                    val p = DatagramPacket(buf, buf.size)
                    try {
                        s.receive(p)
                    } catch (e: SocketTimeoutException) {
                        break
                    }
                    if (isReply(buf.copyOf(p.length), sid)) return Latency.Ms(elapsedMs(t0))
                }
            }
            return Latency.Unreachable
        }
    }

    private fun elapsedMs(t0: Long) = ((System.nanoTime() - t0) / 1_000_000L).toInt().coerceAtLeast(1)
}
