package com.thepowertrainer.mobile.core.common.format

import java.text.ParseException
import java.text.SimpleDateFormat
import java.util.Locale
import java.util.TimeZone

/**
 * Backend timestamps are ISO-8601 UTC (`2026-12-15T21:40:27.118Z`, Mongo
 * `createdAt`). Shown to users in the device's time zone (IST for this
 * store's customers): `16 Dec 2026, 3:10 AM`.
 *
 * SimpleDateFormat, not java.time: minSdk is 24 and core-library desugaring
 * is not enabled. Formatters are created per call (not thread-safe).
 */
object Dates {
    private val isoPatterns = listOf(
        "yyyy-MM-dd'T'HH:mm:ss.SSS'Z'",
        "yyyy-MM-dd'T'HH:mm:ss'Z'",
    )

    fun formatIso(
        iso: String?,
        zone: TimeZone = TimeZone.getDefault(),
        locale: Locale = Locale.ENGLISH,
    ): String? {
        if (iso.isNullOrBlank()) return null
        val instant = isoPatterns.firstNotNullOfOrNull { pattern ->
            try {
                SimpleDateFormat(pattern, Locale.US)
                    .apply { timeZone = TimeZone.getTimeZone("UTC"); isLenient = false }
                    .parse(iso)
            } catch (_: ParseException) {
                null
            }
        } ?: return iso // unknown format: show as-is rather than nothing
        return SimpleDateFormat("d MMM yyyy, h:mm a", locale)
            .apply { timeZone = zone }
            .format(instant)
    }
}
