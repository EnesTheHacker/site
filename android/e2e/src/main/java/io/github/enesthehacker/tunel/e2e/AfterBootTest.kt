package io.github.enesthehacker.tunel.e2e

import androidx.test.ext.junit.runners.AndroidJUnit4
import org.junit.Test
import org.junit.runner.RunWith

/** "Her zaman açık VPN" seçiliyken telefon yeniden açıldı: kimse dokunmadan bağlanmalı. */
@RunWith(AndroidJUnit4::class)
class AfterBootTest {
    @Test
    fun connectsByItself() {
        Phone.eventually("VPN'in kendiliğinden açılması (adres: ${Phone.seenAs()})", 90) { Phone.seenAs() == TUNNEL_IP }
        Phone.openApp()
        Phone.see("Bağlı")
        Phone.screenshot("12-yeniden-acilinca")
    }
}
