package io.github.enesthehacker.tunel.data

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class ServersTest {
    private val json = """
        {"v":1,"updated":"2026-12-11T08:42:16.123Z","source":"vpngate","count":3,
         "blocks":["<ca>\nAAA\n</ca>","<cert>\nBBB\n</cert>"],
         "servers":[
           {"h":"vpn1","ip":"1.2.3.4","cc":"tr","c":"Turkey","score":900,"ping":5,"speed":50000000,
            "sess":12,"up":3600000,"users":10,"proto":"tcp","port":443,"conf":"client\ndev tun\nproto tcp\nremote 1.2.3.4 443","b":[0,1]},
           {"h":"bad","ip":"","cc":"JP","conf":"client","b":[0]},
           {"h":"badblock","ip":"5.6.7.8","cc":"JP","conf":"client","b":[9]},
           {"h":"vpn2","ip":"9.9.9.9","cc":"JP","c":"Japan","score":100,"speed":1000,"sess":0,"proto":"udp","port":99999,"conf":"client","b":[0]}
         ]}
    """.trimIndent()

    @Test fun parsesValidRowsAndSkipsBrokenOnes() {
        val list = ServerList.parse(json)
        assertNotNull(list)
        list!!
        assertEquals(listOf("vpn1", "vpn2"), list.servers.map { it.host })
        val tr = list.servers[0]
        assertEquals("TR", tr.countryCode)
        assertEquals("tcp", tr.proto)
        assertEquals(443, tr.probePort)
        assertEquals("1.2.3.4:443/tcp", tr.key)
        val jp = list.servers[1]
        assertEquals("udp", jp.proto)
        assertEquals(1194, jp.port) // geçersiz port varsayılana döner
        assertEquals(443, jp.probePort)
        assertEquals(1_796_978_536_000L, list.updated)
    }

    @Test fun profileContainsConfigAndBlocks() {
        val list = ServerList.parse(json)!!
        val text = list.profileText(list.servers[0])
        assertTrue(text.startsWith("client\ndev tun"))
        assertTrue(text.contains("<ca>\nAAA\n</ca>\n<cert>\nBBB\n</cert>\n"))
    }

    @Test fun rejectsGarbage() {
        assertNull(ServerList.parse("not json"))
        assertNull(ServerList.parse("""{"blocks":[],"servers":[]}"""))
        assertNull(parseIsoTime("dün"))
    }

    @Test fun explainsNetworkErrors() {
        assertTrue(describe(java.net.UnknownHostException("www.vpngate.net")).contains("DNS"))
        assertTrue(describe(java.net.SocketTimeoutException()).startsWith("zaman aşımı"))
        assertTrue(describe(javax.net.ssl.SSLHandshakeException("reset")).startsWith("güvenli bağlantı"))
        assertEquals("HTTP 403", describe(HttpError(403)))
    }

    @Test fun formatsNumbers() {
        assertEquals("🇹🇷", flagEmoji("TR"))
        assertEquals("1 KB", bytesText(1536))
        assertEquals("50 Mbps", speedText(50_000_000))
    }
}
