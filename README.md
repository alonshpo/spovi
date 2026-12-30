# Spovi

A Spotify-style music player for Android that streams songs from YouTube, with smart shuffle, ad blocking, and offline playback for your own music files.

## What it does

- **Stream from YouTube.** Search for any song (this needs a free YouTube key, see below), paste a YouTube link, or share a song to Spovi from the YouTube or YouTube Music app.
- **Smart shuffle.** Tap the shuffle button twice, or use "Smart shuffle" on any playlist. It plays your songs in random order and mixes in new ones that fit, marked ✦.
  - The new songs come from YouTube's Mixes: what people who play your songs also play. Songs that several of your songs lead to come first.
  - It learns from what you skip and what you let play. You can add a pick to the playlist or tap "Not for me".
  - Set it to Familiar, Balanced or Adventurous in Settings.
  - **100% mix** on a playlist plays only new songs from the Mixes of its songs, and keeps going.
- **Saves your search quota.** Mixes use no searches. If they aren't available, Spovi falls back to Deezer's free "similar artists" data and your own library.
- **In-app updates.** Settings → App updates. This needs the GitHub repository to be public and a saved signing key: a `KEYSTORE_B64` repository secret holding the app's 64-character key, which matches `.github/groove-cert.pem`.
- **Keep playing.** When the queue runs out, it carries on with similar songs. You can turn this off in Settings.
- **Downloads.** Library → Downloads → Add files copies music files from your phone into Spovi so they play offline.
- **Ad blocking.** Blocks known ad and tracking servers, the way browser ad blockers do. YouTube serves some ads from its own servers, so this catches many ads but not all. You can turn it off in Settings.
- **Background playback.** Music keeps going with the screen off, with controls on the lock screen and in the notification, and it works with headphone buttons.
- **Likes, playlists, queue, repeat, and a backup and restore** for your library.

YouTube can't be downloaded in Spovi, only streamed. Downloads are for music files you already own.

## Get the APK without a computer (GitHub, from your phone)

1. Make a free account at github.com and create a new **private** repository.
2. Upload all the files in this folder, keeping the folders as they are. The hidden `.github` folder is needed too.
3. Open the **Actions** tab. The "Build APK" job runs on its own, or you can tap **Run workflow**. It takes about 5 minutes.
4. Open the finished run, download **Groove-apk** (it comes as a zip), unzip it, and tap `app-release.apk` to install. Android will ask you to allow installs from your browser or files app.

Each cloud build is signed with a new key. To install a newer build, uninstall the old one first. Back up your library first: Settings → Copy backup.

## Or build it in Android Studio

Open this folder in Android Studio, let it sync, and press Run.

## Get your YouTube key (free, about 2 minutes)

1. Go to https://console.cloud.google.com/apis/library/youtube.googleapis.com, sign in, create a project if it asks, and tap **Enable**.
2. Go to https://console.cloud.google.com/apis/credentials → **Create credentials** → **API key**.
3. In Spovi, open Settings and paste the key.

The free quota allows about 100 searches a day. Smart shuffle doesn't use them.

## Windows app

Download **Spovi-Setup.exe** from the Releases page and run it. Windows may show "Windows protected your PC" because the app isn't signed with a paid certificate. Click **More info** → **Run anyway**. It installs for your user only, adds a Start menu shortcut, and updates itself from Settings → App updates. Media keys on your keyboard control Spovi.

The desktop app is in `desktop/` (Electron). It runs the same player as the Android app.

## Sync between phone and PC (your own server)

The `server/` folder has a small sync server, about 50 MB of RAM, that runs on any small Linux VM, such as an Oracle Cloud free VM. Likes, playlists, "Not for me" picks and settings sync. Downloads don't, because they stay on the device with the files.

1. **Open ports 80 and 443 in Oracle Cloud:** go to Networking → Virtual cloud networks → your VCN → Subnets → your subnet → Security Lists → Default Security List → **Add Ingress Rules**. Set Source CIDR to `0.0.0.0/0`, IP protocol to TCP, and destination port to `80`, then add a second rule for `443`.
2. **SSH into the VM** and run:
   ```
   curl -fsSL https://raw.githubusercontent.com/alonshpo/spovi/main/server/install.sh | sudo bash
   ```
3. It prints a **server address** and a **sync code**. Enter both in Spovi on each device: Settings → Sync between devices.

With sync on, Spovi also shares the current song, position and queue every 10 seconds, so you can press play on your other device and carry on. The first device then pauses by itself. You can turn this off under Settings → Sync between devices, and **Check it now** there shows whether your server supports it.

Run the same command again to update the server. Your library and code are kept. The server stores everything in `/var/lib/groove` and keeps a daily backup there for 30 days.

## How it's built

- `app/src/main/assets/`: the player interface and smart shuffle (`app.js`), written in HTML, CSS and JavaScript.
- `MainActivity.kt`: the app shell. It hosts the player, adds music files, and handles links shared from other apps.
- `AdBlocker.kt`: the list of blocked ad and tracking servers.
- `PlaybackService.kt`: background playback, the media notification, and lock-screen and headphone controls.
- `LocalMusic.kt`: serves your downloaded files to the player, with seeking.

YouTube plays through YouTube's official embedded player.
