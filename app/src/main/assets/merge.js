// Merges two copies of a Groove library (used by the app and by the sync server).
// Every like, dislike and playlist carries the time it last changed; the newer change wins,
// so editing on two devices merges instead of one overwriting the other.
(function (root) {
  'use strict';
  function mergeLog(a, b) {
    const o = Object.assign({}, a || {});
    for (const k in b || {}) if (!o[k] || b[k][1] > o[k][1]) o[k] = b[k];
    return o;
  }
  function merge(a, b) {
    a = a || {}; b = b || {};
    const tracks = Object.assign({}, a.tracks, b.tracks);
    for (const k in a.tracks || {}) if (b.tracks && b.tracks[k] && !b.tracks[k].vid && a.tracks[k].vid) tracks[k] = a.tracks[k];
    const plDel = Object.assign({}, a.plDel);
    for (const k in b.plDel || {}) plDel[k] = Math.max(plDel[k] || 0, b.plDel[k]);
    const playlists = {};
    for (const src of [a.playlists || {}, b.playlists || {}]) {
      for (const k in src) { const p = src[k]; if (!playlists[k] || (p.mt || 0) > (playlists[k].mt || 0)) playlists[k] = p; }
    }
    for (const k in playlists) if ((plDel[k] || 0) >= (playlists[k].mt || 0)) delete playlists[k];
    const aSet = (a.settingsAt || 0) >= (b.settingsAt || 0);
    return {
      v: 1, tracks,
      liked: mergeLog(a.liked, b.liked),
      disliked: mergeLog(a.disliked, b.disliked),
      badArtists: mergeLog(a.badArtists, b.badArtists),
      playlists, plDel,
      settings: (aSet ? a.settings : b.settings) || a.settings || b.settings || {},
      settingsAt: Math.max(a.settingsAt || 0, b.settingsAt || 0)
    };
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = { merge };
  else root.GrooveMerge = { merge };
})(this);
