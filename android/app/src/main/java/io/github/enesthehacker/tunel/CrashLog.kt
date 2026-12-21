package io.github.enesthehacker.tunel

import android.app.ActivityManager
import android.app.ApplicationExitInfo
import android.content.Context
import android.os.Build
import androidx.annotation.RequiresApi
import java.io.File
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

/**
 * Uygulama çökerse nedenini saklar; günlüğün başında görünür ve paylaşılabilir.
 * Android'in "sürekli duruyor" penceresi neden göstermiyor.
 */
object CrashLog {
    private const val FILE = "son-cokme.txt"

    /** Bağlantı motoru (Go) çökerse Java'ya haber gitmez; motor nedeni bu dosyaya yazar. */
    const val ENGINE_FILE = "motor-cokme.txt"

    private const val MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000L
    private const val MAX_LINES = 60

    private class Handler(val context: Context, val next: Thread.UncaughtExceptionHandler?) : Thread.UncaughtExceptionHandler {
        override fun uncaughtException(t: Thread, e: Throwable) {
            runCatching { save(context, "uygulama, ${t.name}", System.currentTimeMillis(), e.stackTraceToString()) }
            next?.uncaughtException(t, e)
        }
    }

    fun install(context: Context) {
        val current = Thread.getDefaultUncaughtExceptionHandler()
        if (current is Handler) return
        Thread.setDefaultUncaughtExceptionHandler(Handler(context.applicationContext, current))
    }

    /** Geçen sefer motor çöktüyse dökümünü devralır. Motor dosyayı yeniden açmadan çağrılmalı. */
    fun collectEngine(context: Context) {
        runCatching {
            val f = File(context.filesDir, ENGINE_FILE)
            val dump = if (f.exists()) f.readText().trim() else ""
            if (dump.isNotEmpty()) save(context, "motor", f.lastModified(), dump)
            f.delete()
        }
    }

    private fun save(context: Context, where: String, at: Long, dump: String) {
        val short = dump.lineSequence().take(MAX_LINES).joinToString("\n")
        File(context.filesDir, FILE).writeText("Son çökme (${stamp(at)}, $where):\n$short\n")
    }

    /** Son 7 gündeki son çökme; yoksa null. */
    fun read(context: Context): String? {
        val f = File(context.filesDir, FILE)
        if (!f.exists() || System.currentTimeMillis() - f.lastModified() > MAX_AGE_MS) return null
        return runCatching { f.readText().trim() }.getOrNull()?.takeIf { it.isNotEmpty() }
    }

    /** Android'in uygulamayı son kapatma nedenleri: "arkada kapanıyor" sorunlarını gösterir. */
    fun exits(context: Context): String? {
        if (Build.VERSION.SDK_INT < 30) return null
        return runCatching { recentExits(context) }.getOrNull()?.takeIf { it.isNotEmpty() }
    }

    @RequiresApi(30)
    private fun recentExits(context: Context): String {
        val am = context.getSystemService(ActivityManager::class.java)
        return am.getHistoricalProcessExitReasons(null, 0, 3)
            .filter { System.currentTimeMillis() - it.timestamp < MAX_AGE_MS }
            .joinToString("\n") { "Kapanma (${stamp(it.timestamp)}): ${reason(it.reason)}${it.description?.let { d -> ", $d" }.orEmpty()}" }
    }

    @RequiresApi(30)
    private fun reason(code: Int) = when (code) {
        ApplicationExitInfo.REASON_CRASH -> "uygulama çöktü"
        ApplicationExitInfo.REASON_CRASH_NATIVE -> "motor çöktü"
        ApplicationExitInfo.REASON_ANR -> "uygulama dondu"
        ApplicationExitInfo.REASON_LOW_MEMORY -> "bellek yetmedi"
        ApplicationExitInfo.REASON_USER_REQUESTED -> "elle kapatıldı"
        ApplicationExitInfo.REASON_SIGNALED -> "telefon kapattı"
        ApplicationExitInfo.REASON_EXCESSIVE_RESOURCE_USAGE -> "çok kaynak kullandı"
        else -> "neden $code"
    }

    fun stamp(at: Long): String = SimpleDateFormat("dd.MM HH:mm:ss", Locale.ROOT).format(Date(at))
}
