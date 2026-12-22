package io.github.enesthehacker.tunel.ui

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.selection.SelectionContainer
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.produceState
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import io.github.enesthehacker.tunel.BuildConfig
import io.github.enesthehacker.tunel.R
import io.github.enesthehacker.tunel.vpn.TunnelState
import io.github.enesthehacker.tunel.vpn.VpnLog
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

class HelpActions(
    val switchPath: () -> Unit,
    val openSettings: () -> Unit,
    val share: (String) -> Unit,
    val copy: (String) -> Unit,
)

/** "Sorun mu var?" sayfası. */
@OptIn(ExperimentalLayoutApi::class)
@Composable
fun HelpPage(state: TunnelState, actions: HelpActions, onBack: () -> Unit, onLicenses: () -> Unit) {
    val context = LocalContext.current
    val log by produceState("", state) { value = withContext(Dispatchers.IO) { VpnLog.text(context) } }
    Page("Sorun mu var?", onBack) {
        Column(
            Modifier.verticalScroll(rememberScrollState()).padding(horizontal = 24.dp).padding(bottom = 24.dp),
            verticalArrangement = Arrangement.spacedBy(28.dp),
        ) {
            if (state is TunnelState.On || state is TunnelState.Reconnecting) {
                Section("Siteler açılmıyor ya da yavaş", "Aynı ağa başka bir yoldan bağlanmayı dene.") {
                    Action("Başka yoldan bağlan", actions.switchPath, enabled = state is TunnelState.On)
                }
            } else {
                Section("Bağlanmıyor", "Başka bir VPN uygulaması açıksa kapat. Wi-Fi'daysan mobil veriyi, mobil verideysen Wi-Fi'ı dene.")
            }
            Section(
                "Arkada kendiliğinden kapanıyor",
                "Bazı telefonlar arkadaki uygulamaları kapatır. Uygulama ayarlarında pil kısıtlamasını kaldır. Xiaomi'de: otomatik başlatmayı aç, pil tasarrufunda \"Kısıtlama yok\"u seç.",
            ) {
                Action("Uygulama ayarları", actions.openSettings)
            }
            Section(
                "Bilmen gerekenler",
                "İnternet sağlayıcın hangi sitelere girdiğini göremez; trafiğin Cloudflare'den geçer. " +
                    "Ülken değişmez: siteler seni yine bulunduğun ülkede görür.",
            )
            Section("Günlük", "Sorun çözülmezse bunu gönder. Girdiğin siteler burada yazmaz.") {
                FlowRow(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                    Action("Paylaş", { actions.share(log) })
                    Action("Kopyala", { actions.copy(log) })
                }
                SelectionContainer {
                    Text(
                        log,
                        Modifier.fillMaxWidth().clip(RoundedCornerShape(12.dp)).background(Palette.Card).padding(12.dp),
                        color = Palette.Muted,
                        fontFamily = FontFamily.Monospace,
                        fontSize = 11.sp,
                        lineHeight = 16.sp,
                    )
                }
            }
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text("Sürüm ${BuildConfig.VERSION_NAME}", Modifier.weight(1f), color = Palette.Muted, fontSize = 14.sp)
                TextButton(onLicenses) { Text("Açık kaynak lisansları") }
            }
        }
    }
}

/** Kullanılan açık kaynak parçaların lisans metinleri (assets/lisanslar.txt). */
@Composable
fun LicensesPage(onBack: () -> Unit) {
    val context = LocalContext.current
    val parts by produceState(emptyList<String>()) {
        value = withContext(Dispatchers.IO) {
            context.assets.open("lisanslar.txt").bufferedReader().use { it.readText() }.split("\n\n")
        }
    }
    Page("Açık kaynak lisansları", onBack) {
        LazyColumn(Modifier.padding(horizontal = 24.dp)) {
            items(parts) {
                Text(it, Modifier.padding(bottom = 12.dp), color = Palette.Muted, fontSize = 12.sp, lineHeight = 17.sp)
            }
        }
    }
}

@Composable
private fun Page(title: String, onBack: () -> Unit, content: @Composable () -> Unit) {
    BackHandler(onBack = onBack)
    Column(Modifier.fillMaxSize()) {
        Row(Modifier.padding(8.dp), verticalAlignment = Alignment.CenterVertically) {
            IconButton(onBack) { Icon(painterResource(R.drawable.ic_back), contentDescription = "Geri", tint = Palette.Text) }
            Text(title, Modifier.padding(start = 4.dp), color = Palette.Text, fontSize = 20.sp, fontWeight = FontWeight.SemiBold)
        }
        content()
    }
}

@Composable
private fun Section(title: String, body: String, extra: @Composable ColumnScope.() -> Unit = {}) {
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        Text(title, color = Palette.Text, fontSize = 17.sp, lineHeight = 23.sp, fontWeight = FontWeight.SemiBold)
        Text(body, color = Palette.Muted, fontSize = 15.sp, lineHeight = 21.sp)
        extra()
    }
}

@Composable
private fun Action(label: String, onClick: () -> Unit, enabled: Boolean = true) {
    OutlinedButton(onClick, enabled = enabled, colors = ButtonDefaults.outlinedButtonColors(contentColor = Palette.Mint)) { Text(label) }
}
