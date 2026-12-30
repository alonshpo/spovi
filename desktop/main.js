// Spovi for Windows: the same player as the Android app, in its own window.
const { app, BrowserWindow, session, net, shell, clipboard, dialog, ipcMain, globalShortcut, Menu } = require('electron');
const path = require('path');
const fs = require('fs');
const http = require('http');
const https = require('https');
const crypto = require('crypto');
const { shouldBlock } = require('./adblock');

let autoUpdater = null;
try { autoUpdater = require('electron-updater').autoUpdater; } catch (e) {}

// Media keys go to Spovi (play/pause, next, previous) instead of the YouTube player inside it.
app.commandLine.appendSwitch('disable-features', 'HardwareMediaKeyHandling,MediaSessionService');

// Data folder. (Spovi was called Groove before; its older library is in the "Groove" folder and is
// brought over once if this one is empty.)
app.setPath('userData', path.join(app.getPath('appData'), 'Spovi'));
const OLD_DATA = path.join(app.getPath('appData'), 'Groove');

// Look like normal Chrome to YouTube, not "Electron".
app.userAgentFallback = app.userAgentFallback.replace(/ Electron\/\S+/, '').replace(/ (spovi|Spovi|groove|Groove)\/\S+/, '');

if (!app.requestSingleInstanceLock()) { app.quit(); return; }
// Matches the installer's shortcut so Windows shows Spovi's own icon on the taskbar.
app.setAppUserModelId('app.groove');

// The player runs at a secure (https) address, the same one the Android app uses, because some record
// labels block their videos on plain local addresses like http://127.0.0.1. The name points to this
// computer only inside Spovi, and Spovi trusts its own certificate for it.
const HOST = 'appassets.androidplatform.net';
const PORT = 47821;        // old address, kept only to move your library over
const HTTPS_PORT = 47822;
const ORIGIN = `https://${HOST}:${HTTPS_PORT}`;
app.commandLine.appendSwitch('host-resolver-rules', `MAP ${HOST} 127.0.0.1`);
const WEB = app.isPackaged ? path.join(process.resourcesPath, 'web') : path.join(__dirname, '..', 'app', 'src', 'main', 'assets');
const DATA = app.getPath('userData');
const MUSIC = path.join(DATA, 'music');
const SETTINGS = path.join(DATA, 'settings.json');
fs.mkdirSync(MUSIC, { recursive: true });

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json',
  '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.mp4': 'audio/mp4', '.aac': 'audio/aac', '.ogg': 'audio/ogg', '.oga': 'audio/ogg',
  '.opus': 'audio/ogg', '.flac': 'audio/flac', '.wav': 'audio/wav', '.webm': 'audio/webm', '.wma': 'audio/x-ms-wma'
};
const AUDIO_EXT = ['mp3', 'm4a', 'mp4', 'aac', 'ogg', 'oga', 'opus', 'flac', 'wav', 'webm'];

let settings = { adblock: true };
try { settings = Object.assign(settings, JSON.parse(fs.readFileSync(SETTINGS, 'utf8'))); } catch (e) {}
const saveSettings = () => { try { fs.writeFileSync(SETTINGS, JSON.stringify(settings)); } catch (e) {} };

/* ---------- local server for the player and your music files ---------- */
function serveFile(file, req, res) {
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) { res.writeHead(404); res.end(); return; }
    const type = TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream';
    const size = st.size;
    let start = 0, end = size - 1;
    const m = /bytes=(\d*)-(\d*)/.exec(req.headers.range || '');
    const head = { 'Content-Type': type, 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-cache' };
    if (m) {
      if (m[1]) { start = +m[1]; if (m[2]) end = Math.min(+m[2], size - 1); }
      else if (m[2]) start = Math.max(0, size - +m[2]);
      if (start > end || start >= size) { res.writeHead(416, { 'Content-Range': `bytes */${size}` }); res.end(); return; }
      res.writeHead(206, Object.assign(head, { 'Content-Range': `bytes ${start}-${end}/${size}`, 'Content-Length': end - start + 1 }));
    } else {
      res.writeHead(200, Object.assign(head, { 'Content-Length': size }));
    }
    if (req.method === 'HEAD') { res.end(); return; }
    fs.createReadStream(file, { start, end }).pipe(res);
  });
}
function handle(req, res) {
  let p;
  try { p = decodeURIComponent(new URL(req.url, ORIGIN).pathname); } catch (e) { res.writeHead(400); res.end(); return; }
  if (p.startsWith('/music/')) return serveFile(path.join(MUSIC, path.basename(p)), req, res);
  if (p === '/' || p === '') p = '/index.html';
  const file = path.normalize(path.join(WEB, p));
  if (!file.startsWith(WEB + path.sep)) { res.writeHead(404); res.end(); return; }
  serveFile(file, req, res);
}
// tiny page that reads the library saved at the old address (used once, when moving it)
const EXPORT_PAGE = '<!DOCTYPE html><script>try{Android.exportStorage(localStorage.getItem("groove.v1")||"")}catch(e){Android.exportStorage("")}</script>';
const server = http.createServer((req, res) => {
  if (req.url.split('?')[0] === '/__export') { res.writeHead(200, { 'Content-Type': 'text/html' }); res.end(EXPORT_PAGE); return; }
  handle(req, res);
});

