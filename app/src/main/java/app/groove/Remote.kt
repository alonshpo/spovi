package app.groove

/** Carries play/pause/next/prev from the notification and headphones to the player. */
object Remote {
    val COMMANDS = setOf("play", "pause", "toggle", "next", "prev", "tick")

    @Volatile var handler: ((String) -> Unit)? = null

    fun send(cmd: String) {
        handler?.invoke(cmd)
    }
}
