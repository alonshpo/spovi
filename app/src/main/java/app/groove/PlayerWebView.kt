package app.groove

import android.content.Context
import android.view.View
import android.webkit.WebView

/**
 * A WebView that keeps telling the page it's visible, so playback carries on
 * when the screen is off or another app is in front.
 */
class PlayerWebView(context: Context) : WebView(context) {
    override fun onWindowVisibilityChanged(visibility: Int) {
        if (visibility != View.GONE) super.onWindowVisibilityChanged(View.VISIBLE)
    }
}
