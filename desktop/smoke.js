// Release check: start the built app twice (first start moves the library over) and make sure the
// player is showing and the app is still running.
const { spawn, spawnSync } = require('child_process');
const exe = require('path').resolve(process.argv[2]);
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function ask(url, expression) {
  const ws = new WebSocket(url);
  await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = no; });
  const reply = new Promise(ok => { ws.onmessage = m => ok(JSON.parse(m.data)); });
  ws.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression, returnByValue: true } }));
  const r = await reply;
  ws.close();
  return r.result && r.result.result && r.result.result.value;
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
