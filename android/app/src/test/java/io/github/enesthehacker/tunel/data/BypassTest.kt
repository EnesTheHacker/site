package io.github.enesthehacker.tunel.data

import org.junit.Assert.assertArrayEquals
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import java.io.ByteArrayOutputStream

/** Engel aşma: parçalar ve JDK TLS'i ile uçtan uca. */
class BypassTest {
    @Test
    fun readsDohAnswers() {
        val json = """
            {"Status":0,"Answer":[
              {"name":"www.vpngate.net","type":5,"TTL":60,"data":"vpngate.net."},
              {"name":"vpngate.net","type":1,"TTL":60,"data":"130.158.75.40"},
              {"name":"vpngate.net","type":1,"TTL":60,"data":"130.158.75.41"},
              {"name":"vpngate.net","type":28,"TTL":60,"data":"2001:db8::1"},
              {"name":"x","type":1,"data":"not-an-ip"}
            ]}
        """.trimIndent()
        assertEquals(listOf("130.158.75.40", "130.158.75.41"), Bypass.parseDoh(json))
        assertEquals(emptyList<String>(), Bypass.parseDoh("""{"Status":3}"""))
        assertEquals(listOf("1.2.3.4"), Bypass.resolve("1.2.3.4"))
    }

    @Test
    fun splitsClientHelloInsideTheSiteName() {
        val host = "www.vpngate.net"
        val payload = ByteArrayOutputStream().apply {
            write(byteArrayOf(0x01, 0x00, 0x01, 0x00))
            write(ByteArray(60) { 7 })
            write(byteArrayOf(0x00, 0x00, 0x00, 0x14, 0x00, 0x12, 0x00, 0x00, 0x0f))
            write(host.toByteArray())
            write(ByteArray(80) { 9 })
        }.toByteArray()
        val hello = byteArrayOf(0x16, 0x03, 0x01, (payload.size shr 8).toByte(), payload.size.toByte()) + payload
        val parts = Bypass.splitClientHello(hello, host)

        assertEquals(3, parts.size)
        assertArrayEquals(byteArrayOf(0x16), parts[0])
        with(FakeSite) {
            assertTrue(parts.none { it.containsBytes(host.toByteArray()) })
        }
        val records = FakeSite.records(parts.fold(ByteArray(0)) { a, b -> a + b })
        assertEquals(2, records.size)
        assertTrue(records.all { it.first == 0x16 })
        assertArrayEquals(payload, records[0].second + records[1].second)
        // Kayıt başlıkları aynı sürümü taşır.
        assertEquals(0x03.toByte(), parts[1][0])
        assertEquals(0x01.toByte(), parts[1][1])

        // ClientHello olmayan veri olduğu gibi geçer.
        val other = byteArrayOf(0x17, 0x03, 0x03, 0x00, 0x01, 0x00)
        assertArrayEquals(other, Bypass.splitClientHello(other, host).single())
    }

    @Test
    fun parsesHttpResponses() {
        val body = "merhaba dünya".toByteArray()
        val sized = FakeSite.ok(body)
        assertNull(HttpResponse.parse(sized.copyOf(sized.size - 1)))
        HttpResponse.parse(sized)!!.let { assertEquals(200, it.status); assertArrayEquals(body, it.body) }

        val chunked = FakeSite.ok(ByteArray(20_000) { 'z'.code.toByte() }, chunked = true)
        assertNull(HttpResponse.parse(chunked.copyOf(chunked.size - 3)))
        assertEquals(20_000, HttpResponse.parse(chunked)!!.body.size)

        val closing = FakeSite.ok(body, close = true)
        assertNull(HttpResponse.parse(closing))
        assertArrayEquals(body, HttpResponse.parse(closing, complete = true)!!.body)

        assertEquals(404, HttpResponse.parse(FakeSite.status(404))!!.status)
    }

    @Test
    fun hidesSiteNameAndDownloads() {
        println("TLS: " + BypassChecks.hidesSiteNameAndDownloads())
        BypassChecks.hidesSiteNameAndDownloads(chunked = true)
        BypassChecks.hidesSiteNameAndDownloads(close = true)
        BypassChecks.hidesSiteNameAndDownloads(size = 2_500_000)
    }

    @Test
    fun rejectsWrongCertificate() = BypassChecks.rejectsWrongCertificate()

    @Test
    fun reportsHttpErrors() = BypassChecks.reportsHttpErrors()

    @Test
    fun explainsBlocks() {
        assertEquals("bağlantı kesildi (engellenmiş olabilir)", describe(java.net.SocketException("Connection reset")))
        assertFalse(describe(java.net.ConnectException("x")).contains("kesildi"))
    }
}

/** Aynı uçtan uca denemeler Android'in TLS'iyle (Robolectric altında Conscrypt). */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [36])
class BypassAndroidTlsTest {
    @Test
    fun hidesSiteNameAndDownloads() {
        val provider = BypassChecks.hidesSiteNameAndDownloads(chunked = true)
        println("İstemci TLS sağlayıcısı: $provider")
        BypassChecks.hidesSiteNameAndDownloads(size = 2_500_000)
    }

    @Test
    fun rejectsWrongCertificate() = BypassChecks.rejectsWrongCertificate()
}
