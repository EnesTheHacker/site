package io.github.enesthehacker.tunel.ui

import android.content.ClipData
import android.content.ClipboardManager
import android.content.Intent
import android.os.SystemClock
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.selection.SelectionContainer
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.List
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.KeyboardArrowDown
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.produceState
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.runtime.snapshotFlow
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.rotate
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import io.github.enesthehacker.tunel.R
import io.github.enesthehacker.tunel.data.Latency
import io.github.enesthehacker.tunel.data.Server
import io.github.enesthehacker.tunel.data.agoText
import io.github.enesthehacker.tunel.data.bytesText
import io.github.enesthehacker.tunel.data.speedText
import io.github.enesthehacker.tunel.data.uptimeText
import io.github.enesthehacker.tunel.vpn.VpnController
import io.github.enesthehacker.tunel.vpn.VpnLog
import io.github.enesthehacker.tunel.vpn.VpnState
import kotlinx.coroutines.delay

private const val PAGE = 40

@Composable
fun MainScreen(vm: MainViewModel, onConnect: () -> Unit, onDisconnect: () -> Unit) {
    val ui by vm.ui.collectAsStateWithLifecycle()
    val vpn by vm.vpn.collectAsStateWithLifecycle()
    val snackbar = remember { SnackbarHostState() }
    var shown by remember { mutableStateOf(PAGE) }
    var showLog by remember { mutableStateOf(false) }
    if (showLog) LogDialog(onClose = { showLog = false })

    LaunchedEffect(ui.message) {
        ui.message?.let { snackbar.showSnackbar(it); vm.consumeMessage() }
    }

    // Uygulama yeniden açıldığında bağlı sunucuyu listeden bul.
    val connectedServer = vpn.server ?: vpn.connectedHost?.let { h -> ui.list?.servers?.find { it.host == h } }
    val visible = vm.visibleServers(ui)

    Scaffold(
        containerColor = Palette.Bg,
        snackbarHost = { SnackbarHost(snackbar) },
    ) { pad ->
        LazyColumn(
            modifier = Modifier.fillMaxSize().background(
                Brush.verticalGradient(0f to Color(0xFF0E2B40), 0.45f to Palette.Bg)
            ),
            contentPadding = PaddingValues(start = 16.dp, end = 16.dp, top = pad.calculateTopPadding() + 8.dp, bottom = pad.calculateBottomPadding() + 24.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            item { Header(ui, onRefresh = vm::refresh, onLog = { showLog = true }) }
            item {
                PowerSection(
                    ui = ui, vpn = vpn,
                    onClick = {
                        when (vpn.phase) {
                            VpnState.Phase.Connected, VpnState.Phase.Connecting -> onDisconnect()
                            else -> if (!ui.measuring) onConnect()
                        }
                    },
                )
            }
            item {
                val s = if (vpn.phase == VpnState.Phase.Connected || vpn.phase == VpnState.Phase.Connecting) connectedServer ?: ui.selected else ui.selected
                SelectedCard(
                    server = s, latency = s?.let { ui.latency[it.key] }, vpn = vpn,
                    canMeasure = ui.list != null && !ui.measuring && vpn.phase != VpnState.Phase.Connected && vpn.phase != VpnState.Phase.Connecting,
                    onFindFastest = vm::findFastestOnly,
                )
            }
            if (ui.list == null) {
                item { EmptyState(ui, onRetry = vm::refresh) }
            } else {
                item { ListHeader(ui, count = visible.size, onSort = vm::setSort) }
                item { CountryChips(ui, onPick = { vm.setCountry(it); shown = PAGE }) }
                item {
                    val busy = vpn.phase == VpnState.Phase.Connected || vpn.phase == VpnState.Phase.Connecting
                    OutlinedButton(
                        onClick = vm::measureVisible,
                        enabled = !ui.measuring && !busy,
                        modifier = Modifier.fillMaxWidth().height(48.dp),
                        shape = RoundedCornerShape(14.dp),
                        border = BorderStroke(1.dp, Palette.Line2),
                    ) {
                        Text(
                            when {
                                ui.measuring -> "Ölçülüyor… ${ui.measured}/${ui.toMeasure}"
                                busy -> "Ölçmek için önce bağlantıyı kes"
                                else -> "Bu listedeki gecikmeleri ölç"
                            },
                            color = Palette.Text,
                        )
                    }
                }
                items(visible.take(shown), key = { it.key }) { s ->
                    ServerRow(
                        s = s, latency = ui.latency[s.key],
                        active = s.key == (connectedServer ?: ui.selected)?.key,
                        onClick = { vm.select(s); onConnect() },
                    )
                }
                if (visible.size > shown) {
                    item {
                        TextButton(onClick = { shown += PAGE }, modifier = Modifier.fillMaxWidth()) {
                            Text("Daha fazla göster (${visible.size - shown})", color = Palette.Text)
                        }
                    }
                }
            }
            item { Notes() }
        }
    }
}

@Composable
private fun Header(ui: UiState, onRefresh: () -> Unit, onLog: () -> Unit) {
    Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.fillMaxWidth().padding(top = 4.dp)) {
        Image(painterResource(R.drawable.ic_logo), contentDescription = null, modifier = Modifier.size(36.dp).clip(RoundedCornerShape(10.dp)))
        Spacer(Modifier.width(10.dp))
        Text("Tünel", fontSize = 21.sp, fontWeight = FontWeight.Bold, color = Palette.Text)
        Text(" VPN", fontSize = 12.sp, fontWeight = FontWeight.Bold, color = Palette.Mint, letterSpacing = 2.sp)
        // Dar ekranda düğmeler sığsın diye kalan yeri bu sütun alır, sığmayan yazı kısalır.
        Column(Modifier.weight(1f).padding(start = 8.dp), horizontalAlignment = Alignment.End) {
            val list = ui.list
            if (list != null) {
                Text("${list.servers.size} sunucu", fontSize = 12.5.sp, fontWeight = FontWeight.SemiBold, color = Palette.Text,
                    maxLines = 1, overflow = TextOverflow.Ellipsis)
                Text(listOf(agoText(list.updated), if (ui.fromCache) "kayıtlı" else "").filter { it.isNotEmpty() }.joinToString(" · "),
                    fontSize = 11.5.sp, color = Palette.Muted, maxLines = 1, overflow = TextOverflow.Ellipsis)
            } else {
                Text(if (ui.loadFailed) "Liste alınamadı" else "Yükleniyor…", fontSize = 12.sp,
                    color = if (ui.loadFailed) Palette.Red else Palette.Muted, textAlign = TextAlign.End)
            }
        }
        IconButton(onClick = onLog) {
            Icon(Icons.AutoMirrored.Filled.List, contentDescription = "Bağlantı günlüğü", tint = Palette.Text)
        }
        IconButton(onClick = onRefresh, enabled = !ui.loading) {
            val spin = rememberInfiniteTransition(label = "spin").animateFloat(
                0f, 360f, infiniteRepeatable(tween(900, easing = LinearEasing)), label = "spin")
            Icon(Icons.Filled.Refresh, contentDescription = "Listeyi yenile", tint = Palette.Text,
                modifier = if (ui.loading) Modifier.rotate(spin.value) else Modifier)
        }
    }
}

