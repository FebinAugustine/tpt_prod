package com.thepowertrainer.mobile.feature.cart.presentation

import app.cash.turbine.test
import com.thepowertrainer.mobile.feature.cart.MainDispatcherRule
import com.thepowertrainer.mobile.feature.cart.domain.CartItem
import com.thepowertrainer.mobile.feature.cart.domain.CartRepository
import io.mockk.coVerify
import io.mockk.every
import io.mockk.mockk
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.test.runTest
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test

class CartViewModelTest {

    @get:Rule
    val main = MainDispatcherRule()

    private val items = MutableStateFlow<List<CartItem>>(emptyList())
    private val repository: CartRepository = mockk(relaxed = true) {
        every { observeCart() } returns items
    }

    private fun item(id: String, price: Double, offer: Double?, qty: Int) = CartItem(
        id = id, name = id, price = price, offerPrice = offer, imageUrl = null,
        inStock = true, quantity = qty, weight = null, flavour = null,
    )

    @Test
    fun `totals use the offer price when present`() = runTest {
        val vm = CartViewModel(repository)
        vm.uiState.test {
            assertEquals(CartUiState(), awaitItem())

            items.value = listOf(item("a", 2000.0, 1500.0, 2), item("b", 500.0, null, 3))
            val state = awaitItem()
            assertEquals(5, state.totalItems)
            assertEquals(1500.0 * 2 + 500.0 * 3, state.totalPrice, 0.0001)
        }
    }

    @Test
    fun `actions delegate to the repository`() = runTest {
        val vm = CartViewModel(repository)
        vm.updateQuantity("a", 4)
        vm.removeFromCart("b")
        vm.clearCart()

        coVerify { repository.updateQuantity("a", 4) }
        coVerify { repository.removeFromCart("b") }
        coVerify { repository.clearCart() }
    }
}
