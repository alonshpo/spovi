'use strict';
{
/* ================= helpers ================= */
const A = window.Android || null;
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid = () => Math.random().toString(36).slice(2, 10);
const fmt = s => { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const shuffleArr = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const uniq = a => [...new Set(a)];
const norm = s => String(s || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const hue = s => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };
const decoder = document.createElement('textarea');
const decode = s => { decoder.innerHTML = s; return decoder.value; };

const P = {
  play:'M8 5v14l11-7z', pause:'M6 19h4V5H6v14zm8-14v14h4V5h-4z',
  next:'M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z', prev:'M6 6h2v12H6zm3.5 6l8.5 6V6z',
  shuffle:'M10.59 9.17L5.41 4 4 5.41l5.17 5.17 1.42-1.41zM14.5 4l2.04 2.04L4 18.59 5.41 20 17.96 7.46 20 9.5V4h-5.5zm.33 9.41l-1.41 1.41 3.13 3.13L14.5 20H20v-5.5l-2.04 2.04-3.13-3.13z',
  repeat:'M7 7h10v3l4-4-4-4v3H5v6h2V7zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2v4z',
  repeat1:'M7 7h10v3l4-4-4-4v3H5v6h2V7zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2v4zm-4-2V9h-1l-2 1v1h1.5v4H13z',
  heart:'M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z',
  heartO:'M16.5 3c-1.74 0-3.41.81-4.5 2.09C10.91 3.81 9.24 3 7.5 3 4.42 3 2 5.42 2 8.5c0 3.78 3.4 6.86 8.55 11.54L12 21.35l1.45-1.32C18.6 15.36 22 12.28 22 8.5 22 5.42 19.58 3 16.5 3zm-4.4 15.55l-.1.1-.1-.1C7.14 14.24 4 11.39 4 8.5 4 6.5 5.5 5 7.5 5c1.54 0 3.04.99 3.57 2.36h1.87C13.46 5.99 14.96 5 16.5 5c2 0 3.5 1.5 3.5 3.5 0 2.89-3.14 5.74-7.9 10.05z',
  vol:'M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z',
  volLow:'M18.5 12c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM5 9v6h4l5 5V4L9 9H5z',
  volOff:'M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06c1.38-.31 2.63-.95 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4L9.91 6.09 12 8.18V4z',
  more:'M12 8c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm0 2c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0 6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z',
  home:'M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z',
  search:'M15.5 14h-.79l-.28-.27A6.471 6.471 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z',
  library:'M4 6H2v14c0 1.1.9 2 2 2h14v-2H4V6zm16-4H8c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm-1 9H9V9h10v2zm-4 4H9v-2h6v2zm4-8H9V5h10v2z',
  gear:'M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58a.49.49 0 0 0 .12-.61l-1.92-3.32a.488.488 0 0 0-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54a.484.484 0 0 0-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58a.49.49 0 0 0-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z',
  chev:'M10 6L8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z',
  sync:'M12 4V1L8 5l4 4V6c3.31 0 6 2.69 6 6 0 1.01-.25 1.97-.7 2.8l1.46 1.46C19.54 15.03 20 13.57 20 12c0-4.42-3.58-8-8-8zm0 14c-3.31 0-6-2.69-6-6 0-1.01.25-1.97.7-2.8L5.24 7.74C4.46 8.97 4 10.43 4 12c0 4.42 3.58 8 8 8v3l4-4-4-4v3z',
  down:'M7.41 8.59L12 13.17l4.59-4.58L18 10l-6 6-6-6 1.41-1.41z',
  back:'M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z',
  sparkle:'M12 2l2.4 7.6L22 12l-7.6 2.4L12 22l-2.4-7.6L2 12l7.6-2.4z',
  add:'M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z',
  queue:'M15 6H3v2h12V6zm0 4H3v2h12v-2zM3 16h8v-2H3v2zM17 6v8.18c-.31-.11-.65-.18-1-.18-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3V8h3V6h-5z',
  upload:'M9 16h6v-6h4l-7-7-7 7h4zm-4 2h14v2H5z',
  close:'M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z',
  block:'M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zM4 12c0-4.42 3.58-8 8-8 1.85 0 3.55.63 4.9 1.69L5.69 16.9A7.902 7.902 0 0 1 4 12zm8 8c-1.85 0-3.55-.63-4.9-1.69L18.31 7.1A7.902 7.902 0 0 1 20 12c0 4.42-3.58 8-8 8z',
  grip:'M9 4.5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0zm0 7.5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0zm-1.5 9a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM18 4.5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0zM16.5 13.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM18 19.5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0z',
  note:'M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z',
  dl:'M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z',
  trash:'M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z',
  edit:'M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04a.996.996 0 0 0 0-1.41l-2.34-2.34a.996.996 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z',
  person:'M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z',
  open:'M19 19H5V5h7V3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14c1.1 0 2-.9 2-2v-7h-2v7zM14 3v2h3.59l-9.83 9.83 1.41 1.41L19 6.41V10h2V3h-7z',
  history:'M13 3a9 9 0 0 0-9 9H1l3.89 3.89.07.14L9 12H6c0-3.87 3.13-7 7-7s7 3.13 7 7-3.13 7-7 7c-1.93 0-3.68-.79-4.94-2.06l-1.42 1.42A8.954 8.954 0 0 0 13 21a9 9 0 0 0 0-18zm-1 5v5l4.28 2.54.72-1.21-3.5-2.08V8H12z',
  link:'M3.9 12c0-1.71 1.39-3.1 3.1-3.1h4V7H7c-2.76 0-5 2.24-5 5s2.24 5 5 5h4v-1.9H7c-1.71 0-3.1-1.39-3.1-3.1zM8 13h8v-2H8v2zm9-6h-4v1.9h4c1.71 0 3.1 1.39 3.1 3.1s-1.39 3.1-3.1 3.1h-4V17h4c2.76 0 5-2.24 5-5s-2.24-5-5-5z'
};
const ic = (n, s = 24) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" aria-hidden="true"><path d="${P[n]}"/></svg>`;

let toastT;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2600); }

/* ================= store ================= */
const KEY = 'groove.v1';
// Windows app: bring the library over once from its old local address
try { const m = window.Android && window.Android.takeMigration && window.Android.takeMigration(); if (m && !localStorage.getItem(KEY)) localStorage.setItem(KEY, m); } catch (e) {}
const defaults = () => ({ tracks: {}, liked: [], playlists: [], history: [], stats: {}, disliked: [], sug: {},
  settings: { apiKey: '', adblock: true, smartEvery: 3, autoplay: true, discovery: 1, pauseOnOutput: true, playSync: true }, session: null, badArtists: [], dz: { a: {}, top: {}, rel: {} }, quota: null });
const S = (() => {
  try { const d = JSON.parse(localStorage.getItem(KEY)); if (d && d.tracks) { const s = Object.assign(defaults(), d); s.settings = Object.assign(defaults().settings, d.settings); return s; } } catch (e) {}
  return defaults();
})();
let saveT;
function save() { clearTimeout(saveT); saveT = setTimeout(saveNow, 400); }
function saveNow() {
  clearTimeout(saveT);
  let changed = false;
  try { changed = stamp(); } catch (e) {}
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast('Storage is full'); }
  if (changed) scheduleSync();
}

/* ================= tracks ================= */
const temp = {};
const T = id => S.tracks[id] || temp[id];
function keep(id) { const t = T(id); if (t && !S.tracks[id]) { S.tracks[id] = t; save(); } return t; }
const isLiked = id => S.liked.includes(id);
const files = () => Object.values(S.tracks).filter(t => t.kind === 'file').sort((a, b) => (b.added || 0) - (a.added || 0));
const art = id => norm(T(id)?.artist);

function cleanTitle(raw, channel) {
  let t = decode(raw || '')
    .replace(/\s*[([][^)\]]*(official|video|audio|lyric|visuali[sz]er|\bhd\b|4k|\bmv\b|m\/v|remaster)[^)\]]*[)\]]/gi, '')
    .replace(/\s*\|.*$/, '').replace(/\s+/g, ' ').trim();
  let artist = decode(channel || '').replace(/\s*-\s*Topic$/i, '').replace(/\s*VEVO$/i, '').replace(/\s*official$/i, '').trim();
  const m = t.match(/^(.+?)\s+[-–—]\s+(.+)$/);
  if (m) { artist = m[1].trim(); t = m[2].trim(); }
  return { title: t || decode(raw || ''), artist };
}
function mkYt(vid, title, artist, thumb) {
  const id = 'yt:' + vid;
  const ex = T(id); if (ex) return ex;
  const t = { id, kind: 'yt', vid, title: title || 'YouTube song', artist: artist || '', thumb: thumb || `https://i.ytimg.com/vi/${vid}/hqdefault.jpg` };
  if (!title) t.pending = 1;
  temp[id] = t; return t;
}
function parseVid(s) {
  s = String(s || '').trim();
  const m = s.match(/(?:youtu\.be\/|[?&]v=|\/shorts\/|\/embed\/|\/live\/)([\w-]{11})/);
  if (m) return m[1];
  if (/^[\w-]{11}$/.test(s)) return s;
  return null;
}
function artHTML(t, cls = 'art') {
  if (!t) return `<span class="${cls} gen" style="--h:200">${ic('note')}</span>`;
  if (t.thumb) return `<span class="${cls}"><img src="${esc(t.thumb)}" alt="" loading="lazy"></span>`;
  return `<span class="${cls} gen" style="--h:${hue(t.title)}">${ic('note')}</span>`;
}

/* ================= YouTube search ================= */
async function ytSearch(q, n = 20, anyCategory) {
  const k = S.settings.apiKey.trim();
  if (!k) throw new Error('nokey');
  const u = 'https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&videoEmbeddable=true' + (anyCategory ? '' : '&videoCategoryId=10') + '&maxResults=' + n +
    '&q=' + encodeURIComponent(q) + '&key=' + encodeURIComponent(k);
  quota().used++; save();
  const r = await fetch(u);
  const j = await r.json();
  if (j.error) {
    if (/quota/i.test(JSON.stringify(j.error))) { quota().used = 100; save(); throw new Error("You've used today's 100 YouTube searches. They reset at 10:00 (Israel time)."); }
    throw new Error(j.error.message || 'Search failed');
  }
  return (j.items || []).filter(i => i.id && i.id.videoId).map(i => {
    const c = cleanTitle(i.snippet.title, i.snippet.channelTitle);
    const th = i.snippet.thumbnails || {};
    const t = mkYt(i.id.videoId, c.title, c.artist, (th.high || th.medium || th.default || {}).url);
    if (!t.raw) t.raw = decode(i.snippet.title);
    t.channel = decode(i.snippet.channelTitle || '');
    return t;
  });
}

// YouTube's own details about videos (1 unit of the 10,000 a day for up to 50 videos): length and whether it's music.
const MAX_PICK = 12 * 60; // Spovi never picks anything longer than this by itself
async function ytInfo(vids) {
  const out = {};
  vids = uniq(vids.filter(Boolean));
  for (let i = 0; i < vids.length; i += 50) {
    const j = await ytApi('videos', { part: 'snippet,contentDetails,topicDetails,status', id: vids.slice(i, i + 50).join(','), maxResults: 50 });
    for (const v of j.items || []) {
      const m = /^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(v.contentDetails?.duration || '') || [];
      out[v.id] = {
        title: v.snippet?.title || '', channel: v.snippet?.channelTitle || '', embed: v.status?.embeddable !== false,
        dur: (+m[1] || 0) * 86400 + (+m[2] || 0) * 3600 + (+m[3] || 0) * 60 + (+m[4] || 0),
        music: v.snippet?.categoryId === '10' || (v.topicDetails?.topicCategories || []).some(u => /music/i.test(u))
      };
    }
  }
  return out;
}
const songLength = i => !!i && i.dur >= 45 && i.dur <= MAX_PICK;

/* ================= player engine ================= */
const audio = new Audio(); audio.preload = 'auto';
let yt = null, ytReady = false, pend = null;
let cur = null, playing = false, listened = 0, finished = false, errRun = 0;

window.onYouTubeIframeAPIReady = () => {
  yt = new YT.Player('yt', {
    width: '100%', height: '100%',
    playerVars: { playsinline: 1, controls: 0, rel: 0, modestbranding: 1, iv_load_policy: 3, fs: 0, disablekb: 1, origin: location.origin },
    events: {
      onReady: () => { ytReady = true; applyVolume(); if (pend) { const p = pend; pend = null; ytLoad(p.vid, p.start, p.auto); } },
      onStateChange: onYtState,
      onError: onYtError
    }
  });
};
(() => { const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; s.onerror = () => toast('No connection to YouTube'); document.head.appendChild(s); })();

function ytLoad(vid, start = 0, auto = true) {
  if (!ytReady) { pend = { vid, start, auto }; return; }
  const o = { videoId: vid, startSeconds: start || 0 };
  auto ? yt.loadVideoById(o) : yt.cueVideoById(o);
}
function engineLoad(t, start = 0, auto = true) {
  setPlaying(false, true);
  wantPlay = auto; watchReset(start);
  if (t.kind === 'yt') {
    if (audio.src) { audio.pause(); audio.removeAttribute('src'); audio.load(); }
    ytLoad(t.vid, start, auto);
  } else {
    if (ytReady) try { yt.stopVideo(); } catch (e) {}
    audio.src = '/music/' + encodeURIComponent(t.file);
    if (start) audio.addEventListener('loadedmetadata', () => { audio.currentTime = start; }, { once: true });
    if (auto) audio.play().catch(() => {});
  }
}
const isYt = () => cur && cur.kind === 'yt';
function engPlay() { if (!cur) return; if (park) { playAt(Q.idx, parkPos(), true); return; } wantPlay = true; watchReset(); if (isYt()) { ytReady ? yt.playVideo() : (pend && (pend.auto = true)); } else audio.play().catch(() => {}); }
function engPause() { if (!cur) return; if (isYt()) { ytReady && yt.pauseVideo(); if (pend) pend.auto = false; } else audio.pause();
  stoppedHere();
  const waiting = wantPlay && (!playing || stalled);
  wantPlay = false; stalled = false;
  if (waiting) setPlaying(false); // it was still loading, so the player may not report the pause itself
}
// Set when this device shows a queue taken over from another one: where to continue when you press play.
let park = null;
const parkPos = () => park.pos + (park.playing ? Math.min(15, (Date.now() - park.at) / 1000) : 0);
function engTime() { if (!cur) return 0; if (park) return parkPos(); if (isYt()) return ytReady && yt.getCurrentTime ? (yt.getCurrentTime() || 0) : 0; return audio.currentTime || 0; }
function engDur() { if (!cur) return 0; if (park) return park.dur || cur.dur || 0; if (isYt()) return ytReady && yt.getDuration ? (yt.getDuration() || 0) : 0; return isFinite(audio.duration) ? audio.duration : 0; }
function engSeek(s) { if (!cur) return; if (park) { park = { pos: s, dur: park.dur, playing: false, at: Date.now() }; acted(); return; } if (isYt()) { ytReady && yt.seekTo(s, true); } else audio.currentTime = s; }

function onYtState(e) {
  if (!isYt() || park) return;
  const s = e.data;
  if (s === 1) {
    errRun = 0; wantPlay = true; stalled = false; setPlaying(true);
    if (cur.pending && yt.getVideoData) {
      const d = yt.getVideoData();
      if (d && d.title) { const c = cleanTitle(d.title, d.author); cur.title = c.title; cur.artist = c.artist; delete cur.pending; save(); updateNow(); rerenderSoft(); }
    }
  } else if (s === 2) { stoppedHere(); wantPlay = false; stalled = false; setPlaying(false); }
  else if (s === 0) { wantPlay = false; stalled = false; setPlaying(false); next(false); }
}

/* ---------- watching for music that got stuck ---------- */
// With the screen off, YouTube can stall while loading. Spovi then stops the lock-screen timer (so it
// never runs ahead of the music) and tries to get the song going again.
let wantPlay = false, stalled = false, watchT = 0, watchAt = 0, stuckMs = 0, nudge = 0;
function watchReset(t) { stalled = false; stuckMs = 0; nudge = 0; watchAt = performance.now(); watchT = t ?? engTime(); }
function watchPlayback() {
  const now = performance.now(), gap = Math.min(10000, now - watchAt);
  watchAt = now;
  if (!wantPlay || !cur || (isYt() && !cur.vid)) { stalled = false; stuckMs = 0; nudge = 0; return; }
  const t = engTime();
  if (playing && Math.abs(t - watchT) > 0.15) {
    watchT = t; stuckMs = 0; nudge = 0;
    if (stalled) { stalled = false; sendNowPlaying(); }
    return;
  }
  stuckMs += gap;
  if (!stalled && playing && stuckMs > 3000) { stalled = true; sendNowPlaying(); }
  if (navigator.onLine === false) return; // no internet: the 'online' event below picks it up
  const at = Math.max(watchT, 0);
  if (nudge === 0 && stuckMs > 10000) { nudge = 1; isYt() ? ytReady && yt.playVideo() : audio.play().catch(() => {}); }
  else if (nudge === 1 && stuckMs > 20000) { nudge = 2; if (isYt()) { if (ytReady) { yt.seekTo(at, true); yt.playVideo(); } } else audio.play().catch(() => {}); }
  else if (nudge >= 2 && isYt() && stuckMs > 35000 * (nudge - 1)) { nudge++; ytLoad(cur.vid, at, true); } // load the song again from the same spot
}
addEventListener('online', () => { if (wantPlay && stuckMs > 3000 && isYt() && cur.vid) { stuckMs = 3001; nudge = 1; ytLoad(cur.vid, Math.max(watchT, 0), true); } });
// Some uploads (often a label's official video) are blocked from playing outside YouTube.
// Then Spovi looks for another upload of the same song and remembers it.
const altTries = {};
async function findAlt(t) {
  const bad = new Set(t.badVids || []); bad.add(t.vid); t.badVids = [...bad].slice(-10);
  // search with the original YouTube title (finds re-uploads of the same video), in every category
  const q = (t.raw || `${t.artist} ${t.title}`).replace(/[\[\]【】「」『』()（）|]/g, ' ').replace(/\s+/g, ' ').trim();
  const res = await ytSearch(q, 10, true);
  const words = norm(t.title).split(' ').filter(w => w.length > 1);
  const score = r => {
    const h = norm(r.title + ' ' + r.artist + ' ' + (r.raw || ''));
    const hit = words.filter(w => h.includes(w)).length;
    return (words.length ? hit / words.length : 0) + (/topic/i.test(r.artist + ' ' + (r.raw || '')) ? 0.15 : 0);
  };
  let info = null;
  try { info = await ytInfo(res.map(r => r.vid)); } catch (e) {}
  const fits = r => !info || t.dur > MAX_PICK || songLength(info[r.vid]);
  const best = res.filter(r => !bad.has(r.vid) && fits(r)).map(r => ({ r, s: score(r) })).filter(x => x.s >= 0.6).sort((a, b) => b.s - a.s)[0];
  if (!best) return false;
  recordReplacement(t, best.r.vid);
  return true;
}
// A replacement is permanent: the song keeps its place in every playlist, but plays the new upload,
// on all your devices.
function recordReplacement(t, vid) {
  t.vid = vid;
  keep(t.id);
  const L = S.slog || (S.slog = { liked: {}, disliked: {}, badArtists: {}, plDel: {}, settingsAt: 0 });
  L.repl = L.repl || {};
  L.repl[t.id] = [vid, Date.now()];
  save();
  scheduleSync();
}
// Manual mode: show other versions and let you pick.
let replFor = null, replWhy = false, replCands = [], replQuery = '';
async function chooseReplacement(t, why, q) {
  if (!S.settings.apiKey) { toast('Add your YouTube key in Settings to look for other versions'); if (why) next(false, true); return; }
  if (!searchesLeft()) { toast("Today's YouTube searches are used up — try again after 10:00"); if (why) next(false, true); return; }
  replFor = t; replWhy = why;
  replQuery = q || (t.raw || `${t.artist} ${t.title}`).replace(/[\[\]【】「」『』()（）|]/g, ' ').replace(/\s+/g, ' ').trim();
  const head = `<h4>${why ? 'This upload can\u2019t play here' : 'Replace with another version'}</h4><p class="sub">Pick a version of \u201c${esc(t.title)}\u201d. Spovi will use it everywhere this song appears, on all your devices.</p>`;
  sheet(head + '<div class="empty">Searching YouTube\u2026</div>', 'center');
  let res = [];
  try { res = await ytSearch(replQuery, 10, true); } catch (e) { toast("Search didn't work: " + e.message); }
  if (replFor !== t) return;
  const bad = new Set([...(t.badVids || []), t.vid]);
  replCands = res.filter(r => !bad.has(r.vid));
  sheet(head + `<div class="list repl">${replCands.map((r, i) => `<div class="row" data-act="replpick" data-i="${i}">${artHTML(r)}<span class="rt"><b>${esc(r.raw || r.title)}</b><small>${esc(r.channel || r.artist || '')}</small></span></div>`).join('') || '<div class="empty">No other versions found. Try different words.</div>'}</div>
    <div class="row2" style="padding:8px 20px 0;flex-wrap:wrap"><button class="btn ghost" data-act="replsearch">Search other words</button><button class="btn ghost" data-act="replskip">${why ? 'Skip this song' : 'Cancel'}</button></div>`, 'center');
}
async function onYtError(e) {
  if (!isYt() || park) return;
  const t = cur, code = e.data;
  if ([100, 101, 150].includes(code) && S.settings.manualReplace) {
    wantPlay = false; setPlaying(false, true);
    t.badVids = [...new Set([...(t.badVids || []), t.vid])].slice(-10);
    if (document.hidden) { next(false, true); return; } // nobody is looking: just move on
    chooseReplacement(t, true);
    return;
  }
  if ([100, 101, 150].includes(code) && (altTries[t.id] || 0) < 2 && S.settings.apiKey && searchesLeft() > 0) {
    altTries[t.id] = (altTries[t.id] || 0) + 1;
    wantPlay = false; setPlaying(false, true);
    toast('This upload is blocked outside YouTube — finding another version…');
    let ok = false;
    try { ok = await findAlt(t); } catch (er) {}
    if (cur !== t) return;
    if (ok) { engineLoad(t); return; }
  }
  errRun++;
  wantPlay = false;
  toast(![100, 101, 150].includes(code) ? "Couldn't play that one — skipping"
    : !S.settings.apiKey ? 'Blocked outside YouTube — add your YouTube key in Settings so Spovi can find another version'
    : !searchesLeft() ? "Blocked outside YouTube, and today's searches are used up — skipping"
    : "Couldn't find another version that plays here — skipping");
  if (errRun < 5) setTimeout(() => { if (cur === t) next(false, true); }, 1200); else { setPlaying(false); errRun = 0; }
}
audio.addEventListener('playing', () => { if (cur && !isYt()) { wantPlay = true; setPlaying(true); } });
audio.addEventListener('pause', () => { if (cur && !isYt() && audio.src) { if (!audio.ended) stoppedHere(); wantPlay = false; stalled = false; setPlaying(false); } });
audio.addEventListener('ended', () => { if (cur && !isYt()) { setPlaying(false); next(false); } });
audio.addEventListener('error', () => { if (cur && !isYt() && audio.src) { toast("Couldn't open that file — skipping"); setTimeout(() => next(false, true), 900); } });

