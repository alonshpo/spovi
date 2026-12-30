package app.groove

import android.Manifest
import android.content.ActivityNotFoundException
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Intent
import android.content.pm.ApplicationInfo
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.PowerManager
import android.provider.OpenableColumns
import android.provider.Settings
import android.view.ViewGroup
import android.webkit.JavascriptInterface
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import androidx.webkit.WebViewAssetLoader
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.net.HttpURLConnection
import java.net.URL
import java.util.UUID
import kotlin.concurrent.thread

class MainActivity : AppCompatActivity() {

    companion object {
        const val HOST = "appassets.androidplatform.net"
    }

    private lateinit var web: PlayerWebView
    private var outputs: AudioOutputWatcher? = null
    private val musicDir by lazy { File(filesDir, "music").apply { mkdirs() } }
    private val prefs by lazy { getSharedPreferences("groove", MODE_PRIVATE) }
    @Volatile private var pendingShare: String = ""

    private val pickAudio =
        registerForActivityResult(ActivityResultContracts.OpenMultipleDocuments()) { uris ->
            if (uris.isNotEmpty()) importUris(uris)
        }
    private val askNotify =
        registerForActivityResult(ActivityResultContracts.RequestPermission()) { }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        AdBlocker.enabled = prefs.getBoolean("adblock", true)

