package app.groove

import android.webkit.WebResourceResponse
import java.io.ByteArrayInputStream
import java.io.File
import java.io.FileInputStream
import java.io.InputStream

/** Serves the music files saved on the phone to the player, with seeking support. */
object LocalMusic {
    private val types = mapOf(
        "mp3" to "audio/mpeg", "m4a" to "audio/mp4", "mp4" to "audio/mp4", "aac" to "audio/aac",
        "ogg" to "audio/ogg", "oga" to "audio/ogg", "opus" to "audio/ogg", "flac" to "audio/flac",
        "wav" to "audio/wav", "webm" to "audio/webm", "3gp" to "audio/3gpp", "amr" to "audio/amr",
    )

    private fun empty(code: Int, reason: String, headers: Map<String, String> = emptyMap()) =
        WebResourceResponse("text/plain", "utf-8", code, reason, headers, ByteArrayInputStream(ByteArray(0)))

    fun serve(dir: File, name: String?, headers: Map<String, String>?): WebResourceResponse {
        val f = if (name.isNullOrEmpty()) null else File(dir, File(name).name)
        if (f == null || !f.isFile) return empty(404, "Not Found")

        val len = f.length()
        val mime = types[f.extension.lowercase()] ?: "application/octet-stream"
        val range = headers?.entries?.firstOrNull { it.key.equals("Range", ignoreCase = true) }?.value
        val m = range?.let { Regex("""bytes=(\d*)-(\d*)""").find(it) }

        var start = 0L
        var end = len - 1
        if (m != null) {
            val a = m.groupValues[1]
            val b = m.groupValues[2]
            if (a.isNotEmpty()) {
                start = a.toLong()
                if (b.isNotEmpty()) end = minOf(b.toLong(), len - 1)
            } else if (b.isNotEmpty()) {
                start = maxOf(0L, len - b.toLong())
            }
        }
        if (start > end || start >= len) {
            return empty(416, "Range Not Satisfiable", mapOf("Content-Range" to "bytes */$len"))
        }

        val count = end - start + 1
        val input = FileInputStream(f)
        input.channel.position(start)
        val body = Limited(input, count)
        val h = mutableMapOf(
            "Accept-Ranges" to "bytes",
            "Content-Length" to count.toString(),
            "Cache-Control" to "no-cache",
        )
        return if (m != null) {
            h["Content-Range"] = "bytes $start-$end/$len"
            WebResourceResponse(mime, null, 206, "Partial Content", h, body)
        } else {
            WebResourceResponse(mime, null, 200, "OK", h, body)
        }
    }

    private class Limited(private val src: InputStream, private var left: Long) : InputStream() {
        override fun read(): Int {
            if (left <= 0) return -1
            val r = src.read()
            if (r >= 0) left--
            return r
        }

        override fun read(b: ByteArray, off: Int, len: Int): Int {
            if (left <= 0) return -1
            val n = src.read(b, off, minOf(len.toLong(), left).toInt())
            if (n > 0) left -= n
            return n
        }

        override fun close() = src.close()
    }
}