@Composable
private fun PowerSection(ui: UiState, vpn: VpnState, onClick: () -> Unit) {
    val phase = vpn.phase
    val title: String
    val subtitle: String
    when {
        ui.measuring && phase == VpnState.Phase.Off || ui.measuring && phase == VpnState.Phase.Failed -> {
            title = "En hızlı sunucu aranıyor"; subtitle = "${ui.measured}/${ui.toMeasure} sunucu ölçüldü"
        }
        phase == VpnState.Phase.Connected -> { title = "Bağlandı"; subtitle = "Trafiğin şifreli tünelden geçiyor. Kesmek için dokun." }
        phase == VpnState.Phase.Connecting -> { title = "Bağlanıyor"; subtitle = VpnController.describe(vpn.detail) + " İptal için dokun." }
        phase == VpnState.Phase.Failed -> { title = "Bağlanılamadı"; subtitle = "Tekrar denemek için dokun ya da listeden başka sunucu seç." }
        ui.list == null && ui.loadFailed && !ui.loading -> { title = "Liste alınamadı"; subtitle = "Aşağıda nedenini görebilir, tekrar deneyebilirsin." }
        ui.list == null -> { title = "Sunucular yükleniyor"; subtitle = "Ücretsiz sunucu listesi alınıyor…" }
        else -> { title = "Bağlı değil"; subtitle = if (ui.selected == null) "Dokun: en hızlı sunucuyu bulup bağlanayım." else "Dokun: seçili sunucuya bağlan." }
    }
    val ringColor = when (phase) {
        VpnState.Phase.Failed -> Palette.Red
        else -> Palette.Mint
    }
    val progress by animateFloatAsState(
        targetValue = when {
            phase == VpnState.Phase.Connected -> 1f
            ui.measuring && ui.toMeasure > 0 -> ui.measured.toFloat() / ui.toMeasure
            else -> 0f
        },
        label = "progress",
    )
    val spinning = phase == VpnState.Phase.Connecting
    val sweep = rememberInfiniteTransition(label = "sweep")
    val angle by sweep.animateFloat(0f, 360f, infiniteRepeatable(tween(1300, easing = LinearEasing)), label = "angle")
    val pulse by sweep.animateFloat(0.85f, 1.15f, infiniteRepeatable(tween(1600), RepeatMode.Reverse), label = "pulse")

    Column(horizontalAlignment = Alignment.CenterHorizontally, modifier = Modifier.fillMaxWidth().padding(top = 12.dp, bottom = 4.dp)) {
        Box(contentAlignment = Alignment.Center, modifier = Modifier.size(236.dp)) {
            // Parlama
            Canvas(Modifier.fillMaxSize()) {
                val glow = if (phase == VpnState.Phase.Connected) 0.30f else if (spinning || ui.measuring) 0.22f else 0.13f
                drawCircle(Brush.radialGradient(
                    0f to ringColor.copy(alpha = glow), 0.62f to ringColor.copy(alpha = glow / 3), 1f to Color.Transparent,
                ))
                drawCircle(ringColor.copy(alpha = 0.10f), radius = size.minDimension / 2 * (if (phase == VpnState.Phase.Off) pulse.coerceAtMost(1f) else 1f) - 2f, style = Stroke(1.dp.toPx()))
            }
            Box(
                contentAlignment = Alignment.Center,
                modifier = Modifier
                    .size(172.dp)
                    .clip(CircleShape)
                    .background(Brush.radialGradient(listOf(Color(0xFF18405A), Color(0xFF0D2233), Color(0xFF0A1826))))
                    .border(1.dp, Color(0xFF24405A), CircleShape)
                    .clickable(enabled = ui.list != null, onClick = onClick)
                    .semantics { contentDescription = title },
            ) {
                Canvas(Modifier.size(160.dp)) {
                    val w = 5.dp.toPx()
                    drawArc(Color(0xFF1A2D42), 0f, 360f, false, style = Stroke(w))
                    if (spinning) {
                        drawArc(ringColor, angle - 90f, 90f, false, style = Stroke(w, cap = StrokeCap.Round))
                    } else if (progress > 0f || phase == VpnState.Phase.Failed) {
                        drawArc(ringColor, -90f, if (phase == VpnState.Phase.Failed) 360f else 360f * progress, false, style = Stroke(w, cap = StrokeCap.Round))
                    }
                }
                when (phase) {
                    VpnState.Phase.Connected -> Icon(Icons.Filled.Check, null, tint = Palette.Mint, modifier = Modifier.size(62.dp))
                    VpnState.Phase.Failed -> Icon(Icons.Filled.Close, null, tint = Palette.Red, modifier = Modifier.size(58.dp))
                    else -> Icon(painterResource(R.drawable.ic_bolt), null, tint = if (ui.list == null) Palette.Dim else Palette.Mint, modifier = Modifier.size(58.dp))
                }
            }
        }
        Spacer(Modifier.height(6.dp))
        Text(title, fontSize = 26.sp, fontWeight = FontWeight.Bold, color = Palette.Text)
        if (phase == VpnState.Phase.Connected && vpn.connectedSince > 0) {
            val elapsed by produceState(0L, vpn.connectedSince) {
                while (true) { value = (SystemClock.elapsedRealtime() - vpn.connectedSince) / 1000; delay(1000) }
            }
            Text(
                String.format("%02d:%02d:%02d", elapsed / 3600, elapsed / 60 % 60, elapsed % 60) +
                    "   ↓ ${bytesText(vpn.bytesIn)}   ↑ ${bytesText(vpn.bytesOut)}",
                fontSize = 14.sp, color = Palette.Mint, fontWeight = FontWeight.SemiBold,
            )
        }
        Spacer(Modifier.height(4.dp))
        Text(subtitle, fontSize = 14.sp, color = Palette.Muted, textAlign = TextAlign.Center, modifier = Modifier.padding(horizontal = 12.dp))
    }
}

