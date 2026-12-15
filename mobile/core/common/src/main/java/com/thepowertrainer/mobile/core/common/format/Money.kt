package com.thepowertrainer.mobile.core.common.format

import kotlin.math.abs
import kotlin.math.roundToInt
import kotlin.math.roundToLong

/**
 * One rule for showing money and discounts everywhere in the app, matching
 * the website: rupee sign, Indian digit grouping (1,00,000), no ".0" on whole
 * amounts, two decimals otherwise. Grouping is done by hand because the JVM's
 * DecimalFormat cannot do Indian (3-then-2) grouping, so behaviour is
 * identical on device and in unit tests.
 */
object Money {
    private const val RUPEE = "\u20B9"

    /** `4000.0` -> "₹4,000", `1234.5` -> "₹1,234.50", `150000` -> "₹1,50,000". */
    fun format(amount: Number): String {
        val value = amount.toDouble()
        val negative = value < 0
        val paise = (abs(value) * 100).roundToLong()
        val rupees = paise / 100
        val fraction = paise % 100
        val body = groupIndian(rupees) + if (fraction == 0L) "" else "." + fraction.toString().padStart(2, '0')
        return (if (negative) "-" else "") + RUPEE + body
    }

    /** Same as the website's `Math.round(((price - offerPrice) / price) * 100)`. */
    fun discountPercent(mrp: Double, sellingPrice: Double): Int =
        if (mrp > 0 && sellingPrice < mrp) (((mrp - sellingPrice) / mrp) * 100).roundToInt() else 0

    private fun groupIndian(n: Long): String {
        val digits = n.toString()
        if (digits.length <= 3) return digits
        val last3 = digits.takeLast(3)
        val rest = digits.dropLast(3)
        val pairs = rest.reversed().chunked(2).joinToString(",") { it }.reversed()
        return "$pairs,$last3"
    }
}
