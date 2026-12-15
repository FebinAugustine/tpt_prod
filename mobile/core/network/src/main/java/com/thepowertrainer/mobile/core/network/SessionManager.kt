package com.thepowertrainer.mobile.core.network

import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json
import okhttp3.Authenticator
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import java.util.concurrent.TimeUnit
import javax.inject.Inject
import javax.inject.Singleton

@Serializable
private data class LogoutRequest(val refreshToken: String)

/**
 * Ends the user's session. [logout] first revokes the refresh token on the
 * server (POST /auth/logout, same endpoint and rotation store as the web),
 * then always clears local state, so a network failure never leaves the user
 * stuck signed in. Lives in :core:network so any feature can sign out without
 * depending on :feature:auth (CLAUDE.md Decision #2).
 */
@Singleton
class SessionManager @Inject constructor(
    private val tokenStorage: TokenStorage,
    private val okHttpClient: OkHttpClient,
    private val json: Json,
) {
    // No authenticator: a 401 here must not trigger a refresh (that would
    // rotate the very token we are revoking). Short timeout: best effort.
    private val logoutClient: OkHttpClient by lazy {
        okHttpClient.newBuilder()
            .authenticator(Authenticator.NONE)
            .callTimeout(5, TimeUnit.SECONDS)
            .build()
    }

    suspend fun logout() {
        val refreshToken = tokenStorage.getRefreshToken()
        if (refreshToken != null && tokenStorage.getAccessToken() != null) {
            withContext(Dispatchers.IO) {
                runCatching {
                    val body = json.encodeToString(LogoutRequest.serializer(), LogoutRequest(refreshToken))
                        .toRequestBody("application/json".toMediaType())
                    val request = Request.Builder()
                        .url(ApiConfig.BASE_URL + "auth/logout")
                        .post(body)
                        .build()
                    logoutClient.newCall(request).execute().close()
                }
            }
        }
        tokenStorage.clear()
    }

    /** Local-only sign-out, for when the server session is already gone
     * (account deleted, user no longer exists). */
    suspend fun clearLocalSession() {
        tokenStorage.clear()
    }
}