@Composable
private fun SelectedCard(server: Server?, latency: Latency?, vpn: VpnState, canMeasure: Boolean, onFindFastest: () -> Unit) {
    Column(
        Modifier.fillMaxWidth().padding(top = 8.dp).clip(RoundedCornerShape(20.dp))
            .background(Brush.verticalGradient(listOf(Color(0xFF112236), Color(0xFF0E1B2B))))
            .border(1.dp, Color(0xFF23415C), RoundedCornerShape(20.dp)).padding(16.dp),
    ) {
        if (server == null) {
            Text("Sunucu seçilmedi", fontWeight = FontWeight.SemiBold, color = Palette.Text)
            Text("Ortadaki düğme en hızlısını bulur; aşağıdan ülke de seçebilirsin.", fontSize = 13.sp, color = Palette.Muted)
        } else {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(server.flag, fontSize = 36.sp)
                Spacer(Modifier.width(12.dp))
                Column(Modifier.weight(1f)) {
                    Text(server.countryName, fontSize = 18.sp, fontWeight = FontWeight.Bold, color = Palette.Text, maxLines = 1, overflow = TextOverflow.Ellipsis)
                    Text("${server.host} · ${server.proto.uppercase()} ${server.port}", fontSize = 12.5.sp, color = Palette.Dim, maxLines = 1, overflow = TextOverflow.Ellipsis)
                }
                LatencyText(latency, big = true)
            }
            Spacer(Modifier.height(10.dp))
            Meta(server)
        }
        Spacer(Modifier.height(12.dp))
        OutlinedButton(
            onClick = onFindFastest, enabled = canMeasure,
            modifier = Modifier.fillMaxWidth().height(46.dp), shape = RoundedCornerShape(14.dp),
            border = BorderStroke(1.dp, Palette.Line2),
        ) {
            Icon(painterResource(R.drawable.ic_bolt), null, tint = Palette.Mint, modifier = Modifier.size(18.dp))
            Spacer(Modifier.width(8.dp))
            Text(
                when {
                    vpn.phase == VpnState.Phase.Connected -> "Bağlıyken ölçülemez"
                    server == null -> "En hızlı sunucuyu bul"
                    else -> "En hızlı sunucuyu yeniden bul"
                },
                color = Palette.Text,
            )
        }
    }
}

