package io.github.enesthehacker.tunel.data

import org.junit.Assert.assertEquals
import org.junit.Test

class RetryPlanTest {
    private fun srv(name: String, proto: String, port: Int) = Server(
        host = name, ip = "10.0.0.${name.length}", countryCode = "JP", countryEn = "Japan",
        score = 1, speedBps = 1, sessions = 1, uptimeMs = 0, proto = proto, port = port,
        conf = "client", blocks = emptyList(),
    )

    private val udp1 = srv("udp1", "udp", 1194)
    private val udp2 = srv("udp2-", "udp", 1194)
    private val tcp443a = srv("tcp443a", "tcp", 443)
    private val tcp443b = srv("tcp443bb", "tcp", 443)
    private val tcp1194 = srv("tcp1194xx", "tcp", 1194)
    private val udp3 = srv("udp3-----------", "udp", 1195)

    private fun names(l: List<Server>) = l.map { it.host }

    @Test
    fun switchesTransportAfterEachFailure() {
        val ranked = listOf(udp1, udp2, tcp443a, tcp1194, tcp443b, udp3)
        // UDP olmadı → TCP 443 → diğer TCP → sonra hıza göre.
        assertEquals(names(listOf(udp1, tcp443a, tcp1194, udp2)), names(retryPlan(udp1, ranked, 4)))
        // TCP 443 olmadı → UDP → diğer TCP.
        assertEquals(names(listOf(tcp443b, udp1, tcp1194, udp2)), names(retryPlan(tcp443b, ranked, 4)))
        // Seçili sunucu yoksa en hızlıdan başlar.
        assertEquals(names(listOf(udp1, tcp443a)), names(retryPlan(null, ranked, 2)))
    }

    @Test
    fun handlesShortAndUniformLists() {
        assertEquals(names(listOf(tcp443a)), names(retryPlan(tcp443a, listOf(tcp443a), 4)))
        assertEquals(names(listOf(udp1, udp2, udp3)), names(retryPlan(null, listOf(udp1, udp2, udp3), 4)))
        assertEquals(emptyList<String>(), names(retryPlan(null, emptyList(), 4)))
        assertEquals(Transport.Tcp443, tcp443a.transport)
        assertEquals(Transport.Tcp, tcp1194.transport)
        assertEquals(Transport.Udp, udp3.transport)
    }
}
