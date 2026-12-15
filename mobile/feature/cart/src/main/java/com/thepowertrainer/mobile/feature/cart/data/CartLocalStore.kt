package com.thepowertrainer.mobile.feature.cart.data

import android.content.Context
import androidx.datastore.core.DataStore
import androidx.datastore.preferences.core.Preferences
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import dagger.hilt.android.qualifiers.ApplicationContext
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.map
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.Json
import javax.inject.Inject
import javax.inject.Singleton

private val Context.cartDataStore by preferencesDataStore(name = "tpt_cart")

/**
 * DataStore-backed cart (mirrors the web's zustand `persist` to localStorage).
 *
 * All writes go through [update], which runs the read-modify-write inside a
 * single DataStore `edit` transaction — DataStore serializes edits, so two
 * quick "Add to cart" taps can't overwrite each other (they could before
 * 2026-12-16, when the repository did `getItems()` then `saveItems()`).
 */
@Singleton
class CartLocalStore internal constructor(
    private val dataStore: DataStore<Preferences>,
) {
    @Inject
    constructor(@ApplicationContext context: Context) : this(context.cartDataStore)

    private object Keys {
        val ITEMS_JSON = stringPreferencesKey("cart_items_json")
    }

    private val json = Json { ignoreUnknownKeys = true }

    private fun decode(raw: String?): List<CartItemDto> {
        if (raw == null) return emptyList()
        return runCatching { json.decodeFromString<List<CartItemDto>>(raw) }.getOrDefault(emptyList())
    }

    val itemsFlow: Flow<List<CartItemDto>> = dataStore.data.map { prefs -> decode(prefs[Keys.ITEMS_JSON]) }

    suspend fun getItems(): List<CartItemDto> = itemsFlow.first()

    /** Atomically replaces the cart with `transform(current)`. */
    suspend fun update(transform: (List<CartItemDto>) -> List<CartItemDto>) {
        dataStore.edit { prefs ->
            prefs[Keys.ITEMS_JSON] = json.encodeToString(transform(decode(prefs[Keys.ITEMS_JSON])))
        }
    }

    suspend fun saveItems(items: List<CartItemDto>) = update { items }
}
