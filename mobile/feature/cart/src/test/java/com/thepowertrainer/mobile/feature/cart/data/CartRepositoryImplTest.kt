package com.thepowertrainer.mobile.feature.cart.data

import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.stringPreferencesKey
import com.thepowertrainer.mobile.core.common.cart.CartItemInput
import com.thepowertrainer.mobile.feature.cart.domain.CartItem
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.async
import kotlinx.coroutines.awaitAll
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.runBlocking
import kotlinx.coroutines.yield
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class CartRepositoryImplTest {

    private val dataStore = InMemoryPreferencesDataStore()
    private val repository = CartRepositoryImpl(CartLocalStore(dataStore))

    private fun item(id: String, price: Double = 1000.0, offer: Double? = null) = CartItem(
        id = id, name = "Whey $id", price = price, offerPrice = offer, imageUrl = null,
        inStock = true, quantity = 1, weight = "1kg", flavour = "Chocolate",
    )

    private suspend fun cart() = repository.observeCart().first()

    @Test
    fun `adding the same product twice accumulates quantity`() = runBlocking {
        repository.addToCart(item("a"), 2)
        repository.addToCart(item("a"), 3)
        repository.addToCart(item("b"), 1)

        assertEquals(listOf("a" to 5, "b" to 1), cart().map { it.id to it.quantity })
        assertEquals(6, repository.observeItemCount().first())
    }

    @Test
    fun `non-positive add is ignored`() = runBlocking {
        repository.addToCart(item("a"), 0)
        repository.addToCart(item("a"), -2)
        assertTrue(cart().isEmpty())
    }

    @Test
    fun `updateQuantity sets the value and removes at zero or below`() = runBlocking {
        repository.addToCart(item("a"), 1)
        repository.addToCart(item("b"), 1)

        repository.updateQuantity("a", 7)
        assertEquals(7, cart().first { it.id == "a" }.quantity)

        repository.updateQuantity("a", 0)
        repository.updateQuantity("b", -1)
        assertTrue(cart().isEmpty())
    }

    @Test
    fun `remove and clear`() = runBlocking {
        repository.addToCart(item("a"), 1)
        repository.addToCart(item("b"), 1)

        repository.removeFromCart("a")
        assertEquals(listOf("b"), cart().map { it.id })

        repository.clear()
        assertTrue(cart().isEmpty())
    }

    @Test
    fun `gateway addItem and observeItems keep every field`() = runBlocking {
        val input = CartItemInput(
            productId = "p1", name = "Creatine", price = 1299.0, offerPrice = 999.0,
            imageUrl = "https://res.cloudinary.com/x.jpg", inStock = true, weight = "300g", flavour = null,
        )
        repository.addItem(input, 2)

        val line = repository.observeItems().first().single()
        assertEquals(input, line.item)
        assertEquals(2, line.quantity)
    }

    @Test
    fun `corrupt stored json reads as an empty cart and is recoverable`() = runBlocking {
        dataStore.edit { it[stringPreferencesKey("cart_items_json")] = "{not json" }
        assertTrue(cart().isEmpty())

        repository.addToCart(item("a"), 1)
        assertEquals(1, cart().size)
    }

    @Test
    fun `concurrent adds are not lost`() = runBlocking {
        val workers = CoroutineScope(Dispatchers.Default)
        (1..50).map {
            workers.async {
                yield()
                repository.addToCart(item("a"), 1)
            }
        }.awaitAll()

        assertEquals(50, cart().single().quantity)
    }
}
