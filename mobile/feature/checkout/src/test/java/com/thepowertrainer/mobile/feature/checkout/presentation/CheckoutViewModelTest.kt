package com.thepowertrainer.mobile.feature.checkout.presentation

import com.thepowertrainer.mobile.core.common.cart.CartGateway
import com.thepowertrainer.mobile.core.common.cart.CartItemInput
import com.thepowertrainer.mobile.core.common.cart.CartLine
import com.thepowertrainer.mobile.core.common.result.AppResult
import com.thepowertrainer.mobile.feature.checkout.MainDispatcherRule
import com.thepowertrainer.mobile.feature.checkout.domain.CheckoutRepository
import com.thepowertrainer.mobile.feature.checkout.domain.ShippingAddress
import com.thepowertrainer.mobile.feature.checkout.domain.UpiSettings
import io.mockk.coEvery
import io.mockk.coVerify
import io.mockk.mockk
import kotlinx.coroutines.CompletableDeferred
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.test.runTest
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

class CheckoutViewModelTest {

    @get:Rule
    val main = MainDispatcherRule()

    private class FakeCart(initial: List<CartLine>) : CartGateway {
        val lines = MutableStateFlow(initial)
        var cleared = 0
        override suspend fun addItem(item: CartItemInput, quantity: Int) = Unit
        override fun observeItemCount(): Flow<Int> = lines.map { l -> l.sumOf { it.quantity } }
        override fun observeItems(): Flow<List<CartLine>> = lines
        override suspend fun clear() {
            cleared++
            lines.value = emptyList()
        }
    }

    private fun line(id: String, price: Double, offer: Double?, qty: Int) = CartLine(
        CartItemInput(id, id, price, offer, null, true, null, null), qty,
    )

    private fun address(id: String, default: Boolean) = ShippingAddress(
        id = id, label = "Home", fullName = "Test User", phone = "9000000000",
        address = "1 Street", city = "Kochi", state = "Kerala", pincode = "682001", isDefault = default,
    )

    private val upi = UpiSettings(upiId = "tpt@upi", qrCodeUrl = null, merchantName = "The Power Trainer")

    private val repository: CheckoutRepository = mockk {
        coEvery { getUpiSettings() } returns AppResult.Success(upi)
        coEvery { getAddresses() } returns AppResult.Success(listOf(address("a1", false), address("a2", true)))
    }

    private val cart = FakeCart(listOf(line("p1", 2000.0, 1500.0, 2), line("p2", 499.0, null, 1)))

    private fun vm() = CheckoutViewModel(repository, cart)

    private fun CheckoutViewModel.readyToPay() {
        goToPayment()
        onTransactionIdChanged("  UTR123  ")
        onReferenceNoChanged(" REF9 ")
    }

    @Test
    fun `load selects the default address and totals with offer prices`() = runTest {
        val s = vm().uiState.value
        assertFalse(s.isLoading)
        assertEquals("a2", s.selectedAddressId)
        assertEquals(1500.0 * 2 + 499.0, s.totalPrice, 0.0001)
        assertEquals(upi, s.upiSettings)
        assertFalse(s.showNewAddressForm)
    }

    @Test
    fun `no saved addresses opens the new-address form and blocks payment`() = runTest {
        coEvery { repository.getAddresses() } returns AppResult.Success(emptyList())
        val vm = vm()

        assertTrue(vm.uiState.value.showNewAddressForm)
        vm.goToPayment()
        assertEquals(CheckoutStep.SHIPPING, vm.uiState.value.step)
    }

    @Test
    fun `address load error is surfaced`() = runTest {
        coEvery { repository.getAddresses() } returns AppResult.Error("Session expired")
        assertEquals("Session expired", vm().uiState.value.error)
    }

    @Test
    fun `place order needs both UPI transaction id and reference`() = runTest {
        val vm = vm()
        vm.goToPayment()
        vm.onTransactionIdChanged("UTR123")
        assertFalse(vm.uiState.value.canPlaceOrder)

        vm.onReferenceNoChanged("   ")
        assertFalse(vm.uiState.value.canPlaceOrder)

        vm.placeOrder()
        coVerify(exactly = 0) { repository.placeOrder(any(), any(), any(), any()) }
    }

    @Test
    fun `successful order sends trimmed UPI refs, clears the cart and exposes the id`() = runTest {
        coEvery { repository.placeOrder(any(), any(), any(), any()) } returns AppResult.Success("order-42")
        val vm = vm()
        vm.readyToPay()
        val expectedLines = cart.lines.value

        vm.placeOrder()

        coVerify(exactly = 1) {
            repository.placeOrder(
                items = expectedLines,
                address = address("a2", true),
                transactionId = "UTR123",
                referenceNo = "REF9",
            )
        }
        assertEquals("order-42", vm.uiState.value.placedOrderId)
        assertFalse(vm.uiState.value.isPlacingOrder)
        assertEquals(1, cart.cleared)
    }

    @Test
    fun `failed order keeps the cart and allows a retry`() = runTest {
        coEvery { repository.placeOrder(any(), any(), any(), any()) } returns AppResult.Error("UPI reference already used")
        val vm = vm()
        vm.readyToPay()

        vm.placeOrder()

        val s = vm.uiState.value
        assertEquals("UPI reference already used", s.error)
        assertNull(s.placedOrderId)
        assertEquals(0, cart.cleared)
        assertTrue(s.canPlaceOrder)
    }

    @Test
    fun `double tap while the first request is in flight places one order`() = runTest {
        val pending = CompletableDeferred<AppResult<String>>()
        coEvery { repository.placeOrder(any(), any(), any(), any()) } coAnswers { pending.await() }
        val vm = vm()
        vm.readyToPay()

        vm.placeOrder()
        assertTrue(vm.uiState.value.isPlacingOrder)
        assertFalse(vm.uiState.value.canPlaceOrder)
        vm.placeOrder()
        vm.placeOrder()

        pending.complete(AppResult.Success("order-1"))

        coVerify(exactly = 1) { repository.placeOrder(any(), any(), any(), any()) }
        assertEquals("order-1", vm.uiState.value.placedOrderId)
        assertEquals(1, cart.cleared)
    }
}