// Tells the phone's lock screen / notification what's playing: title, artist, cover, length and position.
let npDur = 0;
function npArt(t) { return t.dz && t.thumb ? t.thumb : t.vid ? `https://i.ytimg.com/vi/${t.vid}/hqdefault.jpg` : ''; }
function sendNowPlaying(forcePlaying) {
  if (!cur || !A) return;
  npDur = engDur();
  A.nowPlaying(cur.title || '', cur.artist || '', forcePlaying || playing, Math.round(engTime() * 1000), Math.round(npDur * 1000), npArt(cur),
    stalled || (!!forcePlaying && !playing)); // true = loading: the lock-screen timer stands still
}
/* ---------- volume (slider on wide screens / PC) ---------- */
let muted = false;
function applyVolume() {
  const v = muted ? 0 : Math.max(0, Math.min(100, S.settings.volume ?? 100));
  audio.volume = v / 100;
  if (ytReady) try { yt.setVolume(v); v ? yt.unMute() : yt.mute(); } catch (e) {}
  const icon = ic(v === 0 ? 'volOff' : v < 50 ? 'volLow' : 'vol', 20);
  document.querySelectorAll('.volbtn').forEach(b => { b.innerHTML = icon; b.setAttribute('aria-label', v ? 'Mute' : 'Unmute'); });
  document.querySelectorAll('.volr').forEach(r => { if (document.activeElement !== r) r.value = v; r.style.setProperty('--p', v + '%'); });
}
function setVolume(v) { S.settings.volume = Math.max(0, Math.min(100, Math.round(v))); muted = false; applyVolume(); save(); }
function setPlaying(p, silent) {
  if (p || playing) acted();
  if (p && !hand.on) { hand.on = true; hand.run = uid(); hand.base = null; setTimeout(() => handoff(true)); } // you started it here: tell the other device right away
  playing = p;
  document.body.classList.toggle('playing', p);
  const icon = ic(p ? 'pause' : 'play');
  $('#bPlay').innerHTML = icon; $('#miniPlay').innerHTML = icon;
  $('#bPlay').setAttribute('aria-label', p ? 'Pause' : 'Play');
  if (!silent && cur) sendNowPlaying();
}

/* ================= queue ================= */
// Q.list items: {id, u, sug?:true (smart shuffle pick), q?:true (added by you)}
const Q = { list: [], idx: -1, orig: [], ctx: null, shuffle: 'off', repeat: 'off' };

// Shuffle and smart shuffle both play your songs in random order; smart shuffle also mixes in picks.
function orderFor(ids, startId) {
  if (Q.shuffle === 'off') return ids.slice();
  const o = shuffleArr(ids.filter(x => x !== startId));
  if (startId) o.unshift(startId);
  return o;
}
function playContext(ids, startIdx, ctx, mode) {
  ids = ids.filter(id => T(id));
  if (!ids.length) { toast('Nothing to play yet'); return; }
  ids.forEach(keep);
  if (mode) Q.shuffle = mode;
  Q.orig = ids.slice(); Q.ctx = ctx;
  const startId = startIdx == null ? null : ids[startIdx];
  const order = orderFor(ids, startId);
  Q.list = order.map(id => ({ id, u: uid() }));
  let i = 0;
  if (Q.shuffle === 'off' && startIdx != null) i = Math.max(0, startIdx);
  finishCurrent('skip');
  playAt(i);
  refreshSmart();
}
let resolveTok = 0;
// Direction of the last song change: 1 = next, -1 = back, 0 = jumped (fade)
let navDir = 0;
function animateIn(dir) {
  const els = [$('#art'), $('#miniOpen')];
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  for (const el of els) {
    if (!el || !el.animate) continue;
    el.getAnimations().forEach(a => a.cancel());
    el.animate(dir
      ? [{ transform: `translateX(${dir * 45}%) scale(.88) rotate(${dir * 3}deg)`, opacity: 0 }, { transform: 'none', opacity: 1 }]
      : [{ transform: 'scale(.94)', opacity: 0 }, { transform: 'none', opacity: 1 }],
      { duration: 380, easing: 'cubic-bezier(.2,.9,.25,1.15)' });
  }
}
function playAt(i, start = 0, auto = true, explicit = false) {
  const it = Q.list[i];
  if (!it) return;
  park = null;
  if (auto) acted();
  const t = keep(it.id);
  if (!t) { Q.list.splice(i, 1); return playAt(i, start, auto); }
  if (t.kind === 'yt' && !t.vid) {
    // A discovered song: find its YouTube video now, right before it plays.
    const tok = ++resolveTok;
    Q.idx = i; cur = t; finished = true; listened = 0;
    if (ytReady) try { yt.stopVideo(); } catch (e) {}
    audio.pause(); wantPlay = false; setPlaying(false, true); updateNow();
    resolveLazy(t, explicit || !!it.q).catch(() => false).then(ok => {
      if (tok !== resolveTok || cur !== t) return;
      if (ok) return playAt(i, start, auto, explicit);
      Q.list.splice(i, 1);
      if (explicit) toast(S.settings.apiKey ? "Out of YouTube searches for today — try again after 10:00" : 'Add your YouTube key in Settings to play this');
      if (Q.list[i]) playAt(i, start, auto); else if (S.settings.autoplay && !explicit) moreLikeThis(PICK_STEP).then(m => m && Q.list[i] ? playAt(i) : endOfQueue()); else endOfQueue();
    });
    return;
  }
  resolveTok++;
  Q.idx = i; cur = t; listened = 0; finished = false;
  engineLoad(t, start, auto);
  if (auto) animateIn(navDir);
  navDir = 0;
  if (auto) pushHistory(t.id);
  updateNow(); saveSession();
  if (auto) sendNowPlaying(true);
  if (Q.idx >= Q.list.length - 2 && S.settings.autoplay && Q.shuffle === 'smart' && !allMix()) setTimeout(topUp);
  else if (Q.shuffle === 'smart') setTimeout(ensurePicks); // after refreshSmart, if this song change also starts one
}
function pushHistory(id) { S.history = [id, ...S.history.filter(x => x !== id)].slice(0, 200); save(); }
function finishCurrent(reason) {
  if (!cur || finished) return;
  finished = true;
  const id = cur.id, d = engDur() || cur.dur || 0;
  const st = S.stats[id] || (S.stats[id] = { p: 0, s: 0 });
  if (reason === 'end' || listened >= Math.min(120, d ? d * 0.6 : 120)) st.p++;
  else if (reason === 'skip' && listened > 0.5 && listened < 30) st.s++;
  st.t = Date.now();
  if (d) cur.dur = Math.round(d);
  save();
}
function next(user = true, auto) {
  navDir = 1;
  if (!Q.list.length) return;
  finishCurrent(user ? 'skip' : 'end');
  if (!user && !auto && Q.repeat === 'one') return playAt(Q.idx);
  if (Q.idx < Q.list.length - 1) return playAt(Q.idx + 1);
  if (allMix()) { // you were faster than the search for new songs
    toast('Finding the next songs…');
    const at = Q.idx, tok = smartTok, go = () => { if (tok === smartTok && Q.idx === at) Q.list.length > at + 1 ? playAt(at + 1) : endOfQueue(); };
    moreLikeThis(1).then(go, go);
    return;
  }
  if (Q.repeat === 'all') {
    const o = orderFor(Q.orig, null);
    Q.list = o.map(id => ({ id, u: uid() }));
    playAt(0); refreshSmart(); return;
  }
  if (S.settings.autoplay) {
    toast('Keeping the music going with similar songs');
    moreLikeThis(PICK_STEP).then(ok => ok ? playAt(Q.idx + 1) : endOfQueue());
    return;
  }
  endOfQueue();
}
function endOfQueue() { engPause(); setPlaying(false); toast('That was the last song'); }
function prev() {
  navDir = -1;
  if (engTime() > 3 || Q.idx <= 0) { engSeek(0); return; }
  finishCurrent('skip'); playAt(Q.idx - 1);
}
function togglePlay() {
  if (!cur) { smartMix(); return; }
  playing ? engPause() : engPlay();
}
function addToQueue(id, nextUp) {
  if (!T(id)) return;
  keep(id);
  if (!cur) { playContext([id], 0, { type: 'queue', name: 'Your queue' }); return; }
  let pos = Q.idx + 1;
  if (!nextUp) while (Q.list[pos] && Q.list[pos].q) pos++;
  Q.list.splice(pos, 0, { id, q: true, u: uid() });
  acted(); saveSession(); renderQueue();
}
function cycleShuffle() {
  Q.shuffle = { off: 'on', on: 'smart', smart: 'off' }[Q.shuffle];
  if (Q.ctx && Q.ctx.mix100) { const { mix100, base, ...c } = Q.ctx; Q.ctx = Object.assign(c, { name: base || c.name }); } // back to the playlist itself
  if (cur && Q.orig.length) {
    const manual = Q.list.slice(Q.idx + 1).filter(x => x.q);
    const rest = Q.orig.filter(id => id !== cur.id);
    let order;
    if (Q.shuffle === 'off') {
      const at = Q.orig.indexOf(cur.id);
      order = at >= 0 ? Q.orig.slice(at + 1) : rest;
    } else order = orderFor(rest, null);
    const head = Q.list[Q.idx] ? [Q.list[Q.idx]] : [{ id: cur.id, u: uid() }];
    Q.list = head.concat(manual, order.map(id => ({ id, u: uid() })));
    Q.idx = 0;
  }
  refreshSmart(); updateNow(); acted(); saveSession();
}
function cycleRepeat() {
  Q.repeat = { off: 'all', all: 'one', one: 'off' }[Q.repeat];
  updateNow(); acted(); saveSession();
}
function removeFromQueue(u) {
  const i = Q.list.findIndex(x => x.u === u);
  if (i < 0) return;
  if (i === Q.idx) return;
  Q.list.splice(i, 1); if (i < Q.idx) Q.idx--;
  acted(); saveSession(); renderQueue();
}
function saveSession() {
  const from = Math.max(0, Q.idx - 50);
  S.session = { list: Q.list.slice(from, Q.idx + 300), idx: Q.idx - from, orig: Q.orig.slice(0, 2000), ctx: Q.ctx, shuffle: Q.shuffle, repeat: Q.repeat, pos: Math.floor(engTime()) };
  save();
}