/* ---------- certificate for the secure local address (made once, kept in the data folder) ---------- */
async function tlsCreds() {
  const kf = path.join(DATA, 'tls-key.pem'), cf = path.join(DATA, 'tls-cert.pem');
  try { return { key: fs.readFileSync(kf), cert: fs.readFileSync(cf) }; } catch (e) {}
  const selfsigned = require('selfsigned');
  const p = await selfsigned.generate([{ name: 'commonName', value: HOST }], {
    days: 3650, keySize: 2048, algorithm: 'sha256',
    extensions: [{ name: 'subjectAltName', altNames: [{ type: 2, value: HOST }] }]
  });
  fs.writeFileSync(kf, p.private); fs.writeFileSync(cf, p.cert);
  return { key: p.private, cert: p.cert };
}
app.on('certificate-error', (e, wc, url, err, cert, cb) => {
  let host = '';
  try { host = new URL(url).hostname; } catch (er) {}
  if (host === HOST) { e.preventDefault(); cb(true); } else cb(false);
});

/* ---------- moving the library from the old address (once) ---------- */
let migrationData = null;
function exportFrom(sess) {
  return new Promise(resolve => {
    let done = false, w = null;
    const finish = v => {
      if (done) return; done = true;
      ipcMain.removeListener('exportStorage', onData);
      try { w && w.destroy(); } catch (er) {}
      resolve(v);   // null = couldn't read it
    };
    const onData = (e, d) => { if (w && e.sender === w.webContents) finish(d || ''); };
    ipcMain.on('exportStorage', onData);
    try {
      w = new BrowserWindow({ show: false, webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true, session: sess } });
      w.loadURL(`http://127.0.0.1:${PORT}/__export`).catch(() => finish(null));
    } catch (er) { finish(null); }
    setTimeout(() => finish(null), 8000);
  });
}
async function prepareMigration() {
  if (settings.movedToHttps) return;
  let data = await exportFrom(session.defaultSession);
  if (data === '' && fs.existsSync(OLD_DATA) && typeof session.fromPath === 'function') {
    try { data = await exportFrom(session.fromPath(OLD_DATA)); } catch (e) { data = null; }
  }
  migrationData = data; // null if it couldn't be read: try again next time
}
ipcMain.on('takeMigration', e => {
  e.returnValue = migrationData || '';
  if (migrationData !== null) { settings.movedToHttps = true; saveSettings(); }
  migrationData = null;
});

/* ---------- window ---------- */
let win = null;
let opened = false;   // true once the real window exists
const js = code => { if (win && !win.isDestroyed()) win.webContents.executeJavaScript(`window.app&&${code}`).catch(() => {}); };

function createWindow() {
  win = new BrowserWindow({
    width: 1100, height: 780, minWidth: 380, minHeight: 560,
    backgroundColor: '#0f0f12', title: 'Spovi', autoHideMenuBar: true,
    icon: path.join(__dirname, 'build', process.platform === 'win32' ? 'icon.ico' : 'icon.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true, backgroundThrottling: false }
  });
  opened = true;
  Menu.setApplicationMenu(null);
  win.loadURL(ORIGIN + '/index.html');
  // Links open in your normal browser.
  // Middle-click (background tab) opens nothing; a normal click on a YouTube link opens your browser.
  win.webContents.setWindowOpenHandler(({ url, disposition }) => {
    if (disposition !== 'background-tab' && /^https?:/.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith(ORIGIN)) { e.preventDefault(); if (/^https?:/.test(url)) shell.openExternal(url); } });
  win.on('closed', () => { win = null; });
}

app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });

