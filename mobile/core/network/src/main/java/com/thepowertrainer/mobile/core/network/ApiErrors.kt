package com.thepowertrainer.mobile.core.network

import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import retrofit2.HttpException

/**
 * Extracts the real backend error message from an [HttpException]'s error
 * body, instead of falling back to [HttpException.message] — which is just
 * Retrofit's generic HTTP reason phrase ("Bad Request", "Not Found", etc.)
 * with none of the actual detail. NestJS's default exception shape (used by
 * every non-`@WrapResponse()` route, e.g. `/addresses`, `/auth/profile`) is
 * `{statusCode, message, error}`, where `message` is either a plain string
 * (thrown exceptions like `NotFoundException('User not found')`) or a
 * string array (class-validator's per-field messages, e.g.
 * `["phone must be longer than or equal to 10 characters"]`).
 *
 * Added 2026-07-23 after a bug report of raw "Bad Request"/"Not Found" text
 * showing in the UI with no indication of what actually went wrong — every
 * repository's `safeCall` should use this instead of `e.message()`.
 */
fun HttpException.backendMessage(json: Json): String {
    val rawBody = response()?.errorBody()?.charStream()?.readText()
    // Over HTTP/2 the reason phrase is EMPTY (""), not null, so `message() ?: x`
    // never falls back — use a status-based message whenever it is blank.
    val fallback = message().takeUnless { it.isNullOrBlank() } ?: statusMessage(code())
    if (rawBody.isNullOrBlank()) return fallback

    return runCatching {
        val root = json.parseToJsonElement(rawBody).jsonObject
        // This backend's global HttpExceptionFilter returns
        // {success:false, error:"<first message>", statusCode, ...}; NestJS's
        // default shape (and some routes) use `message`. Prefer `error`.
        val messageElement = root["error"] ?: root["message"] ?: return fallback
        when {
            messageElement is JsonArray -> messageElement.jsonArray
                .mapNotNull { (it as? JsonPrimitive)?.contentOrNull() }
                .joinToString("; ")
                .ifBlank { fallback }
            else -> (messageElement as? JsonPrimitive)?.contentOrNull()?.ifBlank { null } ?: fallback
        }
    }.getOrDefault(fallback)
}

private fun JsonPrimitive.contentOrNull(): String? = runCatching { jsonPrimitive.content }.getOrNull()

/** Same as [backendMessage] for callers that don't hold an injected [Json]. */
fun HttpException.backendMessage(): String = backendMessage(lenientErrorJson)

private val lenientErrorJson = Json { ignoreUnknownKeys = true; isLenient = true }

internal fun statusMessage(code: Int): String = when (code) {
    400 -> "Invalid request. Please check the details and try again."
    401 -> "Invalid credentials or session expired. Please log in again."
    403 -> "You don't have permission to do that."
    404 -> "Not found."
    409 -> "That already exists."
    413 -> "File is too large."
    429 -> "Too many attempts. Please wait a moment and try again."
    in 500..599 -> "Server error. Please try again shortly."
    else -> "Something went wrong (HTTP $code)."
}