/* ================= YouTube search budget ================= */
// The free YouTube key allows 100 searches a day, reset at midnight Pacific time.
// Discovery may use up to DISCOVERY_BUDGET of them, so some are always left for your own searches.
const DISCOVERY_BUDGET = 75;
const ptDay = () => { try { return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles' }).format(new Date()); } catch (e) { return new Date(Date.now() - 8 * 36e5).toISOString().slice(0, 10); } };
function quota() { const d = ptDay(); if (!S.quota || S.quota.day !== d) S.quota = { day: d, used: 0 }; return S.quota; }
const searchesLeft = () => Math.max(0, 100 - quota().used);
const canDiscover = () => !!S.settings.apiKey && quota().used < DISCOVERY_BUDGET;

/* ================= Deezer: similar artists and top songs (free, no key) ================= */
const DAY = 864e5;
const httpWait = {};
let httpN = 0;
function dz(path) {
  const url = 'https://api.deezer.com' + path;
  const p = A && A.httpGet
    ? new Promise((res, rej) => {
        const id = ++httpN; httpWait[id] = { res, rej }; A.httpGet(id, url);
        setTimeout(() => { if (httpWait[id]) { delete httpWait[id]; rej(new Error('timeout')); } }, 12000);
      }).then(t => JSON.parse(t))
    : fetch(url).then(r => r.json());
  return p.then(j => { if (j && j.error) throw new Error(j.error.message || 'Deezer error'); return j; });
}
const dzStore = () => (S.dz = S.dz || { a: {}, top: {}, rel: {} });
function realName(k) { return Object.values(S.tracks).find(t => norm(t.artist) === k)?.artist || k; }
async function dzArtist(k) {
  const c = dzStore().a[k];
  if (c && Date.now() - c.ts < 30 * DAY) return c.id;
  const j = await dz('/search/artist?limit=3&q=' + encodeURIComponent(realName(k)));
  const hit = (j.data || []).find(a => norm(a.name) === k) || (j.data || []).find(a => norm(a.name).includes(k) || k.includes(norm(a.name)));
  S.dz.a[k] = { id: hit ? hit.id : 0, ts: Date.now() }; save();
  return S.dz.a[k].id;
}
async function dzTop(id) {
  const c = dzStore().top[id];
  if (c && Date.now() - c.ts < 7 * DAY) return c.t;
  const j = await dz(`/artist/${id}/top?limit=15`);
  const t = (j.data || []).map(x => ({ dz: x.id, title: x.title_short || x.title, artist: x.artist?.name || '', thumb: x.album?.cover_medium || x.album?.cover || '' }));
  S.dz.top[id] = { ts: Date.now(), t }; save();
  return t;
}
async function dzRelated(id) {
  const c = dzStore().rel[id];
  if (c && Date.now() - c.ts < 14 * DAY) return c.a;
  const j = await dz(`/artist/${id}/related?limit=25`);
  const a = (j.data || []).map(x => ({ id: x.id, name: x.name }));
  S.dz.rel[id] = { ts: Date.now(), a }; save();
  return a;
}
function pruneDz() {
  const st = dzStore(), now = Date.now();
  for (const k in st.a) if (now - st.a[k].ts > 30 * DAY) delete st.a[k];
  for (const k in st.top) if (now - st.top[k].ts > 7 * DAY) delete st.top[k];
  for (const k in st.rel) if (now - st.rel[k].ts > 14 * DAY) delete st.rel[k];
}
// A song found on Deezer. It gets matched to a YouTube video only right before it plays.
function lazyTrack(o) {
  const id = 'dz:' + o.dz;
  if (!T(id)) temp[id] = { id, kind: 'yt', vid: null, dz: o.dz, title: o.title, artist: o.artist, thumb: o.thumb };
  return id;
}
async function resolveLazy(t, explicit) {
  if (t.vid) return true;
  if (!S.settings.apiKey) return false;
  if (quota().used >= (explicit ? 100 : DISCOVERY_BUDGET)) return false;
  const res = await ytSearch(t.artist + ' ' + t.title, 5);
  const words = norm(t.title).split(' ').filter(w => w.length > 1);
  let info = null;
  try { info = await ytInfo(res.map(r => r.vid)); } catch (e) {}
  if (info) { const good = res.filter(r => songLength(info[r.vid])); if (!good.length) return false; res.splice(0, res.length, ...good); }
  const best = res.find(r => { const h = norm(r.title + ' ' + r.artist); return words.every(w => h.includes(w)); }) || res[0];
  if (!best) return false;
  t.vid = best.vid;
  if (!t.thumb) t.thumb = best.thumb;
  save();
  return true;
}

/* ================= YouTube Mixes: what people who play this song also play ================= */
// Every song on YouTube has a "Mix", built from what other listeners play together with it. A second,
// silent player opens the Mix list without playing it. That uses no searches; checking the
// songs in it costs 1 of the 10,000 units a day. Each song's Mix is remembered for a week.
const MIX_KEEP = 30, MIX_DAYS = 7;
let mixQ = Promise.resolve(), mixFails = 0, mixRest = 0;
// A new silent player for every Mix: a reused one can hand back the previous song's Mix.
async function readMix(vid) {
  const box = document.createElement('div');
  box.className = 'mixbox'; box.setAttribute('aria-hidden', 'true'); box.innerHTML = '<div></div>';
  document.body.appendChild(box);
  let p = null;
  try {
    if (!window.YT || !YT.Player) throw new Error("YouTube's player hasn't loaded");
    // the nocookie address, so the Mix is about this song and not about what was played here before
    await new Promise((res, rej) => {
      setTimeout(() => rej(new Error("YouTube's player didn't answer")), 12000);
      p = new YT.Player(box.firstChild, { width: 200, height: 200, host: 'https://www.youtube-nocookie.com', playerVars: { controls: 0, playsinline: 1, origin: location.origin }, events: { onReady: res } });
    });
    p.mute();
    p.cuePlaylist({ listType: 'playlist', list: 'RD' + vid });
    for (let i = 0; i < 40; i++) {
      await new Promise(r => setTimeout(r, 250));
      const l = p.getPlaylist();
      if (l && l.length > 1) return l.slice();
    }
    throw new Error("YouTube didn't return a Mix");
  } finally { try { p && p.destroy(); } catch (e) {} box.remove(); }
}
// Reads a Mix and keeps only the real songs in it.
async function loadMix(vid) {
  const list = uniq((await readMix(vid)).filter(v => v !== vid)).slice(0, 40);
  const info = await ytInfo(list), out = [];
  list.forEach((v, r) => {
    const x = info[v];
    if (!x || !x.music || !x.embed || !songLength(x)) return;
    const n = cleanTitle(x.title, x.channel);
    out.push([r, v, n.title, n.artist, decode(x.title), x.dur]);
  });
  return out.slice(0, MIX_KEEP);
}
const mixCached = vid => { const c = S.mix && S.mix[vid]; return c && Date.now() - c.ts < MIX_DAYS * DAY ? c.c : null; };
// Songs from one Mix, best first: [place in the Mix, video, title, artist, original title, seconds]
function mixFor(vid) {
  const job = mixQ.then(async () => {
    const c = mixCached(vid); if (c) return c;
    if (Date.now() < mixRest || navigator.onLine === false) return [];
    try {
      const out = await loadMix(vid);
      mixFails = 0;
      S.mix = S.mix || {};
      S.mix[vid] = { ts: Date.now(), c: out };
      S.mixStat = { ts: Date.now(), ok: true };
      const keys = Object.keys(S.mix);
      if (keys.length > 120) keys.sort((a, b) => S.mix[a].ts - S.mix[b].ts).slice(0, keys.length - 120).forEach(k => delete S.mix[k]);
      save();
      return S.mix[vid].c;
    } catch (e) {
      S.mixStat = { ts: Date.now(), ok: false, err: e.message };
      if (++mixFails >= 3) { mixRest = Date.now() + 5 * 6e4; mixFails = 0; } // not working right now: use the other way for a while
      return [];
    }
  });
  mixQ = job.catch(() => {});
  return job;
}
// Settings → Test a Mix: reads one now and shows what's in it.
async function testMix() {
  const all = uniq([...S.playlists.flatMap(p => p.ids), ...S.liked]).map(T).filter(t => t && t.kind === 'yt' && t.vid);
  if (!all.length) { toast('Add some YouTube songs first'); return; }
  if (!S.settings.apiKey) { toast('Add your YouTube key first'); return; }
  const t = all[Math.floor(Math.random() * all.length)];
  toast(`Reading the Mix of "${t.title}"…`);
  let html, ok = [{ label: 'OK', icon: 'close' }];
  try {
    const c = await loadMix(t.vid);
    S.mixStat = { ts: Date.now(), ok: true }; mixRest = mixFails = 0;
    html = c.length ? `<h4>Mixes work on this device</h4><p class="sub">From the Mix of "${esc(t.title)}":</p>${songList(c.slice(0, 15).map(x => songName({ title: x[2], artist: x[3] })))}`
      : `<h4>Nothing usable in this Mix</h4><p class="sub">YouTube answered for "${esc(t.title)}", but nothing in it was a normal-length song. Try again with another song.</p>`;
  } catch (e) {
    S.mixStat = { ts: Date.now(), ok: false, err: e.message };
    html = `<h4>Mixes didn't work</h4><p class="sub">For "${esc(t.title)}": ${esc(e.message)}</p>`;
  }
  save(); if (view.name === 'settings') render();
  choiceSheet(html, ok);
}
// Remembers which songs smart shuffle already offered (played or not), so it comes up with others next time.
const REST_DAYS = 14;
function offered(ids) {
  const o = S.offered || (S.offered = {}), now = Date.now();
  for (const id of ids) { const c = o[id]; o[id] = [now, (c && now - c[0] < REST_DAYS * DAY ? c[1] : 0) + 1]; }
  for (const id in o) if (now - o[id][0] > REST_DAYS * DAY) delete o[id];
  save();
}
const whyPick = {}, seedOf = {};
const sugItem = id => ({ id, sug: true, u: uid(), why: whyPick[id] || '', seed: seedOf[id] || '' });
const whyText = x => x.why || (isNewArtist(x.id) ? 'New artist' : 'Smart pick');
// Draws random songs from the whole set and takes ONE pick from the Mix of each, so every new song is based
// on a different song of yours. Songs already behind a pick in the queue wait until the others had a turn.
async function mixPicks(ctxIds, want, exclude, all) {
  if (!S.settings.apiKey || want < 1) return [];
  knownCache = null;
  const songs = shuffleArr(uniq(ctxIds).map(T).filter(t => t && t.kind === 'yt' && t.vid));
  const queued = Q.list.filter(x => x.sug), turns = {}, perArt = {};
  for (const x of queued) { if (x.seed) turns[x.seed] = (turns[x.seed] || 0) + 1; const a = art(x.id); if (a) perArt[a] = (perArt[a] || 0) + 1; }
  songs.sort((a, b) => (turns[a.id] || 0) - (turns[b.id] || 0)); // keeps the random order among equals
  const own = new Set([...S.liked, ...S.playlists.flatMap(p => p.ids)]);
  const used = new Set([...ctxIds, ...exclude]);
  const usedVids = new Set([...used].flatMap(id => { const t = T(id); return t ? [t.vid, id.replace(/^yt:/, '')] : []; }));
  const titles = new Set([...used].map(id => norm(T(id)?.title)));
  const bad = new Set(S.disliked), badArt = new Set(S.badArtists || []);
  const taste = {};
  for (const id in S.stats) { const a = art(id); if (a) taste[a] = (taste[a] || 0) + (S.stats[id].p || 0) - 1.5 * (S.stats[id].s || 0); }
  let disc = S.settings.discovery ?? 1;
  if (all && disc === 0) disc = 1; // "Familiar" would leave almost nothing
  const known = knownArtists();
  // in how many of this set's Mixes (read so far) a song appears: more of your songs leading to it is a good sign
  const agree = {};
  for (const t of songs) for (const c of mixCached(t.vid) || []) agree[c[1]] = (agree[c[1]] || 0) + 1;
  const best = (mix, strict) => {
    let top = null, topS = 0;
    for (const [r, vid, title, artist, raw, dur] of mix) {
      const id = 'yt:' + vid, a = norm(artist), st = S.stats[id];
      if (usedVids.has(vid) || titles.has(norm(title)) || bad.has(id) || badArt.has(a)) continue;
      if (st && ((st.s || 0) >= 2 || (!own.has(id) && Date.now() - (st.t || 0) < 3 * DAY))) continue; // skipped before, or heard in the last days
      if (disc === 0 && !known.has(a)) continue;
      if (strict && (perArt[a] || 0) >= 2) continue;
      const o = (S.offered || {})[id], days = st && !own.has(id) ? (Date.now() - (st.t || 0)) / DAY : 99;
      const rested = (o && Date.now() - o[0] < REST_DAYS * DAY ? 0.15 ** Math.min(o[1], 4) : 1) * (days < REST_DAYS ? 0.1 : 1) * (own.has(id) && disc !== 0 ? 0.25 : 1);
      const sc = 1 / (r + 12) * 1.3 ** Math.min((agree[vid] || 1) - 1, 4) * Math.max(0.3, Math.min(1.3, 1 + 0.1 * (taste[a] || 0))) * rested
        * (disc === 2 && !known.has(a) ? 1.6 : 1) * (0.4 + Math.random() * 1.2);
      if (sc > topS) { topS = sc; top = { id, vid, title, artist, raw, dur, a }; }
    }
    return top;
  };
  const out = [], t0 = Date.now();
  let tries = 0;
  // a small playlist runs out of songs before it runs out of picks: then they get another turn
  for (let n = 0; out.length < want && songs.length && tries < want * 2 + 2; n++) {
    tries++;
    if (out.length && Date.now() - t0 > 15000) break;
    const seed = songs[n % songs.length], mix = await mixFor(seed.vid);
    if (!mix.length) { if (Date.now() < mixRest) break; continue; }
    const c = best(mix, true) || best(mix, false);
    if (!c) continue;
    usedVids.add(c.vid); titles.add(norm(c.title)); perArt[c.a] = (perArt[c.a] || 0) + 1;
    const t = mkYt(c.vid, c.title, c.artist);
    if (!t.raw) t.raw = c.raw;
    if (!t.dur) t.dur = c.dur;
    whyPick[t.id] = `Mix of ${seed.title}`; seedOf[t.id] = seed.id;
    out.push(t.id);
  }
  return out;
}

/* ================= smart shuffle picks ================= */
function topArtists(ids, n) {
  const c = {};
  for (const id of ids) { const a = art(id); if (a) c[a] = (c[a] || 0) + 1 + (isLiked(id) ? 1 : 0); }
  return Object.keys(c).sort((a, b) => c[b] - c[a] + (Math.random() - 0.5)).slice(0, n);
}
// Artists already in your library (likes, playlists, history, downloads).
function knownArtists() {
  const k = new Set();
  // recent plays count only once you've listened to a song properly
  const heard = S.history.slice(0, 200).filter(id => (S.stats[id]?.p || 0) > 0);
  for (const id of [...S.liked, ...S.playlists.flatMap(p => p.ids), ...heard]) { const a = art(id); if (a) k.add(a); }
  for (const t of files()) { const a = norm(t.artist); if (a) k.add(a); }
  return k;
}
let knownCache = null;
const isNewArtist = id => { const a = art(id); return !!a && !(knownCache || (knownCache = knownArtists())).has(a); };
const DISC = [0, 0.3, 0.6]; // share of picks from artists you don't know yet
async function suggestionsFor(ctxIds, want, exclude = []) {
  const picks = await mixPicks(ctxIds, want, exclude);
  // "Familiar" may leave gaps, and without Mixes (offline, YouTube trouble) this way takes over completely
  if (picks.length && (picks.length >= want || (S.settings.discovery ?? 1) !== 0)) return picks;
  return picks.concat((await classicPicks(ctxIds, want - picks.length, [...exclude, ...picks])));
}
// The fallback, without YouTube Mixes. Songs that fit a set: more from the same artists, songs from similar artists you haven't heard,
// and fitting songs from your own library.
async function classicPicks(ctxIds, want, exclude = []) {
  knownCache = null;
  const inCtx = new Set([...ctxIds, ...exclude]);
  const bad = new Set(S.disliked), badArt = new Set(S.badArtists || []);
  const key = id => norm(T(id)?.artist) + '|' + norm(T(id)?.title);
  const have = new Set([...inCtx].map(key));
  const mine = new Set([...S.liked, ...S.playlists.flatMap(p => p.ids)]);
  const ok = id => { const t = T(id); return t && !(t.dur > MAX_PICK && !mine.has(id)) && !inCtx.has(id) && !bad.has(id) && !badArt.has(norm(t.artist)) && !have.has(key(id)) && (S.stats[id]?.s || 0) < 3; };
  const artists = topArtists(ctxIds, 5);
  const known = knownArtists();
  const local = uniq([...S.liked, ...S.playlists.flatMap(p => p.ids), ...S.history, ...files().map(t => t.id)])
    .filter(ok)
    .map(id => ({ id, s: (artists.includes(art(id)) ? 3 : 0) + (isLiked(id) ? 1 : 0) + Math.min(S.stats[id]?.p || 0, 5) * 0.3 + Math.random() * 2.2 }))
    .sort((a, b) => b.s - a.s).map(x => x.id);
  const share = DISC[S.settings.discovery ?? 1] || 0;
  let same = [], fresh = [];
  if (canDiscover() && artists.length) {
    await Promise.all(shuffleArr(artists).slice(0, 3).map(async a => {
      try {
        const id = await dzArtist(a); if (!id) return;
        same = same.concat((await dzTop(id)).slice(0, 10).map(lazyTrack));
        if (!share) return;
        const rel = shuffleArr((await dzRelated(id)).filter(r => !known.has(norm(r.name)) && !badArt.has(norm(r.name)))).slice(0, 4);
        for (const r of rel) {
          const tops = (await dzTop(r.id)).slice(0, 5);
          if (tops.length) fresh.push(lazyTrack(tops[Math.floor(Math.random() * tops.length)]));
        }
      } catch (e) {}
    }));
  }
  // Out of searches or offline: fall back to YouTube results saved earlier.
  if (!same.length) for (const a of artists) if (S.sug[a]) same = same.concat(S.sug[a].ids.filter(T));
  same = shuffleArr(uniq(same)).filter(ok);
  fresh = shuffleArr(uniq(fresh)).filter(ok);
  const pool = [], seen = new Set();
  for (let i = 0; i < Math.max(same.length, local.length); i++) for (const src of [same, local]) if (src[i]) pool.push(src[i]);
  const nFresh = Math.min(fresh.length, Math.round(want * share));
  const out = [];
  let fi = 0, pi = 0;
  // spread new-artist picks evenly (e.g. adventurous: about 3 in every 5 picks)
  let slot = 0;
  while (out.length < want && (fi < nFresh || pi < pool.length)) {
    const due = Math.floor((slot + 1) * share) > Math.floor(slot * share); slot++;
    const takeFresh = fi < nFresh && (pi >= pool.length || due);
    const id = takeFresh ? fresh[fi++] : pool[pi++];
    if (id && !seen.has(id)) { seen.add(id); out.push(id); seedOf[id] = ''; whyPick[id] = takeFresh ? 'Similar artist' : mine.has(id) ? 'From your library' : 'Artist you play'; }
  }
  return out;
}
let smartTok = 0;
// While a fresh set of picks is being made, nothing else may add picks: they'd be swapped out again moments later.
let refreshing = false;
const PICK_STEP = 4, PICKS_AHEAD = 15;
async function refreshSmart() {
  if (allMix()) { smartTok++; refreshing = false; renderQueue(); ensurePicks(); return; }
  const tok = ++smartTok;
  refreshing = Q.shuffle === 'smart' && !!Q.orig.length;
  // strip old picks from what's coming up
  const head = Q.list.slice(0, Q.idx + 1);
  let rest = Q.list.slice(Q.idx + 1).filter(x => !x.sug);
  Q.list = head.concat(rest);
  if (Q.shuffle !== 'smart' || !Q.orig.length) { renderQueue(); return; }
  const every = +S.settings.smartEvery || 3;
  // a few quickly; ensurePicks() then adds the rest further down the queue
  const need = Math.min(PICK_STEP, Math.ceil(rest.length / every));
  let picks = [];
  try { picks = await suggestionsFor(Q.orig, need, Q.orig); } catch (e) {}
  if (tok !== smartTok) return; // a newer refresh took over
  refreshing = false;
  if (Q.shuffle !== 'smart') return;
  const h2 = Q.list.slice(0, Q.idx + 1);
  rest = Q.list.slice(Q.idx + 1).filter(x => !x.sug);
  const out = []; let n = 0, k = 0;
  for (const x of rest) {
    out.push(x);
    if (!x.q && ++n % every === 0 && k < picks.length) { keep(picks[k]); out.push(sugItem(picks[k++])); }
  }
  Q.list = h2.concat(out);
  offered(picks.slice(0, k));
  saveSession(); renderQueue();
  if (Q.idx >= Q.list.length - 2 && S.settings.autoplay) topUp(); else ensurePicks();
}
// Keeps smart shuffle going: when the picks coming up run low, find more based on the
// songs that are about to play, never repeating a pick from this session.
let picking = false;
async function ensurePicks() {
  if (Q.shuffle !== 'smart' || refreshing || picking || !Q.orig.length) return;
  if (allMix()) return fillAllMix();
  const every = +S.settings.smartEvery || 3;
  const tailInfo = () => {
    const ahead = Q.list.slice(Q.idx + 1);
    let last = -1; ahead.forEach((x, i) => { if (x.sug) last = i; });
    return { picks: ahead.filter(x => x.sug).length, start: Q.idx + 1 + last + 1, plain: ahead.slice(last + 1).filter(x => !x.sug && !x.q).length };
  };
  const before = tailInfo();
  if (before.plain < every || before.picks >= PICKS_AHEAD) return; // enough picks coming up
  picking = true;
  const tok = smartTok;
  let more = false;
  try {
    const used = Q.list.filter(x => x.sug).map(x => x.id);
    const picks = await suggestionsFor(Q.orig, Math.min(PICK_STEP, PICKS_AHEAD - before.picks, Math.floor(before.plain / every)), [...Q.orig, ...used]);
    if (!picks.length || Q.shuffle !== 'smart' || tok !== smartTok) return; // another playlist or a new set meanwhile
    const { start } = tailInfo();
    const head = Q.list.slice(0, start), out = [];
    let n = 0, k = 0;
    for (const x of Q.list.slice(start)) {
      out.push(x);
      if (!x.sug && !x.q && ++n % every === 0 && k < picks.length) { keep(picks[k]); out.push(sugItem(picks[k++])); }
    }
    Q.list = head.concat(out);
    offered(picks.slice(0, k));
    more = k > 0;
    saveSession(); renderQueue(true);
  } catch (e) {} finally { picking = false; if (more || tok !== smartTok) setTimeout(ensurePicks); }
}
async function fillAllMix() {
  const missing = PICKS_AHEAD - (Q.list.length - 1 - Q.idx);
  if (missing <= 0) return;
  picking = true;
  let more = false;
  const tok = smartTok;
  try { more = await moreLikeThis(Math.min(PICK_STEP, missing)); } catch (e) {} finally { picking = false; if (more || tok !== smartTok) setTimeout(ensurePicks); }
}
async function moreLikeThis(n) {
  const tok = smartTok;
  const yours = Q.list.filter(x => !x.sug); // follow your own songs, not earlier picks, so it doesn't drift away
  const seed = Q.orig.length ? Q.orig : uniq((yours.length ? yours : Q.list).slice(-25).map(x => x.id));
  let ids = await (allMix() ? mixOnly : suggestionsFor)(seed.length ? seed : S.history.slice(0, 25), n, Q.list.map(x => x.id));
  ids = ids.filter(id => !Q.list.some(x => x.id === id)); // another search may have added it meanwhile
  if (!ids.length || tok !== smartTok) return false;
  offered(ids);
  ids.forEach(id => { keep(id); Q.list.push(sugItem(id)); });
  saveSession(); renderQueue();
  return true;
}
let toppingUp = false;
async function topUp() { if (toppingUp || refreshing) return; toppingUp = true; try { await moreLikeThis(PICK_STEP); } finally { toppingUp = false; } }
// "100% mix": nothing but new songs from the Mixes of this playlist's songs, for as long as you listen.
const allMix = () => !!(Q.ctx && Q.ctx.mix100) && Q.shuffle === 'smart';
async function mixOnly(ids, want, exclude) {
  const picks = await mixPicks(ids, want, exclude, true);
  if (picks.length) return picks;
  // a small playlist can run dry: go on from the new songs it already led to
  const found = Q.ctx && Q.ctx.mix100 ? Q.list.filter(x => x.sug).slice(-30).map(x => x.id) : [];
  return found.length ? mixPicks(found, want, [...ids, ...exclude], true) : [];
}
let mixStart = 0;
async function playAllMix(ids, info) {
  ids = ids.filter(id => T(id));
  if (!S.settings.apiKey) { toast('Add your YouTube key first'); openSettings('key'); return; }
  if (!ids.some(id => T(id).kind === 'yt')) { toast('This needs YouTube songs in the list'); return; }
  const n = ++mixStart, tok = smartTok;
  toast('Finding songs from the Mixes…');
  let first = [];
  try { first = await mixPicks(ids, 1, ids, true); } catch (e) {}
  if (n !== mixStart || tok !== smartTok) return; // you started something else meanwhile
  if (!first.length) { toast(S.mixStat && !S.mixStat.ok ? "YouTube's Mixes aren't loading right now. Try again in a few minutes." : 'No new songs found in the Mixes this time. Try again.'); return; }
  finishCurrent('skip');
  smartTok++; refreshing = false;
  ids.forEach(keep); first.forEach(keep);
  Q.orig = ids.slice(); Q.shuffle = 'smart'; Q.ctx = Object.assign({}, info, { name: info.name + ' · 100% mix', base: info.name, mix100: true });
  Q.list = first.map(sugItem);
  offered(first);
  playAt(0); // this also starts filling the queue
  openPlayer();
}
function smartMix() {
  const ids = uniq([...S.liked, ...S.history.slice(0, 60), ...S.playlists.flatMap(p => p.ids)]).filter(id => T(id) && !S.disliked.includes(id));
  if (!ids.length) { toast('Like or play a few songs first'); go({ name: 'search' }); return; }
  playContext(ids, null, { type: 'mix', name: 'Smart mix' }, 'smart');
  openPlayer();
}
function curItem() { return Q.list[Q.idx]; }
function sugTarget() {
  if (Q.ctx && Q.ctx.type === 'pl') { const p = S.playlists.find(x => x.id === Q.ctx.id); if (p) return p; }
  return null;
}
function acceptSuggestion() {
  const it = curItem(); if (!it || !cur) return;
  const p = sugTarget();
  if (p) { if (!p.ids.includes(cur.id)) p.ids.push(cur.id); Q.orig.push(cur.id); toast('Added to ' + p.name); }
  else { if (!isLiked(cur.id)) S.liked.unshift(cur.id); toast('Added to Liked songs'); }
  delete it.sug; save(); updateNow(); renderQueue(); refreshHearts();
}
function rejectSuggestion() {
  if (!cur) return;
  const id = cur.id, a = norm(cur.artist), fresh = isNewArtist(id);
  if (!S.disliked.includes(id)) S.disliked.push(id);
  if (fresh && a) { S.badArtists = uniq([...(S.badArtists || []), a]); Q.list = Q.list.filter((x, i) => i <= Q.idx || art(x.id) !== a); }
  Q.list = Q.list.filter((x, i) => i <= Q.idx || x.id !== id);
  save(); toast(fresh ? `Got it — no more ${cur.artist}` : "Got it — you won't get that one again");
  next(true);
}

/* ================= likes, playlists, files ================= */
function toggleLike(id) {
  if (!T(id)) return;
  keep(id);
  if (isLiked(id)) { S.liked = S.liked.filter(x => x !== id); }
  else { S.liked.unshift(id); S.disliked = S.disliked.filter(x => x !== id); }
  save(); refreshHearts();
  if (isLiked(id)) document.querySelectorAll(`[data-like="${CSS.escape(id)}"]` + (cur && cur.id === id ? ',#pLike,#miniLike' : '')).forEach(b => b.animate && b.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.35)' }, { transform: 'scale(1)' }], { duration: 320, easing: 'cubic-bezier(.3,1.6,.5,1)' }));
  if (view.name === 'list' && view.key === 'liked') render();
}
function newPlaylist(then) {
  ask('New playlist', 'My playlist #' + (S.playlists.length + 1), name => {
    const p = { id: uid(), name: name.trim() || 'Playlist', ids: [] };
    S.playlists.push(p); save();
    then ? then(p) : go({ name: 'list', key: 'pl:' + p.id });
  }, 'Create');
}
function addToPlaylist(id) {
  keep(id);
  const add = p => { if (p.ids.includes(id)) toast('Already in ' + p.name); else { p.ids.push(id); save(); toast('Added to ' + p.name); } closeSheet(); if (view.name !== 'search') render(); };
  menu('Add to playlist', [{ label: 'New playlist', icon: 'add', fn: () => newPlaylist(add) },
    ...S.playlists.map(p => ({ label: p.name, icon: 'queue', fn: () => add(p) }))]);
}
function deleteFile(id) {
  const t = T(id); if (!t) return;
  confirmSheet('Delete "' + t.title + '" from this device?', 'The music file is removed for good.', 'Delete', () => {
    A?.deleteFile(t.file);
    if (cur && cur.id === id) next(true);
    delete S.tracks[id];
    S.liked = S.liked.filter(x => x !== id); S.history = S.history.filter(x => x !== id);
    S.playlists.forEach(p => p.ids = p.ids.filter(x => x !== id));
    Q.list = Q.list.filter((x, i) => i === Q.idx || x.id !== id); Q.orig = Q.orig.filter(x => x !== id);
    save(); render(); toast('Deleted');
  });
}

/* ================= app updates ================= */
const upd = { checking: false, info: null, pct: -1, err: '' };
// Looks for a new version by itself: at start, every 10 minutes, and when you come back to the app.
const UPD_EVERY = 10 * 6e4;
let updAt = 0;
const autoCheckUpdate = () => { if (Date.now() - updAt > UPD_EVERY - 5000) checkUpdate(false); };
function checkUpdate(manual) {
  if (!A || !A.checkUpdate) { if (manual) toast('Updates work in the Spovi app'); return; }
  if (upd.pct >= 0) return; // already downloading one
  updAt = Date.now();
  upd.checking = true; upd.manual = manual;
  if (manual) { upd.err = ''; refreshUpdUI(); }
  A.checkUpdate();
}
// The settings menu: [page, icon, name]
const SETTINGS_MENU = [
  [['playback', 'play', 'Playback'], ['smart', 'sparkle', 'Smart shuffle'], ['background', 'note', 'Background play']],
  [['key', 'search', 'YouTube search key'], ['account', 'person', 'YouTube account'], ['sync', 'sync', 'Sync between devices']],
  [['updates', 'dl', 'App updates'], ['backup', 'upload', 'Backup']]
];
// The short status at the right of each row
function settingState(id) {
  const s = S.settings;
  switch (id) {
    case 'smart': return s.smartEvery == 1 ? 'Every song' : `Every ${s.smartEvery || 3} songs`;
    case 'background': return A.batteryFree() ? 'Allowed' : 'Needs permission';
    case 'key': return s.apiKey ? 'Added' : 'Not added';
    case 'account': return ytOn() ? 'Connected' : 'Not connected';
    case 'sync': return syncOn() ? 'On' : 'Off';
    case 'updates': return upd.pct >= 0 ? upd.pct + '%' : updReady() ? `Build ${upd.info.latest} ready` : A?.appVersion ? 'Build ' + A.appVersion() : '';
    default: return '';
  }
}
function openSettings(sec) { stack.length = 0; stack.push({ name: 'settings' }); view = { name: 'settings', sec }; pageAnim = 'fade'; render(); scrollTo(0, 0); }
const updReady = () => !!(upd.info && upd.info.available);
function updateBox() {
  const cur = A?.appVersion ? A.appVersion() : 0;
  const i = upd.info;
  let line = `You have build ${cur || '—'}.`, btn = `<button class="btn ghost" data-act="checkupd">Check for updates</button>`;
  if (upd.checking && upd.manual) { line += ' Checking…'; btn = ''; }
  else if (upd.pct >= 0) { line = `Downloading build ${i?.latest}… ${upd.pct}%`; btn = ''; }
  else if (i && !i.ok) line += " Couldn't reach the updates page. It only works if the spovi repository on GitHub is public.";
  else if (i && i.available) { line = `Build ${i.latest} is ready (you have ${cur}).`; btn = `<button class="btn" data-act="installupd">Download and install</button>`; }
  else if (i) line += " That's the newest.";
  return `<div class="box" id="updbox"><h4>App updates</h4><p>${line}</p>${upd.err ? `<p style="color:var(--acc)">${esc(upd.err)}</p>` : ''}<div class="btns">${btn}</div></div>`;
}
function batteryBox() {
  if (!A || !A.batteryFree) return '';
  return `<div class="box" id="batbox"><h4>Playing in the background</h4>${A.batteryFree()
    ? '<p>Battery limits are off for Spovi, so your phone lets it keep playing.</p>'
    : '<p>Your phone may stop Spovi to save battery while the screen is off. Allow it to run without limits so music keeps going.</p><div class="btns"><button class="btn" data-act="battery">Allow</button></div>'}</div>`;
}
function refreshUpdUI() {
  const b = $('#updbox'); if (b) b.outerHTML = updateBox();
  const st = $('#st-updates'); if (st) st.textContent = settingState('updates');
  // the small arrow next to Settings: press it to install
  const a = $('#navUpd'), busy = upd.pct >= 0;
  a.hidden = !busy && !updReady();
  a.classList.toggle('busy', busy);
  a.innerHTML = `<i>${busy ? Math.min(99, upd.pct) + '%' : ic('dl', 16)}</i>`;
  a.setAttribute('aria-label', busy ? 'Downloading update' : 'Install update'); a.title = busy ? 'Downloading update' : `Install build ${upd.info?.latest || ''}`;
}

/* ================= sync between devices (your own server) ================= */
// Likes, playlists, "not for me" picks and settings are synced. Each change gets a timestamp
// (by comparing with a snapshot), so changes from two devices merge instead of overwriting.
const SYNCED_SETTINGS = ['apiKey', 'smartEvery', 'autoplay', 'discovery', 'manualReplace'];
const plSig = p => JSON.stringify([p.name, p.ids, p.yt || '']);
const YT_SETTINGS = ['ytCid', 'ytSec'];   // the Google client, so other devices only need to press Connect
const setSig = () => JSON.stringify([...SYNCED_SETTINGS, ...(S.settings.ytCid ? YT_SETTINGS : [])].map(k => S.settings[k]));
function takeSnap() {
  S.snap = { liked: S.liked.slice(), disliked: S.disliked.slice(), badArtists: (S.badArtists || []).slice(),
    pl: Object.fromEntries(S.playlists.map(p => [p.id, plSig(p)])), settings: setSig() };
}
function stamp() {
  const now = Date.now();
  const L = S.slog || (S.slog = { liked: {}, disliked: {}, badArtists: {}, plDel: {}, settingsAt: 0 });
  const snap = S.snap;
  let changed = false;
  for (const kind of ['liked', 'disliked', 'badArtists']) {
    const arr = S[kind] || [];
    if (!snap) { arr.forEach((id, i) => { if (!L[kind][id]) L[kind][id] = [true, kind === 'liked' ? arr.length - i : 1]; }); continue; }
    const cur = new Set(arr), prev = new Set(snap[kind]);
    for (const id of cur) if (!prev.has(id)) { L[kind][id] = [true, now]; changed = true; }
    for (const id of prev) if (!cur.has(id)) { L[kind][id] = [false, now]; changed = true; }
  }
  for (const p of S.playlists) {
    if (!p.c) p.c = now;
    p.log = p.log || {};
    for (const id of p.ids) if (!p.log[id]) p.log[id] = [true, 1];
    if (!snap) { p.mt = p.mt || 1; continue; }
    const prev = snap.pl[p.id];
    if (prev !== plSig(p)) {
      p.mt = now; changed = true;
      const before = new Set(prev ? JSON.parse(prev)[1] : []), after = new Set(p.ids);
      for (const id of after) if (!before.has(id)) p.log[id] = [true, now];
      for (const id of before) if (!after.has(id)) p.log[id] = [false, now];
    }
  }
  if (snap) for (const id in snap.pl) if (!S.playlists.some(p => p.id === id)) { L.plDel[id] = now; changed = true; }
  if (!snap) { if (S.settings.apiKey && !L.settingsAt) L.settingsAt = 1; }
  else if (snap.settings !== setSig()) { L.settingsAt = now; changed = true; }
  takeSnap();
  return changed;
}
function exportDoc() {
  const L = S.slog;
  const ids = new Set([...Object.keys(L.liked), ...Object.keys(L.disliked), ...S.playlists.flatMap(p => p.ids)]);
  const tracks = {};
  for (const id of ids) { const t = S.tracks[id]; if (t && t.kind !== 'file') tracks[id] = t; }
  return {
    v: 1, tracks, liked: L.liked, disliked: L.disliked, badArtists: L.badArtists, repl: L.repl || {},
    playlists: Object.fromEntries(S.playlists.map(p => [p.id, p])), plDel: L.plDel,
    settings: Object.fromEntries([...SYNCED_SETTINGS, ...YT_SETTINGS].map(k => [k, S.settings[k]])), settingsAt: L.settingsAt
  };
}
const onIds = log => Object.entries(log || {}).filter(([, v]) => v[0]).sort((a, b) => b[1][1] - a[1][1]).map(([k]) => k);
function importDoc(d) {
  for (const id in d.tracks || {}) { const t = d.tracks[id], mine = S.tracks[id]; if (!mine || (!mine.vid && t.vid)) S.tracks[id] = t; }
  const L = S.slog;
  L.liked = d.liked || {}; L.disliked = d.disliked || {}; L.badArtists = d.badArtists || {}; L.plDel = d.plDel || {};
  L.repl = d.repl || L.repl || {};
  for (const id in L.repl) { const t = S.tracks[id], v = L.repl[id][0]; if (t && v && t.vid !== v) t.vid = v; }
  S.liked = onIds(L.liked); S.disliked = onIds(L.disliked); S.badArtists = onIds(L.badArtists);
  S.playlists = Object.values(d.playlists || {}).sort((a, b) => (a.c || 0) - (b.c || 0));
  if (d.settings && (d.settingsAt || 0) >= (L.settingsAt || 0)) {
    for (const k of [...SYNCED_SETTINGS, ...YT_SETTINGS]) if (d.settings[k] !== undefined) S.settings[k] = d.settings[k];
    L.settingsAt = d.settingsAt || 0;
  }
  takeSnap();
}
let syncing = false, syncT = null, syncAgain = false;
const syncOn = () => !!(S.syncCfg && S.syncCfg.url && S.syncCfg.code);
function scheduleSync() { if (!syncOn()) return; clearTimeout(syncT); syncT = setTimeout(() => syncNow(false), 3000); }
async function syncNow(manual) {
  if (!syncOn()) { if (manual) toast('Add your server address and sync code first'); return; }
  if (syncing) { syncAgain = true; return; }
  syncing = true;
  const c = S.syncCfg;
  try {
    stamp();
    const r = await fetch(c.url.replace(/\/+$/, '') + '/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + c.code },
      body: JSON.stringify(exportDoc())
    });
    if (r.status === 401) throw new Error('the sync code is wrong');
    if (!r.ok) throw new Error('server error ' + r.status);
    const remote = await r.json();
    stamp(); // anything you changed while the request was on its way
    importDoc(GrooveMerge.merge(remote, exportDoc()));
    c.last = Date.now(); c.err = '';
    localStorage.setItem(KEY, JSON.stringify(S));
    if (manual) toast('Synced');
    if (!['settings', 'search'].includes(view.name)) render(); else refreshSyncUI();
    refreshHearts(); renderQueue();
  } catch (e) {
    c.err = /fetch|network|load/i.test(e.message) ? "can't reach the server" : e.message;
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (er) {}
    if (manual) toast("Sync didn't work: " + c.err);
    refreshSyncUI();
  } finally {
    syncing = false;
    if (syncAgain) { syncAgain = false; scheduleSync(); }
  }
}
function ago(t) {
  const s = Math.round((Date.now() - t) / 1000);
  return s < 60 ? 'just now' : s < 3600 ? Math.round(s / 60) + ' min ago' : s < 86400 ? Math.round(s / 3600) + ' h ago' : new Date(t).toLocaleDateString();
}
/* ---------- continue on another device ---------- */
// Every 10 seconds: tell the server what's playing here, and if nothing is, pick up what another device
// played last. It's separate from the library sync, and any failure only means it tries again later.
const DEV = (() => { try { let d = localStorage.getItem('groove.dev'); if (!d) { d = uid() + uid(); localStorage.setItem('groove.dev', d); } return d; } catch (e) { return uid() + uid(); } })();
const DEV_NAME = !A ? 'Browser' : A.platform === 'desktop' ? 'PC' : 'Phone';
const handOn = () => syncOn() && S.settings.playSync !== false;
const hand = { busy: false, fails: 0, waitTill: 0, st: '', ok: 0, sent: '', q: '', touched: 0, from: '' };
const cleanId = id => typeof id === 'string' && /^(yt|dz):[\w-]{1,40}$/.test(id);
function hashOf(x) { let a = 5381, b = 52711; for (let i = 0; i < x.length; i++) { const c = x.charCodeAt(i); a = (a * 33) ^ c; b = (b * 31) ^ c; } return (a >>> 0).toString(36) + (b >>> 0).toString(36) + x.length.toString(36); }
// Your own files exist only on this device, so they are left out.
function myPlayState() {
  if (!cur || !Q.list.length) return null;
  const from = Math.max(0, Math.floor(Q.idx / 50) * 50 - 20); // moves rarely, so the queue isn't sent again for every song
  const here = Q.list.slice(from, from + 350), list = here.filter(x => cleanId(x.id));
  let i = Q.idx - from, moved = false;
  while (i < here.length && !cleanId(here[i].id)) { i++; moved = true; }
  if (i >= here.length) return null;
  const tracks = {};
  for (const x of list) { const t = T(x.id); if (t) tracks[x.id] = t; }
  const queue = { list, orig: Q.orig.filter(cleanId).slice(0, 2000), tracks, ctx: Q.ctx || null, shuffle: Q.shuffle, repeat: Q.repeat };
  return { q: hashOf(JSON.stringify([list, queue.orig, queue.ctx, queue.shuffle, queue.repeat])), queue, idx: list.indexOf(here[i]),
    pos: moved ? 0 : Math.round(engTime() * 10) / 10, dur: moved ? 0 : Math.round(engDur()), playing: playing && !moved, age: playing ? 0 : Math.max(0, Date.now() - (S.nowAt || 0)) };
}
async function handCall(path, body) {
  const c = S.syncCfg, ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 8000);
  try {
    const r = await fetch(c.url.replace(/\/+$/, '') + path, Object.assign({ signal: ctl.signal }, body ? { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + c.code }, body: JSON.stringify(body) } : {}));
    if (r.status === 404) throw new Error('old');
    if (r.status === 401) throw new Error('code');
    if (!r.ok) throw new Error('server error ' + r.status);
    return await r.json();
  } finally { clearTimeout(t); }
}
// Playback was stopped here (not just between two songs).
function stoppedHere() { if (hand.on) { hand.on = false; setTimeout(() => handoff(true), 300); } }
async function handSend(mine) {
  // the name also carries an id for each time you press play, so the other device can tell a new start
  const base = { dev: DEV, name: DEV_NAME + ':' + (hand.run || ''), have: hand.q };
  if (!mine) return handCall('/now', base);
  const { queue, ...small } = mine;
  let r = await handCall('/now', Object.assign({ state: hand.sent === mine.q ? small : mine }, base));
  if (r && r.need) r = await handCall('/now', Object.assign({ state: mine }, base));
  hand.sent = mine.q;
  return r;
}
async function handoff(force) {
  if (force && hand.busy) hand.again = true;
  if (!handOn() || hand.busy || (!force && Date.now() < hand.waitTill)) return;
  if (document.hidden && !playing && !hand.dirty) return; // nothing to say and nobody looking
  hand.busy = true;
  const url = S.syncCfg.url, run = hand.on ? hand.run : '';
  try {
    const wasDirty = hand.dirty; hand.dirty = false;
    let r;
    try { r = await handSend(S.nowMine ? myPlayState() : null); } catch (e) { hand.dirty = wasDirty; throw e; }
    if (!handOn() || S.syncCfg.url !== url) return;
    hand.fails = 0; hand.waitTill = 0; hand.st = 'ok'; hand.ok = Date.now();
    if (!yieldTo(r, run) && r && r.other) takeOver(r.other);
  } catch (e) {
    hand.st = e.message === 'old' || e.message === 'code' ? e.message : 'down';
    hand.fails++;
    hand.waitTill = Date.now() + (hand.st === 'old' ? 10 * 6e4 : hand.fails > 3 ? 12000 : 0);
  } finally { hand.busy = false; refreshHandUI(); if (hand.again) { hand.again = false; setTimeout(() => handoff(true), 50); } }
}
// Marks this device as the one you're using.
function acted() { S.nowAt = Date.now(); S.nowMine = true; hand.dirty = true; }
// Only one device plays at a time: if another one starts while this one is playing, this one pauses.
// The first answer after starting here is only a starting point, so the device started last always wins.
function yieldTo(r, run) {
  if (!hand.on || run !== hand.run) return false; // not playing, or asked before this start
  const ds = (r && r.devices) || [], base = hand.base;
  hand.base = Object.fromEntries(ds.map(d => [d.dev, d.playing ? d.name : '']));
  const d = base && ds.find(d => d.playing && d.sent < 25000 && base[d.dev] !== d.name);
  if (!d) return false;
  engPause();
  hand.base = null; hand.from = d.dev; hand.told = true;
  toast(`Paused here: now playing on your ${devWord(d.name)}`);
  return true;
}
const devKind = n => String(n || 'Device').split(':')[0];
const devWord = n => ({ PC: 'PC', Phone: 'phone' })[devKind(n)] || 'other device';
// Shows another device's queue here, ready to continue. Never while something plays here or you're using the player.
function takeOver(o) {
  const now = Date.now();
  if (playing || wantPlay || (cur && !cur.vid && cur.kind === 'yt' && !park)) return;
  if (now - hand.touched < 20000 || !$('#sheet').hidden) return;
  const mineAge = now - (S.nowAt || 0), key = [o.dev, o.q, o.idx, o.pos, o.playing].join();
  // already showing that device: any change counts. Otherwise the device used last wins.
  if (!S.nowMine && hand.from === o.dev && hand.key ? key === hand.key : !(o.age < mineAge - 300)) return;
  if (o.queue) {
    const x = o.queue;
    if (!Array.isArray(x.list)) return;
    hand.q = o.q;
    hand.queue = { list: x.list.filter(i => i && cleanId(i.id)).map(i => ({ id: i.id, u: String(i.u || uid()).replace(/\W/g, ''), ...(i.sug ? { sug: true, why: String(i.why || ''), seed: cleanId(i.seed) ? i.seed : '' } : {}), ...(i.q ? { q: true } : {}) })),
      orig: (Array.isArray(x.orig) ? x.orig : []).filter(cleanId), tracks: x.tracks || {}, ctx: x.ctx && typeof x.ctx === 'object' ? x.ctx : null,
      shuffle: ['off', 'on', 'smart'].includes(x.shuffle) ? x.shuffle : 'off', repeat: ['off', 'all', 'one'].includes(x.repeat) ? x.repeat : 'off' };
  }
  const q = hand.queue;
  if (!q || hand.q !== o.q || !q.list[o.idx]) { hand.q = ''; return; }
  for (const it of q.list) {
    const t = q.tracks[it.id], mine = S.tracks[it.id];
    if (t && t.id === it.id && ['yt', 'dz'].includes(t.kind) && typeof t.title === 'string' && (!mine || (!mine.vid && t.vid))) S.tracks[it.id] = t;
  }
  const id = q.list[o.idx].id;
  if (!T(id)) return;
  const before = cur && cur.id, sameQueue = hand.applied === o.q && Q.list === hand.list;
  if (!sameQueue) {
    smartTok++; refreshing = false; // picks being made for the old queue don't belong in this one
    Q.list = q.list.filter(x => T(x.id)).map(x => ({ ...x })); Q.orig = q.orig.filter(T); Q.ctx = q.ctx; Q.shuffle = q.shuffle; Q.repeat = q.repeat;
    hand.applied = o.q; hand.list = Q.list;
  }
  Q.idx = Q.list.findIndex(x => x.u === String(q.list[o.idx].u));
  if (Q.idx < 0) Q.idx = Math.max(0, Q.list.findIndex(x => x.id === id));
  resolveTok++;
  cur = T(id); finished = true; listened = 0;
  const live = o.playing && o.sent < 25000;
  park = { pos: Math.max(0, +o.pos || 0) + (live ? o.sent / 1000 : 0), dur: +o.dur || 0, playing: live, at: now };
  S.nowAt = now - o.age;
  if (!hand.told && (S.nowMine !== false || hand.from !== o.dev)) toast(`Press play to continue from your ${devWord(o.name)}: ${cur.title}`);
  hand.told = false;
  S.nowMine = false; hand.from = o.dev; hand.key = key; hand.dirty = false;
  updateNow(); drawProgress(); if (before !== cur.id || !sameQueue) renderQueue(true);
  saveSession();
}
function handStatus() {
  if (S.settings.playSync === false) return 'Off on this device.';
  if (!syncOn()) return 'Turn on sync first.';
  if (hand.st === 'old') return 'Your sync server is an older version without this. Press the button to see how to update it.';
  if (hand.st === 'code') return 'The sync code is wrong.';
  if (hand.st === 'down') return "Can't reach the server right now. It keeps trying." + (hand.ok ? ' Last worked ' + ago(hand.ok) + '.' : '');
  return hand.ok ? 'Working. Last synced ' + ago(hand.ok) + '.' : 'Not synced yet.';
}
function refreshHandUI() { const el = $('#handst'); if (el) el.textContent = handStatus(); }
const SERVER_CMD = 'curl -fsSL https://raw.githubusercontent.com/alonshpo/spovi/main/server/install.sh | sudo bash';
// Settings → Check it now: is the server there, does it support this, and does what we send come back?
async function checkHandoff() {
  if (!syncOn()) { toast('Turn on sync first'); return; }
  toast('Checking…');
  const lines = [], line = (ok, t) => lines.push(`<li>${ok ? '✓' : '✗'} ${esc(t)}</li>`);
  let title = 'Everything works', old = false, note = '';
  try {
    const h = await handCall('/health');
    if (!h || !h.ok) throw new Error('no answer');
    line(true, 'Server reached');
    old = !(h.features || []).includes('now');
    line(!old, old ? "This server version doesn't support it yet" : 'Server supports it');
    if (!old) {
      const mine = S.nowMine ? myPlayState() : null, r = await handSend(mine);
      line(true, 'Sync code accepted');
      if (mine) {
        const ok = !!(r.you && r.you.q === mine.q && r.you.idx === mine.idx && Math.abs(r.you.pos - mine.pos) < 1);
        line(ok, ok ? 'Queue and position saved and read back' : "The server didn't save the queue correctly");
        if (!ok) title = 'Something is wrong';
      } else note = 'Nothing has been played on this device since it last picked up another one, so there was nothing to send.';
      const ds = r.devices || [];
      line(true, ds.length ? 'Other devices: ' + ds.map(d => `${devKind(d.name)} (${d.playing && d.sent < 25000 ? 'playing now' : 'last used ' + ago(Date.now() - d.age)})`).join(', ') : 'No other device has sent anything yet');
      hand.st = 'ok'; hand.ok = Date.now(); hand.fails = 0; hand.waitTill = 0;
    } else { title = 'Your server needs an update'; hand.st = 'old'; hand.waitTill = Date.now() + 10 * 6e4; }
  } catch (e) {
    title = "It isn't working";
    line(false, e.message === 'code' ? 'The sync code is wrong' : e.message === 'old' ? "This server version doesn't support it yet" : "Couldn't reach the server");
  }
  refreshHandUI();
  choiceSheet(`<h4>${title}</h4><ul class="slist checks">${lines.join('')}</ul>${note ? `<p class="sub">${note}</p>` : ''}${old ? `<p class="sub">Everything else keeps syncing as before. To update, run this on your server. It's the same command as the first time, and it keeps your library and sync code:</p><div class="scmd">${esc(SERVER_CMD)}</div>` : ''}`, [
    ...(old ? [{ label: 'Copy the command', icon: 'link', fn: () => { if (A) A.copy(SERVER_CMD); else navigator.clipboard?.writeText(SERVER_CMD).catch(() => {}); toast('Copied'); } }] : []), { label: 'OK', icon: 'close' }]);
}
let handTick = 0;
setInterval(() => { if (++handTick % 2 === 0 || playing) handoff(); }, 5000); // every 10 s, and every 5 s while playing here
document.addEventListener('visibilitychange', () => { if (!document.hidden) handoff(true); });
document.addEventListener('pointerdown', e => { if (e.target.closest && e.target.closest('#player,#qpanel,#mini')) hand.touched = Date.now(); }, true);

