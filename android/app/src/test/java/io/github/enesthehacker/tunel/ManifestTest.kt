package io.github.enesthehacker.tunel

import android.content.Context
import android.content.pm.PackageManager
import androidx.test.core.app.ApplicationProvider
import androidx.test.ext.junit.runners.AndroidJUnit4
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.annotation.Config

/**
 * OpenVPN motorunun bağlanırken ihtiyaç duyduğu izinler birleşmiş manifest'te olmalı.
 * 1.0–1.2'de RECEIVE_BOOT_COMPLETED kaldırılmıştı: motor her bağlanmada kalıcı bir iş
 * planlıyor (keepVPNAlive, setPersisted) ve Android bu izin yoksa hata atıyor; :openvpn
 * süreci "sürekli duruyor"du. Robolectric bu kuralı uygulamadığı için burada denetleniyor.
 */
@RunWith(AndroidJUnit4::class)
@Config(sdk = [36])
class ManifestTest {
    @Test
    fun keepsPermissionsTheEngineNeeds() {
        val ctx = ApplicationProvider.getApplicationContext<Context>()
        @Suppress("DEPRECATION")
        val info = ctx.packageManager.getPackageInfo(ctx.packageName, PackageManager.GET_PERMISSIONS)
        val have = info.requestedPermissions.orEmpty().toSet()
        val need = listOf(
            "android.permission.INTERNET",
            "android.permission.ACCESS_NETWORK_STATE",
            "android.permission.RECEIVE_BOOT_COMPLETED",
            "android.permission.FOREGROUND_SERVICE",
            "android.permission.FOREGROUND_SERVICE_SPECIAL_USE",
            "android.permission.POST_NOTIFICATIONS",
        )
        val missing = need - have
        assertTrue("eksik izinler: $missing", missing.isEmpty())
    }
}
