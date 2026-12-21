// Groove sync server: keeps one library that your phone and PC both sync with.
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
  if (url === '/health') return send(200, { ok: true });
  if (url !== '/sync' || req.method !== 'POST') return send(404, { error: 'not found' });
  if (!authorized(req.headers.authorization)) return send(401, { error: 'wrong sync code' });
  let size = 0;
  const chunks = [];
  req.on('data', c => {
    size += c.length;
    if (size > 20e6) { send(413, { error: 'too big' }); req.destroy(); } else chunks.push(c);
  });
  req.on('end', () => {
    if (res.writableEnded) return;
    let doc;
    try { doc = JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch (e) { return send(400, { error: 'bad data' }); }
    lib = merge(lib, doc);
    try { save(); } catch (e) { return send(500, { error: 'could not save' }); }
    send(200, lib);
  });
}).listen(PORT, '127.0.0.1', () => console.log('Groove sync listening on 127.0.0.1:' + PORT));
