// Release check: start the built app twice (first start moves the library over) and make sure the
// player is showing and the app is still running.
const { spawn, spawnSync } = require('child_process');
const exe = require('path').resolve(process.argv[2]);
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function ask(url, expression, awaitPromise = false) {
  const ws = new WebSocket(url);
  await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = no; });
  const reply = new Promise(ok => { ws.onmessage = m => ok(JSON.parse(m.data)); });
  ws.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression, returnByValue: true, awaitPromise } }));
  const r = await reply;
  ws.close();
  return r.result && r.result.result && r.result.result.value;
}

// Information only (YouTube may refuse build servers): does a real YouTube Mix open inside the app?
async function mixCheck() {
  try {
    const list = await (await fetch('http://127.0.0.1:9333/json/list')).json();
    const page = list.find(t => t.url.startsWith('https://appassets'));
    const r = await Promise.race([sleep(30000).then(() => 'timeout'), ask(page.webSocketDebuggerUrl, `new Promise(done => {
      if (!window.YT || !YT.Player) return done('YouTube player not loaded');
      const d = document.createElement('div'); document.body.appendChild(d);
      const p = new YT.Player(d, { width: 200, height: 200, playerVars: { origin: location.origin }, events: { onReady: () => {
        p.cuePlaylist({ listType: 'playlist', list: 'RDFtutLA63Cp8' });
        let i = 0; const t = setInterval(() => { const l = p.getPlaylist(); if ((l && l.length > 1) || ++i > 60) { clearInterval(t); done((l ? l.length : 0) + ' songs'); } }, 250);
      } } });
    })`, true)]);
    console.log('real YouTube Mix in the app:', r);
  } catch (e) { console.log('real YouTube Mix in the app: could not check', e.message); }
}

async function start(n) {
  const app = spawn(exe, ['--remote-debugging-port=9333'], { stdio: 'inherit' });
  let exited = false;
  app.on('exit', () => { exited = true; });
  let shown = false;
  for (let i = 0; i < 60 && !exited && !shown; i++) {
    await sleep(1000);
    try {
      const list = await (await fetch('http://127.0.0.1:9333/json/list')).json();
      const page = list.find(t => t.url.startsWith('https://appassets'));
      if (page) shown = await ask(page.webSocketDebuggerUrl, "!!window.app && document.body.innerText.length > 20");
    } catch (e) {}
  }
  if (shown && n === 2) await mixCheck();
  await sleep(5000);
  const ok = shown && !exited;
  console.log(`start ${n}: player shown=${shown}, still running=${!exited}`);
  spawnSync('taskkill', ['/pid', String(app.pid), '/t', '/f']);
  await sleep(3000);
  return ok;
}

(async () => {
  const a = await start(1), b = await start(2);
  process.exit(a && b ? 0 : 1);
})();
