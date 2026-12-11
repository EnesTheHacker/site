package io.github.enesthehacker.tunel.vpn

import android.content.Context
import androidx.test.core.app.ApplicationProvider
import androidx.test.ext.junit.runners.AndroidJUnit4
import io.github.enesthehacker.tunel.data.ServerList
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.annotation.Config

/**
 * VPN Gate profillerinin OpenVPN motoruna doğru aktarıldığını dener: motorun kendi
 * denetimi hata bulmamalı ve motorun OpenVPN'e vereceği ayar dosyası VPN Gate'in
 * istediği şifrelemeyi (AES-128-CBC) içermeli.
 */
@RunWith(AndroidJUnit4::class)
@Config(sdk = [36])
class VpnProfileTest {
    private val ctx = ApplicationProvider.getApplicationContext<Context>()
    private val list = ServerList.parse(
        javaClass.classLoader!!.getResource("vpngate/expected.json")!!.readText(),
    )!!

    @Test fun everySampleServerBecomesAValidProfile() {
        for (s in list.servers) {
            val p = VpnController.buildProfile(list, s)
            assertEquals(s.host, de.blinkt.openvpn.R.string.no_error_found, p.checkProfile(ctx))
            assertEquals(s.ip, p.mConnections.single().mServerName)
            assertEquals(s.port.toString(), p.mConnections.single().mServerPort)
            assertEquals(s.proto == "udp", p.mConnections.single().mUseUdp)

            val cfg = p.getConfigFile(ctx, false)
            assertTrue(cfg, cfg.contains("data-ciphers AES-256-GCM:AES-128-GCM:CHACHA20-POLY1305:AES-128-CBC"))
            assertTrue(cfg.contains("<ca>") && cfg.contains("<cert>") && cfg.contains("<key>"))
            for (bad in listOf("script-security", "\nup ", "6.6.6.6", "rm -rf")) assertFalse(bad, cfg.contains(bad))
        }
    }

    @Test fun usesPublicDnsAndFullTunnel() {
        val p = VpnController.buildProfile(list, list.servers.first())
        assertTrue(p.mOverrideDNS)
        assertEquals("1.1.1.1", p.mDNS1)
        assertTrue(p.mUseDefaultRoute)
        assertTrue(p.mName.startsWith("Tünel · "))
    }
}
