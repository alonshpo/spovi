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
import android.provider.OpenableColumns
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
import java.util.UUID
import kotlin.concurrent.thread

class MainActivity : AppCompatActivity() {

    companion object {
        const val HOST = "appassets.androidplatform.net"
    }

    private lateinit var web: PlayerWebView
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

        web.addJavascriptInterface(Bridge(), "Android")

        Remote.handler = { cmd ->
            runOnUiThread {
                if (cmd in Remote.COMMANDS) web.evaluateJavascript("window.app&&app.remote('$cmd')", null)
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
        fun nowPlaying(title: String, artist: String, playing: Boolean) {
            runOnUiThread { PlaybackService.update(this@MainActivity, title, artist, playing) }
        }

        @JavascriptInterface
        fun copy(text: String) {
            runOnUiThread {
                val cm = getSystemService(CLIPBOARD_SERVICE) as ClipboardManager
                cm.setPrimaryClip(ClipData.newPlainText("Groove", text))
            }
        }

        @JavascriptInterface
        fun openUrl(url: String) {
            runOnUiThread { openExternal(Uri.parse(url)) }
        }

        @JavascriptInterface
        fun takeShare(): String {
            val s = pendingShare
            pendingShare = ""
            return s
        }
    }

    override fun onDestroy() {
        Remote.handler = null
        stopService(Intent(this, PlaybackService::class.java))
        (web.parent as? ViewGroup)?.removeView(web)
        web.destroy()
        super.onDestroy()
    }
}