@Composable
private fun ListHeader(ui: UiState, count: Int, onSort: (SortMode) -> Unit) {
    var open by remember { mutableStateOf(false) }
    Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.fillMaxWidth().padding(top = 18.dp)) {
        Text("Sunucular", fontSize = 20.sp, fontWeight = FontWeight.Bold, color = Palette.Text)
        Text("  ($count)", fontSize = 15.sp, color = Palette.Dim, fontWeight = FontWeight.SemiBold)
        Spacer(Modifier.weight(1f))
        Box {
            OutlinedButton(onClick = { open = true }, shape = RoundedCornerShape(12.dp), border = BorderStroke(1.dp, Palette.Line2)) {
                Text(ui.sort.label, color = Palette.Text, fontSize = 13.5.sp)
                Icon(Icons.Filled.KeyboardArrowDown, null, tint = Palette.Muted)
            }
            DropdownMenu(expanded = open, onDismissRequest = { open = false }) {
                SortMode.entries.forEach { m ->
                    DropdownMenuItem(text = { Text(m.label) }, onClick = { open = false; onSort(m) })
                }
            }
        }
    }
}

@Composable
private fun CountryChips(ui: UiState, onPick: (String?) -> Unit) {
    val servers = ui.list?.servers.orEmpty()
    val counts = servers.groupingBy { it.countryCode }.eachCount().entries.sortedByDescending { it.value }
    LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        item {
            Chip("Tümü", servers.size, ui.country == null) { onPick(null) }
        }
        items(counts, key = { it.key }) { (cc, n) ->
            val sample = servers.first { it.countryCode == cc }
            Chip("${sample.flag} ${sample.countryName}", n, ui.country == cc) { onPick(cc) }
        }
    }
}

