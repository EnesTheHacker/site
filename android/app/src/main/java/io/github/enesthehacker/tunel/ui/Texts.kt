package io.github.enesthehacker.tunel.ui

import io.github.enesthehacker.tunel.vpn.TunnelState
import io.github.enesthehacker.tunel.vpn.Why

/** Ana ekranda bir durum için yazanlar. */
data class Words(val title: String, val detail: String, val button: String)

fun words(state: TunnelState): Words = when (state) {
    TunnelState.Off -> Words("Bağlı değil", "Bağlanmak için düğmeye dokun.", "Bağlan")
    TunnelState.Connecting -> Words("Bağlanıyor…", "Birkaç saniye sürebilir.", "Vazgeç")
    is TunnelState.On -> Words("Bağlı", "", "Bağlantıyı kes") // cümlenin yerinde süre var
    is TunnelState.Reconnecting -> Words("Yeniden bağlanıyor…", "Bağlantı koptu, kendiliğinden yenileniyor.", "Bağlantıyı kes")
    is TunnelState.Failed -> failure(state.why)
}

/** İlk yollar cevap vermezse sıradakiler denenir; hepsi yarım dakikayı bulabilir. */
const val SLOW = "Biraz uzun sürüyor, başka yollar deneniyor. Yarım dakikayı bulabilir."

private fun failure(why: Why): Words {
    val (title, detail) = when (why) {
        Why.NoInternet -> "İnternet yok" to
            "Wi-Fi'ı ya da mobil veriyi açıp tekrar dene."
        Why.RateLimited -> "Biraz bekle" to
            "Cloudflare şu an yeni kayıt almıyor. Birkaç dakika sonra ya da başka bir ağdan tekrar dene."
        Why.NoCloudflare -> "Cloudflare'e ulaşılamadı" to
            "Wi-Fi'daysan mobil veriye, mobil verideysen Wi-Fi'a geçip tekrar dene."
        Why.Blocked -> "Bağlanılamadı" to
            "Bu ağ bütün yolları engelliyor olabilir. Wi-Fi'daysan mobil veriye, mobil verideysen Wi-Fi'a geçip tekrar dene."
        Why.NoPermission -> "VPN izni gerekiyor" to
            "Tekrar dene'ye dokun, açılan pencerede Tamam'ı seç."
        Why.TakenOver -> "Bağlantı kesildi" to
            "Başka bir VPN uygulaması açıldı ya da VPN izni kaldırıldı."
        Why.Android -> "Bir sorun çıktı" to
            "Telefon VPN'i açamadı. Tekrar dene; olmazsa telefonu kapatıp aç."
    }
    return Words(title, detail, "Tekrar dene")
}

/** 65 sn → "1:05", 3700 sn → "1:01:40". */
fun duration(ms: Long): String {
    val s = (ms / 1000).coerceAtLeast(0)
    return if (s < 3600) "%d:%02d".format(s / 60, s % 60) else "%d:%02d:%02d".format(s / 3600, s / 60 % 60, s % 60)
}