        val root = FrameLayout(this)
        root.setBackgroundColor(0xFF0F0F12.toInt())
        web = PlayerWebView(this)
        root.addView(
            web,
            FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT)
        )
        setContentView(root)
        ViewCompat.setOnApplyWindowInsetsListener(root) { v, insets ->
            val bars = insets.getInsets(
                WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout() or WindowInsetsCompat.Type.ime()
            )
            v.setPadding(bars.left, bars.top, bars.right, bars.bottom)
            WindowInsetsCompat.CONSUMED
        }

        if (applicationInfo.flags and ApplicationInfo.FLAG_DEBUGGABLE != 0) {
            WebView.setWebContentsDebuggingEnabled(true)
        }

        val assets = WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this))
            .build()

        web.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            mediaPlaybackRequiresUserGesture = false
            allowFileAccess = false
            allowContentAccess = false
        }

        web.webViewClient = object : WebViewClient() {
            override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest): WebResourceResponse? {
                val url = request.url
                if (url.host == HOST) {
                    val path = url.path ?: ""
                    if (path.startsWith("/music/")) {
                        return LocalMusic.serve(musicDir, url.lastPathSegment, request.requestHeaders)
                    }
                    return assets.shouldInterceptRequest(url)
                }
                if (AdBlocker.shouldBlock(url)) return AdBlocker.blocked()
                return null
            }

            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                // Links tapped inside the page open in the normal browser / YouTube app.
                if (!request.isForMainFrame || request.url.host == HOST) return false
                openExternal(request.url)
                return true
            }
        }

        // Keep the player's process as important as the app itself, also when it isn't on screen.
        web.setRendererPriorityPolicy(WebView.RENDERER_PRIORITY_IMPORTANT, false)
        web.addJavascriptInterface(Bridge(), "Android")

        outputs = AudioOutputWatcher(this) { connected ->
            runOnUiThread { web.evaluateJavascript("window.app&&app.outputChanged($connected)", null) }
        }.also { it.start() }

        Remote.handler = { cmd ->
            runOnUiThread {
                if (cmd in Remote.COMMANDS) web.evaluateJavascript("window.app&&app.remote('$cmd')", null)
                else if (cmd.startsWith("seek:")) cmd.substring(5).toLongOrNull()?.let { ms ->
                    web.evaluateJavascript("window.app&&app.remote('seek',$ms)", null)
                }
            }
        }

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                web.evaluateJavascript("window.app?app.back():false") { r ->
                    // Nothing left to close: send the app to the background but keep the music going.
                    if (r != "true") moveTaskToBack(true)
                }
            }
        })

        if (Build.VERSION.SDK_INT >= 33 &&
            ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
        ) {
            askNotify.launch(Manifest.permission.POST_NOTIFICATIONS)
        }

        pendingShare = sharedText(intent)
        web.loadUrl("https://$HOST/assets/index.html")
    }

    override fun onResume() {
        super.onResume()
        web.evaluateJavascript("window.app&&app.resumed()", null)
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        val text = sharedText(intent)
        if (text.isNotEmpty()) {
            web.evaluateJavascript("window.app&&app.shared(${JSONObject.quote(text)})", null)
        }
    }

    private fun sharedText(i: Intent?): String =
        if (i?.action == Intent.ACTION_SEND) i.getStringExtra(Intent.EXTRA_TEXT) ?: "" else ""

    private fun openExternal(uri: Uri) {
        if (uri.scheme != "https" && uri.scheme != "http") return
        try {
            startActivity(Intent(Intent.ACTION_VIEW, uri))
        } catch (_: ActivityNotFoundException) {
        }
    }

    private fun importUris(uris: List<Uri>) {
        thread {
            val out = JSONArray()
            for (uri in uris) {
                try {
                    var name = "Track"
                    contentResolver.query(uri, arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null)?.use { c ->
                        if (c.moveToFirst()) name = c.getString(0) ?: name
                    }
                    val ext = name.substringAfterLast('.', "mp3").lowercase()
                        .filter { it.isLetterOrDigit() }.take(5).ifEmpty { "mp3" }
                    val file = UUID.randomUUID().toString() + "." + ext
                    val input = contentResolver.openInputStream(uri) ?: continue
                    input.use { src -> File(musicDir, file).outputStream().use { src.copyTo(it) } }
                    out.put(JSONObject().put("file", file).put("name", name.substringBeforeLast('.')))
                } catch (_: Exception) {
                }
            }
            runOnUiThread { web.evaluateJavascript("window.app&&app.onImported($out)", null) }
        }
    }

    inner class Bridge {
        @JavascriptInterface
        fun importFiles() {
            runOnUiThread { pickAudio.launch(arrayOf("audio/*")) }
        }

        @JavascriptInterface
        fun deleteFile(name: String) {
            File(musicDir, File(name).name).delete()
        }

        @JavascriptInterface
        fun setAdblock(on: Boolean) {
            AdBlocker.enabled = on
            prefs.edit().putBoolean("adblock", on).apply()
        }

        @JavascriptInterface
        fun nowPlaying(title: String, artist: String, playing: Boolean, posMs: Double, durMs: Double, art: String, loading: Boolean) {
            runOnUiThread { PlaybackService.update(this@MainActivity, title, artist, playing, posMs.toLong(), durMs.toLong(), art, loading) }
        }

        @JavascriptInterface
        fun copy(text: String) {
            runOnUiThread {
                val cm = getSystemService(CLIPBOARD_SERVICE) as ClipboardManager
                cm.setPrimaryClip(ClipData.newPlainText("Spovi", text))
            }
        }

        @JavascriptInterface
        fun openUrl(url: String) {
            runOnUiThread { openExternal(Uri.parse(url)) }
        }

        /** Fetches JSON from Deezer for smart shuffle (only api.deezer.com is allowed). */
        @JavascriptInterface
        fun httpGet(id: Int, url: String) {
            val u = Uri.parse(url)
            if (u.scheme != "https" || u.host != "api.deezer.com") {
                deliver(id, false, "")
                return
            }
            thread {
                var ok = false
                var body = ""
                try {
                    val c = URL(url).openConnection() as HttpURLConnection
                    c.connectTimeout = 8000
                    c.readTimeout = 10000
                    c.setRequestProperty("Accept", "application/json")
                    ok = c.responseCode in 200..299
                    body = (if (ok) c.inputStream else c.errorStream)?.bufferedReader()?.use { r ->
                        val sb = StringBuilder()
                        val buf = CharArray(8192)
                        while (sb.length < 2_000_000) {
                            val n = r.read(buf)
                            if (n < 0) break
                            sb.append(buf, 0, n)
                        }
                        sb.toString()
                    } ?: ""
                    c.disconnect()
                } catch (_: Exception) {
                }
                deliver(id, ok, body)
            }
        }

        /** True when the phone's battery saving won't stop Spovi in the background. */
        @JavascriptInterface
        fun batteryFree(): Boolean =
            getSystemService(PowerManager::class.java).isIgnoringBatteryOptimizations(packageName)

        @JavascriptInterface
        fun askBattery() {
            runOnUiThread {
                try {
                    startActivity(Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, Uri.parse("package:$packageName")))
                } catch (_: Exception) {
                    try {
                        startActivity(Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS))
                    } catch (_: Exception) {
                    }
                }
            }
        }

        /** Only for signing in to YouTube: Google's two sign-in addresses, nothing else. */
        @JavascriptInterface
        fun httpPost(id: Int, url: String, form: String) {
            if (url != "https://oauth2.googleapis.com/device/code" && url != "https://oauth2.googleapis.com/token") {
                deliver(id, false, "")
                return
            }
            thread {
                var body = ""
                try {
                    val c = URL(url).openConnection() as HttpURLConnection
                    c.requestMethod = "POST"
                    c.doOutput = true
                    c.connectTimeout = 8000
                    c.readTimeout = 10000
                    c.setRequestProperty("Content-Type", "application/x-www-form-urlencoded")
                    c.outputStream.use { it.write(form.toByteArray()) }
                    // "not approved yet" arrives as an error status with a readable answer
                    val stream = if (c.responseCode in 200..299) c.inputStream else c.errorStream
                    body = stream?.bufferedReader()?.use { it.readText() } ?: ""
                    c.disconnect()
                } catch (_: Exception) {
                }
                deliver(id, body.isNotEmpty(), body)
            }
        }

        @JavascriptInterface
        fun appVersion(): Int = BuildConfig.VERSION_CODE

        @JavascriptInterface
        fun checkUpdate() {
            thread {
                val r = try { Updater.latest() } catch (_: Exception) { null }
                if (r != null) latestRelease = r
                val info = JSONObject()
                    .put("ok", r != null)
                    .put("current", BuildConfig.VERSION_CODE)
                    .put("latest", r?.build ?: 0)
                    .put("available", r != null && r.build > BuildConfig.VERSION_CODE)
                runOnUiThread { web.evaluateJavascript("window.app&&app.updateInfo($info)", null) }
            }
        }

        @JavascriptInterface
        fun installUpdate() {
            val r = latestRelease
            if (r == null) {
                runOnUiThread { js("app.updateFailed('Check for updates again, then install')") }
                return
            }
            if (Build.VERSION.SDK_INT >= 26 && !packageManager.canRequestPackageInstalls()) {
                runOnUiThread {
                    js("app.updateFailed('Allow Spovi to install apps, then come back and tap Install again')")
                    try {
                        startActivity(Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:$packageName")))
                    } catch (_: ActivityNotFoundException) {
                    }
                }
                return
            }
            thread {
                try {
                    val apk = Updater.download(this@MainActivity, r) { pct ->
                        runOnUiThread { js("app.updateProgress($pct)") }
                    }
                    runOnUiThread {
                        js("app.updateProgress(100)")
                        Updater.install(this@MainActivity, apk)
                    }
                } catch (e: Exception) {
                    runOnUiThread { js("app.updateFailed('Download failed. Check your connection and try again')") }
                }
            }
        }

        @JavascriptInterface
        fun takeShare(): String {
            val s = pendingShare
            pendingShare = ""
            return s
        }
    }

    @Volatile private var latestRelease: Updater.Release? = null

    private fun js(code: String) = web.evaluateJavascript("window.app&&$code", null)

    private fun deliver(id: Int, ok: Boolean, body: String) {
        runOnUiThread { web.evaluateJavascript("window.app&&app.httpDone($id,$ok,${JSONObject.quote(body)})", null) }
    }

    override fun onDestroy() {
        outputs?.stop()
        Remote.handler = null
        stopService(Intent(this, PlaybackService::class.java))
        (web.parent as? ViewGroup)?.removeView(web)
        web.destroy()
        super.onDestroy()
    }
}
