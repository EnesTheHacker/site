package io.github.enesthehacker.tunel.activities

import android.Manifest
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Color
import android.net.Uri
import android.net.VpnService
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import android.widget.Toast
import androidx.activity.ComponentActivity
import androidx.activity.SystemBarStyle
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.runtime.getValue
import androidx.core.content.edit
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import io.github.enesthehacker.tunel.ui.App
import io.github.enesthehacker.tunel.ui.HelpActions
import io.github.enesthehacker.tunel.vpn.Tunnel
import io.github.enesthehacker.tunel.vpn.VpnLog
import io.github.enesthehacker.tunel.vpn.Why

/** Paketi ve adı 1.x'teki gibi kalmalı: değişirse ana ekrandaki simge güncellemede kaybolur. */
class MainActivity : ComponentActivity() {
    private val vpnPermission = registerForActivityResult(ActivityResultContracts.StartActivityForResult()) {
        if (it.resultCode == RESULT_OK) start() else Tunnel.fail(Why.NoPermission)
    }

    // Reddedilirse de VPN çalışır; yalnızca bildirimi görünmez.
    private val notificationPermission = registerForActivityResult(ActivityResultContracts.RequestPermission()) {}

    override fun onCreate(savedInstanceState: Bundle?) {
        // Uygulama hep koyu: saat ve pil simgeleri telefonun açık temasında da görünsün.
        val bars = SystemBarStyle.dark(Color.TRANSPARENT)
        enableEdgeToEdge(bars, bars)
        super.onCreate(savedInstanceState)
        val help = HelpActions({ Tunnel.switchPath(this) }, ::openSettings, ::share, ::copy)
        setContent {
            val state by Tunnel.state.collectAsStateWithLifecycle()
            App(state, ::connect, { Tunnel.disconnect(this) }, help)
        }
    }

    private fun connect() {
        try {
            // Android ilk seferde kullanıcıya VPN izni sorar; verilmişse null döner.
            val question = VpnService.prepare(this)
            if (question == null) start() else vpnPermission.launch(question)
        } catch (e: RuntimeException) {
            VpnLog.note("VPN izni sorulamadı: $e")
            Tunnel.fail(Why.Android)
        }
    }

    private fun start() {
        Tunnel.connect(this)
        askNotificationsOnce()
    }

    private fun askNotificationsOnce() {
        if (Build.VERSION.SDK_INT < 33) return
        val permission = Manifest.permission.POST_NOTIFICATIONS
        val prefs = getSharedPreferences("tunel", MODE_PRIVATE)
        if (checkSelfPermission(permission) == PackageManager.PERMISSION_GRANTED || prefs.getBoolean("bildirim_soruldu", false)) return
        prefs.edit { putBoolean("bildirim_soruldu", true) }
        notificationPermission.launch(permission)
    }

    private fun openSettings() = open(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", packageName, null)))

    private fun share(text: String) {
        val send = Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, text)
        open(Intent.createChooser(send, "Günlüğü paylaş"))
    }

    private fun open(intent: Intent) {
        runCatching { startActivity(intent) }.onFailure {
            VpnLog.note("Pencere açılamadı: $it")
            toast("Açılamadı")
        }
    }

    private fun copy(text: String) {
        getSystemService(ClipboardManager::class.java).setPrimaryClip(ClipData.newPlainText("Tünel günlüğü", text))
        if (Build.VERSION.SDK_INT < 33) toast("Kopyalandı") // 13 ve sonrası kendisi gösteriyor
    }

    private fun toast(text: String) = Toast.makeText(this, text, Toast.LENGTH_SHORT).show()
}
