/* Loads the content of a site built on assets/starter without a browser. Used by check_content.mjs and blind_test.mjs. */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

/* The parts of the engine that need a real page. The exact names: a lesson may be called 02-memory.js */
const ENGINE = /^js\/(look|memory|remind|ai-prompt|ai|settings|app)\.js$/;
/* The files that are the same in every site. outdated() names those that differ from the starter of this skill */
export const ENGINE_FILES = ['css/style.css', ...['look', 'core', 'components', 'memory', 'remind', 'ai-prompt', 'ai', 'settings', 'app'].map(f => `js/${f}.js`), 'local/ai.mjs', 'local/code.mjs', 'Open.command', 'Open.bat', 'sw.js'];
export const outdated = root => ENGINE_FILES.filter(f => { const ours = fileURLToPath(new URL('../assets/starter/' + f, import.meta.url)), it = path.join(root, f); return !fs.existsSync(it) || !fs.readFileSync(it).equals(fs.readFileSync(ours)); });
export const NAMES = 'SITE, LESSONS, LABS, GLOSSARY, ROSETTA, EXPLAIN, CASES, IDEAS, TEX, INERT, plain, RANDOM, RUNNER, madeText, pointsOf, moment';

/* The scripts read only sites made with the starter: say so, instead of failing somewhere inside */
export function starterOnly(root) {
  const gone = ['index.html', 'js/core.js', 'js/content/site.js', 'css/theme.css'].filter(f => !fs.existsSync(path.join(root, f))); if (!gone.length) return;
  console.error(`${root} is not a site made with the starter: ${gone.join(', ')} missing. Give the folder of the site as the first argument. Check another kind of site by hand, with the passes in section 7 of SKILL.md.`); process.exit(1);
}

export function load(root, err = () => {}) {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const files = [...html.matchAll(/<script src="([^"]+)"/g)].map(m => m[1]).filter(f => !/^https?:/.test(f) && !ENGINE.test(f));
  const noop = () => {}, store = { getItem: () => null, setItem: noop, removeItem: noop };
  const ctx = vm.createContext({ console: { ...console, error: noop }, localStorage: store, addEventListener: noop, matchMedia: () => ({ matches: false, addEventListener: noop }), location: { hash: '' }, setTimeout, clearTimeout,
    document: { documentElement: { dataset: {} }, addEventListener: noop, querySelector: () => null, querySelectorAll: () => [] } });
  for (const f of files) {
    const p = path.join(root, f);
    if (!fs.existsSync(p)) { err('index.html', `loads ${f}, which does not exist`); continue; }
    try { vm.runInContext(fs.readFileSync(p, 'utf8'), ctx, { filename: f }); } catch (e) { const [at, line] = String(e.stack).split('\n'), code = e.name === 'SyntaxError' ? ` at line ${(at.match(/:(\d+)$/) || [])[1]}: ${String(line).trim().slice(0, 80)}` : ''; err(f, `${e.name}: ${e.message}${code}`); }
  }
  /* all scripts share one space for names: a const in labs.js with a name of the engine leaves the page empty */
  const all = [...html.matchAll(/<script src="([^"]+)"/g)].map(m => path.join(root, m[1])).filter(p => fs.existsSync(p)).map(p => fs.readFileSync(p, 'utf8'));
  try { new vm.Script(all.join('\n;')); } catch (e) { if (/already been declared/.test(e.message)) err('js/labs.js or js/content', `${e.message} by another file, and the page stays empty: choose another name`); }
  vm.runInContext('globalThis.LAB_TO_RUN = (id, host) => LABS[id].mount(host, {})', ctx);
  return { html, files, ctx, D: vm.runInContext(`({ ${NAMES} })`, ctx) };
}

/* Runs a simulation without a browser: opens it, moves every control to its ends, presses every button. Returns what went wrong.
   The page is imitated. What it does not know answers with something harmless, so that only errors of the simulation remain. */
