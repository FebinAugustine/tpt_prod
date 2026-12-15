package com.thepowertrainer.mobile.core.common.format

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test
import java.util.TimeZone

class DatesTest {
    private val ist = TimeZone.getTimeZone("Asia/Kolkata")

    @Test
    fun `utc iso with millis is shown in IST`() {
        // The real smoke-test order: 21:40 UTC = 03:10 IST next day.
        assertEquals("16 Dec 2026, 3:10 AM", Dates.formatIso("2026-12-15T21:40:27.118Z", ist))
    }

    @Test
    fun `iso without millis`() {
        assertEquals("1 Jan 2027, 5:30 PM", Dates.formatIso("2027-01-01T12:00:00Z", ist))
    }

    @Test
    fun `blank or null gives null, unknown format is shown as-is`() {
        assertNull(Dates.formatIso(null, ist))
        assertNull(Dates.formatIso("  ", ist))
        assertEquals("yesterday", Dates.formatIso("yesterday", ist))
    }
}
