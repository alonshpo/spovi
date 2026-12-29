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
  const open = () => new Promise(res => { const b = document.createElement('div'); b.style.cssText = 'position:fixed;left:-400px;top:0;width:200px;height:200px;opacity:0'; b.innerHTML = '<div></div>'; document.body.appendChild(b);
    const ev = []; const p = new YT.Player(b.firstChild, { width: 200, height: 200, playerVars: { controls: 0, playsinline: 1, origin: location.origin }, events: { onReady: () => { p.mute(); p.ev = ev; res(p); }, onStateChange: e => ev.push('s' + e.data), onError: e => ev.push('ERR' + e.data) } }); });
  const read = async (p, vid) => { const before = (p.getPlaylist() || []).join(), t = Date.now(); p.ev.length = 0; p.cuePlaylist({ listType: 'playlist', list: 'RD' + vid });
    for (let i = 0; i < 32; i++) { await sleep(250); const l = p.getPlaylist(); if (l && l.length > 1 && l.join() !== before) return vid + ': ' + l.length + ' songs, first=' + l[0] + ', ' + (Date.now() - t) + ' ms ' + p.ev; }
    const l = p.getPlaylist(); return vid + ': FAILED, list=' + (l ? l.length + ' first=' + l[0] : l) + ' events=' + p.ev; };
  const ids = ['FtutLA63Cp8','9lNZ_Rnr7Jc','19y8YTbvri8','icBDYkfxpMs','OWDcn7hl16A','9Zj0JOHJR-s'];
  log('--- one player, one after another (what Spovi does)');
  const p = await open(); for (const v of ids) log(await read(p, v)); p.destroy();
  log('--- new player for each');
  for (const v of ids) { const q = await open(); log(await read(q, v)); q.destroy(); }
  return out.join('\\n');
})()`;
(async () => {
  const app = spawn(require('electron'), ['.', '--remote-debugging-port=9333'], { stdio: 'ignore' });
  for (let i = 0; i < 60; i++) {
    await sleep(1000);
    try {
      const page = (await (await fetch('http://127.0.0.1:9333/json/list')).json()).find(t => t.url.startsWith('https://appassets'));
      if (page) { await sleep(3000); console.log(await Promise.race([ask(page.webSocketDebuggerUrl, code), sleep(200000).then(() => 'timeout')])); break; }
    } catch (e) {}
  }
  app.kill(); process.exit(0);
})();
