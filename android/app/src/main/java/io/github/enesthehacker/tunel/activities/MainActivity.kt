package io.github.enesthehacker.tunel.activities

import android.Manifest
import android.content.pm.PackageManager
import android.net.VpnService
import android.os.Build
import android.os.Bundle
import android.widget.Toast
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.activity.viewModels
import io.github.enesthehacker.tunel.ui.MainScreen
import io.github.enesthehacker.tunel.ui.MainViewModel
import io.github.enesthehacker.tunel.ui.TunelTheme
import io.github.enesthehacker.tunel.vpn.VpnController

/**
 * Ana ekran. Bu sınıfın paketi ve adı (".activities.MainActivity") bilerek
 * böyle: OpenVPN motoru bildirime dokununca bu adı açar.
 */
class MainActivity : ComponentActivity() {
    private val vm: MainViewModel by viewModels { MainViewModel.Factory }

    private val vpnPermission = registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { r ->
        if (r.resultCode == RESULT_OK) vm.connect(this)
        else Toast.makeText(this, "VPN izni verilmedi, bağlanamıyorum.", Toast.LENGTH_LONG).show()
    }

    // Bildirim izni olmadan da bağlanır; sadece bağlantı bildirimi görünmez.
    private val notificationPermission = registerForActivityResult(ActivityResultContracts.RequestPermission()) {}

    override fun onCreate(savedInstanceState: Bundle?) {
        enableEdgeToEdge()
        super.onCreate(savedInstanceState)
        VpnController.init(this)
        setContent {
            TunelTheme {
                MainScreen(vm, onConnect = ::connect, onDisconnect = { vm.disconnect(this) })
            }
        }
    }

    private fun connect() {
        if (Build.VERSION.SDK_INT >= 33 &&
            checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
        ) {
            notificationPermission.launch(Manifest.permission.POST_NOTIFICATIONS)
        }
        // Android, bir uygulamanın VPN kurması için kullanıcıdan bir kez izin ister.
        val ask = VpnService.prepare(this)
        if (ask == null) vm.connect(this) else vpnPermission.launch(ask)
    }
}