@Composable
private fun Chip(label: String, n: Int, selected: Boolean, onClick: () -> Unit) {
    FilterChip(
        selected = selected, onClick = onClick,
        label = { Text("$label  $n", fontSize = 13.5.sp) },
        shape = RoundedCornerShape(50),
        colors = FilterChipDefaults.filterChipColors(
            containerColor = Palette.Card, labelColor = Palette.Text,
            selectedContainerColor = Palette.Text, selectedLabelColor = Color(0xFF08111D),
        ),
        border = FilterChipDefaults.filterChipBorder(enabled = true, selected = selected, borderColor = Palette.Line),
    )
}

@Composable
private fun ServerRow(s: Server, latency: Latency?, active: Boolean, onClick: () -> Unit) {
    Row(
        verticalAlignment = Alignment.CenterVertically,
        modifier = Modifier.fillMaxWidth().clip(RoundedCornerShape(16.dp))
            .background(if (active) Color(0xFF10251F) else Palette.Card)
            .border(1.dp, if (active) Palette.Mint.copy(alpha = 0.5f) else Palette.Line, RoundedCornerShape(16.dp))
            .clickable(onClick = onClick)
            .padding(horizontal = 14.dp, vertical = 12.dp),
    ) {
        Text(s.flag, fontSize = 26.sp)
        Spacer(Modifier.width(12.dp))
        Column(Modifier.weight(1f)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(s.countryName, fontWeight = FontWeight.SemiBold, fontSize = 15.sp, color = Palette.Text,
                    maxLines = 1, overflow = TextOverflow.Ellipsis, modifier = Modifier.weight(1f, fill = false))
                Spacer(Modifier.width(8.dp))
                Text("${s.proto.uppercase()} ${s.port}", fontSize = 10.5.sp, fontWeight = FontWeight.Bold, color = Palette.Sky,
                    modifier = Modifier.clip(RoundedCornerShape(6.dp)).background(Palette.Sky.copy(alpha = 0.1f)).padding(horizontal = 6.dp, vertical = 2.dp))
            }
            Text(s.host, fontSize = 12.sp, color = Palette.Dim, maxLines = 1, overflow = TextOverflow.Ellipsis)
            Spacer(Modifier.height(3.dp))
            Meta(s, compact = true)
        }
        Spacer(Modifier.width(8.dp))
        LatencyText(latency)
    }
}

@Composable
private fun Meta(s: Server, compact: Boolean = false) {
    Row(horizontalArrangement = Arrangement.spacedBy(14.dp)) {
        Text("⚡ ${speedText(s.speedBps)}", fontSize = 12.5.sp, color = Palette.Muted)
        Text("👥 ${s.sessions} kişi", fontSize = 12.5.sp, color = Palette.Muted)
        if (!compact) Text("⏱ ${uptimeText(s.uptimeMs)}", fontSize = 12.5.sp, color = Palette.Muted)
    }
}

@Composable
private fun LatencyText(l: Latency?, big: Boolean = false) {
    val (text, color) = when (l) {
        null -> "—" to Palette.Dim
        Latency.Unreachable -> "yok" to Palette.Red
        is Latency.Ms -> "${l.ms} ms" to when {
            l.ms < 120 -> Palette.Mint
            l.ms < 250 -> Palette.Amber
            else -> Palette.Orange
        }
    }
    Text(text, color = color, fontWeight = FontWeight.Bold, fontSize = if (big) 22.sp else 13.5.sp)
}

@Composable
private fun EmptyState(ui: UiState, onRetry: () -> Unit) {
    Column(
        horizontalAlignment = Alignment.CenterHorizontally,
        modifier = Modifier.fillMaxWidth().padding(top = 16.dp).clip(RoundedCornerShape(18.dp))
            .border(1.dp, Palette.Line2, RoundedCornerShape(18.dp)).padding(20.dp),
    ) {
        Text(
            if (ui.loadFailed) "Sunucu listesi alınamadı." else "Sunucu listesi yükleniyor…",
            color = Palette.Muted, textAlign = TextAlign.Center,
        )
        if (ui.loadFailed && ui.loadProblems.isNotEmpty()) {
            Spacer(Modifier.height(8.dp))
            Text(ui.loadProblems.joinToString("\n"), fontSize = 12.sp, color = Palette.Dim, textAlign = TextAlign.Center)
        }
        if (ui.loadFailed) {
            Spacer(Modifier.height(10.dp))
            OutlinedButton(onClick = onRetry, enabled = !ui.loading) {
                Text(if (ui.loading) "Deneniyor…" else "Tekrar dene", color = Palette.Text)
            }
        }
    }
}

