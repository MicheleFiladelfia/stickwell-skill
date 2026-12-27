/* Core: state, small DOM helpers, text markup, code highlighting.
   Reads SITE (js/content/site.js), which index.html loads first.
   Content files use a tiny markup inside strings:
     ‹code›          inline code (escaped automatically)
     $x^2$           a formula, in a subset of LaTeX (see TEX below)
     **bold**        strong text
     [[term]]        glossary term with a pop-up; [[term|shown text]] to change the wording
     {lesson:section|text}   link to a section, by the id given to H(); {lesson|text} for the lesson */
'use strict';

const LESSONS = [];
const LABS = {};
const GLOSSARY = [];
const ROSETTA = [];
const EXPLAIN = [];
const CASES = [];
const EXAMS = [];

/* Colours --t0 … --t7 come from css/style.css */
const LANES = Object.fromEntries(Object.entries(SITE.lanes).map(([k, v], i) => { const [name, c = i % 8] = [].concat(v); return [k, { name, color: `var(--t${c})`, on: `var(--on${c})` }]; }));
/* A single path takes the main colour of the site, unless it asks for another */
if (Object.keys(LANES).length === 1 && !Array.isArray(Object.values(SITE.lanes)[0])) Object.assign(Object.values(LANES)[0], { color: 'var(--accent)', on: 'var(--on-accent)' });
const addLesson = l => LESSONS.push(l);
const lessonById = id => LESSONS.find(l => l.id === id);

/* ---------- saved progress ----------
   One object in localStorage, written after every answer. A second copy keeps the state
   of the previous study day, in case the first one is ever damaged. */
