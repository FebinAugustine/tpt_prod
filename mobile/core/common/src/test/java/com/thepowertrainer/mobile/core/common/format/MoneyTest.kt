package com.thepowertrainer.mobile.core.common.format

import org.junit.Assert.assertEquals
import org.junit.Test

class MoneyTest {
    @Test fun wholeAmountsHaveNoDecimals() = assertEquals("₹4,000", Money.format(4000.0))
    @Test fun intAmounts() = assertEquals("₹499", Money.format(499))
    @Test fun indianGrouping() = assertEquals("₹1,50,000", Money.format(150000))
    @Test fun fractionalAmountsShowTwoDecimals() = assertEquals("₹1,234.50", Money.format(1234.5))
    @Test fun discountMatchesWebsiteRounding() = assertEquals(56, Money.discountPercent(9000.0, 4000.0))
    @Test fun noDiscountWhenNotCheaper() = assertEquals(0, Money.discountPercent(4000.0, 4000.0))
    @Test fun crore() = assertEquals("\u20B91,23,45,678", Money.format(12345678))
    @Test fun smallFraction() = assertEquals("\u20B90.05", Money.format(0.05))
    @Test fun noDiscountForZeroMrp() = assertEquals(0, Money.discountPercent(0.0, 0.0))
}
