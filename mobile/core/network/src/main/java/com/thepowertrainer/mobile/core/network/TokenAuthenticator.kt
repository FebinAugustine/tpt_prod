package com.thepowertrainer.mobile.core.network

import kotlinx.coroutines.runBlocking
import kotlinx.serialization.Serializable
import okhttp3.Authenticator
import okhttp3.Interceptor
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import okhttp3.Response
import okhttp3.Route
import javax.inject.Inject
import javax.inject.Provider
import javax.inject.Singleton

@Serializable
private data class MobileRefreshRequest(val refreshToken: String)

@Serializable
private data class MobileRefreshResponse(
    val success: Boolean = false,
    val accessToken: String? = null,
    val refreshToken: String? = null,
    val error: String? = null,
)

/**
 * Implements the "401 -> refresh -> retry, transparently" flow from
 * CLAUDE.md Decision #1. OkHttp calls this synchronously on a background
 * thread whenever a request comes back 401, so it's safe to block here.
 *
 * Uses a plain (non-DI-provided) OkHttpClient for the refresh call itself to
 * avoid a circular dependency on the authenticated client. Provider<Retrofit>
 * isn't used here specifically to keep this class framework-light and easy
 * to unit test — it talks to POST /auth/refresh directly.
 *
 * Reuses the exact same backend rotation endpoint the web frontend calls
 * (`/auth/refresh`) — just passes the refresh token in the JSON body instead
 * of relying on an httpOnly cookie, since native apps have no cookie jar.
 */
@Singleton
class TokenAuthenticator internal constructor(
    private val tokenStorage: TokenStorage,
    private val json: kotlinx.serialization.json.Json,
    private val sessionEvents: SessionEvents,
    /** Absolute URL of POST /auth/refresh. Injectable so tests can point it at MockWebServer. */
    private val refreshUrl: () -> String,
    private val refreshClient: OkHttpClient,
) : Authenticator {

    @Inject
    constructor(
        tokenStorage: TokenStorage,
        json: kotlinx.serialization.json.Json,
        sessionEvents: SessionEvents,
    ) : this(
        tokenStorage = tokenStorage,
        json = json,
        sessionEvents = sessionEvents,
        refreshUrl = { ApiConfig.BASE_URL + "auth/refresh" },
        refreshClient = OkHttpClient.Builder().build(),
    )

    /** Serializes refreshes: the backend rotates the refresh token on every use,
     * so two parallel 401s refreshing with the same token would make the second
     * one fail and wrongly log the user out. */
    private val refreshLock = Any()

    private sealed interface RefreshResult {
        data class Refreshed(val accessToken: String) : RefreshResult
        /** Server rejected the refresh token: the session is over. */
        data object Rejected : RefreshResult
        /** Network error, 5xx, 429...: keep the session, fail this request. */
        data object TransientFailure : RefreshResult
    }

    override fun authenticate(route: Route?, response: Response): Request? {
        // Avoid infinite retry loops: one refresh attempt per request chain.
        if (responseCount(response) >= 2) return null

        val failedToken = response.request.header("Authorization")?.removePrefix("Bearer ")

        synchronized(refreshLock) {
            // Another request already refreshed while this one waited: just retry.
            val current = runBlocking { tokenStorage.getAccessToken() }
            if (current != null && current != failedToken) {
                return response.request.withBearer(current)
            }

            val refreshToken = runBlocking { tokenStorage.getRefreshToken() } ?: return null

            return when (val result = runBlocking { performRefresh(refreshToken) }) {
                is RefreshResult.Refreshed -> response.request.withBearer(result.accessToken)
                RefreshResult.Rejected -> {
                    runBlocking { tokenStorage.clear() }
                    sessionEvents.notifyExpired()
                    null
                }
                RefreshResult.TransientFailure -> null
            }
        }
    }

    private suspend fun performRefresh(refreshToken: String): RefreshResult {
        val body = json.encodeToString(
            MobileRefreshRequest.serializer(),
            MobileRefreshRequest(refreshToken),
        ).toRequestBody("application/json".toMediaType())

        val request = Request.Builder()
            .url(refreshUrl())
            .post(body)
            .build()

        val httpResponse = try {
            refreshClient.newCall(request).execute()
        } catch (e: java.io.IOException) {
            return RefreshResult.TransientFailure
        }

        return httpResponse.use { res ->
            when {
                res.code == 401 || res.code == 403 -> RefreshResult.Rejected
                !res.isSuccessful -> RefreshResult.TransientFailure
                else -> {
                    val raw = res.body.string()
                    val parsed = runCatching {
                        json.decodeFromString(MobileRefreshResponse.serializer(), raw)
                    }.getOrNull() ?: return RefreshResult.TransientFailure

                    // Backend answers 200 {success:false} for a missing, invalid,
                    // revoked or expired refresh token.
                    if (!parsed.success || parsed.accessToken == null || parsed.refreshToken == null) {
                        RefreshResult.Rejected
                    } else {
                        tokenStorage.saveTokens(parsed.accessToken, parsed.refreshToken)
                        RefreshResult.Refreshed(parsed.accessToken)
                    }
                }
            }
        }
    }

    private fun Request.withBearer(token: String): Request =
        newBuilder().header("Authorization", "Bearer $token").build()

    private fun responseCount(response: Response): Int {
        var result = 1
        var prior = response.priorResponse
        while (prior != null) {
            result++
            prior = prior.priorResponse
        }
        return result
    }
}