const NAME = SITE.name, KEY = SITE.key, BACKUP = KEY + '-backup';
if (typeof tr !== 'function') globalThis.tr = (s, ...a) => a.length ? s.replace(/\{(\d+)\}/g, (_, i) => a[i] ?? '') : s;
const UI_LOCALE = typeof UI_LANG === 'string' && UI_LANG && UI_LANG !== 'en' ? UI_LANG : 'en-GB';
const emptyState = () => ({
  theme: '', look: {}, last: '',          // look: what the learner changed in the settings (js/look.js)
  done: {}, doneAt: {}, learn: {}, seen: {}, // lessons marked as done (and ms timestamp of last mark/unmark), day they entered the review, lessons opened
  read: {}, pos: {},                      // sections read, section where you stopped
  quiz: {}, explain: {}, cards: {},       // best quiz result, points covered, one entry per item (see memory.js)
  weak: {}, cases: {}, tried: {},         // sections that were not understood (see memory.js), best result and last day of each case
  exams: {},                              // practice exams: best result in percent
  days: {},                               // answers given on each day
  own: {},                                // what the learner wrote: { q, t, d } question, text, day
  notes: {},                              // problems that the learner noted: { q, k, t, a, l, s, d, at, f } question, kind, words, their answer, lesson, section, day, ms timestamp, day of the correction it already knew
  notesDel: {},                           // removed notes: { id: msTimestamp } so sync does not bring deleted notes back
  regroup: 0,                             // day on which the review was put in order after a break
  rev: { d: 0, n: 0 },                    // how much of the portion of day d is done
  sure: { y: [0, 0], n: [0, 0] },         // answers given when sure (y) and not sure (n): [right, all]
  rem: { at: 0, skips: 0, pause: 0, shown: {}, warm: {} },
  plan: {},                               // the study plan for an exam (see memory.js)
  set: { nudge: 'normal', daily: 20, time: '18:30', cal: 'daily', calHas: false, sure: true, exam: '', examAt: 0, mins: 45, wish: '' }      // exam: its date, 2027-01-28, or '' without one; examAt: ms when exam was last set or cleared
});
const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
const readState = k => { try { const o = JSON.parse(localStorage.getItem(k)); return isObj(o) && (o.cards === undefined || isObj(o.cards)) ? o : null; } catch (e) { return null; } };
/* a part that is damaged starts empty, the others stay: one bad entry never costs the whole site */
function fillState(o) {
  const r = emptyState();
  for (const [k, v] of Object.entries(o)) if (isObj(r[k])) { if (isObj(v)) Object.assign(r[k], v); } else if (v != null) r[k] = v;
  for (const k of ['y', 'n']) if (!Array.isArray(r.sure[k])) r.sure[k] = [0, 0];
  for (const [id, c] of Object.entries(r.cards)) if (!isObj(c) || ![c.due, c.last, c.ivl].every(Number.isFinite)) delete r.cards[id];
  for (const k of ['own', 'notes']) for (const id in r[k]) if (!isObj(r[k][id])) delete r[k][id];
  for (const id in r.notesDel) if (!Number.isFinite(r.notesDel[id])) delete r.notesDel[id];
  for (const id in r.doneAt) if (!Number.isFinite(r.doneAt[id])) delete r.doneAt[id];
  for (const id in r.read) if (!Array.isArray(r.read[id])) delete r.read[id];
  return r;
}
const S = fillState(readState(KEY) || readState(BACKUP) || {});
let saveOK = true, onSaveProblem = () => {}, saves = 0; const onSaveHooks = [];       // saves: what was worked out from the state is old after each one
function save() {
  saves++;
  try {
    const old = localStorage.getItem(KEY);
    if (old && S.backed !== today() && readState(KEY)) { S.backed = today(); try { localStorage.setItem(BACKUP, old); } catch (e) {} }      // no room for the second copy: the first one matters more
    localStorage.setItem(KEY, JSON.stringify(S)); saveOK = true;
    onSaveHooks.forEach(f => { try { f(); } catch (e) {} });
  } catch (e) { if (saveOK) { saveOK = false; onSaveProblem(); } }
}
/* All that this site keeps in the browser, with the settings and the key of the AI (js/ai.js) and what was begun in this tab */
function forgetEverything() { try { [KEY, BACKUP, KEY + '-ai', KEY + '-ai-keys', KEY + '-sync'].forEach(k => localStorage.removeItem(k)); Object.keys(sessionStorage).filter(k => k.startsWith(KEY + ':')).forEach(k => sessionStorage.removeItem(k)); } catch (e) {} location.reload(); }
/* another tab of the site has saved something: take it, so that neither tab overwrites the other */
let onOtherTab = () => {};
addEventListener('storage', e => {
  if (e.key !== KEY) return; const o = readState(KEY); if (!o) return location.reload();
  const n = Object.keys(S.cards).length; Object.keys(S).forEach(k => delete S[k]); Object.assign(S, fillState(o)); saves++; onOtherTab(Object.keys(S.cards).length < n);      // fewer cards: another state was loaded there
});
/* A state from an older version, or from a day when the date of the device was wrong. Once, when the page opens */
function repair(s) {
  const now = today(), late = c => { if (c.last > now) { c.due -= c.last - now; c.last = now; } };
  for (const c of Object.values(s.cards)) { late(c); if (c.kept == null && c.ok > 1 && !c.miss && !c.back && !c.doubt && c.ivl > 3) c.kept = 1; }
  for (const o of [s.done, s.learn, s.weak, s.tried]) for (const k in o) if (o[k] > now) o[k] = now;
  for (const id in s.learn) if (s.learn[id] && !s.done[id] && s.quiz[id] >= 60) s.done[id] = s.learn[id];      // the quiz used to leave the lesson open
  if (s.rev.d > now) s.rev = { d: 0, n: 0 }; if (s.regroup > now) s.regroup = 0; if (s.rem.at > Date.now()) s.rem.at = 0;
}
/* Where we are: the parts of the address after #. A damaged one leads home */
const hashParts = () => { try { return location.hash.slice(1).split('/').map(decodeURIComponent); } catch (e) { return ['']; } };
const today = () => { const d = new Date(); return Math.floor((d.getTime() - d.getTimezoneOffset() * 6e4) / 864e5); };
repair(S);

