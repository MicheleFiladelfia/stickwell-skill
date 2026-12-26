/* Loads the content of a site built on assets/starter without a browser. Used by check_content.mjs and blind_test.mjs. */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import os from 'node:os';
import { execFile, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

/* The parts of the engine that need a real page. The exact names: a lesson may be called 02-memory.js */
const ENGINE = /^js\/(look|memory|sync|remind|ai-prompt|ai|settings|app)\.js$/;
/* The files that are the same in every site. outdated() names those that differ from the starter of this skill */
export const LOCAL_FILES = ['local/ai.mjs', 'local/code.mjs', 'Open.command', 'Open.bat', 'Open.sh'];
export const ENGINE_FILES = ['css/style.css', ...['look', 'core', 'components', 'memory', 'sync', 'remind', 'ai-prompt', 'ai', 'settings', 'app'].map(f => `js/${f}.js`), ...LOCAL_FILES, 'sw.js'];
export const outdated = (root, { includeLocal = fs.existsSync(path.join(root, 'local')) } = {}) =>
  ENGINE_FILES.filter(f => (includeLocal || !LOCAL_FILES.includes(f)) && (() => { const ours = fileURLToPath(new URL('../assets/starter/' + f, import.meta.url)), it = path.join(root, f); return !fs.existsSync(it) || !fs.readFileSync(it).equals(fs.readFileSync(ours)); })());
export const NAMES = 'SITE, LESSONS, LABS, GLOSSARY, ROSETTA, EXPLAIN, CASES, IDEAS, TEX, INERT, plain, RANDOM, RUNNER, madeText, pointsOf, moment, pitch: typeof pitch === "undefined" ? null : pitch, EXAMS: typeof EXAMS === "undefined" ? [] : EXAMS';

/* The scripts read only sites made with the starter: say so, instead of failing somewhere inside */
export function starterOnly(root) {
  const gone = ['index.html', 'js/core.js', 'js/content/site.js', 'css/theme.css'].filter(f => !fs.existsSync(path.join(root, f))); if (!gone.length) return;
  console.error(`${root} is not a site made with the starter: ${gone.join(', ')} missing. Give the folder of the site as the first argument. Check another kind of site by hand, with the passes in references/check.md.`); process.exit(1);
}

/* The browsers of this computer that can run without a window, CHROME=/path/to/it first: Chrome, Chromium, Edge, Brave, and the Chromium that Playwright keeps */
export function browsers() {
  const home = os.homedir(), mac = n => `/Applications/${n}.app/Contents/MacOS/${n}`, win = ['PROGRAMFILES', 'PROGRAMFILES(X86)', 'LOCALAPPDATA'].map(k => process.env[k]).filter(Boolean), names = ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'microsoft-edge', 'brave-browser'];
  const inside = (d, re) => { try { return fs.readdirSync(d).filter(x => re.test(x)).sort((a, b) => b.localeCompare(a, 'en', { numeric: true })).map(x => path.join(d, x)); } catch (e) { return []; } };
  const playwright = [process.env.PLAYWRIGHT_BROWSERS_PATH, path.join(home, '.cache/ms-playwright'), path.join(home, 'Library/Caches/ms-playwright'), process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, 'ms-playwright'), '/opt/pw-browsers'].filter(Boolean)
    .flatMap(d => [...inside(d, /^chromium-\d/), ...inside(d, /^chromium_headless_shell-\d/)]).flatMap(d => inside(d, /^chrome-(linux|mac|win)/)).flatMap(d => ['chrome', 'headless_shell', 'chrome.exe', 'headless_shell.exe', 'Chromium.app/Contents/MacOS/Chromium', 'Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing'].map(f => path.join(d, f)));
  const list = [process.env.CHROME, ...['Google Chrome', 'Chromium', 'Microsoft Edge', 'Brave Browser'].flatMap(n => [mac(n), home + mac(n)]), ...win.flatMap(d => ['Google/Chrome/Application/chrome.exe', 'Microsoft/Edge/Application/msedge.exe'].map(f => path.join(d, f))), ...(process.env.PATH || '').split(path.delimiter).flatMap(d => names.map(n => path.join(d, n))), ...playwright];
  return [...new Set(list)].filter(f => { try { return f && fs.statSync(f).isFile(); } catch (e) { return false; } });
}

/* numbers that look random and are the same on every run, from a name: the checks say the same thing twice */
export const seeded = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = Math.imul(h ^ h >>> 15, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; }; };

