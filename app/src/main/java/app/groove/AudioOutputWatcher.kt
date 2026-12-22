package app.groove

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.media.AudioDeviceCallback
import android.media.AudioDeviceInfo
import android.media.AudioManager
import android.os.Build
import android.os.Handler
import android.os.Looper
import androidx.core.content.ContextCompat

/**
 * Pauses the music when headphones or a Bluetooth speaker connect or disconnect,
 * so it never suddenly plays out loud from the phone (or switches mid-song).
 */
class AudioOutputWatcher(private val ctx: Context, private val onChange: (connected: Boolean) -> Unit) {

    @Volatile var enabled = true

    private val am = ctx.getSystemService(Context.AUDIO_SERVICE) as AudioManager
    private val main = Handler(Looper.getMainLooper())
    private val known = mutableSetOf<Int>()
    private var started = false

    private val personal = mutableSetOf(
        AudioDeviceInfo.TYPE_BLUETOOTH_A2DP,
        AudioDeviceInfo.TYPE_BLUETOOTH_SCO,
        AudioDeviceInfo.TYPE_WIRED_HEADSET,
        AudioDeviceInfo.TYPE_WIRED_HEADPHONES,
        AudioDeviceInfo.TYPE_USB_HEADSET,
    ).apply {
        if (Build.VERSION.SDK_INT >= 31) {
            add(AudioDeviceInfo.TYPE_BLE_HEADSET)
            add(AudioDeviceInfo.TYPE_BLE_SPEAKER)
        }
        if (Build.VERSION.SDK_INT >= 33) add(AudioDeviceInfo.TYPE_BLE_BROADCAST)
    }

    private fun isPersonal(d: AudioDeviceInfo) = d.isSink && d.type in personal

    // Android's own "audio is about to come out of the speaker" signal
    private val noisy = object : BroadcastReceiver() {
        override fun onReceive(c: Context, i: Intent) {
            if (i.action == AudioManager.ACTION_AUDIO_BECOMING_NOISY && enabled) onChange(false)
        }
    }

    private val devices = object : AudioDeviceCallback() {
        override fun onAudioDevicesAdded(added: Array<out AudioDeviceInfo>) {
            // Android also reports the devices that were already there when we start listening: skip those.
            val fresh = added.filter { isPersonal(it) && known.add(it.id) }
            if (started && fresh.isNotEmpty() && enabled) onChange(true)
        }

        override fun onAudioDevicesRemoved(removed: Array<out AudioDeviceInfo>) {
            val gone = removed.filter { isPersonal(it) }
            gone.forEach { known.remove(it.id) }
            if (gone.isNotEmpty() && enabled) onChange(false)
        }
    }

    fun start() {
        am.getDevices(AudioManager.GET_DEVICES_OUTPUTS).filter { isPersonal(it) }.forEach { known.add(it.id) }
        ContextCompat.registerReceiver(
            ctx, noisy, IntentFilter(AudioManager.ACTION_AUDIO_BECOMING_NOISY), ContextCompat.RECEIVER_NOT_EXPORTED
        )
        am.registerAudioDeviceCallback(devices, main)
        // the first callback replays existing devices; ignore it
        main.postDelayed({ started = true }, 1500)
    }

    fun stop() {
        try { ctx.unregisterReceiver(noisy) } catch (_: Exception) {}
        am.unregisterAudioDeviceCallback(devices)
    }
}
