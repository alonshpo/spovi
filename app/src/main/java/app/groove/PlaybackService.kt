package app.groove

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.Build
import android.os.IBinder
import android.support.v4.media.MediaMetadataCompat
import android.support.v4.media.session.MediaSessionCompat
import android.support.v4.media.session.PlaybackStateCompat
import androidx.core.app.NotificationCompat
import androidx.core.app.ServiceCompat
import androidx.core.content.ContextCompat
import androidx.media.app.NotificationCompat.MediaStyle

/**
 * Keeps Groove playing in the background and shows the media notification
 * with lock-screen and headphone controls.
 */
class PlaybackService : Service() {

    companion object {
        private const val CHANNEL = "playback"
        private const val NOTIFICATION_ID = 1

        @Volatile private var instance: PlaybackService? = null

        fun update(ctx: Context, title: String, artist: String, playing: Boolean) {
            val running = instance
            if (running != null) {
                running.show(title, artist, playing)
            } else if (playing) {
                val i = Intent(ctx, PlaybackService::class.java)
                    .putExtra("title", title)
                    .putExtra("artist", artist)
                    .putExtra("playing", true)
                try {
                    ContextCompat.startForegroundService(ctx, i)
                } catch (_: Exception) {
                }
            }
        }
    }

    private lateinit var session: MediaSessionCompat
    private var title = ""
    private var artist = ""
    private var playing = false

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onCreate() {
        super.onCreate()
        instance = this
        val nm = getSystemService(NotificationManager::class.java)
        nm.createNotificationChannel(
            NotificationChannel(CHANNEL, "Playback", NotificationManager.IMPORTANCE_LOW).apply {
                setShowBadge(false)
            }
        )
        session = MediaSessionCompat(this, "Groove").apply {
            setCallback(object : MediaSessionCompat.Callback() {
                override fun onPlay() = Remote.send("play")
                override fun onPause() = Remote.send("pause")
                override fun onSkipToNext() = Remote.send("next")
                override fun onSkipToPrevious() = Remote.send("prev")
                override fun onStop() = Remote.send("pause")
            })
            isActive = true
        }
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        if (intent?.hasExtra("title") == true) {
            title = intent.getStringExtra("title") ?: ""
            artist = intent.getStringExtra("artist") ?: ""
            playing = intent.getBooleanExtra("playing", false)
        }
        show(title, artist, playing)
        intent?.getStringExtra("cmd")?.let { Remote.send(it) }
        return START_NOT_STICKY
    }

    fun show(t: String, a: String, p: Boolean) {
        title = t
        artist = a
        playing = p
        session.setMetadata(
            MediaMetadataCompat.Builder()
                .putString(MediaMetadataCompat.METADATA_KEY_TITLE, t)
                .putString(MediaMetadataCompat.METADATA_KEY_ARTIST, a)
                .build()
        )
        session.setPlaybackState(
            PlaybackStateCompat.Builder()
                .setActions(
                    PlaybackStateCompat.ACTION_PLAY or PlaybackStateCompat.ACTION_PAUSE or
                        PlaybackStateCompat.ACTION_PLAY_PAUSE or PlaybackStateCompat.ACTION_SKIP_TO_NEXT or
                        PlaybackStateCompat.ACTION_SKIP_TO_PREVIOUS
                )
                .setState(
                    if (p) PlaybackStateCompat.STATE_PLAYING else PlaybackStateCompat.STATE_PAUSED,
                    PlaybackStateCompat.PLAYBACK_POSITION_UNKNOWN,
                    1f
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
            .setContentTitle(title.ifEmpty { "Groove" })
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
        session.isActive = false
        session.release()
        ServiceCompat.stopForeground(this, ServiceCompat.STOP_FOREGROUND_REMOVE)
        super.onDestroy()
    }
}
