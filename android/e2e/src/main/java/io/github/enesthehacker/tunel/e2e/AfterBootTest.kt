package io.github.enesthehacker.tunel.e2e

import androidx.test.ext.junit.runners.AndroidJUnit4
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith

/** "Her zaman açık VPN" seçiliyken telefon yeniden açıldı: kimse dokunmadan bağlanmalı. */
@RunWith(AndroidJUnit4::class)
class AfterBootTest {
    @get:Rule
    val onFailure = OnFailure()

    @Test
    fun connectsByItself() {
        val chosen = Phone.shell("settings get secure always_on_vpn_app")
        check(chosen == APP) { "Android ayarı kaydetmemiş: $chosen" }
        Phone.eventuallyTunnelled(90)
        Phone.openApp()
        Phone.see("Bağlı")
        Phone.screenshot("12-yeniden-acilinca")
    }
}
