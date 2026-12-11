package io.github.enesthehacker.tunel.data

import org.junit.Assert.assertArrayEquals
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import java.io.DataInputStream
import java.net.DatagramPacket
import java.net.DatagramSocket
import java.net.InetAddress
import java.net.ServerSocket
import kotlin.concurrent.thread
import kotlin.random.Random

/** OpenVPN el sıkışması denemesi, yerel sahte sunucularla. */
class OvpnProbeTest {
    private val lo: InetAddress = InetAddress.getByName("127.0.0.1")

    /** Gerçek bir OpenVPN sunucusunun ilk cevabı: yeni oturum + bizim paketimizin onayı. */
    private fun serverReply(clientPkt: ByteArray, sid: ByteArray = clientPkt.copyOfRange(1, 9)): ByteArray? {
        if ((clientPkt[0].toInt() and 0xFF) shr 3 != 7) return null
        return byteArrayOf((8 shl 3).toByte()) + Random.nextBytes(8) + byteArrayOf(1, 0, 0, 0, 0) + sid + ByteArray(4)
    }

    /** Tek bağlantılık TCP sunucusu; [answer] gelen pakete ne döneceğini söyler (null: susar). */
    private fun tcpServer(delayMs: Long = 0, answer: (ByteArray) -> ByteArray?): ServerSocket {
        val ss = ServerSocket(0, 5, lo)
        thread(isDaemon = true) {
            runCatching {
                ss.accept().use { c ->
                    val input = DataInputStream(c.getInputStream())
                    val pkt = ByteArray(input.readUnsignedShort()).also { input.readFully(it) }
                    val r = answer(pkt) ?: run { Thread.sleep(5_000); return@use }
                    Thread.sleep(delayMs)
                    c.getOutputStream().write(byteArrayOf((r.size shr 8).toByte(), r.size.toByte()) + r)
                    Thread.sleep(200)
                }
            }
        }
        return ss
    }

    @Test
    fun buildsTheStandardFirstPacket() {
        val sid = ByteArray(8) { (it + 1).toByte() }
        val pkt = OvpnProbe.resetPacket(sid)
        assertEquals(14, pkt.size)
        assertEquals(0x38.toByte(), pkt[0])
        assertArrayEquals(sid, pkt.copyOfRange(1, 9))
        assertArrayEquals(ByteArray(5), pkt.copyOfRange(9, 14))

        val reply = serverReply(pkt)!!
        assertTrue(OvpnProbe.isReply(reply, sid))
        // Başka bir oturuma verilen cevap sayılmaz.
        assertFalse(OvpnProbe.isReply(serverReply(pkt, ByteArray(8))!!, sid))
        // Onaysız ama doğru türde ilk cevap sayılır; onaysız bir ACK sayılmaz.
        assertTrue(OvpnProbe.isReply(byteArrayOf(0x40) + ByteArray(8) + byteArrayOf(0) + ByteArray(4), sid))
        assertFalse(OvpnProbe.isReply(byteArrayOf(0x28) + ByteArray(8) + byteArrayOf(0) + ByteArray(4), sid))
        assertFalse(OvpnProbe.isReply("HTTP/1.1 400 Bad".toByteArray(), sid))
    }

    @Test
    fun measuresOnlyRealOpenVpnAnswers() {
        tcpServer(delayMs = 120) { serverReply(it) }.use { ss ->
            val l = OvpnProbe.probe("127.0.0.1", ss.localPort, "tcp", 2_000)
            assertTrue("gerçek sunucu: $l", l is Latency.Ms && l.ms >= 120)
        }
        // Bağlantıyı kabul edip susan (mobil ağın ara sunucusu gibi): ulaşılamadı sayılır.
        tcpServer { null }.use { ss ->
            assertEquals(Latency.Unreachable, OvpnProbe.probe("127.0.0.1", ss.localPort, "tcp", 600))
        }
        // Başka bir servis ya da başka oturumun cevabı.
        tcpServer { "HTTP/1.1 400 Bad Request\r\n\r\n".toByteArray() }.use { ss ->
            assertEquals(Latency.Unreachable, OvpnProbe.probe("127.0.0.1", ss.localPort, "tcp", 1_000))
        }
        tcpServer { serverReply(it, ByteArray(8)) }.use { ss ->
            assertEquals(Latency.Unreachable, OvpnProbe.probe("127.0.0.1", ss.localPort, "tcp", 1_000))
        }
        // Kapalı port.
        val closed = ServerSocket(0, 1, lo).let { val p = it.localPort; it.close(); p }
        assertEquals(Latency.Unreachable, OvpnProbe.probe("127.0.0.1", closed, "tcp", 1_000))
    }

    @Test
    fun probesUdpServersAndRetriesOnce() {
        DatagramSocket(0, lo).use { srv ->
            var seen = 0
            thread(isDaemon = true) {
                runCatching {
                    val buf = ByteArray(2048)
                    while (true) {
                        val p = DatagramPacket(buf, buf.size)
                        srv.receive(p)
                        // İlk paket "kaybolur": cevap ancak ikinci gönderimde gelir.
                        if (++seen < 2) continue
                        val r = serverReply(buf.copyOf(p.length)) ?: continue
                        srv.send(DatagramPacket(r, r.size, p.socketAddress))
                    }
                }
            }
            val l = OvpnProbe.probe("127.0.0.1", srv.localPort, "udp", 1_200)
            assertTrue("UDP: $l", l is Latency.Ms)
            assertEquals(2, seen)
        }
        DatagramSocket(0, lo).use { silent ->
            assertEquals(Latency.Unreachable, OvpnProbe.probe("127.0.0.1", silent.localPort, "udp", 600))
        }
    }
}