function syncStatus() {
  const c = S.syncCfg;
  if (!syncOn()) return 'Not set up.';
  if (c.err) return 'Last try failed: ' + esc(c.err) + (c.last ? ` (last synced ${ago(c.last)})` : '');
  return c.last ? 'Last synced ' + ago(c.last) + '.' : 'Not synced yet.';
}
function refreshSyncUI() { const el = $('#syncst'); if (el) el.innerHTML = syncStatus(); }
setInterval(() => syncNow(false), 90000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) syncNow(false); });

/* ================= views ================= */
let view = { name: 'home' };
const stack = [];
const search = { q: '', ids: [], loading: false, err: '' };
let pageAnim = '';
function go(v) { stack.push(view); view = v; pageAnim = 'fwd'; render(); scrollTo(0, 0); }
function tab(name) { const same = view.name === name && !stack.length; stack.length = 0; view = { name }; pageAnim = same ? '' : 'fade'; render(); scrollTo(0, 0); }

function ctxIds(key) {
  if (key === 'liked') return S.liked.filter(T);
  if (key === 'files') return files().map(t => t.id);
  if (key === 'history') return S.history.filter(T);
  if (key === 'search') return search.ids.filter(T);
  if (key.startsWith('pl:')) return (S.playlists.find(p => p.id === key.slice(3))?.ids || []).filter(T);
  return [];
}
function ctxInfo(key) {
  if (key === 'liked') return { type: 'liked', name: 'Liked songs' };
  if (key === 'files') return { type: 'files', name: 'Downloads' };
  if (key === 'history') return { type: 'history', name: 'Recently played' };
  if (key === 'search') return { type: 'search', name: 'Search: ' + search.q };
  if (key.startsWith('pl:')) { const p = S.playlists.find(x => x.id === key.slice(3)); return { type: 'pl', id: p?.id, name: p?.name || 'Playlist' }; }
  return { type: 'other', name: '' };
}
const heart = id => `<button class="ib${isLiked(id) ? ' on' : ''}" data-act="like" data-id="${esc(id)}" data-like="${esc(id)}" aria-label="Like">${ic(isLiked(id) ? 'heart' : 'heartO', 22)}</button>`;
function row(t, key, i) {
  const now = cur && cur.id === t.id ? ' now' : '';
  return `<div class="row${now}" data-act="playrow" data-key="${esc(key)}" data-i="${i}" data-tid="${esc(t.id)}">
    ${artHTML(t)}
    <span class="rt"><b>${esc(t.title)}</b><small>${t.kind === 'file' ? `<i class="badge">${ic('dl', 11)}</i>` : ''}${esc(t.artist || 'Unknown artist')}</small></span>
    ${heart(t.id)}
    <button class="ib" data-act="more" data-id="${esc(t.id)}" data-key="${esc(key)}" aria-label="More">${ic('more', 22)}</button>
  </div>`;
}
const card = (t, key, i) => `<button class="card" data-act="playrow" data-key="${esc(key)}" data-i="${i}">${artHTML(t)}<b>${esc(t.title)}</b><small>${esc(t.artist || '')}</small></button>`;
const tileArt = (cls, icon) => `<span class="art ${cls}">${ic(icon, 26)}</span>`;
function plArt(p) { const t = T(p.ids[0]); return t ? artHTML(t) : tileArt('gen', 'queue').replace('gen"', `gen" style="--h:${hue(p.name)}"`); }

