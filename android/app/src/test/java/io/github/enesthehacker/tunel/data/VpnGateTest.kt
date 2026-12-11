package io.github.enesthehacker.tunel.data

import org.junit.Assert.assertArrayEquals
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

/**
 * sample.csv: içinde tehlikeli satırlar, bozuk ve tekrarlanan sunucular olan sahte bir
 * VPN Gate listesi. expected.json: aynı dosyadan vpn/tools/fetch-servers.mjs'in ürettiği
 * liste. Uygulama doğrudan VPN Gate'ten okuduğunda web sürümüyle aynı sonucu vermeli.
 */
class VpnGateTest {
    private fun resource(name: String) =
        javaClass.classLoader!!.getResource("vpngate/$name")!!.readText(Charsets.UTF_8)

    @Test fun matchesTheWebTool() {
        val mine = VpnGate.parse(resource("sample.csv"), now = 0L)
        val web = ServerList.parse(resource("expected.json"))
        assertNotNull(mine); assertNotNull(web)
        mine!!; web!!
        assertEquals(web.servers.map { it.key }, mine.servers.map { it.key })
        for ((a, b) in mine.servers.zip(web.servers)) {
            assertEquals(b.copy(blocks = emptyList()), a.copy(blocks = emptyList()))
            assertEquals(web.profileText(b), mine.profileText(a))
        }
    }

    @Test fun dropsDangerousLines() {
        val list = VpnGate.parse(resource("sample.csv"))!!
        val all = list.servers.joinToString("\n") { list.profileText(it) }
        for (bad in listOf("script-security", "up /bin/sh", "dhcp-option", "route ", "<connection>", "6.6.6.6", "rm -rf")) {
            assertFalse("'$bad' kalmamalı", all.contains(bad))
        }
        assertTrue(list.servers.none { it.host == "noca" || it.host == "badhost" })
        assertEquals("evilscript", list.servers.first { it.ip == "203.0.113.11" }.host)
    }

    @Test fun roundTripsThroughCache() {
        val list = VpnGate.parse(resource("sample.csv"), now = 1_796_978_536_000L)!!
        val back = ServerList.parse(list.toJson())!!
        assertEquals(list.updated, back.updated)
        assertEquals(list.servers, back.servers)
        assertEquals(list.blocks, back.blocks)
    }

    @Test fun decodesBase64() {
        assertArrayEquals("Tünel VPN".toByteArray(), VpnGate.base64Decode("VMO8bmVsIFZQTg=="))
        assertArrayEquals("ab".toByteArray(), VpnGate.base64Decode("YW\nI="))
        assertNull(VpnGate.base64Decode("***"))
        assertNull(VpnGate.parse("<html>bakımda</html>"))
    }
}
