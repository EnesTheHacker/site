package io.github.enesthehacker.tunel.vpn

import android.content.Context
import de.blinkt.openvpn.core.VpnStatus
import io.github.enesthehacker.tunel.CrashLog
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

/**
 * Bağlantı günlüğü: OpenVPN motorunun kayıtları (motor ayrı süreçte çalışır, kayıtlar
 * StatusListener ile bu sürece de gelir) ve uygulamanın kendi notları (liste, denemeler).
 * Bir sunucuya neden bağlanılamadığını görmek için. Son çökme varsa en başta gösterilir ([CrashLog]).
 */
object VpnLog {
    private const val MAX_LINES = 400

    /** Uygulamanın kendi notu; motor kayıtlarıyla aynı yere düşer. */
    fun note(text: String) {
        runCatching { VpnStatus.logInfo("Tünel: $text") }
    }

    fun text(context: Context): String {
        val items = runCatching { VpnStatus.getlogbuffer() }.getOrNull().orEmpty()
        val time = SimpleDateFormat("HH:mm:ss", Locale.ROOT)
        val lines = items.asList()
            .filter { it.logLevel != VpnStatus.LogLevel.DEBUG && it.logLevel != VpnStatus.LogLevel.VERBOSE }
            .takeLast(MAX_LINES)
            .mapNotNull { item ->
                val mark = when (item.logLevel) {
                    VpnStatus.LogLevel.ERROR -> "HATA "
                    VpnStatus.LogLevel.WARNING -> "UYARI "
                    else -> ""
                }
                val msg = runCatching { item.getString(context) }.getOrNull()?.takeIf { it.isNotBlank() } ?: return@mapNotNull null
                "${time.format(Date(item.logtime))} $mark$msg"
            }
        val log = lines.joinToString("\n").ifEmpty { "Henüz kayıt yok. Bir sunucuya bağlanmayı deneyince burada görünür." }
        return CrashLog.read(context)?.let { "$it\n\n$log" } ?: log
    }
}
