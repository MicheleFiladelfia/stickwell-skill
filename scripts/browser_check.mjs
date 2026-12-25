#!/usr/bin/env node
/* Runs page_check.js in a browser that is installed here, without a window and without anything to install:
     node browser_check.mjs path/to/site              every page at 1280 and 375 pixels, light and dark, then the review one week later
     node browser_check.mjs path/to/site --shots DIR  also saves pictures: home, every simulation, every lesson in pieces. Look at them: a script does not see what is ugly or unclear
   It uses Chrome, Chromium, Edge or Brave with an empty profile of its own, which it deletes. CHROME=/path/to/it if it finds none.
   Exit code 0: no problems. 1: problems. 2: no browser could be started, so nothing was checked. */
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { starterOnly } from './load.mjs';

const args = process.argv.slice(2), at = args.indexOf('--shots'), shots = at >= 0 ? path.resolve(args[at + 1] || 'shots') : '', root = path.resolve(args.find((a, i) => !a.startsWith('--') && (at < 0 || i !== at + 1)) || '.');
starterOnly(root);
const none = why => { console.log(`${why}\nNothing was checked. Use the browser of your own tools with page_check.js (references/engine.md, section 4), or tell the user that the pages were not seen.`); process.exit(2); };
if (typeof WebSocket === 'undefined') none('This needs Node 22 or newer.');

function browsers() {
  const home = os.homedir(), mac = n => `/Applications/${n}.app/Contents/MacOS/${n}`, win = ['PROGRAMFILES', 'PROGRAMFILES(X86)', 'LOCALAPPDATA'].map(k => process.env[k]).filter(Boolean), names = ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'microsoft-edge', 'brave-browser'];
  const list = [process.env.CHROME, '/opt/pw-browsers/chromium', ...['Google Chrome', 'Chromium', 'Microsoft Edge', 'Brave Browser'].flatMap(n => [mac(n), home + mac(n)]), ...win.flatMap(d => ['Google/Chrome/Application/chrome.exe', 'Microsoft/Edge/Application/msedge.exe'].map(f => path.join(d, f))), ...(process.env.PATH || '').split(path.delimiter).flatMap(d => names.map(n => path.join(d, n)))];
  return list.filter(f => { try { return f && fs.statSync(f).isFile(); } catch (e) { return false; } });
}
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg' };
const server = http.createServer((q, r) => {
  let f; try { f = path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname)); } catch (e) { r.writeHead(400); return r.end(); }
  if (f !== root && !f.startsWith(root + path.sep) && f !== root + path.sep) { r.writeHead(403); return r.end(); }
  if (f.endsWith(path.sep) || f === root) f = path.join(root, 'index.html'); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }); r.end(e ? '' : d); });
});
await new Promise(r => server.listen(0, '127.0.0.1', r)); const url = `http://127.0.0.1:${server.address().port}/`;

