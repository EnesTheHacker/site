package io.github.enesthehacker.tunel.ui

import android.app.Application
import android.content.Context
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.ViewModelProvider
import androidx.lifecycle.viewmodel.initializer
import androidx.lifecycle.viewmodel.viewModelFactory
import androidx.lifecycle.viewModelScope
import io.github.enesthehacker.tunel.data.FastestFinder
import io.github.enesthehacker.tunel.data.Latency
import io.github.enesthehacker.tunel.data.LatencyProbe
import io.github.enesthehacker.tunel.data.Server
import io.github.enesthehacker.tunel.data.ServerList
import io.github.enesthehacker.tunel.data.ServerRepository
import io.github.enesthehacker.tunel.data.retryPlan
import io.github.enesthehacker.tunel.data.transport
import io.github.enesthehacker.tunel.vpn.VpnController
import io.github.enesthehacker.tunel.vpn.VpnLog
import io.github.enesthehacker.tunel.vpn.VpnState
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.withTimeoutOrNull

enum class SortMode(val label: String) {
    Score("Önerilen"), Latency("Gecikme"), Speed("Hız"), Empty("En boş")
}

data class UiState(
    val list: ServerList? = null,
    val loading: Boolean = true,
    val loadFailed: Boolean = false,
    /** Liste alınamadıysa her kaynağın neden olmadığı (ekranda küçük yazıyla). */
    val loadProblems: List<String> = emptyList(),
    val fromCache: Boolean = false,
    val latency: Map<String, Latency> = emptyMap(),
    val country: String? = null,
    val sort: SortMode = SortMode.Score,
    /** En hızlıyı bulma ya da liste ölçümü sürüyorsa ilerleme. */
    val measuring: Boolean = false,
    val measured: Int = 0,
    val toMeasure: Int = 0,
    /** Bağlanmak için seçilen (ya da en hızlı bulunan) sunucu. */
    val selected: Server? = null,
    /** En hızlıdan yavaşa doğru sıralanmış seçenekler (yedekler için). */
    val ranked: List<Server> = emptyList(),
    val message: String? = null,
)

class MainViewModel(app: Application) : AndroidViewModel(app) {
    private val repo = ServerRepository(app)
    private val _ui = MutableStateFlow(UiState())
    val ui: StateFlow<UiState> = _ui.asStateFlow()
    val vpn: StateFlow<VpnState> = VpnController.state

    private val latencyLock = Mutex()
    private var connectJob: Job? = null

    init {
        viewModelScope.launch {
            repo.cached()?.let { cached -> _ui.update { it.copy(list = cached, fromCache = true) } }
            refresh()
        }
    }

    fun refresh() {
        viewModelScope.launch {
            _ui.update { it.copy(loading = true) }
            val result = repo.fetch()
            val fresh = result.list
            result.problems.forEach { VpnLog.note("liste: $it") }
            fresh?.let { VpnLog.note("liste: ${it.servers.size} sunucu alındı") }
            _ui.update {
                when {
                    fresh != null -> it.copy(list = fresh, loading = false, loadFailed = false, fromCache = false,
                        loadProblems = emptyList(),
                        selected = it.selected?.let { s -> fresh.servers.find { f -> f.key == s.key } })
                    it.list != null -> it.copy(loading = false, fromCache = true, loadProblems = result.problems,
                        message = "Yeni liste alınamadı, kayıtlı liste gösteriliyor.")
                    else -> it.copy(loading = false, loadFailed = true, loadProblems = result.problems)
                }
            }
        }
    }

    fun setCountry(cc: String?) = _ui.update { it.copy(country = cc) }

    fun setSort(mode: SortMode) {
        _ui.update { it.copy(sort = mode) }
        if (mode == SortMode.Latency && visibleServers().none { _ui.value.latency.containsKey(it.key) }) measureVisible()
    }

    fun select(s: Server) = _ui.update { it.copy(selected = s, ranked = listOf(s) + it.ranked.filter { r -> r.key != s.key }) }

    fun consumeMessage() = _ui.update { it.copy(message = null) }

    fun visibleServers(state: UiState = _ui.value): List<Server> {
        val all = state.list?.servers.orEmpty()
        val shown = if (state.country == null) all else all.filter { it.countryCode == state.country }
        fun lat(s: Server) = when (val l = state.latency[s.key]) {
            is Latency.Ms -> l.ms.toDouble()
            Latency.Unreachable -> 2e9
            null -> 1e9
        }
        return when (state.sort) {
            SortMode.Score -> shown.sortedByDescending { it.score }
            SortMode.Speed -> shown.sortedByDescending { it.speedBps }
            SortMode.Empty -> shown.sortedWith(compareBy<Server> { it.sessions }.thenByDescending { it.speedBps })
            SortMode.Latency -> shown.sortedWith(compareBy<Server> { lat(it) }.thenByDescending { it.score })
        }
    }

    private suspend fun store(s: Server, l: Latency) = latencyLock.withLock {
        _ui.update { st ->
            val old = st.latency[s.key]
            // Aynı sunucu iki kez ölçülürse en düşük süre kalır.
            val keep = if (old is Latency.Ms && (l !is Latency.Ms || old.ms <= l.ms)) old else l
            st.copy(latency = st.latency + (s.key to keep), measured = st.measured + 1)
        }
    }