export function load(root, err = () => {}) {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const files = [...html.matchAll(/<script src="([^"]+)"/g)].map(m => m[1]).filter(f => !/^https?:/.test(f) && !ENGINE.test(f));
  const noop = () => {}, store = { getItem: () => null, setItem: noop, removeItem: noop };
  /* what a page has and Node has too, from Node itself: a lab that hashes, encodes or copies works here as there. Nothing that reaches files, processes or the network */
  const web = { TextEncoder, TextDecoder, crypto: globalThis.crypto, structuredClone, queueMicrotask, atob, btoa, URL, URLSearchParams, AbortController, DOMException, Blob };
  const ctx = vm.createContext({ ...web, console: { ...console, error: noop }, localStorage: store, addEventListener: noop, matchMedia: () => ({ matches: false, addEventListener: noop }), location: { hash: '' }, setTimeout, clearTimeout,
    document: { documentElement: { dataset: {} }, addEventListener: noop, querySelector: () => null, querySelectorAll: () => [] } });
  /* Math.random of the content, here only and not in the browser: reseed(name) before something that draws versions, so that what it finds depends on that thing alone */
  let draw = seeded(''); vm.runInContext('Math', ctx).random = () => draw(); const reseed = name => { draw = seeded(name); };
  for (const f of files) {
    const p = path.join(root, f);
    if (!fs.existsSync(p)) { err('index.html', `loads ${f}, which does not exist`); continue; }
    try { vm.runInContext(fs.readFileSync(p, 'utf8'), ctx, { filename: f }); } catch (e) { const [at, line] = String(e.stack).split('\n'), code = e.name === 'SyntaxError' ? ` at line ${(at.match(/:(\d+)$/) || [])[1]}: ${String(line).trim().slice(0, 80)}` : ''; err(f, `${e.name}: ${e.message}${code}`); }
  }
  /* all scripts share one space for names: a const in labs.js with a name of the engine leaves the page empty */
  const all = [...html.matchAll(/<script src="([^"]+)"/g)].map(m => path.join(root, m[1])).filter(p => fs.existsSync(p)).map(p => fs.readFileSync(p, 'utf8'));
  try { new vm.Script(all.join('\n;')); } catch (e) { if (/already been declared/.test(e.message)) err('js/labs.js or js/content', `${e.message} by another file, and the page stays empty: choose another name`); }
  vm.runInContext('globalThis.LAB_TO_RUN = (id, host) => { if (id !== null) return host ? LABS[id].mount(host, {}) : LABS[id].mount; const at = SITE.preview.mount(host); at(.5); host.append(el("input", { type: "range", min: 0, max: 1, value: .5, "aria-label": "the moment", oninput: e => at(+e.target.value) })); }', ctx);
  return { html, files, ctx, reseed, D: vm.runInContext(`({ ${NAMES} })`, ctx) };
}

/* Runs a simulation without a browser: opens it, moves every control to its ends, presses every button. Returns what went wrong.
   With null in the place of the id it runs the preview of the home page, whose only control is the moment.
   The page is imitated. What it does not know answers with something harmless, so that only errors of the simulation remain. */