const wait = ms => new Promise(r => setTimeout(r, ms)), profile = fs.mkdtempSync(path.join(os.tmpdir(), 'page-check-'));
async function start(bin) {
  const p = spawn(bin, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--disable-background-networking', '--disable-sync', '--mute-audio', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', '--hide-scrollbars', ...(process.getuid && process.getuid() === 0 ? ['--no-sandbox'] : []), 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  return new Promise(done => { let said = ''; const t = setTimeout(() => { p.kill(); done(null); }, 20000); p.on('error', () => { clearTimeout(t); done(null); }); p.on('exit', () => { clearTimeout(t); done(null); }); p.stderr.on('data', d => { said += d; const m = said.match(/ws:\/\/\S+/); if (m) { clearTimeout(t); done({ p, ws: m[0] }); } }); });
}
let run = null; for (const b of browsers()) { run = await start(b); if (run) { console.log(`Browser: ${b}`); break; } }
if (!run) { server.close(); const there = browsers(); none(there.length ? `${there[0]} is installed, but could not be started: a sandbox may forbid it. Run this command outside the sandbox.` : 'No Chrome, Chromium, Edge or Brave was found here.'); }

const ws = new WebSocket(run.ws); await new Promise((r, x) => { ws.onopen = r; ws.onerror = () => x(new Error('no connection to the browser')); });
let n = 0; const open = new Map(); ws.onmessage = e => { const m = JSON.parse(e.data), o = open.get(m.id); if (!o) return; open.delete(m.id); m.error ? o[1](new Error(m.error.message)) : o[0](m.result); };
const send = (method, params = {}, sessionId) => new Promise((r, x) => { open.set(++n, [r, x]); ws.send(JSON.stringify({ id: n, method, params, sessionId })); });

const check = fs.readFileSync(new URL('./page_check.js', import.meta.url), 'utf8'), told = new Set(); let bad = 0;
/* a page of its own for each size, with empty storage */
async function page(width, theme) {
  const { browserContextId } = await send('Target.createBrowserContext'), { targetId } = await send('Target.createTarget', { url: 'about:blank', browserContextId }), { sessionId: s } = await send('Target.attachToTarget', { targetId, flatten: true });
  const phone = width < 640, height = phone ? 812 : 800; await send('Page.enable', {}, s); await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: phone }, s); await send('Emulation.setFocusEmulationEnabled', { enabled: true }, s); await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: theme }] }, s); if (phone) await send('Emulation.setTouchEmulationEnabled', { enabled: true }, s);
  const run = async js => { const r = await send('Runtime.evaluate', { expression: js, awaitPromise: true, returnByValue: true, userGesture: true, replMode: true }, s); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
  const go = async h => { await send('Page.navigate', { url: url + '?' + ++n + h }, s); for (let k = 0; k < 50; k++) { await wait(100); if (await run('document.readyState === "complete" && !!document.querySelector("main")?.children.length').catch(() => false)) return; } throw new Error('the page stays empty: open it and read the console'); };
  /* the whole page, in pieces that stay legible */
  const shot = async name => { const h = Math.min(await run('document.documentElement.scrollHeight'), 24000), step = phone ? 2000 : 1600; for (let y = 0, k = 1; y < h; y += step, k++) { const { data } = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x: 0, y, width, height: Math.min(step, h - y), scale: 1 } }, s); fs.writeFileSync(path.join(shots, `${name}-${width}-${theme}${h > step ? '-' + k : ''}.png`), Buffer.from(data, 'base64')); } };
  return { run, go, shot, close: () => send('Target.disposeBrowserContext', { browserContextId }) };
}
try {
  if (shots) { fs.mkdirSync(shots, { recursive: true }); for (const f of fs.readdirSync(shots)) if (/-(1280|375)-(light|dark)(-\d+)?\.png$/.test(f)) fs.unlinkSync(path.join(shots, f)); }      // the pictures of the last run would mislead
  /* the four sizes at the same time, each on a page of its own; what they said is printed in order */
  const said = await Promise.all([[1280, 'light'], [1280, 'dark'], [375, 'light'], [375, 'dark']].map(async ([w, t]) => {
    const p = await page(w, t); await p.go('#home'); await p.run(check); const said = await p.run('await pageCheck()');
    if (shots && (w > 640) === (t === 'light')) {              // the wide pages light, the narrow ones dark: each once
      const { labs, lessons } = await p.run('({ labs: Object.keys(LABS), lessons: LESSONS.map(l => l.id) })');
      for (const h of ['home', ...labs.map(x => 'lab/' + x), ...lessons]) { await p.go('#' + h); await p.run('document.querySelectorAll(".ex button, details").forEach(b => b.tagName === "DETAILS" ? b.open = true : b.click()); document.querySelector(".preview")?.show(); scrollTo(0, 0)'); await wait(250); await p.shot(h.replace('/', '-')); }
    }
    await p.close(); return said;
  }));
  for (const text of said) {                                  // what an earlier size has said is not said again
    const [head, ...list] = text.split('\n'), key = x => x.replace(/ {3}\(.*/, ''), fresh = list.filter(x => !told.has(key(x))); list.forEach(x => told.add(key(x))); if (list.length) bad++;
    console.log(['', head, ...fresh, ...(fresh.length < list.length ? [`(${list.length - fresh.length} as above)`] : [])].join('\n'));
  }
  /* one week after the first lesson: does the review ask for it? */
  const p = await page(1280, 'light'); await p.go('#home');
  await p.run(`{ const l = LESSONS[0]; S.done[l.id] = S.learn[l.id] = today(); learn(l); itemsOf(l.id).filter(i => i.kind === 'quiz').forEach((i, k) => gradeQuiz(i.id, k > 0));
    const D = 7; for (const c of Object.values(S.cards)) { c.due -= D; c.last -= D; } for (const o of [S.learn, S.done, S.weak, S.tried]) for (const k in o) if (o[k]) o[k] -= D; S.days = Object.fromEntries(Object.entries(S.days).map(([d, n]) => [d - D, n])); save(); }`);
  await p.go('#home'); const today = await p.run('document.querySelector(".today")?.innerText.replace(/\\s+/g, " ") || ""'); await p.go('#review'); const first = await p.run('document.querySelector(".fc :is(.q,.qq)")?.innerText || ""');
  console.log(`\nA week after the first lesson, with one mistake in its quiz. Home says: “${today}”\nThe review begins with: “${first.replace(/\s+/g, ' ').slice(0, 160)}”`); if (!first) { bad++; console.log('PROBLEM  the review has nothing to ask.'); } await p.close();
  if (shots) console.log(`\nPictures: ${shots}. Look at each one: text over text, empty areas, labels that cannot be read, a drawing that does not show its idea.`);
} catch (e) { bad++; console.log('PROBLEM  ' + e.message); }
await send('Browser.close').catch(() => {}); server.close(); await Promise.race([new Promise(r => run.p.on('exit', r)), wait(3000)]);
try { fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch (e) {}
console.log(bad ? '\nRepair the problems and run this again.' : '\nNo problems in the browser.'); process.exit(bad ? 1 : 0);