/* ---------- DOM ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
/* the elements of a drawing need another kind of node: el('svg', { viewBox: '0 0 360 200' }, el('circle', …)) works like the rest */
const DRAWN = new Set('svg g path circle ellipse rect line polyline polygon text tspan defs marker clipPath mask pattern linearGradient radialGradient stop use'.split(' '));
function el(tag, attrs = {}, ...kids) {
  const n = DRAWN.has(tag) ? document.createElementNS('http://www.w3.org/2000/svg', tag) : document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || (v === false && !k.startsWith('aria-'))) continue;
    if (k === 'html') n.innerHTML = v;
    else if (k === 'style') n.style.cssText = v;
    else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else n.setAttribute(k, v === true && !k.startsWith('aria-') ? '' : v);
  }
  for (const c of kids.flat()) if (c != null && c !== false) n.append(c);
  return n;
}
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
/* one formatter for each locale and number of decimals: making one for each number is slow in a simulation that redraws often */
/* fmt(x): two decimals, but a number below 0.1 keeps three digits that say something (0.00123), and what computing leaves around zero is 0. fmt(x, d): at most d decimals.
   Below a millionth and from 10^15 on it is written with a power of ten */
const fmt = (x, d) => {
  const n = Number(x), a = Math.abs(n), own = d != null; if (!own) d = a >= 1e-12 && a < .1 ? Math.min(20, 2 - Math.floor(Math.log10(a))) : 2;
  const plain = v => ((fmt.of ??= {})[d] ??= new Intl.NumberFormat(UI_LOCALE, { maximumFractionDigits: d })).format(v);
  if (a < (own ? .5 * 10 ** -d : 1e-12)) return plain(0);
  if (Number.isFinite(n) && (a >= 1e15 || a < 1e-6)) return fmt.power(n);
  return plain(n);
};
fmt.power = n => { const [m, e] = n.toExponential(2).split('e'); return `${fmt(+m, 2)} × 10${[...String(+e)].map(c => c === '-' ? '⁻' : '⁰¹²³⁴⁵⁶⁷⁸⁹'[c]).join('')}`; };
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = a => a[Math.random() * a.length | 0];
/* What a question with vary(r) gets, to draw new numbers each time it is asked */
const RANDOM = { int: (a, b) => a + (Math.random() * (b - a + 1) | 0), pick, shuffle };
const TC = i => `var(--t${i % 8})`;           // colour of thing number i, the same everywhere in the site

/* Buttons that lead to the AI, from js/ai.js: null when the site has none */
let aiTools = () => null;

/* things to stop when the page changes (timers, observers) */
let cleanups = [];
const onLeave = f => cleanups.push(f);
function runCleanups() { cleanups.forEach(f => { try { f(); } catch (e) {} }); cleanups = []; }

/* ---------- formulas ----------
   TEX('\\frac{a}{b}') turns a subset of LaTeX into MathML, which browsers draw without a library.
   In a normal JavaScript string every backslash is written twice. An unknown command throws, and the checker reports it. */