@Composable
private fun Notes() {
    val uri = LocalUriHandler.current
    Column(
        Modifier.fillMaxWidth().padding(top = 22.dp).clip(RoundedCornerShape(18.dp)).background(Palette.Card)
            .border(1.dp, Palette.Line, RoundedCornerShape(18.dp)).padding(18.dp),
        verticalArrangement = Arrangement.spacedBy(8.dp),
    ) {
        Text("Bilmen gerekenler", fontWeight = FontWeight.Bold, fontSize = 16.sp, color = Palette.Text)
        Note("Sunucular VPN Gate gönüllülerine ait (Tsukuba Üniversitesi projesi): ücretsiz, üyeliksiz, sınırsız. Engelli siteleri açmak için birebir; ama gizlilik aracı değil, bağlantı kayıtları 2 hafta tutuluyor.")
        Note("Sunucuyu çalıştıran kişi trafiğini görebilir. Şifre ve kart bilgisini sadece https sitelere gir.")
        Note("Gecikme senin internetinden ölçülür. Bir sunucu 25 saniyede bağlanmazsa sıradaki en hızlısı denenir.")
        Text(
            "Bu uygulama OpenVPN for Android'in (ics-openvpn, Arne Schwabe) motorunu kullanır ve GPLv2 ile açık kaynaktır. Kaynak kodu →",
            fontSize = 12.5.sp, color = Palette.Sky,
            modifier = Modifier.clickable { uri.openUri("https://github.com/EnesTheHacker/site/tree/main/android") },
        )
    }
}

@Composable
private fun Note(text: String) {
    Row {
        Text("•  ", color = Palette.Dim, fontSize = 13.5.sp)
        Text(text, color = Palette.Muted, fontSize = 13.5.sp)
    }
}

/** Bağlantı günlüğü: bağlanılamadığında nedenini görmek, kopyalamak ya da paylaşmak için. */
@Composable
private fun LogDialog(onClose: () -> Unit) {
    val context = LocalContext.current
    var text by remember { mutableStateOf(VpnLog.text(context)) }
    val scroll = rememberScrollState()
    LaunchedEffect(Unit) {
        while (true) {
            delay(1_000)
            text = VpnLog.text(context)
        }
    }
    // Sona yakınken yeni satırlar gelince aşağı kay.
    LaunchedEffect(Unit) {
        var lastMax = -1
        snapshotFlow { scroll.maxValue }.collect { max ->
            if (lastMax < 0 || scroll.value >= lastMax - 48) scroll.scrollTo(max)
            lastMax = max
        }
    }
    AlertDialog(
        onDismissRequest = onClose,
        containerColor = Palette.Card,
        titleContentColor = Palette.Text,
        textContentColor = Palette.Muted,
        title = { Text("Bağlantı günlüğü", fontWeight = FontWeight.Bold) },
        text = {
            SelectionContainer {
                Text(
                    text, fontFamily = FontFamily.Monospace, fontSize = 11.sp, lineHeight = 15.sp,
                    modifier = Modifier.fillMaxWidth().heightIn(max = 440.dp).verticalScroll(scroll),
                )
            }
        },
        confirmButton = {
            TextButton(onClick = {
                val send = Intent(Intent.ACTION_SEND).setType("text/plain")
                    .putExtra(Intent.EXTRA_SUBJECT, "Tünel VPN günlüğü")
                    .putExtra(Intent.EXTRA_TEXT, VpnLog.text(context))
                runCatching { context.startActivity(Intent.createChooser(send, "Günlüğü paylaş")) }
            }) { Text("Paylaş", color = Palette.Mint) }
        },
        dismissButton = {
            Row {
                TextButton(onClick = {
                    val cm = context.getSystemService(ClipboardManager::class.java)
                    cm?.setPrimaryClip(ClipData.newPlainText("Tünel VPN günlüğü", VpnLog.text(context)))
                }) { Text("Kopyala", color = Palette.Text) }
                TextButton(onClick = onClose) { Text("Kapat", color = Palette.Text) }
            }
        },
    )
}