const VIEWS = {
  home() {
    const h = new Date().getHours();
    const greet = h < 5 ? 'Good night' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
    const recent = S.history.slice(0, 15).map(T).filter(Boolean);
    const newbie = !S.liked.length && !recent.length && !files().length;
    return `<header class="top"><h1 class="grow">${greet}</h1><button class="ib" data-act="tab" data-v="settings" aria-label="Settings">${ic('gear')}</button></header>
    ${newbie ? `<div class="box"><h4>Let's get some music in</h4>
      <ol><li>Add your free YouTube key in <a href="#" data-act="setpage" data-s="key">Settings</a> to search any song.</li>
      <li>Or share a song from the YouTube app to Spovi, or paste a link in Search.</li>
      <li>Got music files? Add them under Library → Downloads to play offline.</li></ol></div>` : ''}
    <div class="tiles">
      <button class="tile" data-act="smartmix">${tileArt('mixart', 'sparkle')}<b>Smart mix</b></button>
      <button class="tile" data-act="open" data-key="liked">${tileArt('liked', 'heart')}<b>Liked songs</b></button>
      <button class="tile" data-act="open" data-key="history">${tileArt('hist', 'history')}<b>Recently played</b></button>
      <button class="tile" data-act="open" data-key="files">${tileArt('dlart', 'dl')}<b>Downloads</b></button>
      ${S.playlists.map(p => `<button class="tile" data-act="open" data-key="pl:${esc(p.id)}">${plArt(p)}<b>${esc(p.name)}</b></button>`).join('')}
    </div>`;
  },
  search() {
    const hasKey = !!S.settings.apiKey;
    let body = '';
    if (search.loading) body = '<div class="empty">Searching…</div>';
    else if (search.err === 'nokey') body = `<div class="box"><h4>Add a YouTube key to search</h4><p>It's free and takes about two minutes. Until then you can paste a YouTube link above, or share songs to Spovi from the YouTube app.</p><div class="btns"><button class="btn" data-act="tab" data-v="settings">Set it up</button></div></div>`;
    else if (search.err) body = `<div class="empty"><b>Search didn't work</b>${esc(search.err)}</div>`;
    else if (search.ids.length) body = `<div class="list">${search.ids.map(T).filter(Boolean).map((t, i) => row(t, 'search', i)).join('')}</div>`;
    else body = `<div class="empty"><b>Find something to play</b>${hasKey ? 'Search for a song or artist, or paste a YouTube link.' : 'Paste a YouTube link — or add your YouTube key in Settings to search.'}</div>`;
    return `<header class="top"><h1>Search</h1></header>
    <form class="sform" id="sform"><input id="sq" type="search" placeholder="${hasKey ? 'Songs, artists, or a YouTube song or playlist link' : 'Paste a YouTube link'}" value="${esc(search.q)}" autocomplete="off" enterkeyhint="search"><button aria-label="Search">${ic('search')}</button></form>
    ${body}`;
  },
  library() {
    const f = files().length;
    return `<header class="top"><h1 class="grow">Your library</h1><button class="ib" data-act="newpl" aria-label="New playlist">${ic('add')}</button></header>
    <div class="list">
      <button class="row" data-act="open" data-key="liked">${tileArt('liked', 'heart')}<span class="rt"><b>Liked songs</b><small>${S.liked.length} songs</small></span></button>
      <button class="row" data-act="open" data-key="files">${tileArt('dlart', 'dl')}<span class="rt"><b>Downloads</b><small>${f} songs saved here · play offline</small></span></button>
      <button class="row" data-act="open" data-key="history">${tileArt('hist', 'history')}<span class="rt"><b>Recently played</b><small>${S.history.length} songs</small></span></button>
      ${S.playlists.map(p => `<button class="row" data-act="open" data-key="pl:${esc(p.id)}">${plArt(p)}<span class="rt"><b>${esc(p.name)}</b><small>Playlist · ${p.ids.length} songs</small></span></button>`).join('')}
      <button class="row" data-act="newpl"><span class="art gen" style="--h:0;background:var(--s2)">${ic('add', 26)}</span><span class="rt"><b>New playlist</b></span></button>
      <button class="row" data-act="importpl"><span class="art gen" style="--h:0;background:var(--s2)">${ic('link', 26)}</span><span class="rt"><b>Copy a playlist from YouTube</b><small>Paste its link</small></span></button>
    </div>`;
  },
  list(v) {
    const ids = ctxIds(v.key), info = ctxInfo(v.key);
    const big = v.key === 'liked' ? tileArt('liked big', 'heart') : v.key === 'files' ? tileArt('dlart big', 'dl') : v.key === 'history' ? tileArt('hist big', 'history')
      : (T(ids[0]) ? artHTML(T(ids[0]), 'art big') : tileArt('gen big', 'queue'));
    const isPl = v.key.startsWith('pl:');
    const extra = v.key === 'files' ? `<button class="sbtn" data-act="import">${ic('upload', 18)}Add files</button>` :
      isPl ? `<button class="ib" data-act="plmore" data-key="${esc(v.key)}" aria-label="Playlist options">${ic('more')}</button>` : '';
    const empty = v.key === 'files' ? `<div class="empty"><b>No downloads yet</b>Add music files and they'll play offline, with no internet.</div><div class="btns" style="justify-content:center"><button class="btn" data-act="import">${ic('upload', 20)}Add music files</button></div>`
      : isPl ? `<div class="empty"><b>This playlist is empty</b>Find songs in Search and use ⋮ → Add to playlist.</div><div class="btns" style="justify-content:center"><button class="btn" data-act="tab" data-v="search">Find songs</button></div>`
      : `<div class="empty"><b>Nothing here yet</b></div>`;
    return `<header class="top"><button class="ib" data-act="back" aria-label="Back">${ic('back')}</button></header>
    <div class="lhead">${big}<h1>${esc(info.name)}</h1><p>${ids.length} song${ids.length === 1 ? '' : 's'}</p>
      <div class="acts">${extra}<span class="grow"></span>
        ${ids.length && v.key !== 'files' ? `<button class="sbtn" data-act="ctxmix" data-key="${esc(v.key)}" title="Only new songs, from the Mixes of these songs">100% mix</button>` : ''}
        ${ids.length ? `<button class="sbtn" data-act="ctxsmart" data-key="${esc(v.key)}">${ic('sparkle', 18)}Smart shuffle</button>
        <button class="pbtn" data-act="ctxplay" data-key="${esc(v.key)}" aria-label="Play">${ic('play', 30)}</button>` : ''}
      </div></div>
    ${ids.length > 1 ? `<div class="lsearch">${ic('search', 18)}<input id="lfilter" type="search" placeholder="Search in ${esc(info.name)}" value="${esc(v.q || '')}" autocomplete="off" enterkeyhint="search"></div>` : ''}
    ${ids.length ? `<div class="list" id="tlist">${ids.map((id, i) => row(T(id), v.key, i)).join('')}</div><div class="empty" id="nomatch" hidden>No songs match.</div>` : empty}`;
  },
  settings(v) {
    const s = S.settings;
    const sw = (k, title, sub) => `<button class="sw" data-act="setbool" data-k="${k}"><span class="rt"><b>${title}</b><small>${sub}</small></span><i class="tog${s[k] ? ' on' : ''}"></i></button>`;
    const pages = {
      playback: () => `<div class="box">
      ${sw('adblock', 'Block ads', 'Blocks known ad and tracking servers, like a browser blocker. Catches many YouTube ads, not all.')}
      ${sw('autoplay', 'Keep playing', 'When your queue ends, carry on with songs that fit.')}
      ${sw('pauseOnOutput', 'Pause when headphones change', 'Pause when Bluetooth or wired headphones connect or disconnect, so music never suddenly plays out loud.')}
      ${sw('manualReplace', 'Manual mode', "When a song can't play here, show other versions so you choose a permanent replacement, instead of Spovi picking one.")}</div>`,
      smart: () => `<div class="box">
      <div class="field" style="margin-top:0"><label for="disc">Discover new artists</label>
      <select id="disc">${['Familiar — only artists I know', 'Balanced — some new artists', 'Adventurous — lots of new artists'].map((l, n) => `<option value="${n}"${(s.discovery ?? 1) === n ? ' selected' : ''}>${l}</option>`).join('')}</select></div>
      <div class="field"><label for="every">How often smart shuffle adds a new song</label>
      <select id="every">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 15, 20].map(n => `<option value="${n}"${+s.smartEvery === n ? ' selected' : ''}>${n === 1 ? 'After every song' : `After every ${n} songs`}</option>`).join('')}</select></div>
    </div>
    <div class="box"><h4>Smart shuffle learns from you</h4>
      <p>${Object.keys(S.stats).length} songs tracked · ${S.disliked.length} marked "not for me" · ${(S.badArtists || []).length} artists hidden.</p>
      <p>YouTube searches left today: <b>${searchesLeft()} of 100</b>. Smart shuffle finds songs through YouTube Mixes, which don't use searches. Resets at 10:00 Israel time.</p>
      <p>Mixes: ${!S.mixStat ? 'not used yet on this device.' : S.mixStat.ok ? '<b>working</b>. Last read ' + new Date(S.mixStat.ts).toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) + '.' : `<b>not working</b> (${esc(S.mixStat.err || 'unknown')}), so picks come from similar artists and your library.`}</p>
      <div class="btns"><button class="btn ghost" data-act="mixtest">Test a Mix</button><button class="btn ghost" data-act="resetlearn">Reset what it learned</button></div></div>`,
      key: () => `<div class="box">
      <p>Search uses YouTube's official API. The key is free.</p>
      <details${s.apiKey ? '' : ' open'}><summary>How to get a key</summary><ol><li>Open <a href="https://console.cloud.google.com/apis/library/youtube.googleapis.com" data-act="ext">Google Cloud → YouTube Data API v3</a> and sign in.</li>
      <li>Create a project if asked, then tap <b>Enable</b>.</li>
      <li>Go to <a href="https://console.cloud.google.com/apis/credentials" data-act="ext">Credentials</a> → <b>Create credentials</b> → <b>API key</b>.</li>
      <li>Copy it and paste it below. You get roughly 100 searches a day for free.</li></ol></details>
      <form id="keyf" class="field"><label for="apikey">Your key</label><input id="apikey" value="${esc(s.apiKey)}" placeholder="AIza…" autocomplete="off" spellcheck="false">
      <div class="btns"><button class="btn">Save key</button>${s.apiKey ? '<button type="button" class="btn ghost" data-act="testkey">Test it</button>' : ''}</div></form>
    </div>`,
      account: () => `<div class="box" id="ytbox">
      ${ytOn() ? `<p>Connected on this device. In a playlist copied from YouTube, use ⋮ → <b>Sync to YouTube</b>.</p><div class="btns"><button class="btn ghost" data-act="ytoff">Disconnect</button></div>` : `
      <p>Only needed for <b>Sync to YouTube</b>, which changes your playlists there. ${s.ytCid ? 'Your Google client is saved, so just connect.' : 'One-time setup, in the same Google Cloud project as your key:'}</p>
      ${s.ytCid ? '' : `<ol><li>Open <a href="https://console.cloud.google.com/auth/overview" data-act="ext">Google Auth Platform</a> → <b>Get started</b>. Name it Spovi, choose <b>External</b>, and finish.</li>
      <li>Under <a href="https://console.cloud.google.com/auth/audience" data-act="ext">Audience</a>, press <b>Publish app</b>. If Google won't let you, add your own email under Test users instead; you'll then need to reconnect every 7 days.</li>
      <li>Under <a href="https://console.cloud.google.com/auth/clients" data-act="ext">Clients</a> → <b>Create client</b>, choose <b>TVs and Limited Input devices</b>.</li>
      <li>Copy the client ID and client secret here.</li></ol>`}
      <form id="ytf" class="field"><label for="ytCid">Client ID</label><input id="ytCid" value="${esc(s.ytCid || '')}" placeholder="…apps.googleusercontent.com" autocomplete="off" spellcheck="false">
      <label for="ytSec">Client secret</label><input id="ytSec" type="password" value="${esc(s.ytSec || '')}" autocomplete="off" spellcheck="false">
      <div class="btns"><button class="btn">Connect YouTube</button></div></form>`}
    </div>`,
      sync: () => `<div class="box">
      <p>Keeps your likes, playlists and settings the same on your phone and computer, through your own sync server. Downloads stay on the device that has the files.</p>
      <form id="syncf" class="field">
        <label for="syncUrl">Server address</label><input id="syncUrl" value="${esc(S.syncCfg?.url || '')}" placeholder="https://1-2-3-4.sslip.io" autocomplete="off" spellcheck="false" inputmode="url">
        <label for="syncCode">Sync code</label><input id="syncCode" value="${esc(S.syncCfg?.code || '')}" autocomplete="off" spellcheck="false">
        <div class="btns"><button class="btn">${syncOn() ? 'Save' : 'Turn on sync'}</button>${syncOn() ? '<button type="button" class="btn ghost" data-act="syncnow">Sync now</button><button type="button" class="btn ghost" data-act="syncoff">Turn off</button>' : ''}</div>
      </form>
      <p id="syncst" style="margin-top:10px">${syncStatus()}</p></div>
    <div class="box">${sw('playSync', 'Continue on another device', 'Shares the song, position and queue every few seconds. Press play on your other device to carry on there; this one then pauses.')}
      <p id="handst" style="margin-top:10px">${esc(handStatus())}</p>
      <div class="btns"><button class="btn ghost" data-act="handcheck">Check it now</button></div></div>`,
      background: () => batteryBox(),
      updates: () => updateBox(),
      backup: () => `<div class="box"><p>Copies your likes, playlists and settings as text. Music files aren't included.</p>
      <div class="btns"><button class="btn ghost" data-act="backup">Copy backup</button><button class="btn ghost" data-act="restore">Restore backup</button></div></div>`
    };
    const names = Object.fromEntries(SETTINGS_MENU.flat().map(([id, , title]) => [id, title]));
    if (v && pages[v.sec]) return `<header class="top"><button class="ib" data-act="back" aria-label="Back">${ic('back')}</button><h1>${names[v.sec]}</h1></header>${pages[v.sec]()}`;
    return `<header class="top"><h1>Settings</h1></header>
    ${SETTINGS_MENU.map(g => { const rows = g.filter(([id]) => id !== 'background' || (A && A.batteryFree)); return rows.length ? `<div class="setl">${rows.map(([id, icon, title]) => `<button class="setr" data-act="setpage" data-s="${id}">${ic(icon, 22)}<span>${title}</span><small id="st-${id}">${esc(settingState(id))}</small>${ic('chev', 20)}</button>`).join('')}</div>` : ''; }).join('')}
    <p class="empty" style="font-size:13px">Spovi plays YouTube through YouTube's official player.</p>`;
  }
};