export function runLab({ ctx }, id, tell) {
  const any = new Proxy(function () {}, { get: (_, k) => k === Symbol.toPrimitive ? () => 0 : k === Symbol.iterator ? function* () {} : k === 'length' ? 0 : any, set: () => true, apply: () => any, construct: () => any });
  const made = [], bad = new Set(), warns = new Set(), strip = s => String(s).replace(/<[^>]*>/g, ' ');
  /* the selectors that simulations use: tag, .class, #id, [attribute], with spaces and >. Text set with innerHTML has no nodes here */
  const fits = (n, c) => { const m = c.match(/^([\w-]+|\*)?((?:[.#][\w-]+|\[[^\]]+\])*)$/); if (!m || m[1] && m[1] !== '*' && n.tagName !== m[1].toUpperCase()) return false; return (m[2].match(/[.#][\w-]+|\[[^\]]+\]/g) || []).every(p => p[0] === '.' ? classesOf(n).split(/\s+/).includes(p.slice(1)) : p[0] === '#' ? n.at.id === p.slice(1) : (([, k, v]) => k in n.at && (v == null || n.at[k] === v))(p.match(/^\[([\w-]+)(?:=["']?([^"'\]]*)["']?)?\]$/) || [0, '', ''])); };
  const real = n => (n.kids || []).filter(k => k && k.kids), below = n => real(n).flatMap(k => [k, ...below(k)]);
  const find = (root, s) => { const hits = String(s).split(',').flatMap(one => { const t = one.trim().replace(/\s*>\s*/g, ' > ').split(/\s+/); let at = [root], child = false; if (t[0] === ':scope') t.shift(); for (const x of t) { if (x === '>') { child = true; continue; } at = [...new Set(at.flatMap(n => child ? real(n) : below(n)))].filter(n => fits(n, x)); child = false; } return at; }); return below(root).filter(n => hits.includes(n)); };
  const node = tag => {
    const at = {}, on = {}, kids = [], cls = new Set(), canvasLog = [];
    const base = {
      tagName: String(tag).toUpperCase(), style: new Proxy({}, { get: (o, k) => o[k] ?? (() => {}), set: (o, k, v) => { o[k] = v; return true; } }), dataset: {}, isConnected: true, clientWidth: 600, offsetWidth: 600, clientHeight: 300, offsetHeight: 300, on, at, kids, _canvasLog: canvasLog,
      classList: { add: (...c) => c.forEach(x => cls.add(x)), remove: (...c) => c.forEach(x => cls.delete(x)), toggle: (c, f = !cls.has(c)) => (f ? cls.add(c) : cls.delete(c), f), contains: c => cls.has(c), toString: () => [...cls].join(' ') },
      setAttribute(k, v) { at[k] = String(v); if (k === 'value') this.value = String(v); if (k.startsWith('data-')) this.dataset[k.slice(5).replace(/-(.)/g, (_, c) => c.toUpperCase())] = String(v); if (k === 'selected' && this.parentNode) this.parentNode.value = at.value; }, getAttribute: k => at[k] ?? null, hasAttribute: k => k in at, removeAttribute: k => { delete at[k]; },
      addEventListener: (t, f) => { (on[t] ??= []).push(f); }, removeEventListener: (t, f) => { on[t] = (on[t] || []).filter(x => x !== f); }, dispatchEvent(e) { (on[e.type] || []).forEach(f => f.call(this, e)); return true; }, click() { this.dispatchEvent({ type: 'click', target: this, currentTarget: this, preventDefault() {}, stopPropagation() {} }); }, focus() {},
      append(...x) { x.flat().forEach(c => { kids.push(c); if (c && c.kids) { c.parentNode = c.parentElement = this; if (c.tagName === 'OPTION' && (this.value == null || 'selected' in c.at)) this.value = c.at.value ?? c.textContent; } }); }, appendChild(c) { this.append(c); return c; }, prepend(...x) { kids.unshift(...x); }, replaceChildren(...x) { kids.length = 0; this.append(...x); }, remove() {},
      getBoundingClientRect: () => ({ x: 0, y: 0, left: 0, top: 0, right: 600, bottom: 300, width: 600, height: 300 }), querySelectorAll(s) { return find(this, s); }, querySelector(s) { return find(this, s)[0] ?? any; }, closest: () => null, matches: () => false, contains: () => false,
      get children() { return kids.filter(k => k && k.kids); }, get childNodes() { return kids; }, get firstChild() { return kids[0] ?? null; }, get textContent() { return kids.map(k => k && k.kids ? k.textContent : strip(k)).join(' '); }, set textContent(v) { kids.length = 0; kids.push(String(v)); }, get innerHTML() { return kids.join(''); }, set innerHTML(v) { kids.length = 0; kids.push(String(v)); }
    };
    if (base.tagName === 'CANVAS') {
      const ctx2d = new Proxy({}, {
        get: (o, k) => k in o ? o[k] : (...a) => { canvasLog.push(`${String(k)}(${a.map(x => typeof x === 'number' ? +x.toFixed(3) : typeof x === 'string' ? x : '').join(',')})`); return any; },
        set: (o, k, v) => { o[k] = v; canvasLog.push(`${String(k)}=${typeof v === 'string' || typeof v === 'number' ? v : ''}`); return true; }
      });
      base.getContext = () => ctx2d;
    }
    const p = new Proxy(base, { get: (o, k, r) => k in o ? Reflect.get(o, k, r) : any, has: () => true }); made.push(p); return p;
  };
  /* What a control changes: the whole simulation, and the drawing alone, without the sentences and numbers that comment on it */
  const classesOf = n => [n.at.class, typeof n.className === 'string' ? n.className : '', ...n.classList.toString().split(' ')].filter(Boolean).join(' ');
  const words = n => /(^|\s)(verdict|kpis|caption)(\s|$)/.test(classesOf(n));
  const normIds = s => String(s).replace(/cp[a-z0-9]{6}/g, 'cpID');
  const snap = (n, drawing) => {
    if (!n || typeof n !== 'object') return normIds(n);
    if (n.tagName === 'LABEL' || n.tagName === 'OUTPUT' || n.tagName === 'INPUT' || /\bseg\b/.test(classesOf(n)) || drawing && words(n)) return '';
    const attrs = Object.entries(n.at).filter(([k]) => k !== 'class').sort().map(([k, v]) => `${k}=${normIds(v)}`).join(',');
    const style = Object.keys(n.style).sort().map(k => `${k}:${n.style[k]}`).join(';');
    const canvas = n.tagName === 'CANVAS' ? `#${n._canvasLog.length}:${n._canvasLog.slice(-60).join(';')}` : '';
    return `<${n.tagName} ${classesOf(n)} ${attrs} {${style}}${canvas}>${n.kids.map(k => snap(k, drawing)).join('')}>`;
  };
  const drawn = n => !!n && typeof n === 'object' && !words(n) && (n.tagName === 'SVG' || n.tagName === 'CANVAS' || n.at.role === 'img' || /\b(bars|gantt|flow|trace-code|chart)\b/.test(classesOf(n)) || n.kids.some(drawn));
  /* each state of one control: does anything change, and does the drawing */
  /* a control whose only effect is another sound has an effect: what it plays is recorded with the state */
  const mute = [], judge = (label, states, what) => {
    const heard = new Set(states.map(s => s[3])).size > 1;
    if (new Set(states.map(s => s[0])).size <= 1) { if (!heard) mute.push(`“${label}” has no visible effect across its ${what}`); }
    else if (!heard && states.some(s => s[2]) && new Set(states.map(s => s[1])).size <= 1) warns.add(`“${label}” does not change the visual diagram (only numbers or text change): show its effect visually, or drop the control`);
  };
  let controls = 0, pictures = false;
  const state = () => { controls++; pictures ||= drawn(host); return [snap(host), snap(host, true), drawn(host), sound.join(';')]; };
  const doc = ctx.document, was = {}, put = (o, k, v) => { was[k] = [o, o[k]]; o[k] = v; };
  put(doc, 'createElement', node); put(doc, 'createElementNS', (_, t) => node(t)); put(doc, 'createTextNode', t => t); put(doc, 'body', node('body'));
  if (!('window' in ctx)) put(ctx, 'window', ctx);
  /* the sounds: what is played, as the numbers and names that reach the audio, since the last change of a control */
  const sound = [], ear = new Proxy(function () {}, { get: (_, k) => k === Symbol.toPrimitive ? () => 0 : k === Symbol.iterator ? function* () {} : k === 'length' ? 0 : ear, set: (_, k, v) => { if (typeof v === 'number' || typeof v === 'string') sound.push(`${String(k)}=${v}`); return true; }, apply: (_, __, a) => { sound.push(a.filter(x => typeof x === 'number' || typeof x === 'string').join(',')); return ear; }, construct: (_, a) => { sound.push('new ' + a.filter(x => typeof x === 'string').join(',')); return ear; } });
  for (const k of ['AudioContext', 'webkitAudioContext', 'Audio', 'speechSynthesis', 'SpeechSynthesisUtterance']) if (!(k in ctx)) put(ctx, k, ear);
  for (const k of ['Image', 'Path2D', 'navigator', 'PointerEvent', 'KeyboardEvent']) if (!(k in ctx)) put(ctx, k, any);
  for (const k of ['ResizeObserver', 'IntersectionObserver', 'MutationObserver']) {
    if (k === 'ResizeObserver') put(ctx, k, class { constructor(cb) { this.cb = cb; } observe(t) { try { this.cb([{ target: t, contentRect: { width: t.clientWidth || 600, height: t.clientHeight || 300 } }], this); } catch (e) {} } unobserve() {} disconnect() {} });
    else put(ctx, k, class { observe() {} unobserve() {} disconnect() {} });
  }
  let frames = []; put(ctx, 'requestAnimationFrame', f => frames.push(f)); put(ctx, 'cancelAnimationFrame', () => {}); put(ctx, 'performance', { now: () => 0 }); put(ctx, 'getComputedStyle', () => any); put(ctx, 'innerWidth', 1280); put(ctx, 'innerHeight', 800); put(ctx, 'devicePixelRatio', 1);
  put(ctx, 'setTimeout', () => 0); put(ctx, 'setInterval', () => 0); put(ctx, 'clearInterval', () => {}); put(ctx, 'Event', class { constructor(type) { this.type = type; } });
  const host = node('div'), run = (what, f) => { sound.length = 0; try { f(); const now = frames; frames = []; now.forEach(g => g(0)); const m = host.textContent.match(/.{0,20}\b(NaN|undefined|Infinity)\b.{0,20}/); if (m) bad.add(`shows “${m[0].trim()}” ${what}`); } catch (e) { bad.add(`breaks ${what}: ${e.name}: ${e.message}`); } };
  const send = (e, type) => e.dispatchEvent({ type, target: e, currentTarget: e, preventDefault() {}, stopPropagation() {} });
  run('when it opens', () => ctx.LAB_TO_RUN(id, host));
  /* a control that another one has replaced is no longer on the page */
  const onPage = (n, e) => n === e || !!n?.kids?.some(k => onPage(k, e));
  if (!bad.size) for (const e of [...made]) {
    if (!onPage(host, e)) continue;
    const label = e.at['aria-label'] || 'a control';
    if (e.at.type === 'range') {
      const old = e.value, states = [];
      for (const v of [...new Set([e.at.min, e.at.max, old].filter(v => v != null).map(String))]) { run(`with “${label}” at ${v}`, () => { e.value = v; send(e, 'input'); send(e, 'change'); }); states.push(state()); }
      if (states.length > 1) judge(label, states, 'range');
      run(`with “${label}” at ${old}`, () => { e.value = old; send(e, 'input'); send(e, 'change'); });
    } else if (e.tagName === 'SELECT') {
      const states = [], old = e.value;
      for (const o of e.kids.filter(k => k && k.kids)) { run(`with “${o.textContent}” chosen`, () => { e.value = o.at.value ?? o.textContent; send(e, 'change'); }); states.push(state()); }
      if (states.length > 1) judge(label, states, 'options');
      if (old != null) run(`with “${label}” at ${old}`, () => { e.value = old; send(e, 'change'); });
    } else if (/\bseg\b/.test(classesOf(e)) && real(e).length > 1 && real(e).every(k => k.tagName === 'BUTTON')) {      // a choice of a few: pressing each one has to change something
      const states = [], first = real(e).find(k => k.at['aria-pressed'] === 'true'); for (const b of real(e)) { run(`with “${b.textContent.trim()}” chosen`, () => b.click()); states.push(state()); } judge(label, states, 'choices'); if (first) run(`with “${first.textContent.trim()}” chosen`, () => first.click());
    } else if (e.tagName === 'BUTTON' && e.on.click && e.disabled !== true && !/\bseg\b/.test(classesOf(e.parentNode || {at: {}, classList: ''}))) run(`after “${(e.textContent || label).trim().slice(0, 30)}”`, () => e.click());
  }
  /* a control that changes nothing that can be seen, and plays nothing when it moves: it may still change what a button plays later, which cannot be seen here */
  const sounds = id !== null && /\b(tones|soundEl|AudioContext|Audio|speechSynthesis)\b/.test(String(ctx.LAB_TO_RUN(id)));
  mute.forEach(m => warns.add(sounds ? `${m}. If this control only changes the sound that the simulation plays, accept this warning` : m));
  /* a simulation in which there is nothing to see: its controls exchange words, numbers and colours, or make a bar longer, as a table or BARS would. Sounds are something to hear */
  if (id !== null && !bad.size && controls && !pictures && !/\b(tones|soundEl|AudioContext|Audio)\(/.test(String(ctx.LAB_TO_RUN(id)))) warns.add('shows no thing: its controls only exchange words, numbers and colours, or change the length of a bar. If a table or BARS says the same, use that. Otherwise draw what the idea is about, and let the control move it (motion.md, section 5)');
  /* tell(where, words): what the simulation says in each state, for somebody who reads it: a message chosen by position is often wrong in one of them */
  if (tell && !bad.size) {
    const bare = s => s.replace(/<[^>]+>/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim(), spoken = n => typeof n === 'string' ? bare(n.slice(Math.max(0, n.search(/<[^>]*class="[^"]*\b(verdict|kpis|caption)\b/)), n.search(/\b(verdict|kpis|caption)\b/) < 0 ? 0 : undefined)) : !n || !n.kids ? '' : n.tagName !== 'LABEL' && (words(n) || n.at.role === 'status') ? texts(n) : n.kids.map(spoken).filter(Boolean).join(' · '), texts = n => bare(typeof n === 'string' ? n : (n?.kids || []).map(texts).join(' '));
    const shown = () => [...made].filter(e => onPage(host, e)), ranges = () => shown().filter(e => e.at.type === 'range'), segs = shown().filter(e => /\bseg\b/.test(classesOf(e)) && real(e).every(k => k.tagName === 'BUTTON'));
    const sweep = where => { const r = ranges(); if (!r.length) tell(where || 'as it opens', spoken(host)); for (const e of r) { const old = e.value, lo = +(e.at.min ?? 0), hi = +(e.at.max ?? 100), step = +e.at.step || 1, n = Math.min(10, Math.floor((hi - lo) / step + 1e-9)), at = [...new Set(Array.from({ length: n + 1 }, (_, i) => +(lo + Math.round(i * (hi - lo) / n / step) * step).toFixed(8)))]; for (const v of [...at, old]) { run('', () => { e.value = String(v); send(e, 'input'); send(e, 'change'); }); if (v !== old) tell(`${where}${where && ', '}${e.at['aria-label'] || 'control'} ${e.at['aria-valuetext'] || v}`, spoken(host)); } } };
    sweep(''); for (const g of segs) { const first = real(g).find(k => k.at['aria-pressed'] === 'true'); for (const b of real(g)) if (b !== first) { run('', () => b.click()); sweep(texts(b)); } if (first) run('', () => first.click()); }
    for (const e of shown().filter(e => e.tagName === 'SELECT')) { const old = e.value; for (const o of real(e)) { const v = o.at.value ?? o.textContent; if (v !== old) { run('', () => { e.value = v; send(e, 'change'); }); sweep(texts(o)); } } if (old != null) run('', () => { e.value = old; send(e, 'change'); }); }
  }
  /* letters on a phone: the drawing shrinks to about 310 pixels, and its letters with it */
  const tiny = new Set(), letters = (n, w) => { if (!n || !n.kids) return; const box = n.tagName === 'SVG' && +String(n.at.viewBox || '').trim().split(/[\s,]+/)[2]; if (box) w = box; if (w && n.tagName === 'TEXT') { const said = v => typeof v === 'string' || typeof v === 'number' ? String(v) : '', f = pixels(said(n.at['font-size']) || said(n.style.fontSize) || (`${said(n.at.style)};${said(n.style.cssText)}`.match(/font-size:\s*([\d.]+\w*)/) || [])[1]); if (f) tiny.add(f * Math.min(1, 310 / w)); } n.kids.forEach(k => typeof k === 'string' ? smallLetters(k, w).forEach(x => tiny.add(x)) : letters(k, w)); };
  letters(host, 0); const least = Math.min(Infinity, ...tiny); if (least < 10) warns.add(`letters of about ${least.toFixed(1)} pixels on a phone: make the drawing narrower (viewBox about 360 wide, parts under each other) or the letters larger. 11 pixels or more: font-size = viewBox width / 28`);
  for (const [k, [o, v]] of Object.entries(was)) if (v === undefined) delete o[k]; else o[k] = v;
  /* the words that stand in the drawing */
  const inside = n => !n ? [] : typeof n === 'string' ? [...n.matchAll(/<text\b[^>]*>([^]*?)<\/text>/g)].map(m => strip(m[1]).trim()) : !n.kids ? [] : n.tagName === 'TEXT' ? [String(n.textContent).trim()] : n.kids.flatMap(inside);
  /* the names that its controls show: a question that comes back alone cannot lean on them. [what it is, the name] */
  const said = n => (n?.kids || []).filter(k => !k?.kids || k.tagName === 'SPAN').map(k => k?.kids ? said(k) : strip(k)).join(' '), clean = s => String(s ?? '').replace(/\s+/g, ' ').trim();
  const named = [...new Set(made.flatMap(e => { const box = e.parentNode?.tagName === 'LABEL' ? clean(said(e.parentNode)) : '';
    if (e.at.type === 'range') return [['slider', e.at['aria-label'] || box]];
    if (e.tagName === 'SELECT') return [['select', e.at['aria-label'] || box], ...real(e).map(o => ['choice', o.textContent])];
    if (/\bseg\b/.test(classesOf(e))) return [['select', e.at['aria-label']], ...real(e).map(b => ['choice', b.textContent])];
    if (e.tagName === 'BUTTON' && !/\bseg\b/.test(classesOf(e.parentNode || { at: {}, classList: '' }))) return [['button', e.textContent]];
    if (['INPUT', 'TEXTAREA'].includes(e.tagName) && e.at.type !== 'range') return [['field', e.at['aria-label'] || box]];
    return []; }).map(([k, t]) => JSON.stringify([k, clean(t)])))].map(x => JSON.parse(x)).filter(([, t]) => t.length > 2 && /\p{L}/u.test(t));
  return { errors: [...bad].slice(0, 5), warnings: [...warns].slice(0, 5), ...(id === null ? { words: inside(host).filter(x => /\p{L}/u.test(x)) } : { labels: named }) };
}

/* The text of a PDF, with what this computer has: pdftotext, on a Mac its own PDF reader, or a Python library. '' if there is nothing */
const PDF_MAC = 'function run(a) { ObjC.import("PDFKit"); const d = $.PDFDocument.alloc.initWithURL($.NSURL.fileURLWithPath(a[0])); return d.isNil() ? "" : ObjC.unwrap(d.string) || ""; }';
const PDF_PY = 'import sys\ntry:\n from pypdf import PdfReader\nexcept ImportError:\n from PyPDF2 import PdfReader\nprint("\\n".join((p.extract_text() or "") for p in PdfReader(sys.argv[1]).pages))';
export async function pdfText(bytes) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'source-')), f = path.join(dir, 'source.pdf'); fs.writeFileSync(f, bytes);
  const run = (cmd, args) => new Promise(r => execFile(cmd, args, { cwd: dir, timeout: 25000, maxBuffer: 5e7 }, (e, out) => r(e ? '' : String(out)))); let t = '';
  for (const [cmd, args] of [['pdftotext', ['-q', f, '-']], ...(process.platform === 'darwin' ? [['osascript', ['-l', 'JavaScript', '-e', PDF_MAC, f]]] : []), ['python3', ['-I', '-c', PDF_PY, f]]]) if ((t = await run(cmd, args)).trim().length > 200) break;
  try { fs.unlinkSync(f); fs.rmdirSync(dir); } catch (e) {} return t;
}
/* The sources that the user gave: PDF and text files beside the site, or in a folder “sources” there. Letters and digits only, as the comparison needs them */
export async function localTexts(root) {
  const up = path.dirname(root), list = [up, path.join(up, 'sources')].flatMap(d => { try { return fs.readdirSync(d).map(f => path.join(d, f)); } catch (e) { return []; } }).filter(f => /\.(pdf|txt|md|html?|tex)$/i.test(f) && !/(^|[/\\])(course-plan|readme|accepted-warnings)[^/\\]*$/i.test(f)).filter(f => { try { const s = fs.statSync(f); return s.isFile() && s.size < 2e8; } catch (e) { return false; } }).slice(0, 40), out = [];
  for (const f of list) { const t = await fileText(f); if (t.trim().length > 200) out.push({ name: path.basename(f), bare: flat(t.normalize('NFKC')).replace(/[^\p{L}\p{N}]+/gu, '') }); }
  return out;
}
/* The text of a file: a PDF, a saved page or a text */
export const fileText = async f => /\.pdf$/i.test(f) ? pdfText(fs.readFileSync(f)) : /\.x?html?$/i.test(f) ? htmlText(fs.readFileSync(f, 'utf8')) : fs.readFileSync(f, 'utf8');
/* What stopped a request, in the words of its deepest cause: “getaddrinfo ENOTFOUND en.wikipedia.org”, “Proxy response (403) !== 200 when HTTP Tunneling” */
export const failure = e => { let c = e; while (c?.cause) c = c.cause; const m = String(c?.message || e?.message || e); return c?.code && !m.includes(c.code) && !/^UND_ERR/.test(c.code) ? `${c.code}: ${m}` : m; };
/* Node 22.21+ and 24+ go through the proxy in HTTPS_PROXY only when NODE_USE_ENV_PROXY=1 is set at start. Without it a computer that reaches the web
   only through a proxy reaches nothing: this runs the script again with it. Returns false where this Node cannot use the proxy */
export function viaProxy() {
  if (!['HTTPS_PROXY', 'https_proxy', 'HTTP_PROXY', 'http_proxy'].some(k => process.env[k]) || process.env.NODE_USE_ENV_PROXY || process.execArgv.includes('--use-env-proxy')) return true;
  const [a, b] = process.versions.node.split('.').map(Number); if (!(a >= 24 || a === 22 && b >= 21)) return false;
  const r = spawnSync(process.execPath, [...process.execArgv, '--disable-warning=UNDICI-EHPA', ...process.argv.slice(1)], { stdio: 'inherit', env: { ...process.env, NODE_USE_ENV_PROXY: '1' } });
  process.exit(r.status ?? 1);
}
/* what to do when a page cannot be had from here: the page itself, kept in a file, is still the source. What a tool says about it is not */
export const byHand = 'Open it with a tool that can (your own web tool, a browser, a download), keep the page itself, the PDF or its whole text in a file, and run: node <skill>/scripts/source.mjs --file that-file "words". A summary that a tool wrote is not the source: the quoted words have to be its own.';
/* The text behind an address, a page or a PDF: { ok, status, gone, text } */
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '-', mdash: '-', minus: '-', rsquo: "'", lsquo: "'", ldquo: '"', rdquo: '"', hellip: '…' };
export const htmlText = h => h.replace(/<(script|style|noscript)\b[^]*?<\/\1>/gi, ' ').replace(/<\/?(?:a|b|i|em|strong|span|sup|sub|abbr|mark|u|small|font|cite|q)\b[^>]*>/gi, '').replace(/<[^>]+>/g, ' ').replace(/&#(x?)([\da-f]+);/gi, (_, x, n) => { try { return String.fromCodePoint(parseInt(n, x ? 16 : 10)); } catch (e) { return ' '; } }).replace(/&([a-z]+);/gi, (m, n) => ENT[n.toLowerCase()] ?? ' ');
const nap = ms => new Promise(r => setTimeout(r, ms)), turn = new Map();
/* one request at a time for each server, a short pause between them, and a second try when it says “too many” */
const polite = (url, more = {}) => { const h = new URL(url).host, mine = (turn.get(h) || Promise.resolve()).then(async () => { for (let k = 0; ; k++) { const r = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(25000), headers: { 'user-agent': 'Mozilla/5.0 (link check)', ...more } }); await nap(350); if (r.status !== 429 || k > 1) return r; await nap(1500 * (k + 1)); } }); turn.set(h, mine.catch(() => {})); return mine; };
export async function source(url) {
  const pm = /^https?:\/\/pubmed\.ncbi\.nlm\.nih\.gov\/(\d+)/.exec(url), doi = /^https?:\/\/(?:dx\.)?doi\.org\/(10\..+)$/.exec(url); let out;
  try {
    /* PubMed gives its abstracts to programs at another address */
    const r = await polite(pm ? `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi?db=pubmed&id=${pm[1]}&rettype=abstract&retmode=text` : url), type = r.headers.get('content-type') || ''; if (!r.ok) out = { ok: false, status: r.status, gone: r.status === 404 || r.status === 410, text: '' };
    else { let text = ''; if (/pdf/.test(type) || /\.pdf($|\?)/i.test(url) && !/html/.test(type)) { const b = Buffer.from(await r.arrayBuffer()); if (b.length < 4e7) text = await pdfText(b); } else if (/html|text|xml/.test(type)) text = htmlText(await r.text()); out = { ok: true, status: r.status, text: text.replace(/\s+/g, ' ') }; }
  } catch (e) { out = { ok: false, status: e.cause?.code || e.name, net: true, why: failure(e), text: '' }; }
  /* a publisher that turns programs away: the abstract of the same work, from the open catalogue OpenAlex */
  if (doi && !out.gone && out.text.length < 1500) try { const w = await (await polite('https://api.openalex.org/works/doi:' + doi[1])).json(), words = []; Object.entries(w.abstract_inverted_index || {}).forEach(([x, at]) => at.forEach(k => { words[k] = x; })); if (words.length > 40) out = { ok: true, status: out.status, abstract: true, text: `${w.title}. ${(w.authorships || []).map(a => a.author?.display_name).filter(Boolean).join(', ')} (${w.publication_year ?? ''}). ${words.join(' ')}` }; } catch (e) {}
  return out;
}
/* for comparing: one kind of dash and quotation mark, no capitals */
export const flat = t => t.normalize('NFKC').replace(/[‐‑‒–—−]/g, '-').replace(/[‘’]/g, "'").replace(/[“”«»]/g, '"').replace(/\s+/g, ' ').toLowerCase();
/* Sentences that promise something for every case: one exception makes them false */
export const RULE = /\b(always|never|whenever|as soon as|as long as|no matter|only (if|when)|if and only if|in (every|any|all) cases?|guarantees?|cannot|impossible|is enough|(wins?|draws?|loses?|works?|holds?|fails?) (if|when|from (any|every)))\b/i;
/* …but not one that quotes what people wrongly believe (“accept only if n is greater”, a common mistake, a myth), nor a sentence that leads into a list
   (“It is chosen as soon as:”) without saying “always”, “every” or “never” itself */
const MYTH = /\b(?:(?:people|students|many|some|beginners|you might|one might|it is tempting to) (?:often |usually |still |may |might |would )?(?:think|believe|say|write|assume|expect|claim)|(?:a |the )?(?:common|frequent|typical|classic) (?:mistake|slip|error|misconception|misreading|trap)|misconceptions?|myths?)\b/i;
const EVERY = /\b(always|never|every|any|all|no matter|whenever|none|nothing|nobody|no one|in (every|any|all) cases?)\b/i;
export const promises = s => { const t = String(s).trim(); if (!RULE.test(t.replace(/“[^”]*”|"[^"]*"/g, ' ')) || /\?$/.test(t) || MYTH.test(t)) return false; return !(/:$/.test(t) && !EVERY.test(t)); };
/* The size that the letters of a drawing in a string have on a phone, for each size it uses */
const pixels = v => { const m = String(v ?? '').match(/^\s*([\d.]+)\s*(px|pt|r?em)?/); return m ? m[1] * ({ em: 16, rem: 16, pt: 4 / 3 }[m[2]] || 1) : 0; };
export function smallLetters(svg, w = 0) {
  const box = +(String(svg).match(/viewBox="[-\d.]+[\s,]+[-\d.]+[\s,]+([\d.]+)/) || [])[1] || w; if (!box) return [];
  return [...String(svg).matchAll(/<(?:text|tspan|g)\b[^>]*?font-size\s*[=:]\s*["']?\s*([\d.]+(?:[a-z]+|%)?)/g)].filter(m => !/%/.test(m[1])).map(m => pixels(m[1]) * Math.min(1, 310 / box));
}
/* Runs an exercise in which the learner writes code, as the page does it, with a limit of 3 seconds */
export function runCode(RUNNER, code, tests, setup) {
  try { return vm.runInNewContext(`(${RUNNER})(input)`, { input: { code, tests, setup } }, { timeout: 3000 }); } catch (e) { return { error: String(e.message || e) }; }
}
export const lines = code => String(code || '').replace(/^\n+|\s+$/g, '').split('\n');
export const KINDS = ['opts', 'num', 'text', 'lines', 'order', 'fill', 'sort', 'spots', 'make', 'write'];
export const kindsOf = q => KINDS.filter(k => q[k] != null);
/* as in js/components.js: a whole number without a unit or a computation is a year, a count, an article: exact */
/* as in js/components.js */
const slack = (x, share = .02) => { const a = Math.abs(x); return Math.max(a * share, a && a < .1 ? .5 * 10 ** (Math.floor(Math.log10(a)) - 1) : .01); };
export const tolerance = q => q.tol ?? (Number.isInteger(q.num) && !q.unit && !q.calc && !q.vary ? 0 : slack(q.num));

/* js/content/ui.js of a site against that of the starter: [[serious, what is wrong], …]. The key stands on the left and never changes, the text on the right.
   A placeholder that is lost takes a number or a name off the page. An English site may lack keys: the engine then shows the key, which is the English text */
export function uiProblems(root) {
  const read = r => { const f = path.join(r, 'js/content/ui.js'); if (!fs.existsSync(f)) return null; const c = vm.createContext({}); vm.runInContext(fs.readFileSync(f, 'utf8') + '\n;globalThis.out = { lang: typeof UI_LANG === "string" ? UI_LANG : "", texts: typeof UI_STRINGS === "object" && UI_STRINGS || {} };', c); return c.out; };
  const list = (a, n = 6) => a.slice(0, n).map(x => `“${x.length > 60 ? x.slice(0, 58) + '…' : x}”`).join(', ') + (a.length > n ? ` and ${a.length - n} more` : ''), holes = s => [...new Set(String(s).match(/\{\d+\}/g) || [])].sort().join(' ');
  let ui; try { ui = read(root); } catch (e) { return [[true, `cannot be read, so the whole interface stays in English: ${e.message}`]]; } if (!ui) return [];
  const ours = read(fileURLToPath(new URL('../assets/starter/', import.meta.url))).texts, own = ui.texts, keys = Object.keys(own), out = [], other = !!ui.lang && !/^en\b/i.test(ui.lang), translated = other || keys.some(k => own[k] !== k);
  for (const k of keys) if (own[k] && holes(own[k]) !== holes(k)) out.push([true, `“${k.slice(0, 60)}” has ${holes(k) || 'no placeholder'}, its translation has ${holes(own[k]) || 'none'}: the page would lose a number or a name, or show the bare sign`]);
  if (!translated) return out;
  const gone = Object.keys(ours).filter(k => !own[k]), odd = keys.filter(k => !Object.hasOwn(ours, k)), same = other ? Object.keys(ours).filter(k => own[k] === k && (k.match(/\p{L}{2,}/gu) || []).length > 2) : [];
  if (gone.length) out.push([false, `${gone.length} texts are missing or empty and appear in English: ${list(gone)}. Copy their lines from js/content/ui.js of the starter and translate the right side`]);
  if (odd.length) out.push([false, `${odd.length} keys are not known to the engine: ${list(odd)}. Only the right side is translated; a key of an older version can go`]);
  if (same.length) out.push([false, `${same.length} texts are still in English: ${list(same)}`]);
  if (!other) out.push([false, 'the texts are translated, but UI_LANG still says English: dates and numbers follow it']);
  const html = path.join(root, 'index.html'), lang = fs.existsSync(html) && (fs.readFileSync(html, 'utf8').match(/<html[^>]*\blang="?([\w-]+)/i) || [])[1]; if (other && lang && lang.split('-')[0].toLowerCase() !== ui.lang.split('-')[0].toLowerCase()) out.push([false, `UI_LANG is “${ui.lang}”, but index.html says lang="${lang}"`]);
  return out;
}
