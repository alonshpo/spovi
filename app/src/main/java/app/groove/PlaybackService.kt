package app.groove

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.net.wifi.WifiManager
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.os.PowerManager
import android.os.SystemClock
import android.support.v4.media.MediaMetadataCompat
import android.support.v4.media.session.MediaSessionCompat
import android.support.v4.media.session.PlaybackStateCompat
import androidx.core.app.NotificationCompat
import androidx.core.app.ServiceCompat
import androidx.core.content.ContextCompat
import androidx.media.app.NotificationCompat.MediaStyle
import java.net.HttpURLConnection
import java.net.URL
import kotlin.concurrent.thread
import kotlin.math.abs

/**
 * Keeps Spovi playing in the background and shows the media notification
 * with lock-screen and headphone controls, the song's cover, and a timeline you can drag.
 */
class PlaybackService : Service() {

    companion object {
        private const val CHANNEL = "playback"
        private const val NOTIFICATION_ID = 1
        private const val TICK_MS = 10_000L
        private const val SILENT_MS = 25_000L          // no word from the player for this long = it's stuck
        private const val LOCK_MS = 10 * 60_000L       // renewed every tick, so it can't stay on by mistake
        private const val LOCK_AFTER_PAUSE_MS = 60_000L // covers the gap while the next song is found

        @Volatile private var instance: PlaybackService? = null

        fun update(ctx: Context, title: String, artist: String, playing: Boolean, posMs: Long, durMs: Long, art: String, loading: Boolean) {
            val running = instance
            if (running != null) {
                running.show(title, artist, playing, posMs, durMs, art, loading)
            } else if (playing) {
                val i = Intent(ctx, PlaybackService::class.java)
                    .putExtra("title", title)
                    .putExtra("artist", artist)
                    .putExtra("playing", true)
                    .putExtra("pos", posMs)
                    .putExtra("dur", durMs)
                    .putExtra("art", art)
                    .putExtra("loading", loading)
                try {
                    ContextCompat.startForegroundService(ctx, i)
                } catch (_: Exception) {
                }
            }
        }
    }

    private lateinit var session: MediaSessionCompat
    private val main = Handler(Looper.getMainLooper())
    private var title = ""
    private var artist = ""
    private var playing = false
    private var posMs = 0L
    private var durMs = 0L
    private var artUrl = ""
    private var artBitmap: Bitmap? = null
    private var artLoading = ""
    private var loading = false
    private var publishedAt = 0L
    private var lastReport = 0L
    private lateinit var wake: PowerManager.WakeLock
    @Suppress("DEPRECATION")
    private val wifi by lazy {
        (applicationContext.getSystemService(WIFI_SERVICE) as WifiManager)
            .createWifiLock(WifiManager.WIFI_MODE_FULL_HIGH_PERF, "spovi:stream").apply { setReferenceCounted(false) }
    }

    /**
     * Every 10 seconds while music should be playing: asks the player where it is. The player also uses
     * this to notice that it's stuck. If it doesn't answer at all, the timer on the lock screen stops.
     */
    private val tick = object : Runnable {
        override fun run() {
            if (!playing) return
            Remote.send("tick")
            if (!loading && SystemClock.elapsedRealtime() - lastReport > SILENT_MS) {
                posMs = shownPos(lastReport)
                loading = true
                publish()
            }
            main.postDelayed(this, TICK_MS)
        }
    }

    /** The position the lock screen shows at the given moment. */
    private fun shownPos(at: Long) =
        if (playing && !loading) posMs + (at - publishedAt).coerceAtLeast(0) else posMs

