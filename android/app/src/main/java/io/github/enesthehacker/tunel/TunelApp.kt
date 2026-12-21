package io.github.enesthehacker.tunel

import android.app.Application
import android.app.job.JobScheduler
import android.content.Context
import androidx.core.content.edit
import io.github.enesthehacker.tunel.vpn.VpnLog
import java.io.File

class TunelApp : Application() {
    override fun onCreate() {
        super.onCreate()
        removeVersion1(this)
        CrashLog.install(this)
        CrashLog.collectEngine(this)
        VpnLog.open(this)
    }
}

/**
 * 1.x'ten güncelleyenlerde eski OpenVPN motorundan kalan dosyaları ve zamanlanmış işi bir
 * kez temizler. İlk açılışta çalışır; 2.0'ın kendi dosyaları henüz yoktur.
 */
internal fun removeVersion1(context: Context) {
    val prefs = context.getSharedPreferences("tunel", Context.MODE_PRIVATE)
    if (prefs.getBoolean("eski_temizlendi", false)) return
    runCatching {
        context.getSystemService(JobScheduler::class.java)?.cancelAll()
        listOf(context.filesDir, context.cacheDir).forEach { dir ->
            dir.listFiles()?.forEach { it.deleteRecursively() }
        }
        File(context.applicationInfo.dataDir, "shared_prefs").list().orEmpty()
            .map { it.removeSuffix(".xml") }
            .filter { it != "tunel" }
            .forEach(context::deleteSharedPreferences)
    }
    prefs.edit { putBoolean("eski_temizlendi", true) }
}