function render() {
  const v = $('#view');
  v.innerHTML = (VIEWS[view.name] || VIEWS.home)(view);
  if (pageAnim && v.animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    v.getAnimations().forEach(a => a.cancel());
    v.animate(pageAnim === 'back'
      ? [{ opacity: 0, transform: 'translateX(-24px)' }, { opacity: 1, transform: 'none' }]
      : pageAnim === 'fwd' ? [{ opacity: 0, transform: 'translateX(24px)' }, { opacity: 1, transform: 'none' }]
      : [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }],
      { duration: 240, easing: 'cubic-bezier(.2,.8,.2,1)' });
  }
  pageAnim = '';
  if (view.name === 'list' && view.q) filterList(view.q);
  const root = view.name === 'list' ? (stack.find(v => v.name !== 'list')?.name || 'library') : view.name;
  document.querySelectorAll('#nav button').forEach(b => b.classList.toggle('on', b.dataset.v === root));
}
function rerenderSoft() { if (view.name !== 'settings') render(); }
function refreshHearts() {
  document.querySelectorAll('[data-like]').forEach(b => { const on = isLiked(b.dataset.like); b.classList.toggle('on', on); b.innerHTML = ic(on ? 'heart' : 'heartO', 22); });
  updateLikeCur();
}
function markPlaying() { document.querySelectorAll('.row[data-tid]').forEach(r => r.classList.toggle('now', !!cur && r.dataset.tid === cur.id)); }

/* ================= now playing UI ================= */
function updateLikeCur() {
  const on = !!cur && isLiked(cur.id);
  for (const b of [$('#pLike'), $('#miniLike')]) { b.classList.toggle('on', on); b.innerHTML = ic(on ? 'heart' : 'heartO', 24); }
}
function updateNow() {
  $('#mini').hidden = !cur;
  if (!cur) return;
  $('#miniArt').outerHTML = artHTML(cur, 'art').replace('class="art', 'id="miniArt" class="art');
  $('#miniTitle').textContent = cur.title; $('#miniArtist').textContent = cur.artist || '';
  $('#pTitle').textContent = cur.title; $('#pArtist').textContent = cur.artist || 'Unknown artist';
  $('#pCtx').textContent = Q.ctx?.name ? 'Playing from ' + Q.ctx.name : 'Now playing';
  const a = $('#art'); a.classList.toggle('file', !isYt());
  if (isYt()) setCover(cur);
  if (!isYt()) { $('#fileArt').className = 'gen'; $('#fileArt').style.setProperty('--h', hue(cur.title)); $('#fileArt').innerHTML = ic('note'); }
  updateLikeCur();
  const it = curItem();
  $('#sugBar').hidden = !(it && it.sug);
  knownCache = null;
  $('#sugTxt').textContent = it && it.sug ? whyText(it) : '';
  $('#sugIc').innerHTML = ic('sparkle', 16);
  const tgt = sugTarget(); $('#sugAdd').textContent = tgt ? 'Add to ' + tgt.name : 'Like it';
  const sb = $('#bShuf'); sb.innerHTML = ic(Q.shuffle === 'smart' ? 'sparkle' : 'shuffle');
  sb.className = 'ib' + (Q.shuffle === 'on' ? ' on' : Q.shuffle === 'smart' ? ' smart' : '');
  const rb = $('#bRep'); rb.innerHTML = ic(Q.repeat === 'one' ? 'repeat1' : 'repeat'); rb.className = 'ib' + (Q.repeat !== 'off' ? ' on' : '');
  markPlaying(); renderQueue();
}
// The song's artwork covers YouTube's player, so its own buttons and "More videos" never show.
function setCover(t) {
  const img = $('#cover');
  const yt = t.vid ? 'https://i.ytimg.com/vi/' + t.vid : '';
  const want = t.dz && t.thumb ? t.thumb : yt ? yt + '/maxresdefault.jpg' : (t.thumb || '');
  if (img.dataset.src === want) return;
  img.dataset.src = want;
  img.classList.remove('bars');
  img.onerror = () => { if (yt && !img.src.includes('hqdefault')) { img.classList.add('bars'); img.src = yt + '/hqdefault.jpg'; } };
  if (want) img.src = want; else img.removeAttribute('src');
}
let dragging = false;
function drawProgress() {
  if (!cur) return;
  const t = engTime(), d = engDur();
  const p = d ? Math.min(100, t / d * 100) : 0;
  $('#miniFill').style.width = p + '%';
  if (!dragging) { const s = $('#seek'); s.value = Math.round(p * 10); s.style.setProperty('--p', p + '%'); $('#tCur').textContent = fmt(t); }
  $('#tDur').textContent = fmt(d);
}
function renderQueue(quiet) {
  const el = $('#qlist');
  el.classList.toggle('quiet', !!quiet || el.dataset.shown === '1');
  if (!$('#qpanel').classList.contains('open')) return;
  knownCache = null;
  const now = cur ? `<h5>Now playing</h5><div class="row now">${artHTML(cur)}<span class="rt"><b>${esc(cur.title)}</b><small>${esc(cur.artist || '')}</small></span></div>` : '';
  const up = Q.list.slice(Q.idx + 1, Q.idx + 101);
  const item = (x, i) => { const t = T(x.id); if (!t) return ''; return `<div class="row qrow" data-act="qplay" data-i="${Q.idx + 1 + i}" data-u="${x.u}" style="--d:${Math.min(i, 12) * 22}ms"><span class="grip" aria-label="Drag to reorder" title="Drag to reorder">${ic('grip', 20)}</span>${artHTML(t)}<span class="rt"><b>${esc(t.title)}</b><small>${x.sug ? `<i class="badge sug">${ic('sparkle', 11)}</i>${esc(whyText(x))} · ` : x.q ? 'Queued by you · ' : ''}${esc(t.artist || '')}</small></span><button class="ib" data-act="qmore" data-u="${x.u}" aria-label="More">${ic('more', 22)}</button></div>`; };
  el.dataset.shown = '1';
  el.innerHTML = now + (up.length ? `<h5>Next${Q.ctx?.name ? ' from ' + esc(Q.ctx.name) : ''}</h5>${up.map(item).join('')}` : `<div class="empty">Nothing queued after this song.</div>`);
}
// Drag a song by its handle to move it in the queue (mouse or touch).
$('#qlist').addEventListener('pointerdown', e => {
  const grip = e.target.closest('.grip');
  if (!grip || e.button > 0) return;
  e.preventDefault(); e.stopPropagation();
  const list = $('#qlist'), row = grip.closest('.qrow');
  const rows = [...list.querySelectorAll('.qrow')];
  const from = rows.indexOf(row), h = row.offsetHeight, y0 = e.clientY, s0 = list.scrollTop;
  let to = from, raf = 0, lastY = y0;
  row.classList.add('dragging'); list.classList.add('sorting');
  try { grip.setPointerCapture(e.pointerId); } catch (er) {}
  const layout = () => {
    const dy = lastY - y0 + (list.scrollTop - s0);
    row.style.transform = `translateY(${dy}px) scale(1.02)`;
    to = Math.max(0, Math.min(rows.length - 1, from + Math.round(dy / h)));
    rows.forEach((r, i) => {
      if (r === row) return;
      const sh = from < to && i > from && i <= to ? -h : from > to && i < from && i >= to ? h : 0;
      r.style.transform = sh ? `translateY(${sh}px)` : '';
    });
  };
  const scroll = () => {
    const lr = list.getBoundingClientRect();
    if (lastY < lr.top + 50) list.scrollTop -= 10; else if (lastY > lr.bottom - 50) list.scrollTop += 10;
    layout(); raf = requestAnimationFrame(scroll);
  };
  raf = requestAnimationFrame(scroll);
  const move = ev => { lastY = ev.clientY; };
  const up = () => {
    cancelAnimationFrame(raf);
    grip.removeEventListener('pointermove', move); grip.removeEventListener('pointerup', up); grip.removeEventListener('pointercancel', up);
    if (to !== from) {
      const base = Q.idx + 1, [it] = Q.list.splice(base + from, 1);
      Q.list.splice(base + to, 0, it); acted(); saveSession();
    }
    row.style.transform = `translateY(${(to - from) * h}px)`;
    setTimeout(() => { list.classList.remove('sorting'); renderQueue(true); }, 140);
  };
  grip.addEventListener('pointermove', move); grip.addEventListener('pointerup', up); grip.addEventListener('pointercancel', up);
});
function openQueue() { $('#qlist').dataset.shown = ''; $('#qpanel').classList.add('open'); $('#player').classList.add('qopen'); $('#bQueue').classList.add('on'); renderQueue(); }
function closeQueue() { $('#qpanel').classList.remove('open'); $('#player').classList.remove('qopen'); $('#bQueue').classList.remove('on'); }
function openPlayer() { $('#player').classList.add('open'); $('#player').setAttribute('aria-hidden', 'false'); }
function closePlayer() { closeQueue(); $('#player').classList.remove('open'); $('#player').setAttribute('aria-hidden', 'true'); }

/* ================= sheets ================= */
let sheetFns = [];
// On wide screens menus open as a small popover next to the ⋮ you clicked; on phones, from the bottom.
let lastClick = null, popRect = null, sheetGen = 0;
const wide = () => innerWidth >= 700;
function sheet(html, kind) {
  const el = $('#sheet');
  sheetGen++;
  const open = !el.hidden && !el.classList.contains('closing');
  if (!open) popRect = lastClick && document.contains(lastClick) ? lastClick.getBoundingClientRect() : null;
  const pop = wide() && popRect && kind !== 'center';
  const mode = pop ? 'pop' : wide() ? 'center' : 'bottom';
  el.className = mode;
  el.innerHTML = `<div class="scrim" data-act="closesheet"></div><div class="panel">${html}</div>`;
  el.hidden = false;
  if (pop) {
    const panel = el.querySelector('.panel'), r = popRect, w = panel.offsetWidth, h = panel.offsetHeight;
    let left = Math.min(innerWidth - w - 8, Math.max(8, r.right - w));
    let top = r.bottom + 6, up = false;
    if (top + h > innerHeight - 8) { top = r.top - h - 6; up = true; }
    if (top < 8) { top = Math.max(8, innerHeight - h - 8); }
    panel.style.left = left + 'px'; panel.style.top = top + 'px';
    panel.style.transformOrigin = `${r.left + r.width / 2 - left}px ${up ? h : 0}px`;
  }
}
function closeSheet() {
  const el = $('#sheet');
  if (el.hidden) return;
  const g = sheetGen;
  el.classList.add('closing');
  setTimeout(() => { if (g === sheetGen) { el.hidden = true; el.innerHTML = ''; el.classList.remove('closing'); popRect = null; } }, 150);
}
function menu(title, items, sub) {
  sheetFns = items.map(x => x.fn);
  sheet(`<h4>${esc(title)}</h4>${sub ? `<p class="sub">${esc(sub)}</p>` : ''}${items.map((x, i) => `<button class="mi${x.danger ? ' danger' : ''}" data-act="mi" data-i="${i}">${ic(x.icon || 'add', 22)}<span>${esc(x.label)}</span></button>`).join('')}`);
}
function ask(title, value, cb, ok = 'Save', multiline) {
  sheetFns = [cb];
  sheet(`<h4>${esc(title)}</h4><form id="askf">${multiline ? `<textarea id="askIn" spellcheck="false">${esc(value)}</textarea>` : `<input id="askIn" value="${esc(value)}" maxlength="80" autocomplete="off">`}
    <div class="row2"><button type="button" class="btn ghost" data-act="closesheet">Cancel</button><button class="btn">${esc(ok)}</button></div></form>`, 'center');
  setTimeout(() => { const i = $('#askIn'); i.focus(); if (!multiline) i.select(); }, 50);
}
function confirmSheet(title, sub, ok, fn) { menu(title, [{ label: ok, icon: 'trash', danger: true, fn: () => { closeSheet(); fn(); } }, { label: 'Cancel', icon: 'close', fn: closeSheet }], sub); }

function trackMenu(id, key, queueU) {
  const t = T(id); if (!t) return;
  const items = [
    { label: 'Play next', icon: 'queue', fn: () => { addToQueue(id, true); closeSheet(); } },
    { label: 'Add to queue', icon: 'add', fn: () => { addToQueue(id, false); closeSheet(); } },
    { label: 'Add to playlist', icon: 'queue', fn: () => addToPlaylist(id) },
    { label: isLiked(id) ? 'Remove from Liked songs' : 'Like', icon: isLiked(id) ? 'heart' : 'heartO', fn: () => { toggleLike(id); closeSheet(); } }
  ];
  if (queueU) {
    items.splice(0, 2,
      { label: 'Play now', icon: 'play', fn: () => { closeSheet(); const i = Q.list.findIndex(x => x.u === queueU); if (i >= 0) { finishCurrent('skip'); navDir = 1; playAt(i, 0, true, true); } } },
      { label: 'Move to top of queue', icon: 'queue', fn: () => { closeSheet(); const i = Q.list.findIndex(x => x.u === queueU); if (i > Q.idx + 1) { const [it] = Q.list.splice(i, 1); Q.list.splice(Q.idx + 1, 0, it); saveSession(); renderQueue(); } } },
      { label: 'Remove from queue', icon: 'close', fn: () => { closeSheet(); removeFromQueue(queueU); } });
  }
  if (key && key.startsWith('pl:')) items.push({ label: 'Remove from this playlist', icon: 'close', fn: () => { const p = S.playlists.find(x => x.id === key.slice(3)); if (p) p.ids = p.ids.filter(x => x !== id); save(); closeSheet(); render(); } });
  if (t.artist && S.settings.apiKey) items.push({ label: 'More by ' + t.artist, icon: 'person', fn: () => { closeSheet(); closePlayer(); doSearch(t.artist); } });
  if (t.kind === 'yt' && t.vid) items.push({ label: 'Replace with another version', icon: 'edit', fn: () => chooseReplacement(t, false) });
  if (t.kind === 'yt' && t.vid && t.id.startsWith('yt:') && t.vid !== t.id.slice(3)) items.push({ label: 'Use the original version', icon: 'history', fn: () => { closeSheet(); recordReplacement(t, t.id.slice(3)); if (cur === t) engineLoad(t); toast('Back to the original upload'); } });
  if (t.kind === 'yt' && t.vid) items.push({ label: 'Open in YouTube', icon: 'open', fn: () => { closeSheet(); A ? A.openUrl('https://www.youtube.com/watch?v=' + t.vid) : open('https://www.youtube.com/watch?v=' + t.vid); } });
  if (t.kind === 'file') items.push({ label: 'Delete from this device', icon: 'trash', danger: true, fn: () => deleteFile(id) });
  items.push({ label: 'Not for me', icon: 'block', fn: () => { if (!S.disliked.includes(id)) S.disliked.push(id); S.liked = S.liked.filter(x => x !== id); save(); closeSheet(); toast("Smart shuffle won't pick this one"); refreshHearts(); } });
  menu(t.title, items, t.artist);
}

/* ================= search ================= */
async function doSearch(q) {
  q = q.trim(); if (!q) return;
  if (view.name !== 'search') tab('search');
  search.q = q; search.err = '';
  const vid = parseVid(q), list = parseList(q);
  const playVid = () => { const t = mkYt(vid); search.ids = [t.id]; render(); playContext([t.id], 0, { type: 'link', name: 'Shared link' }); };
  if (list && !/^RD/.test(list)) { if (vid) linkChoice(vid, list, playVid); else importPlaylist(list); return; }
  if (vid) { playVid(); return; }
  search.loading = true; render();
  try { search.ids = (await ytSearch(q)).map(t => t.id); }
  catch (e) { search.ids = []; search.err = e.message === 'nokey' ? 'nokey' : e.message; }
  search.loading = false; render();
}
function handleShared(text) {
  const vid = parseVid(text), list = parseList(text);
  if (list && !/^RD/.test(list) && !vid) { importPlaylist(list); return; }
  if (!vid) { toast("That share didn't include a YouTube link"); return; }
  const t = mkYt(vid);
  if (cur) { addToQueue(t.id, true);  }
  else { playContext([t.id], 0, { type: 'link', name: 'Shared from YouTube' }); openPlayer(); }
}

