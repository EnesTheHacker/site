package io.github.enesthehacker.tunel.data

import kotlinx.coroutines.runBlocking
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class FastestFinderTest {
    private fun srv(name: String, cc: String, score: Long, speed: Long = 50_000_000, sess: Int = 5) = Server(
        host = name, ip = "10.0.0.${name.hashCode() and 0xff}-$name", countryCode = cc, countryEn = cc,
        score = score, speedBps = speed, sessions = sess, uptimeMs = 0, proto = "tcp", port = 443,
        conf = "client", blocks = emptyList(),
    )

    private fun finder(servers: List<Server>, ping: Map<String, Int?>, probed: MutableList<String>): FastestFinder {
        val lat = HashMap<String, Latency>()
        return FastestFinder(
            servers,
            measure = { list ->
                for (s in list) {
                    probed += s.host
                    val ms = ping[s.host]
                    val new = if (ms == null) Latency.Unreachable else Latency.Ms(ms)
                    val old = lat[s.key]
                    lat[s.key] = if (old is Latency.Ms && new is Latency.Ms) Latency.Ms(minOf(old.ms, new.ms)) else old as? Latency.Ms ?: new
                }
            },
            latencyOf = { lat[it.key] },
        )
    }

    @Test fun findsNearCountryEvenIfItsBestServerIsDown() = runBlocking {
        // Türkiye'nin en yüksek puanlı sunucusu kapalı, ikincisi çok yakın.
        // Hızlı ve boş ABD sunucuları ilk turun "geniş hat" kontenjanını doldurur,
        // yani tr2 ancak ikinci turda (cevap vermeyen ülkeye yeniden bakış) denenir.
        val us = (1..6).map { srv("us$it", "US", 10L + it, speed = 500_000_000, sess = 0) }
        val servers = listOf(
            srv("jp1", "JP", 1000), srv("jp2", "JP", 900),
            srv("tr1", "TR", 800), srv("tr2", "TR", 700, sess = 100),
            srv("kr1", "KR", 600),
        ) + us
        val ping = mapOf("jp1" to 250, "jp2" to 260, "tr1" to null, "tr2" to 40, "kr1" to 300) +
            us.associate { it.host to 400 }
        val probed = mutableListOf<String>()
        val result = finder(servers, ping, probed).find()
        assertEquals("tr2", result.first().host)
        assertTrue(probed.indexOf("tr2") > probed.indexOf("us6")) // ilk turda değil
        assertTrue("tr1" !in result.map { it.host })
    }

    @Test fun prefersFastLinesAndPenalisesCrowds() = runBlocking {
        val servers = listOf(
            srv("slow", "DE", 1000, speed = 1_000_000),   // 10 Mbps altı
            srv("crowd", "DE", 900, sess = 200),          // 50 ms ama kalabalık → 75
            srv("calm", "DE", 800, sess = 0),             // 60 ms, boş → 60
        )
        val ping = mapOf("slow" to 10, "crowd" to 50, "calm" to 60)
        val result = finder(servers, ping, mutableListOf()).find()
        assertEquals(listOf("calm", "crowd"), result.map { it.host })
    }

    @Test fun returnsEmptyWhenNothingAnswers() = runBlocking {
        val servers = listOf(srv("a", "US", 10), srv("b", "JP", 5))
        val result = finder(servers, emptyMap(), mutableListOf()).find()
        assertTrue(result.isEmpty())
    }
}
