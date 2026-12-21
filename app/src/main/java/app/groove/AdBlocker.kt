package app.groove

import android.net.Uri
import android.webkit.WebResourceResponse
import java.io.ByteArrayInputStream

/**
 * Blocks requests to known ad and tracking servers, the same way a browser's
 * built-in blocker does. YouTube serves some ads from its own video servers,
 * so this catches many ads but not all of them.
 */
object AdBlocker {
    @Volatile var enabled = true

    private val hosts = listOf(
        "doubleclick.net",
        "googlesyndication.com",
        "googleadservices.com",
        "googletagservices.com",
        "googletagmanager.com",
        "google-analytics.com",
        "adservice.google.com",
        "imasdk.googleapis.com",
        "ads.youtube.com",
        "admob.com",
        "moatads.com",
        "scorecardresearch.com",
    )

    private val youtubePaths = listOf(
        "/pagead/",
        "/api/stats/ads",
        "/api/stats/atr",
        "/get_midroll_info",
        "/ptracking",
        "/pcs/activeview",
        "/ad_data_204",
    )

    fun shouldBlock(url: Uri): Boolean {
        if (!enabled) return false
        val host = url.host?.lowercase() ?: return false
        if (hosts.any { host == it || host.endsWith(".$it") }) return true
        if (host.endsWith("youtube.com") || host.endsWith("youtube-nocookie.com")) {
            val path = url.path ?: return false
            if (youtubePaths.any { path.startsWith(it) }) return true
        }
        return false
    }

    fun blocked() = WebResourceResponse("text/plain", "utf-8", ByteArrayInputStream(ByteArray(0)))
}