/* ================= import a YouTube playlist ================= */
// Reading playlists uses YouTube's separate 10,000-a-day allowance, not your 100 searches.
const parseList = s => { const m = String(s || '').match(/[?&]list=([\w-]+)/); return m ? m[1] : null; };
async function ytApi(path, params, opt = {}) {
  const k = (S.settings.apiKey || '').trim();
  const headers = {}, q = Object.assign({}, params);
  let tok = '';
  if (ytOn() && !opt.keyOnly) { try { tok = await ytToken(); } catch (e) { if (opt.auth) throw e; } }
  if (tok) headers.Authorization = 'Bearer ' + tok;
  else if (opt.auth) throw new Error('noauth');
  else if (!k) throw new Error('nokey');
  else q.key = k;
  if (opt.body) headers['Content-Type'] = 'application/json';
  const r = await fetch(`https://www.googleapis.com/youtube/v3/${path}?` + new URLSearchParams(q),
    { method: opt.method || 'GET', headers, body: opt.body ? JSON.stringify(opt.body) : undefined });
  const txt = await r.text();
  let j = {};
  try { j = txt ? JSON.parse(txt) : {}; } catch (e) {}
  if (j.error || !r.ok) {
    if (tok && !opt.auth && k && r.status !== 404) return ytApi(path, params, { keyOnly: true }); // the sign-in was refused: the key can still read
    const er = new Error(j.error?.errors?.[0]?.reason || j.error?.message || 'error ' + r.status);
    er.status = r.status; throw er;
  }
  return j;
}

/* ---------- your YouTube account (only needed to change playlists on YouTube) ---------- */
// Google's "enter this code" sign-in: Spovi never sees your password. The sign-in stays on this device.
const ytOn = () => !!(S.ytAuth && S.ytAuth.rt && S.settings.ytCid);
function gPost(url, params) {
  const body = new URLSearchParams(params).toString();
  if (A && A.httpPost) return new Promise((res, rej) => {
    const id = ++httpN; httpWait[id] = { res, rej }; A.httpPost(id, url, body);
    setTimeout(() => { if (httpWait[id]) { delete httpWait[id]; rej(new Error('network')); } }, 20000);
  }).then(t => JSON.parse(t));
  return fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body }).then(r => r.json());
}
let ytTokP = null;
function ytToken() {
  const a = S.ytAuth;
  if (a.at && a.exp > Date.now() + 60000) return Promise.resolve(a.at);
  return ytTokP || (ytTokP = (async () => {
    const j = await gPost('https://oauth2.googleapis.com/token', { client_id: S.settings.ytCid, client_secret: S.settings.ytSec, refresh_token: a.rt, grant_type: 'refresh_token' });
    if (j.error === 'invalid_grant') { S.ytAuth = null; saveNow(); if (view.name === 'settings') render(); throw new Error('noauth'); }
    if (!j.access_token) throw new Error(j.error_description || j.error || 'sign-in failed');
    a.at = j.access_token; a.exp = Date.now() + (j.expires_in || 3600) * 1000; saveNow();
    return a.at;
  })().finally(() => { ytTokP = null; }));
}
let ytConnN = 0;
async function ytConnect() {
  const n = ++ytConnN, cid = S.settings.ytCid, sec = S.settings.ytSec;
  let d;
  try { d = await gPost('https://oauth2.googleapis.com/device/code', { client_id: cid, scope: 'https://www.googleapis.com/auth/youtube' }); }
  catch (e) { toast("Couldn't reach Google. Check your connection."); return; }
  if (!d.device_code) {
    toast(d.error === 'invalid_client' ? "Google doesn't accept that client ID. Its type must be “TVs and Limited Input devices”." : 'Google said: ' + (d.error_description || d.error || 'unknown error')); return;
  }
  const url = d.verification_url || d.verification_uri || 'https://www.google.com/device';
  sheetFns = [() => { if (A) { A.copy(d.user_code); A.openUrl(url); } else { navigator.clipboard?.writeText(d.user_code).catch(() => {}); open(url); } toast('Code copied'); }];
  sheet(`<h4>Connect YouTube</h4><p class="sub">Open Google's page, enter this code, and choose the account that owns your playlists. Then come back here.</p>
    <div class="ycode">${esc(d.user_code)}</div>
    <div class="row2"><button class="btn ghost" data-act="ytcancel">Cancel</button><button class="btn" data-act="mi" data-i="0">Copy code and open</button></div>`, 'center');
  const mine = sheetGen, until = Date.now() + (d.expires_in || 1800) * 1000;
  const done = msg => { if (sheetGen === mine) closeSheet(); toast(msg); if (view.name === 'settings') render(); };
  let wait = (d.interval || 5) * 1000;
  while (Date.now() < until) {
    await new Promise(r => setTimeout(r, wait));
    if (n !== ytConnN) return;
    let j;
    try { j = await gPost('https://oauth2.googleapis.com/token', { client_id: cid, client_secret: sec, device_code: d.device_code, grant_type: 'urn:ietf:params:oauth:grant-type:device_code' }); }
    catch (e) { continue; }
    if (n !== ytConnN) return;
    if (j.access_token) {
      S.ytAuth = { rt: j.refresh_token, at: j.access_token, exp: Date.now() + (j.expires_in || 3600) * 1000 };
      saveNow(); done('YouTube connected'); return;
    }
    if (j.error === 'slow_down') { wait += 5000; continue; }
    if (j.error === 'authorization_pending') continue;
    done(j.error === 'access_denied' ? "Google didn't give access" : j.error === 'invalid_client' ? "The client secret doesn't match the client ID" : 'Sign-in failed: ' + (j.error_description || j.error)); return;
  }
  done('That code expired. Tap Connect to get a new one.');
}

/* ---------- comparing a playlist here with the one on YouTube ---------- */
// Reads the whole playlist: 1 unit of the 10,000 a day for every 50 songs.
async function readYtPlaylist(listId, onPage) {
  const info = await ytApi('playlists', { part: 'snippet', id: listId, maxResults: 1 });
  const pl = info.items && info.items[0];
  if (!pl) throw new Error('notfound');
  const items = [];
  let page = '';
  do {
    const j = await ytApi('playlistItems', Object.assign({ part: 'snippet', playlistId: listId, maxResults: 50 }, page ? { pageToken: page } : {}));
    for (const it of j.items || []) {
      const sn = it.snippet || {}, vid = sn.resourceId && sn.resourceId.videoId;
      if (vid) items.push({ item: it.id, vid, sn, hidden: /^(Private|Deleted) video$/i.test(sn.title || '') });
    }
    page = j.nextPageToken || '';
    if (page && onPage) onPage(items.length);
  } while (page && items.length < 6000);
  return { name: decode(pl.snippet.title || 'YouTube playlist'), channel: pl.snippet.channelId, items };
}
// A song counts as "on YouTube" by its original upload or by the replacement you picked for it.
const origVid = t => t.id.startsWith('yt:') ? t.id.slice(3) : t.vid;
const onYouTube = (t, vids) => vids.has(origVid(t)) || vids.has(t.vid);
const songList = names => `<ul class="slist">${names.map(n => `<li>${n}</li>`).join('')}</ul>`;
const songName = t => `<b>${esc(t.title)}</b>${t.artist ? ` <small>${esc(t.artist)}</small>` : ''}`;
const nSongs = n => n + (n === 1 ? ' song' : ' songs');
function choiceSheet(html, choices) {
  sheetFns = choices.map(c => () => { closeSheet(); c.fn && c.fn(); });
  sheet(html + choices.map((c, i) => `<button class="mi${c.danger ? ' danger' : ''}" data-act="mi" data-i="${i}">${ic(c.icon, 22)}<span>${esc(c.label)}</span></button>`).join(''), 'center');
}
function ytError(m, what) {
  toast(m === 'notfound' || m === 'playlistNotFound' ? "Can't open that playlist. On YouTube, set it to Public or Unlisted, then try again."
    : m === 'noauth' ? 'Your YouTube sign-in ended. Connect it again in Settings.'
    : /quota/i.test(m) ? "YouTube's daily limit is used up. Try again after 10:00." : `Couldn't ${what} that playlist (${m})`);
}
let importing = false;
async function importPlaylist(listId) {
  if (importing) return;
  if (!S.settings.apiKey && !ytOn()) { toast('Add your YouTube key first'); openSettings('key'); return; }
  if (/^(RD|LL|WL|LM|UL)/.test(listId)) {
    toast("YouTube mixes and Liked videos can't be copied. Save them into a normal playlist on YouTube first."); return;
  }
  importing = true;
  toast('Reading playlist from YouTube…');
  try {
    const r = await readYtPlaylist(listId, n => toast(`Reading playlist… ${n} songs so far`));
    const ex = S.playlists.find(p => p.yt === listId);
    const here = ex ? ex.ids.map(T).filter(Boolean) : [];
    const ids = [];
    for (const { vid, sn, hidden } of r.items) {
      if (hidden) continue;
      // a song here that was replaced by this very video stays that song
      const mine = here.find(t => t.id === 'yt:' + vid) || here.find(t => t.kind === 'yt' && t.vid === vid);
      if (mine) { ids.push(mine.id); continue; }
      const c = cleanTitle(sn.title, sn.videoOwnerChannelTitle);
      const th = sn.thumbnails || {};
      const t = mkYt(vid, c.title, c.artist, (th.high || th.medium || th.default || {}).url);
      if (!t.raw) t.raw = decode(sn.title);
      ids.push(t.id);
    }
    if (!ids.length) { toast('That playlist has no playable songs'); return; }
    const got = new Set(ids), hiddenVids = new Set(r.items.filter(x => x.hidden).map(x => x.vid));
    const missing = here.filter(t => t.kind !== 'file' && !got.has(t.id));
    const apply = keepMissing => {
      const drop = new Set(keepMissing ? [] : missing.map(t => t.id));
      let p = S.playlists.find(x => x.yt === listId); // looked up again: a sync may have replaced it meanwhile
      const before = new Set(p ? p.ids : []);
      ids.forEach(keep);
      const all = uniq([...ids, ...(p ? p.ids.filter(id => !drop.has(id)) : [])]);
      const isNew = !p;
      if (p) { p.ids = all; p.name = r.name; }
      else { p = { id: uid(), name: r.name, ids: all, yt: listId }; S.playlists.push(p); }
      saveNow();
      const added = all.filter(id => !before.has(id)).length, gone = [...before].filter(id => !all.includes(id)).length;
      toast(isNew ? `Copied "${r.name}" — ${nSongs(all.length)}` : added || gone ? `Updated "${r.name}": ${added} added, ${gone} removed` : `"${r.name}" is already up to date`);
      stack.length = 0; view = { name: 'library' }; go({ name: 'list', key: 'pl:' + p.id });
    };
    if (!missing.length) { apply(true); return; }
    choiceSheet(`<h4>${nSongs(missing.length)} here ${missing.length === 1 ? "isn't" : "aren't"} on YouTube</h4>
      <p class="sub">Either you added them only in Spovi, or they were removed from the YouTube playlist.</p>
      ${songList(missing.map(t => songName(t) + (hiddenVids.has(origVid(t)) ? ' <small>· now private or deleted on YouTube</small>' : '')))}`, [
      { label: 'Update and keep them', icon: 'add', fn: () => apply(true) },
      { label: `Update and remove ${missing.length === 1 ? 'it' : 'them'} from Spovi`, icon: 'trash', danger: true, fn: () => apply(false) },
      { label: 'Cancel', icon: 'close' }
    ]);
  } catch (e) { ytError(e.message, 'read'); } finally { importing = false; }
}

/* ---------- Sync to YouTube ---------- */
// Adds songs that are only in Spovi, and (only if you agree) removes the ones you removed in Spovi.
// Each change costs 50 of YouTube's 10,000 a day, so about 200 changes a day.
async function syncToYoutube(plId) {
  const pl = () => S.playlists.find(p => p.id === plId);
  if (importing || !pl()) return;
  if (!ytOn()) { toast('Connect your YouTube account first'); openSettings('account'); return; }
  importing = true;
  toast('Comparing with YouTube…');
  try {
    const listId = pl().yt;
    const [r, me] = [await readYtPlaylist(listId), await ytApi('channels', { part: 'id', mine: 'true' }, { auth: true })];
    if (!(me.items || []).some(c => c.id === r.channel)) {
      choiceSheet(`<h4>This playlist isn't yours to change</h4><p class="sub">"${esc(r.name)}" belongs to a different YouTube channel than the one you connected. If it's your other channel, disconnect in Settings and connect that one.</p>`, [{ label: 'OK', icon: 'close' }]);
      return;
    }
    const p = pl(); if (!p) return;
    const songs = p.ids.map(T).filter(Boolean), vids = new Set(r.items.map(x => x.vid));
    const add = songs.filter(t => t.kind === 'yt' && origVid(t) && !onYouTube(t, vids));
    const fileN = songs.filter(t => t.kind === 'file').length;
    const have = new Set(songs.flatMap(t => t.kind === 'yt' ? [origVid(t), t.vid] : []));
    const only = r.items.filter(x => !x.hidden && !have.has(x.vid));
    const removedHere = x => { const id = 'yt:' + x.vid, l = p.log && p.log[id]; return !!(l && !l[0]); };
    const del = only.filter(removedHere), fresh = only.filter(x => !removedHere(x));
    const freshN = new Set(fresh.map(x => x.vid)).size, delN = new Set(del.map(x => x.vid)).size;
    const note = [
      freshN ? `${nSongs(freshN)} on YouTube ${freshN === 1 ? "isn't" : "aren't"} in Spovi yet and will stay there. Use Update from YouTube to get ${freshN === 1 ? 'it' : 'them'}.` : '',
      fileN ? `${nSongs(fileN)} from your own files can't go to YouTube.` : ''
    ].filter(Boolean).join(' ');
    if (!add.length && !del.length) { if (note) choiceSheet(`<h4>Nothing to send</h4><p class="sub">${note}</p>`, [{ label: 'OK', icon: 'close' }]); else toast('YouTube already has everything'); return; }
    const total = add.length + del.length;
    const name = x => { const c = cleanTitle(x.sn.title, x.sn.videoOwnerChannelTitle); return songName({ title: c.title, artist: c.artist }); };
    choiceSheet(`<h4>Sync "${esc(p.name)}" to YouTube</h4>
      ${add.length ? `<p class="sub">Will be added to YouTube (${add.length})</p>${songList(add.map(songName))}` : ''}
      ${delN ? `<p class="sub warn">Will be removed from YouTube (${delN}), because you removed ${delN === 1 ? 'it' : 'them'} in Spovi</p>${songList(del.filter((x, i) => del.findIndex(y => y.vid === x.vid) === i).map(name))}` : ''}
      ${note ? `<p class="sub">${note}</p>` : ''}
      ${total > 190 ? '<p class="sub">YouTube allows about 200 changes a day. Spovi does what it can today; sync again tomorrow for the rest.</p>' : ''}`, [
      ...(add.length ? [{ label: `Add ${nSongs(add.length)}${delN ? ", don't remove any" : ''}`, icon: 'add', fn: () => pushToYoutube(listId, add, []) }] : []),
      ...(delN ? [{ label: add.length ? `Add ${add.length} and remove ${delN}` : `Remove ${nSongs(delN)} from YouTube`, icon: 'trash', danger: true, fn: () => pushToYoutube(listId, add, del) }] : []),
      { label: 'Cancel', icon: 'close' }
    ]);
  } catch (e) { ytError(e.message, 'compare'); } finally { importing = false; }
}
async function pushToYoutube(listId, add, del) {
  if (importing) return;
  importing = true;
  let added = 0, removed = 0, stop = '';
  const failed = [], total = add.length + del.length;
  const jobs = [
    ...add.map(t => ({ name: t.title, run: () => ytApi('playlistItems', { part: 'snippet' }, { auth: true, method: 'POST', body: { snippet: { playlistId: listId, resourceId: { kind: 'youtube#video', videoId: origVid(t) } } } }), ok: () => added++ })),
    ...del.map(x => ({ name: decode(x.sn.title), gone: true, run: () => ytApi('playlistItems', { id: x.item }, { auth: true, method: 'DELETE' }), ok: () => removed++ }))
  ];
  try {
    for (let i = 0; i < jobs.length && !stop; i++) {
      toast(`Syncing to YouTube… ${i + 1} of ${total}`);
      for (let tries = 0; ; tries++) {
        try { await jobs[i].run(); jobs[i].ok(); break; }
        catch (e) {
          if (jobs[i].gone && e.status === 404) { jobs[i].ok(); break; }              // already gone
          if (/quota/i.test(e.message)) { stop = "YouTube's daily limit is used up. Sync again after 10:00 for the rest."; break; }
          if (e.message === 'noauth' || e.status === 401) { stop = 'Your YouTube sign-in ended. Connect it again in Settings, then sync again.'; break; }
          if (/MaximumNumber/i.test(e.message)) { stop = 'The YouTube playlist is full.'; break; }
          if (!e.status && tries >= 2) { stop = 'The connection dropped. Sync again for the rest.'; break; }
          if ((!e.status || e.status === 409 || e.status === 429 || e.status >= 500) && tries < 2) { await new Promise(r => setTimeout(r, 1500 * (tries + 1))); continue; }
          failed.push(jobs[i].name); break;
        }
      }
    }
  } finally { importing = false; }
  const sum = [added ? `${added} added` : '', removed ? `${removed} removed` : ''].filter(Boolean).join(', ') || 'Nothing changed';
  if (!stop && !failed.length) { toast('YouTube is up to date: ' + sum); return; }
  choiceSheet(`<h4>${sum} on YouTube</h4>${stop ? `<p class="sub">${esc(stop)}</p>` : ''}${failed.length ? `<p class="sub">YouTube refused these, usually because the video was deleted or made private:</p>${songList(failed.map(esc))}` : ''}`, [{ label: 'OK', icon: 'close' }]);
}
function importAsk() {
  ask('Paste a YouTube playlist link', '', link => {
    const id = parseList(link) || (/^(PL|OLAK5uy_|FL|UU)[\w-]+$/.test(link.trim()) ? link.trim() : null);
    closeSheet();
    if (id) importPlaylist(id); else toast("That isn't a playlist link — it should contain list=");
  }, 'Copy playlist');
}
function linkChoice(vid, listId, how) {
  menu('YouTube link', [
    { label: 'Copy the whole playlist', icon: 'queue', fn: () => { closeSheet(); importPlaylist(listId); } },
    { label: 'Just play this song', icon: 'play', fn: () => { closeSheet(); how(); } }
  ]);
}

