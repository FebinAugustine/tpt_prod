package com.thepowertrainer.mobile.core.network

import android.content.Context
import androidx.datastore.preferences.core.booleanPreferencesKey
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import dagger.hilt.android.qualifiers.ApplicationContext
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.map
import javax.inject.Inject
import javax.inject.Singleton

private val Context.authDataStore by preferencesDataStore(name = "tpt_auth_tokens")

/**
 * Holds the JWT access/refresh token pair for the mobile bearer-token auth
 * mode (same rotation strategy as the web frontend, bearer-header transport).
 *
 * Tokens are encrypted at rest with an Android Keystore AES-256-GCM key
 * ([TokenCipher]); the DataStore file is also excluded from backup and device
 * transfer (backup_rules.xml and data_extraction_rules.xml in :app). Role / verified flags are not
 * secrets and stay plaintext.
 */
@Singleton
class TokenStorage @Inject constructor(
    @ApplicationContext private val context: Context,
) {
    private object Keys {
        val ACCESS_TOKEN = stringPreferencesKey("access_token")
        val REFRESH_TOKEN = stringPreferencesKey("refresh_token")
        val ROLE = stringPreferencesKey("role")
        val IS_VERIFIED = booleanPreferencesKey("is_verified")
    }

    /** Legacy plaintext (pre-2026-12-15 builds) is returned as-is and re-encrypted
     * on the next read through [getAccessToken]/[getRefreshToken]. */
    private fun decode(stored: String?): String? = when {
        stored == null -> null
        TokenCipher.isEncrypted(stored) -> TokenCipher.decrypt(stored)
        else -> stored
    }

    val accessTokenFlow: Flow<String?> =
        context.authDataStore.data.map { decode(it[Keys.ACCESS_TOKEN]) }

    val refreshTokenFlow: Flow<String?> =
        context.authDataStore.data.map { decode(it[Keys.REFRESH_TOKEN]) }

    /** Persisted alongside the token pair at login so feature modules can gate
     * admin UI without depending on :feature:auth (UX only; the server enforces
     * roles). */
    val roleFlow: Flow<String?> =
        context.authDataStore.data.map { it[Keys.ROLE] }

    /** Lets :feature:catalog gate verified-only trainer pricing. */
    val isVerifiedFlow: Flow<Boolean> =
        context.authDataStore.data.map { it[Keys.IS_VERIFIED] ?: false }

    suspend fun getAccessToken(): String? {
        migrateLegacyPlaintext()
        return accessTokenFlow.first()
    }

    suspend fun getRefreshToken(): String? {
        migrateLegacyPlaintext()
        return refreshTokenFlow.first()
    }

    suspend fun getRole(): String? = roleFlow.first()

    suspend fun getIsVerified(): Boolean = isVerifiedFlow.first()

    suspend fun saveTokens(accessToken: String, refreshToken: String) {
        context.authDataStore.edit { prefs ->
            prefs[Keys.ACCESS_TOKEN] = TokenCipher.encrypt(accessToken)
            prefs[Keys.REFRESH_TOKEN] = TokenCipher.encrypt(refreshToken)
        }
    }

    suspend fun saveRole(role: String) {
        context.authDataStore.edit { prefs -> prefs[Keys.ROLE] = role }
    }

    suspend fun saveIsVerified(isVerified: Boolean) {
        context.authDataStore.edit { prefs -> prefs[Keys.IS_VERIFIED] = isVerified }
    }

    suspend fun clear() {
        context.authDataStore.edit { it.clear() }
    }

    private suspend fun migrateLegacyPlaintext() {
        val prefs = context.authDataStore.data.first()
        val access = prefs[Keys.ACCESS_TOKEN]
        val refresh = prefs[Keys.REFRESH_TOKEN]
        val needsMigration = listOfNotNull(access, refresh).any { !TokenCipher.isEncrypted(it) }
        if (!needsMigration) return
        context.authDataStore.edit { p ->
            access?.takeUnless(TokenCipher::isEncrypted)?.let { p[Keys.ACCESS_TOKEN] = TokenCipher.encrypt(it) }
            refresh?.takeUnless(TokenCipher::isEncrypted)?.let { p[Keys.REFRESH_TOKEN] = TokenCipher.encrypt(it) }
        }
    }
}
