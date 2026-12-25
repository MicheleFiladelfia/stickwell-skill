/* Loads the content of a site built on assets/starter without a browser. Used by check_content.mjs and blind_test.mjs. */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

/* The parts of the engine that need a real page. The exact names: a lesson may be called 02-memory.js */
const ENGINE = /^js\/(look|memory|remind|ai-prompt|ai|settings|app)\.js$/;
/* The files that are the same in every site. outdated() names those that differ from the starter of this skill */
export const ENGINE_FILES = ['css/style.css', ...['look', 'core', 'components', 'memory', 'remind', 'ai-prompt', 'ai', 'settings', 'app'].map(f => `js/${f}.js`), 'local/ai.mjs', 'Open.command', 'Open.bat', 'sw.js'];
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
  const made = [], bad = new Set(), strip = s => String(s).replace(/<[^>]*>/g, ' ');
  const node = tag => {
    const at = {}, on = {}, kids = [], cls = new Set(), base = {
      tagName: String(tag).toUpperCase(), style: new Proxy({}, { get: (o, k) => o[k] ?? (() => {}), set: (o, k, v) => { o[k] = v; return true; } }), dataset: {}, isConnected: true, clientWidth: 600, offsetWidth: 600, clientHeight: 300, offsetHeight: 300, on, at, kids,
      classList: { add: (...c) => c.forEach(x => cls.add(x)), remove: (...c) => c.forEach(x => cls.delete(x)), toggle: (c, f = !cls.has(c)) => (f ? cls.add(c) : cls.delete(c), f), contains: c => cls.has(c) },
      setAttribute(k, v) { at[k] = String(v); if (k === 'value') this.value = String(v); if (k.startsWith('data-')) this.dataset[k.slice(5).replace(/-(.)/g, (_, c) => c.toUpperCase())] = String(v); if (k === 'selected' && this.parentNode) this.parentNode.value = at.value; }, getAttribute: k => at[k] ?? null, hasAttribute: k => k in at, removeAttribute: k => { delete at[k]; },
      addEventListener: (t, f) => { (on[t] ??= []).push(f); }, removeEventListener: (t, f) => { on[t] = (on[t] || []).filter(x => x !== f); }, dispatchEvent(e) { (on[e.type] || []).forEach(f => f.call(this, e)); return true; }, click() { this.dispatchEvent({ type: 'click', target: this, currentTarget: this, preventDefault() {}, stopPropagation() {} }); }, focus() {},
      append(...x) { x.flat().forEach(c => { kids.push(c); if (c && c.kids) { c.parentNode = c.parentElement = this; if (c.tagName === 'OPTION' && (this.value == null || 'selected' in c.at)) this.value = c.at.value ?? c.textContent; } }); }, appendChild(c) { this.append(c); return c; }, prepend(...x) { kids.unshift(...x); }, replaceChildren(...x) { kids.length = 0; this.append(...x); }, remove() {},
      getBoundingClientRect: () => ({ x: 0, y: 0, left: 0, top: 0, right: 600, bottom: 300, width: 600, height: 300 }), querySelectorAll: () => [], closest: () => null, matches: () => false, contains: () => false,
      get children() { return kids.filter(k => k && k.kids); }, get childNodes() { return kids; }, get firstChild() { return kids[0] ?? null; }, get textContent() { return kids.map(k => k && k.kids ? k.textContent : strip(k)).join(' '); }, set textContent(v) { kids.length = 0; kids.push(String(v)); }, get innerHTML() { return kids.join(''); }, set innerHTML(v) { kids.length = 0; kids.push(String(v)); }
    };
    const p = new Proxy(base, { get: (o, k, r) => k in o ? Reflect.get(o, k, r) : any, has: () => true }); made.push(p); return p;
  };
  const doc = ctx.document, was = {}, put = (o, k, v) => { was[k] = [o, o[k]]; o[k] = v; };
  put(doc, 'createElement', node); put(doc, 'createElementNS', (_, t) => node(t)); put(doc, 'createTextNode', t => t); put(doc, 'body', node('body'));
  if (!('window' in ctx)) put(ctx, 'window', ctx);
  for (const k of ['AudioContext', 'webkitAudioContext', 'Audio', 'speechSynthesis', 'SpeechSynthesisUtterance', 'Image', 'Path2D', 'navigator', 'PointerEvent', 'KeyboardEvent']) if (!(k in ctx)) put(ctx, k, any);
  for (const k of ['ResizeObserver', 'IntersectionObserver', 'MutationObserver']) put(ctx, k, class { observe() {} unobserve() {} disconnect() {} });
  let frames = []; put(ctx, 'requestAnimationFrame', f => frames.push(f)); put(ctx, 'cancelAnimationFrame', () => {}); put(ctx, 'performance', { now: () => 0 }); put(ctx, 'getComputedStyle', () => any); put(ctx, 'innerWidth', 1280); put(ctx, 'innerHeight', 800); put(ctx, 'devicePixelRatio', 1);
  put(ctx, 'setTimeout', () => 0); put(ctx, 'setInterval', () => 0); put(ctx, 'clearInterval', () => {}); put(ctx, 'Event', class { constructor(type) { this.type = type; } });
  const host = node('div'), run = (what, f) => { try { f(); const now = frames; frames = []; now.forEach(g => g(0)); const m = host.textContent.match(/.{0,20}\b(NaN|undefined|Infinity)\b.{0,20}/); if (m) bad.add(`shows “${m[0].trim()}” ${what}`); } catch (e) { bad.add(`breaks ${what}: ${e.name}: ${e.message}`); } };
  const send = (e, type) => e.dispatchEvent({ type, target: e, currentTarget: e, preventDefault() {}, stopPropagation() {} });
  run('when it opens', () => ctx.LAB_TO_RUN(id, host));
  if (!bad.size) for (const e of [...made]) {
    const label = e.at['aria-label'] || 'a control';
    if (e.at.type === 'range') { const old = e.value; for (const v of [e.at.min, e.at.max, old]) run(`with “${label}” at ${v}`, () => { e.value = v; send(e, 'input'); send(e, 'change'); }); }
    else if (e.tagName === 'SELECT') for (const o of e.kids.filter(k => k && k.kids)) run(`with “${o.textContent}” chosen`, () => { e.value = o.at.value ?? o.textContent; send(e, 'change'); });
    else if (e.tagName === 'BUTTON' && e.on.click && e.disabled !== true) run(`after “${(e.textContent || label).trim().slice(0, 30)}”`, () => e.click());
  }
  for (const [k, [o, v]] of Object.entries(was)) if (v === undefined) delete o[k]; else o[k] = v;
  return [...bad].slice(0, 5);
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