    /** Keeps the phone awake enough to load and play music while the screen is off. */
    private fun keepAwake(on: Boolean) {
        try {
            wake.acquire(if (on) LOCK_MS else LOCK_AFTER_PAUSE_MS)
            if (on) wifi.acquire() else if (wifi.isHeld) wifi.release()
        } catch (_: Exception) {
        }
    }

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onCreate() {
        super.onCreate()
        instance = this
        wake = getSystemService(PowerManager::class.java)
            .newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "spovi:playback").apply { setReferenceCounted(false) }
        val nm = getSystemService(NotificationManager::class.java)
        nm.createNotificationChannel(
            NotificationChannel(CHANNEL, "Playback", NotificationManager.IMPORTANCE_LOW).apply {
                setShowBadge(false)
            }
        )
        session = MediaSessionCompat(this, "Spovi").apply {
            setCallback(object : MediaSessionCompat.Callback() {
                override fun onPlay() = Remote.send("play")
                override fun onPause() = Remote.send("pause")
                override fun onSkipToNext() = Remote.send("next")
                override fun onSkipToPrevious() = Remote.send("prev")
                override fun onStop() = Remote.send("pause")
                override fun onSeekTo(pos: Long) {
                    // show the new position right away; the player confirms it a moment later
                    posMs = pos
                    publish()
                    Remote.send("seek:$pos")
                }
            })
            isActive = true
        }
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        if (intent?.hasExtra("title") == true) {
            show(
                intent.getStringExtra("title") ?: "",
                intent.getStringExtra("artist") ?: "",
                intent.getBooleanExtra("playing", false),
                intent.getLongExtra("pos", 0),
                intent.getLongExtra("dur", 0),
                intent.getStringExtra("art") ?: "",
                intent.getBooleanExtra("loading", false)
            )
        } else {
            posMs = shownPos(SystemClock.elapsedRealtime())
            publish()
        }
        intent?.getStringExtra("cmd")?.let { Remote.send(it) }
        return START_NOT_STICKY
    }

    fun show(t: String, a: String, p: Boolean, pos: Long, dur: Long, art: String, load: Boolean) {
        val now = SystemClock.elapsedRealtime()
        lastReport = now
        if (p || playing) keepAwake(p)
        if (p && !playing) {
            main.removeCallbacks(tick)
            main.postDelayed(tick, TICK_MS)
        }
        // a routine "still here" report: nothing to redraw if the timer is already right
        if (publishedAt > 0 && t == title && a == artist && p == playing && load == loading &&
            dur == durMs && art == artUrl && abs(shownPos(now) - pos) < 1500
        ) return
        loading = load
        title = t
        artist = a
        playing = p
        posMs = pos.coerceAtLeast(0)
        durMs = dur.coerceAtLeast(0)
        if (art != artUrl) {
            artUrl = art
            artBitmap = null
            loadArt(art)
        }
        publish()
    }

    /** Downloads the cover in the background and crops YouTube's black bars off. */
    private fun loadArt(url: String) {
        if (url.isEmpty() || !url.startsWith("https://")) return
        artLoading = url
        thread {
            val bmp = try {
                val c = URL(url).openConnection() as HttpURLConnection
                c.connectTimeout = 8000
                c.readTimeout = 8000
                val raw = c.inputStream.use { BitmapFactory.decodeStream(it) }
                c.disconnect()
                raw?.let { squareCover(it) }
            } catch (_: Exception) {
                null
            }
            main.post {
                if (artLoading == url && artUrl == url && bmp != null) {
                    artBitmap = bmp
                    posMs = shownPos(SystemClock.elapsedRealtime())
                    publish()
                }
            }
        }
    }

    private fun squareCover(src: Bitmap): Bitmap {
        val w = src.width
        val h = src.height
        // YouTube's 4:3 thumbnails hold a 16:9 picture with black bars above and below
        val contentH = if (w * 3 == h * 4) w * 9 / 16 else h
        val side = minOf(w, contentH)
        val x = (w - side) / 2
        val y = (h - side) / 2
        val sq = Bitmap.createBitmap(src, x, y, side, side)
        return if (side > 512) Bitmap.createScaledBitmap(sq, 512, 512, true) else sq
    }

    private fun publish() {
        publishedAt = SystemClock.elapsedRealtime()
        val meta = MediaMetadataCompat.Builder()
            .putString(MediaMetadataCompat.METADATA_KEY_TITLE, title)
            .putString(MediaMetadataCompat.METADATA_KEY_ARTIST, artist)
        if (durMs > 0) meta.putLong(MediaMetadataCompat.METADATA_KEY_DURATION, durMs)
        artBitmap?.let { meta.putBitmap(MediaMetadataCompat.METADATA_KEY_ALBUM_ART, it) }
        session.setMetadata(meta.build())
        session.setPlaybackState(
            PlaybackStateCompat.Builder()
                .setActions(
                    PlaybackStateCompat.ACTION_PLAY or PlaybackStateCompat.ACTION_PAUSE or
                        PlaybackStateCompat.ACTION_PLAY_PAUSE or PlaybackStateCompat.ACTION_SKIP_TO_NEXT or
                        PlaybackStateCompat.ACTION_SKIP_TO_PREVIOUS or PlaybackStateCompat.ACTION_SEEK_TO
                )
                // Android moves the timeline forward by itself from this position and speed
                .setState(
                    if (playing) PlaybackStateCompat.STATE_PLAYING else PlaybackStateCompat.STATE_PAUSED,
                    posMs,
                    if (playing && !loading) 1f else 0f,
                    publishedAt
                )
                .build()
        )
        val type = if (Build.VERSION.SDK_INT >= 29) ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK else 0
        val n = buildNotification()
        try {
            ServiceCompat.startForeground(this, NOTIFICATION_ID, n, type)
        } catch (_: Exception) {
            getSystemService(NotificationManager::class.java).notify(NOTIFICATION_ID, n)
        }
    }

    private fun action(cmd: String): PendingIntent =
        PendingIntent.getService(
            this,
            cmd.hashCode(),
            Intent(this, PlaybackService::class.java).setAction(cmd).putExtra("cmd", cmd),
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
        )

    private fun buildNotification(): Notification {
        val open = PendingIntent.getActivity(
            this, 0,
            Intent(this, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP),
            PendingIntent.FLAG_IMMUTABLE
        )
        return NotificationCompat.Builder(this, CHANNEL)
            .setSmallIcon(R.drawable.ic_note)
            .setLargeIcon(artBitmap)
            .setContentTitle(title.ifEmpty { "Spovi" })
            .setContentText(artist)
            .setContentIntent(open)
            .setOnlyAlertOnce(true)
            .setSilent(true)
            .setShowWhen(false)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .addAction(R.drawable.ic_prev, "Previous", action("prev"))
            .addAction(
                if (playing) R.drawable.ic_pause else R.drawable.ic_play,
                if (playing) "Pause" else "Play",
                action(if (playing) "pause" else "play")
            )
            .addAction(R.drawable.ic_next, "Next", action("next"))
            .setStyle(MediaStyle().setMediaSession(session.sessionToken).setShowActionsInCompactView(0, 1, 2))
            .build()
    }

    override fun onTaskRemoved(rootIntent: Intent?) {
        Remote.send("pause")
        stopSelf()
    }

    override fun onDestroy() {
        instance = null
        main.removeCallbacksAndMessages(null)
        try {
            if (wake.isHeld) wake.release()
            if (wifi.isHeld) wifi.release()
        } catch (_: Exception) {
        }
        session.isActive = false
        session.release()
        ServiceCompat.stopForeground(this, ServiceCompat.STOP_FOREGROUND_REMOVE)
        super.onDestroy()
    }
}