    private suspend fun measure(list: List<Server>) {
        _ui.update { it.copy(toMeasure = it.toMeasure + list.size) }
        val servers = _ui.value.list
        LatencyProbe.probeAll(list, needsKey = { servers?.needsKey(it) == true }) { s, l -> store(s, l) }
    }

    /** VPN açıkken ölçüm tünelin içinden geçer ve yanıltır; o yüzden önce kesilmeli. */
    private fun vpnBusy() = vpn.value.phase == VpnState.Phase.Connected || vpn.value.phase == VpnState.Phase.Connecting

    /** En hızlı sunucuyu bulur ve seçer. Bulunduysa true. */
    suspend fun findFastest(): Boolean {
        val list = _ui.value.list ?: return false
        if (_ui.value.measuring) return false
        if (vpnBusy()) {
            _ui.update { it.copy(message = "Ölçmek için önce bağlantıyı kes.") }
            return false
        }
        _ui.update { it.copy(measuring = true, measured = 0, toMeasure = 0, latency = emptyMap()) }
        val ranked = FastestFinder(list.servers, ::measure) { _ui.value.latency[it.key] }.find()
        val tried = _ui.value.latency.size
        VpnLog.note("ölçüm: $tried sunucudan ${ranked.size} tanesi OpenVPN'e cevap verdi" +
            (ranked.firstOrNull()?.let { s -> ", en hızlı ${s.countryName} ${s.ip} ${s.transport.label} ${(_ui.value.latency[s.key] as? Latency.Ms)?.ms} ms" } ?: ""))
        _ui.update {
            it.copy(measuring = false, ranked = ranked, selected = ranked.firstOrNull() ?: it.selected,
                sort = if (ranked.isNotEmpty()) SortMode.Latency else it.sort,
                message = if (ranked.isEmpty()) {
                    "Hiçbir sunucu cevap vermedi. İnternet sağlayıcın VPN'i engelliyor olabilir; Wi-Fi ya da başka bir hat dene."
                } else null)
        }
        return ranked.isNotEmpty()
    }

    fun findFastestOnly() {
        viewModelScope.launch { findFastest() }
    }

    fun measureVisible() {
        if (_ui.value.measuring || vpnBusy()) return
        viewModelScope.launch {
            val list = visibleServers().take(60)
            _ui.update { it.copy(measuring = true, measured = 0, toMeasure = 0, latency = it.latency - list.map { s -> s.key }.toSet()) }
            measure(list)
            _ui.update { it.copy(measuring = false, sort = SortMode.Latency) }
        }
    }

    /**
     * Ana düğme. Sunucu seçili değilse önce en hızlıyı bulur. Seçilen sunucu
     * [CONNECT_TIMEOUT_MS] içinde bağlanmazsa başka bir yoldan (TCP 443, UDP, TCP) sıradaki
     * en hızlıyı dener ([retryPlan]); engel bir protokolü hedefliyorsa diğeri geçebilir.
     * VpnService izni bu çağrıdan önce alınmış olmalı.
     */
    fun connect(context: Context) {
        if (connectJob?.isActive == true) return
        connectJob = viewModelScope.launch {
            val list = _ui.value.list ?: return@launch
            if (_ui.value.selected == null && !findFastest()) return@launch
            val queue = retryPlan(_ui.value.selected, _ui.value.ranked, MAX_ATTEMPTS)
            for ((i, s) in queue.withIndex()) {
                _ui.update { it.copy(selected = s) }
                VpnLog.note("deneme ${i + 1}/${queue.size}: ${s.countryName} ${s.ip} ${s.transport.label} ${s.port}")
                VpnController.connect(context, list, s)
                val result = withTimeoutOrNull(CONNECT_TIMEOUT_MS) {
                    vpn.first { it.phase == VpnState.Phase.Connected || it.phase == VpnState.Phase.Failed || it.phase == VpnState.Phase.Off }
                }
                // Kullanıcı vazgeçerse disconnect() bu işi iptal eder; buraya gelinmez.
                when (result?.phase) {
                    VpnState.Phase.Connected -> return@launch
                    else -> {
                        VpnController.disconnect(context)
                        VpnLog.note(if (result == null) "${s.ip}: ${CONNECT_TIMEOUT_MS / 1000} sn içinde bağlanmadı" else "${s.ip}: bağlantı kurulamadı")
                        val next = queue.getOrNull(i + 1) ?: break
                        val how = if (next.transport != s.transport) " (${next.transport.label} yoluyla)" else ""
                        _ui.update { it.copy(message = "${s.countryName} olmadı, ${next.countryName}$how deneniyor…") }
                        delay(800)
                    }
                }
            }
            _ui.update { it.copy(message = "Bağlanılamadı. Nedeni sağ üstteki günlükte; başka bir sunucu da seçebilirsin.") }
        }
    }

    fun disconnect(context: Context) {
        connectJob?.cancel()
        VpnController.disconnect(context)
    }

    companion object {
        /** Görünüm modelini etkinliğin kendi Application'ıyla kurar. */
        val Factory = viewModelFactory {
            initializer { MainViewModel(this[ViewModelProvider.AndroidViewModelFactory.APPLICATION_KEY]!!) }
        }

        const val CONNECT_TIMEOUT_MS = 25_000L
        /** Her denemede başka bir yol (TCP 443, UDP, TCP) denenir; bkz. retryPlan. */
        const val MAX_ATTEMPTS = 4
    }
}