export function runLab({ ctx }, id) {
  const any = new Proxy(function () {}, { get: (_, k) => k === Symbol.toPrimitive ? () => 0 : k === Symbol.iterator ? function* () {} : k === 'length' ? 0 : any, set: () => true, apply: () => any, construct: () => any });
  const made = [], bad = new Set(), warns = new Set(), strip = s => String(s).replace(/<[^>]*>/g, ' ');
  const node = tag => {
    const at = {}, on = {}, kids = [], cls = new Set(), canvasLog = [];
    const base = {
      tagName: String(tag).toUpperCase(), style: new Proxy({}, { get: (o, k) => o[k] ?? (() => {}), set: (o, k, v) => { o[k] = v; return true; } }), dataset: {}, isConnected: true, clientWidth: 600, offsetWidth: 600, clientHeight: 300, offsetHeight: 300, on, at, kids, _canvasLog: canvasLog,
      classList: { add: (...c) => c.forEach(x => cls.add(x)), remove: (...c) => c.forEach(x => cls.delete(x)), toggle: (c, f = !cls.has(c)) => (f ? cls.add(c) : cls.delete(c), f), contains: c => cls.has(c), toString: () => [...cls].join(' ') },
      setAttribute(k, v) { at[k] = String(v); if (k === 'value') this.value = String(v); if (k.startsWith('data-')) this.dataset[k.slice(5).replace(/-(.)/g, (_, c) => c.toUpperCase())] = String(v); if (k === 'selected' && this.parentNode) this.parentNode.value = at.value; }, getAttribute: k => at[k] ?? null, hasAttribute: k => k in at, removeAttribute: k => { delete at[k]; },
      addEventListener: (t, f) => { (on[t] ??= []).push(f); }, removeEventListener: (t, f) => { on[t] = (on[t] || []).filter(x => x !== f); }, dispatchEvent(e) { (on[e.type] || []).forEach(f => f.call(this, e)); return true; }, click() { this.dispatchEvent({ type: 'click', target: this, currentTarget: this, preventDefault() {}, stopPropagation() {} }); }, focus() {},
      append(...x) { x.flat().forEach(c => { kids.push(c); if (c && c.kids) { c.parentNode = c.parentElement = this; if (c.tagName === 'OPTION' && (this.value == null || 'selected' in c.at)) this.value = c.at.value ?? c.textContent; } }); }, appendChild(c) { this.append(c); return c; }, prepend(...x) { kids.unshift(...x); }, replaceChildren(...x) { kids.length = 0; this.append(...x); }, remove() {},
      getBoundingClientRect: () => ({ x: 0, y: 0, left: 0, top: 0, right: 600, bottom: 300, width: 600, height: 300 }), querySelectorAll: () => [], closest: () => null, matches: () => false, contains: () => false,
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
  const IGNORE_TEXT = new Set(['LABEL', 'INPUT', 'OUTPUT', 'SELECT', 'OPTION', 'BUTTON']);
  const textSnap = n => {
    if (!n) return '';
    if (typeof n !== 'object') return strip(n);
    if (IGNORE_TEXT.has(n.tagName)) return '';
    return n.kids.map(textSnap).join('|');
  };
  const isVisualRoot = n => {
    if (!n || typeof n !== 'object') return false;
    const cls = String(n.classList || n.at?.class || '');
    return n.tagName === 'SVG' || n.tagName === 'CANVAS' || n.at?.role === 'img' || /\b(bars|gantt|flow|canvas|trace-code)\b/.test(cls);
  };
  const styleSnap = n => {
    const out = [];
    for (const k of Object.keys(n.style || {})) out.push(`${k}:${n.style[k]}`);
    return out.sort().join(';');
  };
  const normIds = s => String(s).replace(/cp[a-z0-9]{6}/g, 'cpID');
  const serVisual = n => {
    if (!n) return '';
    if (typeof n !== 'object') return normIds(n);
    const attrs = Object.entries(n.at || {}).sort().map(([k, v]) => `${k}=${normIds(v)}`).join(',');
    const cv = n.tagName === 'CANVAS' ? `#cv${n._canvasLog.length}:${n._canvasLog.slice(-12).join(';')}` : '';
    return `<${n.tagName} ${attrs} {${styleSnap(n)}}${cv}>${n.kids.map(serVisual).join('')}</${n.tagName}>`;
  };
  const hasVisual = n => {
    if (!n || typeof n !== 'object') return false;
    if (isVisualRoot(n)) return true;
    return n.kids.some(hasVisual);
  };
  const visualSnap = n => {
    if (!n || typeof n !== 'object') return '';
    if (isVisualRoot(n)) return serVisual(n);
    return n.kids.map(visualSnap).filter(Boolean).join('\n');
  };
  const doc = ctx.document, was = {}, put = (o, k, v) => { was[k] = [o, o[k]]; o[k] = v; };
  put(doc, 'createElement', node); put(doc, 'createElementNS', (_, t) => node(t)); put(doc, 'createTextNode', t => t); put(doc, 'body', node('body'));
  if (!('window' in ctx)) put(ctx, 'window', ctx);
  for (const k of ['AudioContext', 'webkitAudioContext', 'Audio', 'speechSynthesis', 'SpeechSynthesisUtterance', 'Image', 'Path2D', 'navigator', 'PointerEvent', 'KeyboardEvent']) if (!(k in ctx)) put(ctx, k, any);
  for (const k of ['ResizeObserver', 'IntersectionObserver', 'MutationObserver']) {
    if (k === 'ResizeObserver') put(ctx, k, class { constructor(cb) { this.cb = cb; } observe(t) { try { this.cb([{ target: t, contentRect: { width: t.clientWidth || 600, height: t.clientHeight || 300 } }], this); } catch (e) {} } unobserve() {} disconnect() {} });
    else put(ctx, k, class { observe() {} unobserve() {} disconnect() {} });
  }
  let frames = []; put(ctx, 'requestAnimationFrame', f => frames.push(f)); put(ctx, 'cancelAnimationFrame', () => {}); put(ctx, 'performance', { now: () => 0 }); put(ctx, 'getComputedStyle', () => any); put(ctx, 'innerWidth', 1280); put(ctx, 'innerHeight', 800); put(ctx, 'devicePixelRatio', 1);
  put(ctx, 'setTimeout', () => 0); put(ctx, 'setInterval', () => 0); put(ctx, 'clearInterval', () => {}); put(ctx, 'Event', class { constructor(type) { this.type = type; } });
  const host = node('div'), run = (what, f) => { try { f(); const now = frames; frames = []; now.forEach(g => g(0)); const m = host.textContent.match(/.{0,20}\b(NaN|undefined|Infinity)\b.{0,20}/); if (m) bad.add(`shows “${m[0].trim()}” ${what}`); } catch (e) { bad.add(`breaks ${what}: ${e.name}: ${e.message}`); } };
  const send = (e, type) => e.dispatchEvent({ type, target: e, currentTarget: e, preventDefault() {}, stopPropagation() {} });
  run('when it opens', () => ctx.LAB_TO_RUN(id, host));
  if (!bad.size) for (const e of [...made]) {
    const label = e.at['aria-label'] || 'a control';
    if (e.at.type === 'range') {
      const old = e.value, texts = new Set(), visuals = new Set(), vals = [e.at.min, e.at.max, old].filter((v, i, a) => v != null && a.indexOf(v) === i);
      let vis = false;
      for (const v of vals) {
        run(`with “${label}” at ${v}`, () => { e.value = v; send(e, 'input'); send(e, 'change'); });
        texts.add(textSnap(host)); visuals.add(visualSnap(host)); if (hasVisual(host)) vis = true;
      }
      if (vals.length > 1 && e.at.min !== e.at.max) {
        if (texts.size <= 1 && visuals.size <= 1) warns.add(`“${label}” has no visible effect across its range`);
        else if (vis && visuals.size <= 1) warns.add(`“${label}” does not change the visual diagram (only numbers or text change): show its effect visually, or drop the control`);
      }
    } else if (e.tagName === 'SELECT') {
      const opts = e.kids.filter(k => k && k.kids), texts = new Set(), visuals = new Set(); let vis = false;
      for (const o of opts) {
        run(`with “${o.textContent}” chosen`, () => { e.value = o.at.value ?? o.textContent; send(e, 'change'); });
        texts.add(textSnap(host)); visuals.add(visualSnap(host)); if (hasVisual(host)) vis = true;
      }
      if (opts.length > 1) {
        if (texts.size <= 1 && visuals.size <= 1) warns.add(`“${label}” has no visible effect across its options`);
        else if (vis && visuals.size <= 1) warns.add(`“${label}” does not change the visual diagram (only numbers or text change): show its effect visually, or drop the control`);
      }
    } else if (e.tagName === 'BUTTON' && e.on.click && e.disabled !== true) run(`after “${(e.textContent || label).trim().slice(0, 30)}”`, () => e.click());
  }
  for (const [k, [o, v]] of Object.entries(was)) if (v === undefined) delete o[k]; else o[k] = v;
  return { errors: [...bad].slice(0, 5), warnings: [...warns].slice(0, 5) };
}

/* Runs an exercise in which the learner writes code, as the page does it, with a limit of 3 seconds */
export function runCode(RUNNER, code, tests) {
  try { return vm.runInNewContext(`(${RUNNER})(input)`, { input: { code, tests } }, { timeout: 3000 }); } catch (e) { return { error: String(e.message || e) }; }
}
export const lines = code => String(code || '').replace(/^\n+|\s+$/g, '').split('\n');
export const KINDS = ['opts', 'num', 'text', 'lines', 'order', 'fill', 'sort', 'spots', 'make', 'write'];
export const kindsOf = q => KINDS.filter(k => q[k] != null);
/* as in js/components.js: a whole number without a unit or a computation is a year, a count, an article: exact */
export const tolerance = q => q.tol ?? (Number.isInteger(q.num) && !q.unit && !q.calc && !q.vary ? 0 : Math.max(.01, Math.abs(q.num) * .02));