/* ================= events ================= */
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  if (e.target.closest('.grip')) return;
  if (!el.closest('#sheet')) lastClick = el;
  const act = el.dataset.act, d = el.dataset;
  if (el.tagName === 'A') e.preventDefault();
  switch (act) {
    case 'tab': tab(d.v); break;
    case 'back': app.back(); break;
    case 'open': go({ name: 'list', key: d.key }); break;
    case 'playrow': { const ids = ctxIds(d.key); if (cur && ids[+d.i] === cur.id) { togglePlay(); break; } playContext(ids, +d.i, ctxInfo(d.key)); break; }
    case 'ctxplay': playContext(ctxIds(d.key), Q.shuffle === 'off' ? 0 : null, ctxInfo(d.key)); break;
    case 'ctxmix': playAllMix(ctxIds(d.key), ctxInfo(d.key)); break;
    case 'ctxsmart': playContext(ctxIds(d.key), null, ctxInfo(d.key), 'smart'); openPlayer(); break;
    case 'like': toggleLike(d.id); break;
    case 'likecur': if (cur) toggleLike(cur.id); break;
    case 'more': trackMenu(d.id, d.key); break;
    case 'morecur': if (cur) trackMenu(cur.id, Q.ctx?.type === 'pl' ? 'pl:' + Q.ctx.id : ''); break;
    case 'toggle': togglePlay(); break;
    case 'next': next(true); break;
    case 'prev': prev(); break;
    case 'shuffle': cycleShuffle(); break;
    case 'repeat': cycleRepeat(); break;
    case 'openplayer': openPlayer(); break;
    case 'closeplayer': closePlayer(); break;
    case 'queue': $('#qpanel').classList.contains('open') ? closeQueue() : openQueue(); break;
    case 'closequeue': closeQueue(); break;
    case 'addpl': if (cur) addToPlaylist(cur.id); break;
    case 'qplay': finishCurrent('skip'); playAt(+d.i, 0, true, true); break;
    case 'qdel': e.stopPropagation(); removeFromQueue(d.u); break;
    case 'qmore': { const it = Q.list.find(x => x.u === d.u); if (it) trackMenu(it.id, '', d.u); break; }
    case 'sugadd': acceptSuggestion(); break;
    case 'sugno': rejectSuggestion(); break;
    case 'smartmix': smartMix(); break;
    case 'newpl': newPlaylist(); break;
    case 'importpl': importAsk(); break;
    case 'plmore': {
      const p = S.playlists.find(x => x.id === d.key.slice(3)); if (!p) break;
      menu(p.name, [
        ...(p.yt ? [{ label: 'Update from YouTube', icon: 'link', fn: () => { closeSheet(); importPlaylist(p.yt); } },
          { label: 'Sync to YouTube', icon: 'upload', fn: () => { closeSheet(); syncToYoutube(p.id); } }] : []),
        { label: 'Rename', icon: 'edit', fn: () => ask('Rename playlist', p.name, n => { p.name = n.trim() || p.name; save(); closeSheet(); render(); }) },
        { label: 'Delete playlist', icon: 'trash', danger: true, fn: () => confirmSheet('Delete "' + p.name + '"?', 'The songs stay in your library.', 'Delete', () => { S.playlists = S.playlists.filter(x => x !== p); save(); app.back(); }) }
      ]);
      break;
    }
    case 'import': if (A) A.importFiles(); else toast('Adding files works in the Spovi app'); break;
    case 'mi': { const fn = sheetFns[+d.i]; fn && fn(); break; }
    case 'closesheet': closeSheet(); break;
    case 'checkupd': checkUpdate(true); break;
    case 'mute': if (!muted && (S.settings.volume ?? 100) === 0) setVolume(50); else { muted = !muted; applyVolume(); } break;
    case 'replpick': {
      const r = replCands[+d.i], t = replFor; if (!r || !t) break;
      closeSheet(); recordReplacement(t, r.vid);
      if (cur === t) { engineLoad(t); }
      toast('Replaced everywhere this song appears');
      break;
    }
    case 'replsearch': { const t = replFor, w = replWhy; ask('Search YouTube for', replQuery, q => { if (q.trim()) chooseReplacement(t, w, q.trim()); }, 'Search'); break; }
    case 'replskip': { const t = replFor; closeSheet(); replFor = null; if (replWhy && cur === t) next(false, true); break; }
    case 'syncnow': syncNow(true); break;
    case 'battery': A.askBattery(); break;
    case 'handcheck': checkHandoff(); break;
    case 'setpage': go({ name: 'settings', sec: d.s }); break;
    case 'mixtest': testMix(); break;
    case 'ytcancel': ytConnN++; closeSheet(); break;
    case 'ytoff': ytConnN++; S.ytAuth = null; saveNow(); render(); toast('YouTube disconnected on this device'); break;
    case 'syncoff': S.syncCfg = null; saveNow(); render(); toast('Sync turned off on this device'); break;
    case 'installupd': if (A && A.installUpdate && upd.pct < 0) { upd.err = ''; upd.pct = 0; refreshUpdUI(); toast(`Downloading build ${upd.info?.latest || ''}…`); A.installUpdate(); } break;
    case 'ext': A ? A.openUrl(el.href) : open(el.href); break;
    case 'setbool': {
      S.settings[d.k] = !S.settings[d.k]; save();
      if (d.k === 'adblock') { A?.setAdblock(S.settings.adblock); toast(S.settings.adblock ? 'Ad blocking on' : 'Ad blocking off'); }
      if (d.k === 'playSync' && S.settings.playSync) { hand.waitTill = 0; handoff(true); }
      render(); break;
    }
    case 'testkey': ytSearch('music', 1).then(() => toast('Your key works')).catch(er => toast(er.message === 'nokey' ? 'Add a key first' : 'Key problem: ' + er.message)); break;
    case 'resetlearn': confirmSheet('Reset smart shuffle?', 'Clears skips, play counts and "not for me" picks.', 'Reset', () => { S.stats = {}; S.disliked = []; S.sug = {}; S.badArtists = []; S.mix = {}; S.offered = {}; save(); render(); toast('Smart shuffle starts fresh'); }); break;
    case 'backup': {
      const txt = JSON.stringify(Object.assign({}, S, { session: null, syncCfg: null, ytAuth: null, settings: Object.assign({}, S.settings, { apiKey: '', ytCid: undefined, ytSec: undefined }) }));
      if (A) { A.copy(txt); toast('Backup copied — paste it somewhere safe'); }
      else navigator.clipboard?.writeText(txt).then(() => toast('Backup copied'), () => toast("Couldn't copy"));
      break;
    }
    case 'restore': ask('Paste your backup', '', txt => {
      try {
        const d2 = JSON.parse(txt); if (!d2 || !d2.tracks) throw 0;
        const key = S.settings.apiKey;
        const sc = S.syncCfg, ya = S.ytAuth, { ytCid, ytSec } = S.settings; Object.assign(S, defaults(), d2, { session: null, syncCfg: sc, ytAuth: ya }); S.settings = Object.assign(defaults().settings, d2.settings || {}, ytCid ? { ytCid, ytSec } : {}); if (!S.settings.apiKey) S.settings.apiKey = key;
        saveNow(); closeSheet(); render(); toast('Library restored');
      } catch (er) { toast("That doesn't look like a Spovi backup"); }
    }, 'Restore', true); break;
  }
});
document.addEventListener('auxclick', e => {
  if (e.button !== 1) return;
  e.preventDefault();
  const r = e.target.closest('[data-tid]');
  if (r) addToQueue(r.dataset.tid, false);
});
document.addEventListener('mousedown', e => { if (e.button === 1) e.preventDefault(); });
document.addEventListener('submit', e => {
  e.preventDefault();
  const f = e.target;
  if (f.id === 'sform') { $('#sq').blur(); doSearch($('#sq').value); }
  else if (f.id === 'syncf') {
    let url = $('#syncUrl').value.trim(), code = $('#syncCode').value.trim();
    if (url && !/^https?:\/\//.test(url)) url = 'https://' + url;
    if (!url || !code) { toast('Fill in both the address and the code'); return; }
    S.syncCfg = { url, code }; hand.st = ''; hand.waitTill = 0; hand.sent = ''; saveNow(); render(); syncNow(true); handoff(true);
  }
  else if (f.id === 'ytf') {
    const id = $('#ytCid').value.trim(), sec = $('#ytSec').value.trim();
    if (!id || !sec) { toast('Fill in both the client ID and the secret'); return; }
    S.settings.ytCid = id; S.settings.ytSec = sec; saveNow(); ytConnect();
  }
  else if (f.id === 'keyf') { S.settings.apiKey = $('#apikey').value.trim(); saveNow(); toast(S.settings.apiKey ? 'Key saved' : 'Key removed'); render(); }
  else if (f.id === 'askf') { const fn = sheetFns[0]; const v = $('#askIn').value; if (fn) fn(v); }
});
function filterList(q) {
  const words = norm(q).split(' ').filter(Boolean);
  let shown = 0;
  document.querySelectorAll('#tlist .row').forEach(r => {
    const t = T(r.dataset.tid), hay = norm((t?.title || '') + ' ' + (t?.artist || ''));
    const ok = words.every(w => hay.includes(w));
    r.hidden = !ok; if (ok) shown++;
  });
  const nm = $('#nomatch'); if (nm) nm.hidden = shown > 0 || !words.length;
}
document.addEventListener('input', e => {
  if (e.target.classList && e.target.classList.contains('volr')) { setVolume(+e.target.value); return; }
  if (e.target.id === 'lfilter') { view.q = e.target.value; filterList(view.q); }
});
document.addEventListener('wheel', e => {
  const r = e.target.closest && e.target.closest('.vol');
  if (!r) return;
  e.preventDefault();
  setVolume((S.settings.volume ?? 100) + (e.deltaY < 0 ? 5 : -5));
}, { passive: false });
document.addEventListener('keydown', e => {
  const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) && !e.target.classList.contains('volr') && e.target.type !== 'range';
  if (typing) return;
  if (e.code === 'Space' && !e.ctrlKey && !e.metaKey) { e.preventDefault(); togglePlay(); }
  else if ((e.ctrlKey || e.metaKey) && e.key === 'ArrowUp') { e.preventDefault(); setVolume((S.settings.volume ?? 100) + 10); }
  else if ((e.ctrlKey || e.metaKey) && e.key === 'ArrowDown') { e.preventDefault(); setVolume((S.settings.volume ?? 100) - 10); }
  else if ((e.ctrlKey || e.metaKey) && e.key === 'ArrowRight') { e.preventDefault(); next(true); }
  else if ((e.ctrlKey || e.metaKey) && e.key === 'ArrowLeft') { e.preventDefault(); prev(); }
});
// Ctrl+F (or Cmd+F) jumps to the search box on a playlist, or to Search
document.addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') {
    e.preventDefault();
    const f = $('#lfilter') || $('#sq');
    if (f) { f.focus(); f.select(); } else tab('search');
  }
  if (e.key === 'Escape' && e.target.id === 'lfilter') { e.target.value = ''; view.q = ''; filterList(''); }
});
document.addEventListener('change', e => {
  if (e.target.id === 'disc') { S.settings.discovery = +e.target.value; save(); refreshSmart(); toast('Saved'); }
  if (e.target.id === 'every') { S.settings.smartEvery = +e.target.value; save(); refreshSmart(); toast('Saved'); }
});
const seek = $('#seek');
seek.addEventListener('input', () => { dragging = true; const d = engDur(); seek.style.setProperty('--p', seek.value / 10 + '%'); $('#tCur').textContent = fmt(seek.value / 1000 * d); });
seek.addEventListener('change', () => { engSeek(seek.value / 1000 * engDur()); dragging = false; setTimeout(() => sendNowPlaying(), 400); });
// swipe down on the player to close it
let ty = null;
$('#player').addEventListener('touchstart', e => { ty = e.target.closest('#seek,#swipe,.meta') || $('#player').scrollTop > 0 ? null : e.touches[0].clientY; }, { passive: true });
$('#player').addEventListener('touchend', e => { if (ty != null && e.changedTouches[0].clientY - ty > 90) closePlayer(); ty = null; }, { passive: true });

/* ================= swipe to change songs (touch or mouse) ================= */
function swipeable(el, moveEl, onLeft, onRight) {
  let x0 = null, y0 = 0, dx = 0, id = null, swiped = false;
  el.addEventListener('pointerdown', e => {
    if (e.button !== 0 || !cur) return;
    x0 = e.clientX; y0 = e.clientY; dx = 0; id = e.pointerId; swiped = false;
  });
  el.addEventListener('pointermove', e => {
    if (x0 === null || e.pointerId !== id) return;
    dx = e.clientX - x0;
    const dy = e.clientY - y0;
    if (!swiped && Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy)) { swiped = true; try { el.setPointerCapture(id); } catch (er) {} }
    if (swiped) { moveEl.style.transition = 'none'; moveEl.style.transform = `translateX(${dx}px)`; moveEl.style.opacity = String(1 - Math.min(0.6, Math.abs(dx) / 400)); }
  });
  const end = () => {
    if (x0 === null) return;
    x0 = null;
    const go = swiped && Math.abs(dx) > 60 ? (dx < 0 ? onLeft : onRight) : null;
    moveEl.style.transition = '';
    if (go && moveEl.animate) {
      const w = moveEl.offsetWidth || 300, dir = dx < 0 ? -1 : 1;
      const a = moveEl.animate([{ transform: `translateX(${dx}px)` , opacity: moveEl.style.opacity || 1 }, { transform: `translateX(${dir * w * 1.1}px) rotate(${dir * 6}deg)`, opacity: 0 }], { duration: 160, easing: 'ease-in' });
      moveEl.style.transform = ''; moveEl.style.opacity = '';
      a.onfinish = () => go();
    } else {
      moveEl.style.transform = ''; moveEl.style.opacity = '';
      if (go) go();
    }
  };
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', () => { swiped = false; end(); });
  // a swipe shouldn't also count as a tap
  el.addEventListener('click', e => { if (swiped) { e.stopPropagation(); e.preventDefault(); swiped = false; } }, true);
}
function swipePrev() { navDir = -1; if (Q.idx > 0) { finishCurrent('skip'); playAt(Q.idx - 1); } else { engSeek(0); animateIn(-1); navDir = 0; } }
swipeable($('#swipe'), $('#art'), () => next(true), swipePrev);
swipeable($('.meta'), $('#art'), () => next(true), swipePrev);
swipeable($('#miniOpen'), $('#miniOpen'), () => next(true), swipePrev);

/* ================= app API (used by Android) ================= */
window.app = {
  remote(cmd, arg) {
    if (cmd === 'play') engPlay(); else if (cmd === 'pause') engPause(); else if (cmd === 'toggle') togglePlay();
    else if (cmd === 'next') next(true); else if (cmd === 'prev') prev();
    else if (cmd === 'tick') { watchPlayback(); if (cur && (playing || wantPlay)) sendNowPlaying(!playing); } // the phone's own clock, every 10 s
    else if (cmd === 'seek' && cur) { engSeek(Math.max(0, +arg || 0) / 1000); setTimeout(() => sendNowPlaying(), 400); }
  },
  back() {
    if (!$('#sheet').hidden) { closeSheet(); return true; }
    if ($('#qpanel').classList.contains('open')) { closeQueue(); return true; }
    if ($('#player').classList.contains('open')) { closePlayer(); return true; }
    if (stack.length) { view = stack.pop(); pageAnim = 'back'; render(); return true; }
    if (view.name !== 'home') { tab('home'); return true; }
    return false;
  },
  onImported(list) {
    if (!list || !list.length) { toast('No files were added'); return; }
    const now = Date.now();
    list.forEach((f, i) => {
      const c = cleanTitle(String(f.name || 'Track').replace(/_/g, ' ').replace(/^\d{1,3}[\s.-]+/, ''), '');
      S.tracks['f:' + f.file] = { id: 'f:' + f.file, kind: 'file', file: f.file, title: c.title, artist: c.artist, added: now + i };
    });
    saveNow(); toast(`Added ${list.length} song${list.length > 1 ? 's' : ''} to Downloads`);
    if (view.name === 'list' && view.key === 'files') render(); else go({ name: 'list', key: 'files' });
  },
  shared: handleShared,
  readMix, // used by the release check
  // back in front: correct the lock-screen timer, and the battery setting may have changed
  resumed() { autoCheckUpdate(); handoff(true); const sb = $('#st-background'); if (sb) sb.textContent = settingState('background'); if (cur && (playing || wantPlay)) sendNowPlaying(!playing); if (view.name === 'settings') { const b = $('#batbox'); if (b) b.outerHTML = batteryBox(); } },
  // headphones / Bluetooth connected or disconnected
  outputChanged(connected) {
    if (S.settings.pauseOnOutput === false || !cur || !(playing || wantPlay)) return;
    engPause();
    toast(connected ? 'Paused — headphones connected' : 'Paused — headphones disconnected');
  },
  updateInfo(i) {
    upd.checking = false;
    if (i.ok || upd.manual || !upd.info) upd.info = i.ok || !updReady() ? i : upd.info; // offline for a moment: keep what we know
    if (upd.manual && i.ok && !i.available) toast("You're on the newest version");
    if (!upd.manual && i.available && S.updTold !== i.latest) { S.updTold = i.latest; save(); toast('A Spovi update is ready. Press the arrow next to Settings to install it.'); }
    refreshUpdUI();
  },
  updateProgress(p) { upd.pct = p; refreshUpdUI(); if (p >= 100) setTimeout(() => { upd.pct = -1; refreshUpdUI(); }, 1500); },
  updateFailed(msg) { upd.pct = -1; upd.err = msg; refreshUpdUI(); toast(msg); },
  httpDone(id, ok, text) { const w = httpWait[id]; if (!w) return; delete httpWait[id]; ok ? w.res(text) : w.rej(new Error('network')); }
};

/* ================= boot ================= */
$('#nav').innerHTML = [['home', 'home', 'Home'], ['search', 'search', 'Search'], ['library', 'library', 'Library'], ['settings', 'gear', 'Settings']]
  .map(([v, i, l]) => `<button data-act="tab" data-v="${v}">${ic(i)}<span>${l}</span></button>`).join('') + '<button id="navUpd" data-act="installupd" hidden></button>';
$('#pClose').innerHTML = ic('down', 30); $('#pMore').innerHTML = ic('more');
$('#bPrev').innerHTML = ic('prev'); $('#bNext').innerHTML = ic('next');
$('#miniLike').innerHTML = ic('heartO'); setPlaying(false, true);
$('#bQueue').innerHTML = ic('queue'); $('#bAddPl').innerHTML = ic('add') ; $('#qClose').innerHTML = ic('close');
applyVolume();
$('#miniPrev').innerHTML = ic('prev'); $('#miniNext').innerHTML = ic('next');
A?.setAdblock(!!S.settings.adblock);
// On the computer (and in a browser) watch for audio outputs appearing or disappearing.
// The Android app reports this itself.
if ((!A || A.platform === 'desktop') && navigator.mediaDevices && navigator.mediaDevices.enumerateDevices) {
  const outs = async () => (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'audiooutput').map(d => d.deviceId + '|' + d.label).sort().join(',');
  let lastOuts = null;
  outs().then(v => { lastOuts = v; }).catch(() => {});
  navigator.mediaDevices.addEventListener('devicechange', async () => {
    let v; try { v = await outs(); } catch (e) { return; }
    if (lastOuts !== null && v !== lastOuts) {
      const more = v.split(',').length > lastOuts.split(',').length;
      window.app.outputChanged(more);
    }
    lastOuts = v;
  });
}
pruneDz();
try { if (stamp()) saveNow(); else localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {}
setTimeout(() => syncNow(false), 1500);
setTimeout(() => handoff(true), 1200);
setTimeout(() => checkUpdate(false), 4000);
setInterval(autoCheckUpdate, UPD_EVERY);
document.addEventListener('visibilitychange', () => { if (!document.hidden) autoCheckUpdate(); });

// Smart shuffle now uses YouTube Mixes: forget what the old title search found and its picks still in the queue.
(() => {
  if (S.algo >= 3) return;
  S.algo = 3;
  const old = new Set(Object.values(S.kw || {}).flatMap(c => c.ids || []));
  delete S.kw;
  const own = new Set([...S.liked, ...S.playlists.flatMap(p => p.ids)]);
  const x = S.session;
  if (x && x.list) x.list = x.list.filter((it, i) => i <= x.idx || !it.sug);
  S.history = S.history.filter(id => !old.has(id) || own.has(id));
  save();
})();
if (S.algo !== 4) { // older versions could store a Mix under the wrong song
  S.algo = 4; S.mix = {};
  const x = S.session;
  if (x && x.list) x.list = x.list.filter((it, i) => i <= x.idx || !it.sug);
  save();
}
const sess = S.session;
if (sess && sess.list && sess.list.length && T(sess.list[sess.idx]?.id)) {
  Object.assign(Q, { list: sess.list, idx: sess.idx, orig: sess.orig || [], ctx: sess.ctx, shuffle: sess.shuffle || 'off', repeat: sess.repeat || 'off' });
  playAt(Q.idx, sess.pos || 0, false);
}
render(); updateNow();
const shared = A?.takeShare?.();
if (shared) handleShared(shared);

let last = performance.now(), lastSess = 0;
setInterval(() => {
  const now = performance.now();
  watchPlayback();
  if (playing && !stalled) listened += Math.min(5, (now - last) / 1000);
  last = now;
  drawProgress();
  if (cur && playing && engDur() && Math.abs(engDur() - npDur) > 1) sendNowPlaying(); // length became known
  if (cur && playing && now - lastSess > 10000) { saveSession(); lastSess = now; }
}, 500);
addEventListener('pagehide', () => { saveSession(); saveNow(); });
}
