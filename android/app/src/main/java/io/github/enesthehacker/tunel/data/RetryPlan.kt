package io.github.enesthehacker.tunel.data

/**
 * Bağlantı yolu. Engeller çoğu zaman sunucuyu değil yolu (protokol/port) hedefler; bu yüzden
 * bir deneme olmazsa sıradaki deneme başka bir yoldan yapılır.
 * Sıra tercih sırasıdır: TCP 443 sıradan HTTPS trafiğine benzer ve en zor engellenendir.
 */
enum class Transport(val label: String) {
    Tcp443("TCP 443"),
    Udp("UDP"),
    Tcp("TCP"),
}

val Server.transport: Transport
    get() = when {
        proto != "tcp" -> Transport.Udp
        port == 443 -> Transport.Tcp443
        else -> Transport.Tcp
    }

/**
 * Bağlanma sırası: önce [first] (seçili sunucu), sonra her adımda henüz denenmemiş bir yolun
 * ([Transport] sırasıyla) en hızlı sunucusu; bütün yollar denendiyse kalanların en hızlısı.
 * [ranked] hızlıdan yavaşa sıralıdır.
 */
fun retryPlan(first: Server?, ranked: List<Server>, max: Int): List<Server> {
    val pool = (listOfNotNull(first) + ranked).distinctBy { it.key }
    val out = ArrayList<Server>()
    val used = HashSet<String>()
    val tried = HashSet<Transport>()
    while (out.size < max) {
        val left = pool.filter { it.key !in used }
        val next = (if (out.isEmpty()) null else left.filter { it.transport !in tried }.minByOrNull { it.transport.ordinal })
            ?: left.firstOrNull() ?: break
        out += next
        used += next.key
        tried += next.transport
    }
    return out
}
