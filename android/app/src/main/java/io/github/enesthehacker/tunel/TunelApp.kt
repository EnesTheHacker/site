package io.github.enesthehacker.tunel

import android.app.Application
import android.content.Context
import android.os.Build
import de.blinkt.openvpn.core.ICSOpenVPNApplication
import java.io.File
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

/**
 * Uygulama sınıfı: OpenVPN motorununkiyle aynı (iki süreçte de çalışır: ekran ve :openvpn),
 * ek olarak çökmeleri kaydeder. Bir süreç çökerse nedeni bağlantı günlüğünün başında görünür
 * ve paylaşılabilir; telefonun "sürekli duruyor" penceresi neden göstermiyor.
 */
class TunelApp : ICSOpenVPNApplication() {
    override fun onCreate() {
        CrashLog.install(this)
        super.onCreate()
    }
}

object CrashLog {
    private const val FILE = "son-cokme.txt"
    private const val MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000L

    private class Handler(val context: Context, val next: Thread.UncaughtExceptionHandler?) : Thread.UncaughtExceptionHandler {
        override fun uncaughtException(t: Thread, e: Throwable) {
            runCatching { record(context, t, e) }
            next?.uncaughtException(t, e)
        }
    }

    fun install(context: Context) {
        val current = Thread.getDefaultUncaughtExceptionHandler()
        if (current is Handler) return
        Thread.setDefaultUncaughtExceptionHandler(Handler(context.applicationContext ?: context, current))
    }

    fun record(context: Context, t: Thread, e: Throwable) {
        val process = if (Build.VERSION.SDK_INT >= 28) Application.getProcessName().substringAfter(':', "ekran") else "?"
        val time = SimpleDateFormat("dd.MM HH:mm:ss", Locale.ROOT).format(Date())
        val trace = e.stackTraceToString().lineSequence().take(40).joinToString("\n")
        File(context.filesDir, FILE).writeText("Son çökme ($time, $process süreci, ${t.name}):\n$trace\n")
    }

    /** Son 7 gündeki son çökme, yoksa null. */
    fun read(context: Context): String? {
        val f = File(context.filesDir, FILE)
        if (!f.exists() || System.currentTimeMillis() - f.lastModified() > MAX_AGE_MS) return null
        return runCatching { f.readText().trim() }.getOrNull()?.takeIf { it.isNotEmpty() }
    }
}
