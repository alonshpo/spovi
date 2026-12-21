// Merges two copies of a Spovi library (used by the app and by the sync server).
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
    // Playlists merge song by song: each song added or removed carries its own time,
    // so songs added to the same playlist on two devices are all kept.
    const playlists = {};
    const pa = a.playlists || {}, pb = b.playlists || {};
    for (const k of new Set([...Object.keys(pa), ...Object.keys(pb)])) {
      const x = pa[k], y = pb[k];
      if (!x || !y) { playlists[k] = x || y; continue; }
      const newer = (y.mt || 0) > (x.mt || 0) ? y : x, older = newer === x ? y : x;
      const log = mergeLog(x.log, y.log);
      const keep = id => !log[id] || log[id][0];
      const ids = newer.ids.filter(keep), seen = new Set(ids);
      for (const id of older.ids) if (!seen.has(id) && keep(id)) { ids.push(id); seen.add(id); }
      let mt = Math.max(x.mt || 0, y.mt || 0);
      if (ids.length !== newer.ids.length || ids.some((id, i) => id !== newer.ids[i])) mt += 1;
      playlists[k] = Object.assign({}, newer, { ids, log, mt });
    }
    for (const k in playlists) if ((plDel[k] || 0) >= (playlists[k].mt || 0)) delete playlists[k];
    const aSet = (a.settingsAt || 0) >= (b.settingsAt || 0);
    return {
      v: 1, tracks,
      liked: mergeLog(a.liked, b.liked),
      disliked: mergeLog(a.disliked, b.disliked),
      badArtists: mergeLog(a.badArtists, b.badArtists),
      repl: mergeLog(a.repl, b.repl),
      playlists, plDel,
      settings: (aSet ? a.settings : b.settings) || a.settings || b.settings || {},
      settingsAt: Math.max(a.settingsAt || 0, b.settingsAt || 0)
    };
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = { merge };
  else root.GrooveMerge = { merge };
})(this);
