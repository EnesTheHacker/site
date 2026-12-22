package io.github.enesthehacker.tunel.vpn

import android.content.Context
import android.net.ConnectivityManager
import android.os.Build
import android.telephony.TelephonyManager
import io.github.enesthehacker.tunel.BuildConfig
import io.github.enesthehacker.tunel.CrashLog
import java.io.File
import java.io.RandomAccessFile

/**
 * Bağlantı günlüğü: hangi yol denendi, neden olmadı. Dosyada durur; uygulama kapansa da
 * kaybolmaz. Ziyaret edilen siteler yazılmaz.
 */
object VpnLog {
    private const val MAX_BYTES = 200_000L
    private const val SHOWN_LINES = 300

    private var file: File? = null

    @Synchronized
    fun open(context: Context) {
        file = File(context.filesDir, "gunluk.txt")
    }

    @Synchronized
    fun note(line: String) {
        val f = file ?: return
        runCatching {
            if (f.length() > MAX_BYTES) f.writeBytes(tail(f, MAX_BYTES / 2))
            f.appendText("${CrashLog.stamp(System.currentTimeMillis())}  $line\n")
        }
    }

    private fun tail(f: File, bytes: Long): ByteArray = RandomAccessFile(f, "r").use {
        it.seek((it.length() - bytes).coerceAtLeast(0))
        it.readLine() // yarım kalan ilk satırı atla
        ByteArray((it.length() - it.filePointer).toInt()).also(it::readFully)
    }

    /** Paylaşılacak metin: telefon bilgisi, varsa son çökme, son satırlar. */
    fun text(context: Context): String {
        val lines = synchronized(this) {
            runCatching { file?.readLines() }.getOrNull().orEmpty().takeLast(SHOWN_LINES)
        }
        return listOfNotNull(
            "Tünel ${BuildConfig.VERSION_NAME}, Android ${Build.VERSION.RELEASE} (${Build.VERSION.SDK_INT}), " +
                "${Build.MANUFACTURER} ${Build.MODEL}, ${internet(context)}",
            CrashLog.exits(context),
            CrashLog.read(context),
            lines.joinToString("\n").ifEmpty { "Henüz kayıt yok. Bağlanmayı deneyince burada görünür." },
        ).joinToString("\n\n")
    }

    private fun internet(context: Context): String {
        val cm = context.getSystemService(ConnectivityManager::class.java)
        val kind = cm.activeNetwork?.let { networkName(cm.getNetworkCapabilities(it)) } ?: "internet yok"
        val operator = runCatching { context.getSystemService(TelephonyManager::class.java)?.networkOperatorName }.getOrNull()
        return if (operator.isNullOrBlank()) kind else "$kind ($operator)"
    }
}
