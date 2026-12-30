// Spovi sync server: keeps one library that your phone and PC both sync with.
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { merge } = require('./merge.js');

const DATA = process.env.GROOVE_DATA || '/var/lib/groove';
const PORT = +process.env.PORT || 8787;
const TOKEN = fs.readFileSync(path.join(DATA, 'token'), 'utf8').trim();
const FILE = path.join(DATA, 'library.json');
const BACKUPS = path.join(DATA, 'backups');

let lib = {};
try { lib = JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch (e) {}

function save() {
  const tmp = FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(lib));
  fs.renameSync(tmp, FILE);
  // one backup per day, last 30 days
  fs.mkdirSync(BACKUPS, { recursive: true });
  fs.copyFileSync(FILE, path.join(BACKUPS, new Date().toISOString().slice(0, 10) + '.json'));
  const all = fs.readdirSync(BACKUPS).sort();
  while (all.length > 30) fs.unlinkSync(path.join(BACKUPS, all.shift()));
}

/* ---------- what each device is playing (queue, song, position), so another one can continue ---------- */
// Kept apart from the library on purpose: nothing here can change or damage it.
const NOW_FILE = path.join(DATA, 'now.json');
let now = {}, nowDirty = false;
try { now = JSON.parse(fs.readFileSync(NOW_FILE, 'utf8')) || {}; } catch (e) {}
function saveNowFile() {
  if (!nowDirty) return;
  nowDirty = false;
  try { fs.writeFileSync(NOW_FILE + '.tmp', JSON.stringify(now)); fs.renameSync(NOW_FILE + '.tmp', NOW_FILE); } catch (e) {}
}
setInterval(saveNowFile, 30000).unref();
for (const sig of ['SIGTERM', 'SIGINT']) process.on(sig, () => { saveNowFile(); process.exit(0); });
// Devices report how long ago they were active instead of a time, so their clocks don't have to agree.
function playState(d) {
  const t = Date.now(), dev = String(d.dev || '').slice(0, 40);
  if (!dev || dev === '__proto__') return { error: 'bad data' };
  const st = d.state;
  let need = false;
  if (st && typeof st === 'object') {
    const old = Object.prototype.hasOwnProperty.call(now, dev) ? now[dev] : null;
    const queue = st.queue || (old && old.q === st.q ? old.queue : null);
    if (queue) {
      now[dev] = { name: String(d.name || '').slice(0, 40), at: t - Math.max(0, +st.age || 0), got: t, playing: !!st.playing,
        idx: +st.idx || 0, pos: +st.pos || 0, dur: +st.dur || 0, q: String(st.q || ''), queue };
      for (const k of Object.keys(now).sort((a, b) => now[b].at - now[a].at).slice(10)) if (k !== dev) delete now[k];
      nowDirty = true;
    } else need = true; // a queue this server hasn't seen: please send it
  }
  const view = (k, full) => { const x = now[k]; return Object.assign({ dev: k, name: x.name, age: t - x.at, sent: t - x.got, playing: x.playing, idx: x.idx, pos: x.pos, dur: x.dur, q: x.q }, full ? { queue: x.queue } : {}); };
  const others = Object.keys(now).filter(k => k !== dev).sort((a, b) => now[b].at - now[a].at);
  return { ok: true, need, you: Object.prototype.hasOwnProperty.call(now, dev) ? view(dev) : null,
    other: others.length ? view(others[0], now[others[0]].q !== d.have) : null, devices: others.map(k => view(k)) };
}

function authorized(h) {
  const m = /^Bearer (.+)$/.exec(h || '');
  if (!m) return false;
  const a = Buffer.from(m[1]), b = Buffer.from(TOKEN);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Authorization, Content-Type',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Max-Age': '86400'
};

http.createServer((req, res) => {
  const send = (code, obj) => { res.writeHead(code, Object.assign({ 'Content-Type': 'application/json' }, CORS)); res.end(JSON.stringify(obj)); };
  if (req.method === 'OPTIONS') { res.writeHead(204, CORS); res.end(); return; }
  const url = req.url.split('?')[0];
  if (url === '/health') return send(200, { ok: true, features: ['now'] });
  if ((url !== '/sync' && url !== '/now') || req.method !== 'POST') return send(404, { error: 'not found' });
  if (!authorized(req.headers.authorization)) return send(401, { error: 'wrong sync code' });
  let size = 0;
  const chunks = [];
  req.on('data', c => {
    size += c.length;
    if (size > (url === '/now' ? 2e6 : 20e6)) { send(413, { error: 'too big' }); req.destroy(); } else chunks.push(c);
  });
  req.on('end', () => {
    if (res.writableEnded) return;
    let doc;
    try { doc = JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch (e) { return send(400, { error: 'bad data' }); }
    if (url === '/now') { let r; try { r = playState(doc || {}); } catch (e) { r = { error: 'bad data' }; } return send(r.error ? 400 : 200, r); }
    lib = merge(lib, doc);
    try { save(); } catch (e) { return send(500, { error: 'could not save' }); }
    send(200, lib);
  });
}).listen(PORT, '127.0.0.1', () => console.log('Spovi sync listening on 127.0.0.1:' + PORT));
