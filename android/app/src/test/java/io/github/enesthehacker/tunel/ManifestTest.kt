package io.github.enesthehacker.tunel

import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.content.pm.ServiceInfo
import android.net.VpnService
import android.os.Build
import androidx.test.core.app.ApplicationProvider
import androidx.test.ext.junit.runners.AndroidJUnit4
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.annotation.Config

/** Birleşmiş manifest: eksik izin bağlanırken çökme, fazla izin de kullanıcıya boş yere korku demek. */
@RunWith(AndroidJUnit4::class)
@Config(sdk = [30, 36])
class ManifestTest {
    private val context: Context = ApplicationProvider.getApplicationContext()
    private val pm = context.packageManager

    @Test
    @Suppress("DEPRECATION")
    fun asksForExactlyTheNeededPermissions() {
        val asked = pm.getPackageInfo(context.packageName, PackageManager.GET_PERMISSIONS).requestedPermissions.orEmpty().toSet()
        val own = asked.filterNot { it.startsWith(context.packageName) } // AndroidX'in uygulama içi izni
        val needed = setOf(
            "android.permission.INTERNET",
            "android.permission.ACCESS_NETWORK_STATE",
            "android.permission.FOREGROUND_SERVICE",
            "android.permission.FOREGROUND_SERVICE_SPECIAL_USE",
            "android.permission.POST_NOTIFICATIONS",
        )
        val old = if (Build.VERSION.SDK_INT <= 30) setOf("android.permission.CHANGE_NETWORK_STATE") else emptySet()
        assertEquals(needed + old, own.toSet())
    }

    @Test
    @Suppress("DEPRECATION")
    fun androidCanStartTheVpnService() {
        val found = pm.queryIntentServices(Intent(VpnService.SERVICE_INTERFACE).setPackage(context.packageName), 0)
        val service = found.single().serviceInfo
        assertEquals("io.github.enesthehacker.tunel.vpn.TunnelService", service.name)
        assertEquals("android.permission.BIND_VPN_SERVICE", service.permission)
        assertFalse(service.exported)
        val info = pm.getServiceInfo(ComponentName(context, service.name), 0)
        assertEquals(ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE, info.foregroundServiceType)
    }

    /** Ad değişirse 1.x'ten güncelleyenlerin ana ekranındaki simge kaybolur. */
    @Test
    fun keepsTheLauncherActivityOfVersion1() {
        val launcher = pm.getLaunchIntentForPackage(context.packageName)!!
        assertEquals("io.github.enesthehacker.tunel.activities.MainActivity", launcher.component!!.className)
    }
}
