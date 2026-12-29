const { spawn } = require('child_process');
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function ask(url, expression) {
  const ws = new WebSocket(url);
  await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = no; });
  const reply = new Promise(ok => { ws.onmessage = m => ok(JSON.parse(m.data)); });
  ws.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression, returnByValue: true, awaitPromise: true } }));
  const r = await reply; ws.close();
  return r.result.exceptionDetails ? JSON.stringify(r.result.exceptionDetails).slice(0, 500) : r.result.result.value;
}
const code = `(async () => {
  const out = [], log = x => out.push(x), sleep = ms => new Promise(r => setTimeout(r, ms));
  for (let i = 0; i < 60 && !(window.YT && YT.Player); i++) await sleep(250);
  const open = host => new Promise((res, rej) => { setTimeout(() => rej(new Error('no player ' + host)), 15000); const b = document.createElement('div'); b.style.cssText = 'position:fixed;left:-400px;top:0;width:200px;height:200px;opacity:0'; b.innerHTML = '<div></div>'; document.body.appendChild(b);
    const p = new YT.Player(b.firstChild, Object.assign({ width: 200, height: 200, playerVars: { controls: 0, playsinline: 1, origin: location.origin }, events: { onReady: () => { p.mute(); res(p); } } }, host ? { host } : {})); });
  // wait until the list has stopped changing
  const read = async (p, vid, id) => { const t = Date.now(), trail = []; let last = ''; let same = 0; p.cuePlaylist({ listType: 'playlist', list: (id || 'RD') + vid });
    for (let i = 0; i < 28; i++) { await sleep(250); const l = p.getPlaylist() || [], k = l.join(); if (k !== last) { last = k; same = 0; trail.push((Date.now() - t) + 'ms:' + l.length + ':' + (l[0] || '-')); } else if (++same > 9 && l.length) break; }
    return { l: last ? last.split(',') : [], trail }; };
  const ids = { badapple: 'FtutLA63Cp8', despacito: 'kJQP7kiw5Fk', queen: 'fJ9rUzIMcZQ', numb: 'kXYiU_JCYtU', gangnam: '9bZkp7q19f0', rick: 'dQw4w9WgXcQ' };
  const run = async (name, host, fresh, id) => {
    log('=== ' + name); const got = {}; let p = null;
    for (const k in ids) { try { if (!p || fresh) { if (p) p.destroy(); p = await open(host); } const r = await read(p, ids[k], id); got[k] = r.l; log(k + ' ' + r.trail.join(' ')); } catch (e) { log(k + ' ' + e.message); } }
    if (p) p.destroy();
    const ks = Object.keys(got);
    log('shared songs between Mixes: ' + ks.flatMap((a, i) => ks.slice(i + 1).map(b => a + '/' + b + '=' + got[a].slice(0, 40).filter(v => got[b].slice(0, 40).includes(v)).length)).join(' '));
    log('starts with own song: ' + ks.filter(k => got[k][0] === ids[k]).join(','));
    return got;
  };
  await run('normal, one player', '', false);
  await run('normal, new player each', '', true);
  await run('nocookie, one player', 'https://www.youtube-nocookie.com', false);
  await run('nocookie, new player each', 'https://www.youtube-nocookie.com', true);
  // play something for a while on the normal site, then see whether it leaks into an unrelated Mix
  const m = await open(''); m.loadVideoById('9lNZ_Rnr7Jc'); await sleep(20000); log('played state ' + m.getPlayerState() + ' at ' + Math.round(m.getCurrentTime()) + 's'); m.destroy();
  for (const h of ['', 'https://www.youtube-nocookie.com']) { const p = await open(h); const r = await read(p, 'fJ9rUzIMcZQ'); log('after playing a Touhou song, queen Mix on ' + (h || 'normal') + ': has it=' + r.l.indexOf('9lNZ_Rnr7Jc') + ' first 8=' + r.l.slice(0, 8)); p.destroy(); }
  return out.join('\\n');
})()`;
(async () => {
  const app = spawn(require('electron'), ['.', '--remote-debugging-port=9333'], { stdio: 'ignore' });
  for (let i = 0; i < 60; i++) {
    await sleep(1000);
    try {
      const page = (await (await fetch('http://127.0.0.1:9333/json/list')).json()).find(t => t.url.startsWith('https://appassets'));
      if (page) { await sleep(3000); console.log(await Promise.race([ask(page.webSocketDebuggerUrl, code), sleep(330000).then(() => 'timeout')])); break; }
    } catch (e) {}
  }
  app.kill(); process.exit(0);
})();
