package io.github.enesthehacker.tunel.vpn

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class RoutesTest {
    private fun number(ip: String) = ip.split(".").fold(0L) { n, part -> n * 256 + part.toInt() }

    private val ranges = publicRoutes.map { (net, bits) -> number(net).let { it until it + (1L shl (32 - bits)) } }

    private fun tunnelled(ip: String) = ranges.count { number(ip) in it }

    @Test
    fun routesAreAligned() {
        for ((net, bits) in publicRoutes) assertEquals("$net/$bits", 0, number(net) % (1L shl (32 - bits)))
    }

    /** Tünele girmeyenler yalnızca ev ağı adresleri ve çoklu yayın (224 ve üstü). */
    @Test
    fun everythingExceptLocalNetworksGoesThroughTheTunnel() {
        val holes = mutableListOf<LongRange>()
        var next = 0L
        for (r in ranges.sortedBy { it.first }) {
            assertTrue("çakışan yol", r.first >= next)
            if (r.first > next) holes += next until r.first
            next = r.last + 1
        }
        holes += next until (1L shl 32)
        val expected = listOf("10.0.0.0" to 8, "172.16.0.0" to 12, "192.168.0.0" to 16, "224.0.0.0" to 3)
            .map { (net, bits) -> number(net).let { it until it + (1L shl (32 - bits)) } }
        assertEquals(expected, holes)
    }

    @Test
    fun samples() {
        for (ip in listOf("1.1.1.1", "8.8.8.8", "142.250.187.78", "172.64.0.1", "172.15.255.255", "192.167.1.1", "223.255.255.255")) {
            assertEquals(ip, 1, tunnelled(ip))
        }
        for (ip in listOf("10.0.0.1", "172.16.0.2", "172.31.255.255", "192.168.1.1")) assertEquals(ip, 0, tunnelled(ip))
    }
}