app.whenReady().then(() => {
  session.defaultSession.webRequest.onBeforeRequest({ urls: ['*://*/*'] }, (d, cb) => cb({ cancel: !!settings.adblock && shouldBlock(d.url) }));
  const fail = err => {
    dialog.showErrorBox('Spovi', `Spovi couldn't start because a port it needs is in use by another program.\n\n${err.message}`);
    app.quit();
  };
  server.on('error', fail);
  server.listen(PORT, '127.0.0.1', async () => {
    try {
      const secure = https.createServer(await tlsCreds(), handle);
      secure.on('error', fail);
      await prepareMigration();
      secure.listen(HTTPS_PORT, '127.0.0.1', createWindow);
    } catch (e) { fail(e); }
  });
  const keys = { MediaPlayPause: 'toggle', MediaNextTrack: 'next', MediaPreviousTrack: 'prev', MediaStop: 'pause' };
  for (const [k, cmd] of Object.entries(keys)) { try { globalShortcut.register(k, () => js(`app.remote('${cmd}')`)); } catch (e) {} }
});
app.on('will-quit', () => globalShortcut.unregisterAll());
// Moving the library uses a hidden window before the real one; closing that must not quit Spovi.
app.on('window-all-closed', () => { if (opened) app.quit(); });

/* ---------- bridge (same calls as the Android app) ---------- */
ipcMain.on('importFiles', async () => {
  const r = await dialog.showOpenDialog(win, { title: 'Add music files', properties: ['openFile', 'multiSelections'], filters: [{ name: 'Music', extensions: AUDIO_EXT }] });
  if (r.canceled) return;
  const out = [];
  for (const src of r.filePaths) {
    try {
      const ext = (path.extname(src).slice(1).toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 5)) || 'mp3';
      const file = crypto.randomUUID() + '.' + ext;
      await fs.promises.copyFile(src, path.join(MUSIC, file));
      out.push({ file, name: path.basename(src, path.extname(src)) });
    } catch (e) {}
  }
  js(`app.onImported(${JSON.stringify(out)})`);
});
ipcMain.on('deleteFile', (e, name) => { fs.unlink(path.join(MUSIC, path.basename(name)), () => {}); });
ipcMain.on('setAdblock', (e, on) => { settings.adblock = on; saveSettings(); });
ipcMain.on('nowPlaying', (e, title, artist, playing) => {
  if (win) win.setTitle(title ? `${playing ? '▶ ' : ''}${title}${artist ? ' — ' + artist : ''} · Spovi` : 'Spovi');
});
ipcMain.on('copy', (e, text) => clipboard.writeText(text));
ipcMain.on('openUrl', (e, url) => { if (/^https?:\/\//.test(url)) shell.openExternal(url); });
ipcMain.on('httpGet', async (e, id, url) => {
  let ok = false, body = '';
  try {
    const u = new URL(url);
    if (u.protocol === 'https:' && u.hostname === 'api.deezer.com') {
      const r = await net.fetch(url, { headers: { Accept: 'application/json' } });
      ok = r.ok; body = await r.text();
    }
  } catch (err) {}
  js(`app.httpDone(${id},${ok},${JSON.stringify(body)})`);
});

// Only for signing in to YouTube: Google's two sign-in addresses, nothing else.
ipcMain.on('httpPost', async (e, id, url, form) => {
  let ok = false, body = '';
  if (url === 'https://oauth2.googleapis.com/device/code' || url === 'https://oauth2.googleapis.com/token') {
    try {
      const r = await net.fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: form });
      body = await r.text(); ok = !!body;
    } catch (err) {}
  }
  js(`app.httpDone(${id},${ok},${JSON.stringify(body)})`);
});

/* ---------- updates from the GitHub Releases page ---------- */
const buildOf = v => +String(v || '').split('.').pop() || 0;
ipcMain.on('appVersion', e => { e.returnValue = buildOf(app.getVersion()); });
let installing = false;
if (autoUpdater) {
  autoUpdater.autoDownload = false;
  autoUpdater.autoInstallOnAppQuit = true;
  autoUpdater.on('download-progress', p => js(`app.updateProgress(${Math.floor(p.percent || 0)})`));
  autoUpdater.on('update-downloaded', () => { js('app.updateProgress(100)'); setTimeout(() => autoUpdater.quitAndInstall(true, true), 1200); });
  // only while installing: the check every 10 minutes must not complain when you're offline
  autoUpdater.on('error', err => installing && (installing = false, js(`app.updateFailed(${JSON.stringify("Update didn't work: " + (err && err.message || 'unknown error').slice(0, 120))})`)));
}
ipcMain.on('checkUpdate', async () => {
  const current = buildOf(app.getVersion());
  if (!autoUpdater || !app.isPackaged) { js(`app.updateInfo(${JSON.stringify({ ok: false, current, latest: 0, available: false })})`); return; }
  try {
    const r = await autoUpdater.checkForUpdates();
    const latest = buildOf(r && r.updateInfo && r.updateInfo.version);
    js(`app.updateInfo(${JSON.stringify({ ok: true, current, latest, available: latest > current })})`);
  } catch (err) {
    js(`app.updateInfo(${JSON.stringify({ ok: false, current, latest: 0, available: false })})`);
  }
});
ipcMain.on('installUpdate', () => { if (autoUpdater) { installing = true; autoUpdater.downloadUpdate().catch(() => {}); } });
