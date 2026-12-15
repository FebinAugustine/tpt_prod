package com.thepowertrainer.mobile.core.network

import io.mockk.coEvery
import io.mockk.coVerify
import io.mockk.mockk
import io.mockk.spyk
import io.mockk.verify
import kotlinx.serialization.json.Json
import mockwebserver3.MockResponse
import mockwebserver3.MockWebServer
import okhttp3.OkHttpClient
import okhttp3.Protocol
import okhttp3.Request
import okhttp3.Response
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Before
import org.junit.Test
import java.util.concurrent.Callable
import java.util.concurrent.Executors
import java.util.concurrent.TimeUnit
import java.util.concurrent.atomic.AtomicReference

/**
 * Session-refresh contract (CLAUDE.md Decision #1 + Slice 2):
 * 401 -> one serialized refresh -> retry; only a real rejection ends the session.
 */
class TokenAuthenticatorTest {

    private val server = MockWebServer()
    private val json = Json { ignoreUnknownKeys = true }

    private val access = AtomicReference<String?>("old-access")
    private val refresh = AtomicReference<String?>("old-refresh")

    private val storage: TokenStorage = mockk {
        coEvery { getAccessToken() } answers { access.get() }
        coEvery { getRefreshToken() } answers { refresh.get() }
        coEvery { saveTokens(any(), any()) } answers {
            access.set(firstArg())
            refresh.set(secondArg())
        }
        coEvery { clear() } answers {
            access.set(null)
            refresh.set(null)
        }
    }
    private val sessionEvents = spyk(SessionEvents())

    private lateinit var authenticator: TokenAuthenticator

    @Before
    fun setUp() {
        server.start()
        authenticator = authenticatorFor(server.url("/api/v1/auth/refresh").toString())
    }

    @After
    fun tearDown() {
        server.close()
    }

    private fun authenticatorFor(url: String) = TokenAuthenticator(
        tokenStorage = storage,
        json = json,
        sessionEvents = sessionEvents,
        refreshUrl = { url },
        refreshClient = OkHttpClient.Builder()
            .connectTimeout(2, TimeUnit.SECONDS)
            .readTimeout(2, TimeUnit.SECONDS)
            .build(),
    )

    private fun unauthorized(token: String?, prior: Response? = null): Response {
        val request = Request.Builder()
            .url("https://thepowertrainer.test/api/v1/orders")
            .apply { if (token != null) header("Authorization", "Bearer $token") }
            .build()
        return Response.Builder()
            .request(request)
            .protocol(Protocol.HTTP_1_1)
            .code(401)
            .message("Unauthorized")
            .apply { if (prior != null) priorResponse(prior) }
            .build()
    }

    private fun json(code: Int, body: String) =
        MockResponse.Builder().code(code).addHeader("Content-Type", "application/json").body(body).build()

    @Test
    fun `401 refreshes once, saves the rotated pair and retries with the new token`() {
        server.enqueue(json(200, """{"success":true,"accessToken":"new-access","refreshToken":"new-refresh"}"""))

        val retry = authenticator.authenticate(null, unauthorized("old-access"))

        assertEquals("Bearer new-access", retry?.header("Authorization"))
        assertEquals("new-refresh", refresh.get())
        assertEquals(1, server.requestCount)
        val sent = server.takeRequest()
        assertEquals("POST", sent.method)
        assertEquals("""{"refreshToken":"old-refresh"}""", sent.body?.utf8())
        verify(exactly = 0) { sessionEvents.notifyExpired() }
    }

    @Test
    fun `200 with success false is a rejection - tokens cleared and session expired`() {
        server.enqueue(json(200, """{"success":false,"error":"Invalid refresh token"}"""))

        assertNull(authenticator.authenticate(null, unauthorized("old-access")))

        coVerify(exactly = 1) { storage.clear() }
        verify(exactly = 1) { sessionEvents.notifyExpired() }
    }

    @Test
    fun `refresh answered 401 or 403 ends the session`() {
        for (code in listOf(401, 403)) {
            access.set("old-access"); refresh.set("old-refresh")
            server.enqueue(json(code, """{"success":false}"""))
            assertNull(authenticator.authenticate(null, unauthorized("old-access")))
        }
        coVerify(exactly = 2) { storage.clear() }
        verify(exactly = 2) { sessionEvents.notifyExpired() }
    }

    @Test
    fun `5xx, 429 and malformed bodies keep the session`() {
        server.enqueue(json(500, "oops"))
        server.enqueue(json(429, """{"success":false}"""))
        server.enqueue(json(200, "<html>not json</html>"))

        repeat(3) { assertNull(authenticator.authenticate(null, unauthorized("old-access"))) }

        assertEquals("old-refresh", refresh.get())
        coVerify(exactly = 0) { storage.clear() }
        verify(exactly = 0) { sessionEvents.notifyExpired() }
    }

    @Test
    fun `network failure keeps the session`() {
        val deadUrl = server.url("/api/v1/auth/refresh").toString()
        server.close()

        assertNull(authenticatorFor(deadUrl).authenticate(null, unauthorized("old-access")))

        coVerify(exactly = 0) { storage.clear() }
        verify(exactly = 0) { sessionEvents.notifyExpired() }
    }

    @Test
    fun `token already rotated by another request - retry without calling refresh`() {
        access.set("fresh-access")

        val retry = authenticator.authenticate(null, unauthorized("old-access"))

        assertEquals("Bearer fresh-access", retry?.header("Authorization"))
        assertEquals(0, server.requestCount)
    }

    @Test
    fun `gives up after one retry to avoid loops`() {
        val second = unauthorized("old-access", prior = unauthorized("older-access"))

        assertNull(authenticator.authenticate(null, second))
        assertEquals(0, server.requestCount)
    }

    @Test
    fun `no stored refresh token - no network call, no retry`() {
        refresh.set(null)

        assertNull(authenticator.authenticate(null, unauthorized("old-access")))
        assertEquals(0, server.requestCount)
    }

    @Test
    fun `parallel 401s share a single refresh`() {
        server.enqueue(json(200, """{"success":true,"accessToken":"new-access","refreshToken":"new-refresh"}"""))
        // A second refresh would reuse the rotated-away token and be rejected.
        server.enqueue(json(200, """{"success":false,"error":"Invalid refresh token"}"""))

        val pool = Executors.newFixedThreadPool(8)
        try {
            val results = (1..8).map {
                pool.submit(Callable { authenticator.authenticate(null, unauthorized("old-access")) })
            }.map { it.get(10, TimeUnit.SECONDS) }

            results.forEach { assertEquals("Bearer new-access", it?.header("Authorization")) }
            assertEquals(1, server.requestCount)
            verify(exactly = 0) { sessionEvents.notifyExpired() }
        } finally {
            pool.shutdownNow()
        }
    }
}