const TEX = (() => {
  const table = s => Object.fromEntries(s.trim().split(/\s+/).map((x, i, a) => i % 2 ? null : [x, a[i + 1]]).filter(Boolean));
  const ID = table('alpha α beta β gamma γ delta δ epsilon ϵ varepsilon ε zeta ζ eta η theta θ iota ι kappa κ lambda λ mu μ nu ν xi ξ pi π rho ρ sigma σ tau τ upsilon υ phi ϕ varphi φ chi χ psi ψ omega ω Gamma Γ Delta Δ Theta Θ Lambda Λ Xi Ξ Pi Π Sigma Σ Phi Φ Psi Ψ Omega Ω hbar ℏ ell ℓ infty ∞ partial ∂ nabla ∇ emptyset ∅ varnothing ∅ ldots … dots … cdots ⋯ vdots ⋮ ddots ⋱ prime ′ angle ∠ top ⊤ bot ⊥');
  const OP = table('cdot · times × div ÷ pm ± mp ∓ le ≤ leq ≤ ge ≥ geq ≥ ne ≠ neq ≠ approx ≈ sim ∼ simeq ≃ cong ≅ equiv ≡ propto ∝ to → rightarrow → leftarrow ← leftrightarrow ↔ Rightarrow ⇒ Leftarrow ⇐ Leftrightarrow ⇔ implies ⟹ iff ⟺ mapsto ↦ in ∈ notin ∉ ni ∋ subset ⊂ subseteq ⊆ supset ⊃ supseteq ⊇ cup ∪ cap ∩ setminus ∖ forall ∀ exists ∃ neg ¬ land ∧ wedge ∧ lor ∨ vee ∨ oplus ⊕ otimes ⊗ mid ∣ parallel ∥ perp ⊥ ll ≪ gg ≫ circ ∘ star ⋆ ast ∗ vdash ⊢ models ⊨ rightleftharpoons ⇌ uparrow ↑ downarrow ↓');
  const BIG = Object.assign(table('sum ∑ prod ∏ int ∫ iint ∬ iiint ∭ oint ∮ bigcup ⋃ bigcap ⋂ bigoplus ⨁ lim lim max max min min sup sup inf inf'), { argmax: 'arg\u2009max', argmin: 'arg\u2009min' });
  const FENCE = { langle: '⟨', rangle: '⟩', lfloor: '⌊', rfloor: '⌋', lceil: '⌈', rceil: '⌉', lvert: '|', rvert: '|', vert: '|', lVert: '‖', rVert: '‖', Vert: '‖', '|': '‖', '{': '{', '}': '}' };
  const FN = new Set('sin cos tan cot sec csc arcsin arccos arctan sinh cosh tanh log ln lg exp det dim ker gcd deg arg Pr mod'.split(' '));
  const SPACE = { ',': '.167em', ':': '.222em', ';': '.278em', '!': '-.167em', ' ': '.3em', quad: '1em', qquad: '2em' };
  const ACCENT = { vec: '→', hat: '^', widehat: '^', bar: '¯', overline: '¯', tilde: '~', dot: '˙', ddot: '¨' };
  const MATRIX = { matrix: ['', ''], pmatrix: ['(', ')'], bmatrix: ['[', ']'], vmatrix: ['|', '|'], cases: ['{', ''], aligned: ['', ''] };
  const letters = (t, up, low, digit, odd = {}) => [...t].map(c => odd[c] || (/[A-Z]/.test(c) ? String.fromCodePoint(up + c.charCodeAt(0) - 65) : /[a-z]/.test(c) ? String.fromCodePoint(low + c.charCodeAt(0) - 97) : /\d/.test(c) && digit ? String.fromCodePoint(digit + +c) : c)).join('');
  const FONT = {
    mathbf: t => letters(t, 0x1D400, 0x1D41A, 0x1D7CE), boldsymbol: t => letters(t, 0x1D468, 0x1D482, 0x1D7CE),
    mathbb: t => letters(t, 0x1D538, 0x1D552, 0x1D7D8, { C: 'ℂ', H: 'ℍ', N: 'ℕ', P: 'ℙ', Q: 'ℚ', R: 'ℝ', Z: 'ℤ' }),
    mathcal: t => letters(t, 0x1D49C, 0x1D4B6, 0, { B: 'ℬ', E: 'ℰ', F: 'ℱ', H: 'ℋ', I: 'ℐ', L: 'ℒ', M: 'ℳ', R: 'ℛ', e: 'ℯ', g: 'ℊ', o: 'ℴ' }) };
  const mo = (c, more = '') => `<mo${more}>${esc(c)}</mo>`, row = a => a.length === 1 ? a[0] : `<mrow>${a.join('')}</mrow>`;
  return (src, block = false) => {
    const T = String(src).match(/\\[a-zA-Z]+|\\[^]|\d+(?:\.\d+)?|\s+|[^]/gu) || []; let i = 0;
    const fail = m => { throw new Error(`${m} in the formula “${src}”`); };
    const ws = () => { while (T[i] && /^\s+$/.test(T[i])) i++; };
    const raw = () => { ws(); if (T[i] !== '{') return T[i++] || fail('something is missing at the end'); let d = 1, s = ''; i++; for (; i < T.length; i++) { if (T[i] === '{') d++; if (T[i] === '}' && !--d) { i++; return s; } s += T[i]; } fail('a } is missing'); };
    const arg = () => { ws(); if (i >= T.length) fail('something is missing at the end'); if (/^\d./.test(T[i])) T.splice(i, 1, T[i][0], T[i].slice(1)); return atom(); };   // \frac12 is one half
    const list = end => { const out = []; for (ws(); i < T.length && !end(T[i]); ws()) out.push(scripts(atom())); return out; };
    const fence = () => { ws(); const t = T[i++] || fail('a bracket is missing'); if (t === '.') return ''; if (t[0] !== '\\') return t; return FENCE[t.slice(1)] || fail(`${t} is not a bracket`); };
    /* [markup, true when the limits go above and below, what follows the scripts] */
    function scripts([base, limits, after = '']) {
      let sub, sup;
      for (ws(); T[i] === '^' || T[i] === '_' || T[i] === "'"; ws()) {
        const t = T[i++];
        if (t === "'") { let p = '′'; while (T[i] === "'") { p += '′'; i++; } sup = mo(p) + (sup || ''); } else if (t === '^') sup = (sup || '') + arg()[0]; else sub = arg()[0];
      }
      if (sup) sup = `<mrow>${sup}</mrow>`;
      if (!sub && !sup) return base + after;
      const [both, lo, hi] = limits ? ['munderover', 'munder', 'mover'] : ['msubsup', 'msub', 'msup'];
      return (sub && sup ? `<${both}>${base}${sub}${sup}</${both}>` : sub ? `<${lo}>${base}${sub}</${lo}>` : `<${hi}>${base}${sup}</${hi}>`) + after;
    }
    function env(name) {
      const [open, close] = MATRIX[name] || fail(`\\begin{${name}} is not supported`), rows = [[]];
      for (;;) {
        const cell = list(t => t === '&' || t === '\\\\' || t === '\\end'); rows[rows.length - 1].push(row(cell));
        const t = T[i++]; if (t === '\\end') { if (raw() !== name) fail(`\\begin{${name}} is not closed`); break; } if (!t) fail(`\\begin{${name}} is not closed`); if (t !== '&') rows.push([]);
      }
      if (rows.at(-1).join('') === '<mrow></mrow>') rows.pop();
      const side = k => name === 'cases' ? 'left' : name === 'aligned' ? (k % 2 ? 'left' : 'right') : 'center';
      const m = `<mtable>${rows.map(r => `<mtr>${r.map((c, k) => `<mtd style="text-align:${side(k)}">${c}</mtd>`).join('')}</mtr>`).join('')}</mtable>`;
      return `<mrow>${open && mo(open, ' fence="true" stretchy="true"')}${m}${close && mo(close, ' fence="true" stretchy="true"')}</mrow>`;
    }
    function atom() {
      const t = T[i++];
      if (t === '{') { const r = list(x => x === '}'); if (T[i++] !== '}') fail('a } is missing'); return [`<mrow>${r.join('')}</mrow>`]; }
      if (t === '}') fail('a } too many');
      if (/^\d/.test(t)) return [`<mn>${t}</mn>`];
      if (t[0] !== '\\') return [/\p{L}/u.test(t) ? `<mi>${t}</mi>` : '()[]|'.includes(t) ? mo(t, ' stretchy="false"') : mo(t === '-' ? '−' : t === '*' ? '∗' : t)];
      const c = t.slice(1);
      if (ID[c]) return [`<mi>${ID[c]}</mi>`];
      if (OP[c]) return [mo(OP[c])];
      if (BIG[c]) return [mo(BIG[c], /int$/.test(c) ? '' : ' movablelimits="true"'), !/int$/.test(c)];
      if (FN.has(c)) return [`<mi>${c}</mi>`, false, mo('\u2061')];
      if (c in SPACE) return [`<mspace width="${SPACE[c]}"></mspace>`];
      if (c in ACCENT) return [`<mover accent="true">${arg()[0]}${mo(ACCENT[c], /^(vec|bar|overline|widehat)$/.test(c) ? '' : ' stretchy="false"')}</mover>`];
      if (FONT[c]) { const x = raw(); return ID[x.slice(1)] ? [`<mi style="font-weight:700">${ID[x.slice(1)]}</mi>`] : [`<mi>${esc(FONT[c](x))}</mi>`]; }
      if (/^[dt]?frac$/.test(c)) { const a = arg()[0], b = arg()[0]; return [`<mfrac>${a}${b}</mfrac>`]; }
      if (c === 'binom') { const a = arg()[0], b = arg()[0]; return [`<mrow>${mo('(')}<mfrac linethickness="0">${a}${b}</mfrac>${mo(')')}</mrow>`]; }
      if (c === 'sqrt') { ws(); if (T[i] === '[') { i++; const n = row(list(x => x === ']')); i++; return [`<mroot>${arg()[0]}${n}</mroot>`]; } return [`<msqrt>${arg()[0]}</msqrt>`]; }
      if (/^(text|mathrm|operatorname|textbf)$/.test(c)) { const x = esc(raw()); return [c === 'text' || c === 'textbf' ? `<mtext${c === 'textbf' ? ' style="font-weight:700"' : ''}>${x.replace(/^ | $/g, '\u00a0')}</mtext>` : `<mi mathvariant="normal">${x}</mi>`]; }
      if (c === 'left') { const a = fence(), m = list(x => x === '\\right'); if (T[i++] !== '\\right') fail('\\left without \\right'); const b = fence(); return [`<mrow>${a && mo(a, ' fence="true" stretchy="true"')}${m.join('')}${b && mo(b, ' fence="true" stretchy="true"')}</mrow>`]; }
      if (c === 'hue') { const n = raw(); return [`<mrow class="tone" style="--c:${TC(+n)}">${arg()[0]}</mrow>`]; }      // \hue{1}{…}: the part that has colour 1 in the drawing
      if (c === 'begin') return [env(raw())];
      if (FENCE[c]) return [mo(FENCE[c], ' stretchy="false"')];
      if ('%$#&_'.includes(c)) return [mo(c)];
      return fail(`${t} is not supported`);
    }
    const out = list(() => false).join('');
    return `<math data-tex="${esc(src)}"${block ? ' display="block"' : ''}>${out}</math>`;
  };
})();
/* A formula that cannot be read is shown as it was written, not lost */
const math = (s, block) => { try { return TEX(s, block); } catch (e) { console.error(e.message); return '<code>' + esc(s) + '</code>'; } };

