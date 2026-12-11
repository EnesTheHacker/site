package io.github.enesthehacker.tunel.data

import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.launch
import kotlinx.coroutines.sync.Semaphore
import kotlinx.coroutines.sync.withPermit
import kotlinx.coroutines.withContext
import java.net.InetSocketAddress
import java.net.Socket

/** Bir sunucuya ölçülen gecikme: ms ya da ulaşılamadı. */
sealed interface Latency {
    data class Ms(val ms: Int) : Latency
    data object Unreachable : Latency
}

/**
 * Sunucuya OpenVPN el sıkışması dener ve sunucunun cevabının ne kadar sürdüğünü ölçer
 * ([OvpnProbe]). Cevap gelmezse sunucu kapalıdır ya da senin internetinden engellidir:
 * böylece sadece gerçekten bağlanılabilecek sunucular seçilir.
 *
 * tls-auth / tls-crypt anahtarı isteyen sunucular bu paketle denenemez ([ServerList.needsKey]);
 * onlarda eskisi gibi sadece TCP bağlantısının süresi ölçülür.
 */
object LatencyProbe {
    const val TIMEOUT_MS = 3000
    const val PARALLEL = 8

    suspend fun probe(s: Server, needsKey: Boolean = false): Latency = withContext(Dispatchers.IO) {
        if (!needsKey) return@withContext OvpnProbe.probe(s.ip, s.port, s.proto, TIMEOUT_MS)
        val t0 = System.nanoTime()
        try {
            Socket().use { it.connect(InetSocketAddress(s.ip, s.probePort), TIMEOUT_MS) }
            Latency.Ms(((System.nanoTime() - t0) / 1_000_000).toInt().coerceAtLeast(1))
        } catch (e: Exception) {
            Latency.Unreachable
        }
    }

    /** Sunucuları aynı anda en fazla [PARALLEL] tane olacak şekilde ölçer. */
    suspend fun probeAll(
        list: List<Server>,
        needsKey: (Server) -> Boolean = { false },
        onResult: suspend (Server, Latency) -> Unit,
    ) = coroutineScope {
        val gate = Semaphore(PARALLEL)
        for (s in list) launch { gate.withPermit { onResult(s, probe(s, needsKey(s))) } }
    }
}

/**
 * En hızlı sunucuyu bulma sırası (web sürümüyle aynı fikir):
 * 1) Her ülkeden en iyi sunucu + en boş hızlı birkaç sunucu: hangi ülkeler yakın?
 * 2) Hiç cevap alınamayan ülkelerde bir sunucu daha.
 * 3) En yakın 3 ülkede birkaç sunucu daha.
 * 4) En iyi beşi tekrar ölç; en düşük gecikmeyi tut.
 * Gecikme önce gelir; kalabalık sunucu biraz geri düşer, 10 Mbps altı hatlar elenir.
 */
class FastestFinder(
    private val servers: List<Server>,
    private val measure: suspend (List<Server>) -> Unit,
    private val latencyOf: (Server) -> Latency?,
) {
    suspend fun find(): List<Server> {
        val byScore = servers.sortedByDescending { it.score }
        val countries = byScore.map { it.countryCode }.distinct().take(MAX_COUNTRIES)
        val tested = HashSet<String>()
        fun nextIn(cc: String, n: Int) = byScore.filter { it.countryCode == cc && it.key !in tested }.take(n)
        fun okIn(cc: String) = byScore.filter { it.countryCode == cc && it.key in tested && ms(it) != null }
        suspend fun run(list: List<Server>) {
            val fresh = list.distinctBy { it.key }.filter { it.key !in tested }
            tested += fresh.map { it.key }
            if (fresh.isNotEmpty()) measure(fresh)
        }

        val roomy = byScore.filter { it.speedBps >= MIN_SPEED }
            .sortedByDescending { it.speedBps.toDouble() / (it.sessions + 5) }.take(6)
        run(countries.mapNotNull { nextIn(it, 1).firstOrNull() } + roomy)
        if (countries.any { okIn(it).isNotEmpty() }) {
            run(countries.filter { okIn(it).isEmpty() }.mapNotNull { nextIn(it, 1).firstOrNull() })
            val near = countries.filter { okIn(it).isNotEmpty() }
                .sortedBy { cc -> okIn(cc).minOf { ms(it)!! } }.take(3)
            run(near.flatMap { nextIn(it, PER_NEAR_COUNTRY) })
        }
        val ok = byScore.filter { it.key in tested && ms(it) != null }
        measure(ok.sortedBy { rank(it) }.take(5)) // ikinci ölçüm; en düşüğü saklanır

        val fast = ok.filter { it.speedBps >= MIN_SPEED }
        return (fast.ifEmpty { ok }).sortedBy { rank(it) }
    }

    private fun ms(s: Server): Int? = (latencyOf(s) as? Latency.Ms)?.ms
    private fun rank(s: Server): Double = ms(s)!! * (1 + minOf(s.sessions, 200) / 400.0)

    companion object {
        const val MAX_COUNTRIES = 30
        const val PER_NEAR_COUNTRY = 6
        const val MIN_SPEED = 10_000_000L
    }
}
