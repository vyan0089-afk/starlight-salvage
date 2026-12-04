// Interactive playtest (dev tool, NOT part of the entry): drives the real
// game in headless Chromium over CDP and checks the seven scenarios from
// the makefun-game-kit skill: win path, lose path, restart, pause, mute,
// resize, button spam, tab switch. Also asserts a clean console and zero
// non-local network requests.
//
// Run: node notes/playtest.mjs   (needs the game served on :8901)

const CHROME = `${process.env.HOME}/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell`;
const PORT = 9223;
const BASE = 'http://localhost:8901';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  const { spawn } = await import('node:child_process');
  const chrome = spawn(CHROME, [
    '--headless', '--no-sandbox', '--disable-gpu',
    `--remote-debugging-port=${PORT}`, '--window-size=1280,720', 'about:blank',
  ], { stdio: 'ignore' });
  const results = [];
  const check = (name, ok, detail) => {
    results.push({ name, ok, detail: detail ?? '' });
    console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
  };
  try {
    let target = null;
    for (let i = 0; i < 30 && !target; i += 1) {
      await sleep(500);
      try {
        const res = await fetch(`http://127.0.0.1:${PORT}/json/list`);
        const list = await res.json();
        target = list.find((t) => t.type === 'page');
      } catch { /* chrome not up yet */ }
    }
    if (!target) throw new Error('chrome did not start');
    const ws = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => {
      ws.onopen = resolve;
      ws.onerror = reject;
    });
    let id = 0;
    const pending = new Map();
    const consoleErrors = [];
    const networkUrls = [];
    ws.onmessage = (event) => {
      const msg = JSON.parse(event.data);
      if (msg.id && pending.has(msg.id)) {
        pending.get(msg.id)(msg);
        pending.delete(msg.id);
      }
      if (msg.method === 'Runtime.exceptionThrown') {
        consoleErrors.push(msg.params.exceptionDetails.text + ' ' + (msg.params.exceptionDetails.exception?.description ?? ''));
      }
      if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
        consoleErrors.push(msg.params.args.map((a) => a.value ?? a.description ?? '').join(' '));
      }
      if (msg.method === 'Network.requestWillBeSent') {
        networkUrls.push(msg.params.request.url);
      }
    };
    const send = (method, params) => new Promise((resolve) => {
      const mid = ++id;
      pending.set(mid, resolve);
      ws.send(JSON.stringify({ id: mid, method, params: params ?? {} }));
    });
    const evalJs = async (expr) => {
      const res = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
      if (res.result?.exceptionDetails) throw new Error('eval failed: ' + JSON.stringify(res.result.exceptionDetails));
      return res.result?.result?.value;
    };
    const key = async (code, keyName, type = 'keyDown') => {
      await send('Input.dispatchKeyEvent', { type, code, key: keyName ?? code, windowsVirtualKeyCode: 32 });
      if (type === 'keyDown') await send('Input.dispatchKeyEvent', { type: 'keyUp', code, key: keyName ?? code });
    };
    const clickAt = async (x, y) => {
      await send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
      await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
    };

    await send('Runtime.enable');
    await send('Log.enable');
    await send('Network.enable');
    await send('Page.enable');
    await send('Page.navigate', { url: `${BASE}/?seed=20261204` });
    await sleep(3000);

    // 1. Title screen is up; start with Space.
    check('title shows', (await evalJs(`document.title`)) !== 'shot-ready' && (await evalJs(`!!window.__starlight`)) === true);
    await key('Space', ' ');
    await sleep(600);
    check('start: status announces play', (await evalJs(`document.getElementById('status').textContent`)).startsWith('Playing'));

    // 2. Scan with S, then travel: click a far system twice (select, confirm).
    const before = await evalJs(`window.__starlight.state.ship.fuel`);
    await key('KeyS', 's');
    await sleep(400);
    const sys = await evalJs(`(() => { const w = window.__starlight; const s = w.state.galaxy.systems.find(x => !x.isHome); return {x: s.x, y: s.y, id: s.id}; })()`);
    await clickAt(sys.x, sys.y);
    await sleep(200);
    await clickAt(sys.x, sys.y);
    let afterTravel = null;
    for (let i = 0; i < 12; i += 1) {
      await sleep(500);
      afterTravel = await evalJs(`(() => { const w = window.__starlight; return {mode: w.state.mode, system: w.state.systemId, fuel: w.state.ship.fuel}; })()`);
      if (afterTravel.mode === 'map') break;
    }
    check('travel: arrived at selected system', afterTravel.system === sys.id && afterTravel.fuel < before, JSON.stringify(afterTravel));

    // 3. Mine a revealed site (scan first if needed, then click the site).
    await key('KeyS', 's');
    await sleep(400);
    const site = await evalJs(`(() => { const w = window.__starlight; const s = w.currentSystem().sites.find(x => x.scanned); return s ? {x: s.x, y: s.y} : null; })()`);
    if (site) {
      await clickAt(site.x, site.y);
      await sleep(3600);
      const mined = await evalJs(`window.__starlight.state.ship.cargo > 0 || window.__starlight.state.ship.discoveries > 0`);
      check('mine: cargo or discovery gained', mined === true);
    } else {
      check('mine: site found to click', false, 'no scanned site');
    }

    // 4. Pause with P, resume with P; mute with M.
    await key('KeyP', 'p');
    await sleep(300);
    const pausedStatus = await evalJs(`document.getElementById('status').textContent`);
    await key('KeyP', 'p');
    await sleep(300);
    check('pause/resume', pausedStatus === 'Paused.' && (await evalJs(`document.getElementById('status').textContent`)) === 'Playing.');
    await key('KeyM', 'm');
    await sleep(200);
    check('mute toggles', (await evalJs(`document.getElementById('status').textContent`)) === 'Muted.');

    // 5. Resize the window (logical field is fixed; the game must not error).
    await send('Emulation.setDeviceMetricsOverride', { width: 900, height: 600, deviceScaleFactor: 1, mobile: false });
    await sleep(600);
    await send('Emulation.clearDeviceMetricsOverride');
    check('resize: no errors after resize', consoleErrors.length === 0, consoleErrors.join(' | ').slice(0, 200));

    // 6. Spam clicks and keys for 2 seconds.
    for (let i = 0; i < 24; i += 1) {
      await clickAt(100 + (i % 8) * 130, 200 + (i % 4) * 90);
      await key('KeyS', 's');
    }
    await sleep(500);
    check('spam: game still alive, no errors', consoleErrors.length === 0 && (await evalJs(`!!window.__starlight`)) === true, consoleErrors.join(' | ').slice(0, 200));

    // 7. Tab switch: hiding the page pauses the game.
    await evalJs(`Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange'));`);
    await sleep(300);
    check('tab switch pauses', (await evalJs(`document.getElementById('status').textContent`)) === 'Paused.');
    await evalJs(`Object.defineProperty(document, 'hidden', { value: false, configurable: true }); document.dispatchEvent(new Event('visibilitychange'));`);

    // 8. Restart with R returns to a fresh run.
    await key('KeyP', 'p'); // resume first (was paused)
    await sleep(200);
    await key('KeyR', 'r');
    await sleep(400);
    const fresh = await evalJs(`(() => { const s = window.__starlight.state.ship; return {days: s.days, fuel: s.fuel, phase: window.__starlight.state.phase}; })()`);
    check('restart: fresh run', fresh.days === 0 && fresh.fuel === 68 && fresh.phase === 'play', JSON.stringify(fresh));

    // 9. Win path, headless in-page: drive the autopilot from the page.
    const win = await evalJs(`(async () => {
      const w = window.__starlight;
      const { pilotAction } = await import('./src/autopilot.js');
      const STEP = 1 / 60;
      let steps = 0;
      while (w.state.phase === 'play' && steps < 1500 / STEP) { pilotAction(w); w.step(STEP, { x: 0, y: 0 }); steps++; }
      return { phase: w.state.phase, score: w.score(), relics: w.state.ship.relics };
    })()`);
    // The game loop is paused on the title screen? No — we restarted, so the
    // loop runs; but the in-page drive above stepped the world directly.
    check('win path in browser', win.phase === 'won', JSON.stringify(win));

    // 10. Lose path: restart, then arrive home broke (fuel 1, no credits,
    // no cargo) — a state real play can reach — and the run must end.
    await key('KeyR', 'r');
    await sleep(400);
    await evalJs(`(() => { const s = window.__starlight.state.ship; s.fuel = 1; s.credits = 0; s.cargo = 0; })()`);
    await sleep(800);
    const losePhase = await evalJs(`window.__starlight.state.phase`);
    check('lose path: stranded ends the run', losePhase === 'lost', `phase=${losePhase}`);

    // Console + network hygiene.
    check('console clean (no exceptions/errors)', consoleErrors.length === 0, consoleErrors.join(' | ').slice(0, 300));
    const external = networkUrls.filter((u) => !u.startsWith('http://localhost:8901') && !u.startsWith('data:') && u !== 'about:blank');
    check('no external network requests', external.length === 0, external.join(', ').slice(0, 300));
    console.log(`network requests seen: ${networkUrls.length}`);
    ws.close();
  } finally {
    chrome.kill();
  }
  const failed = results.filter((r) => !r.ok).length;
  console.log(failed === 0 ? 'ALL PLAYTEST CHECKS PASSED' : `${failed} CHECK(S) FAILED`);
  process.exit(failed === 0 ? 0 : 1);
}

main().catch((err) => {
  console.error('playtest crashed:', err);
  process.exit(1);
});