/* ---------- text markup ----------
   $…$ is a formula only if it touches its content on both sides and no digit follows, so “$5 and $10” stays money. */
const INERT = /‹([^›]*)›|\$(?=[^\s$])((?:\\\$|[^$])*?[^\s$\\]|\\.)\$(?!\d)/g;
function md(s) {
  if (s == null) return '';
  const kept = [];                                          // code and formulas are set aside: no markup inside them
  return String(s).replace(INERT, (_, code, tex) => '\u0001' + (kept.push(code != null ? `<code translate="no">${esc(code)}</code>` : math(tex)) - 1) + '\u0002')
    .replace(/\*\*([\s\S]+?)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^\w*])\*(?![\s*),;])([^*\n]*?[^\s*(,])\*(?![\w*])/g, '$1<em>$2</em>')
    .replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_, t, w) => `<span class="term" role="button" tabindex="0" aria-haspopup="dialog" data-g="${esc(t.toLowerCase())}">${w || t}</span>`)
    .replace(/\{#(\d)\|([^}]+)\}/g, (_, n, w) => `<span class="tone" style="--c:${TC(+n)}">${w}</span>`)
    .replace(/\{([a-z0-9-]+)(?::([a-z0-9-]+))?\|([^}]+)\}/g, (_, id, sec, w) => `<a class="to" href="#${id}${sec ? '/s-' + sec : ''}">${w}</a>`)
    .replace(/([([“]?)\u0001(\d+)\u0002([.,;:!?)]*)/g, (_, open, k, end) => (open || end) && kept[k].startsWith('<math') ? `<span class="nb">${open}${kept[k]}${end}</span>` : open + kept[k] + end);
}
/* A text of several lines, such as a model solution: the lines stay */
const mdLines = s => md(s).replace(/\n+/g, '<br>');
/* The same text without markup, for titles, labels and the search */
const plain = s => { const kept = []; return String(s ?? '').replace(/(`|‹[^›]*›|\$[^$\n]+\$)|(^|[^\w*])\*(?![\s*),;])([^*\n]*?[^\s*(,])\*(?![\w*])/g, (m, kept, a, b) => kept ?? a + b).replace(INERT, (_, code, tex) => '\u0001' + (kept.push(code ?? tex.replace(/\\hue\{?\d\}?(?:\{([^{}]*)\})?/g, '$1').replace(/\\(?:text|math[a-z]+)\{([^{}]*)\}/g, '$1').replace(/\s*\\mid\s*/g, ' | ').replace(/\\frac\{([^{}]*)\}\{([^{}]*)\}/g, '$1/$2').replace(/\\(?:cdot|times)\b/g, '·').replace(/\\[,;! ]/g, ' ').replace(/\\([a-zA-Z]+)/g, '$1').replace(/[{}\\]/g, '')) - 1) + '\u0002').replace(/\[\[(?:[^\]|]+\|)?([^\]]+)\]\]/g, '$1').replace(/\{[#a-z0-9:-]+\|([^}]+)\}/g, '$1').replace(/\*\*|<\/?[a-z][^>]*>/gi, '').replace(/\u0001(\d+)\u0002/g, (_, k) => kept[k]); };      // <div> in code is text, <b> around it is not
const frac = (a, b) => `<span class="frac"><span>${a}</span><span>${b}</span></span>`;

/* ---------- code highlighting, one line at a time: comments, strings, numbers, SITE.code.keywords, SITE.code.types ---------- */
const rx = s => s.replace(/[.*+?^${}()|[\]\\\/]/g, '\\$&');
const words = s => (s || '').trim().split(/\s+/).filter(Boolean).map(rx).join('|') || '(?!)';
const TOK = new RegExp(`(${rx(SITE.code.comment || '//')}.*$)|("(?:\\\\.|[^"\\\\])*")|(\\b\\d[\\w.]*)|('(?:\\\\.|[^'\\\\])*')|\\b(${words(SITE.code.keywords)})\\b|\\b(${words(SITE.code.types)})\\b|\\b([A-Za-z_]\\w*)(?=\\s*\\()`, 'g');
function hlLine(line) {
  let out = '', last = 0;
  for (const m of line.matchAll(TOK)) {
    out += esc(line.slice(last, m.index));
    const cls = m[1] ? 'c' : m[2] || m[4] ? 's' : m[3] ? 'n' : m[5] ? 'k' : m[6] ? 'ty' : 'f';
    out += `<span class="${cls}">${esc(m[0])}</span>`;
    last = m.index + m[0].length;
  }
  return out + esc(line.slice(last));
}
function codeHTML(src, doc) {
  return src.replace(/^\n+|\s+$/g, '').split('\n')
    .map((l, i) => `<span class="ln" data-n="${i + 1}" style="--i:${l.match(/^ */)[0].length}ch">${(doc ? esc(l) : hlLine(l)) || ' '}</span>`).join('');
}
/* doc: a text with numbered lines, such as a contract or a poem. It looks like a page, not like a program */
const codeEl = (src, label, doc) => el('pre', { class: 'code' + (doc ? ' doc' : ''), tabindex: 0, 'aria-label': label || (doc ? tr('Text') : tr('Code')), html: `<span class="in">${codeHTML(src, doc)}</span>` });

/* ---------- theme ---------- */
/* The bar of a phone browser takes the colour of the page */
const paintBar = () => { const m = $('meta[name=theme-color]'); if (m) m.content = getComputedStyle(document.body).backgroundColor; };
function setTheme(t) {
  S.theme = t; save();
  if (t) document.documentElement.dataset.theme = t; else delete document.documentElement.dataset.theme;
  paintBar();
}
