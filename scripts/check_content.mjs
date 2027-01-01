#!/usr/bin/env node
/* Checks the content of a site built on assets/starter:   node check_content.mjs path/to/site
   ERROR    something is broken, or a learner would get stuck.
   WARNING  against the guidelines: fix it, or know why not.
   It recomputes the numbers that say how they are computed (calc, vary, sums), runs the code exercises, and moves the controls
   of the simulations on a page that is only imitated, then drives each one for a while on a clock of its own: page_check.js does it in a real one.
   With --labs it prints what each simulation says, with --vary four versions of each question made anew.
   It cannot tell whether a question is fair or a text is clear: blind_test.mjs and a reading pass do that.
   Nor can it tell whether a claim is true. It wants each one listed with its source (claims), points at statements that look like facts
   and are not listed, and with --links opens every address and looks for the quoted words and the numbers: node check_content.mjs path/to/site --links */
import fs from 'node:fs';
import path from 'node:path';
import { iconsFit } from './make_icons.mjs';
import { load, starterOnly, outdated, runCode, runLab, lines, KINDS, kindsOf, tolerance, smallLetters, source, flat, promises, uiProblems, LOCAL_FILES, localTexts, viaProxy, contacted } from './load.mjs';
import { planOf, plannedIds, authorOnly } from './plan.mjs';
import { runExercise, normalizeLang } from '../assets/starter/local/code.mjs';

const args = process.argv.slice(2), root = path.resolve(args.find(a => !a.startsWith('--')) || '.'), proxied = !args.includes('--links') || viaProxy();
/* without --links nothing here goes to the network: not the content, not the scripts */
if (!args.includes('--links')) globalThis.fetch = () => Promise.reject(new Error('check_content opens no address without --links'));
const errors = new Set(), warnings = new Set();
/* a part that takes long says so on stderr, so that a slow check is not taken for a hang */
const slow = (what, t0, why = 'its questions made anew, its rules and sums') => { const t = (performance.now() - t0) / 1000; if (t > 3) process.stderr.write(`  ${what}: ${Math.round(t)} s here (${why})\n`); };
const err = (w, t) => errors.add(`${w}: ${t}`), warn = (w, t) => warnings.add(`${w}: ${t}`);
const has = f => fs.existsSync(path.join(root, f));

starterOnly(root);
let site;
try { site = load(root, err); }
catch (e) { errors.forEach(x => console.log('ERROR    ' + x)); console.log('Stopped: the content does not load. ' + e.message); process.exit(1); }
const { html, files, D, reseed } = site, { SITE, LESSONS, LABS, GLOSSARY, ROSETTA, EXPLAIN, CASES, EXAMS, IDEAS, TEX, INERT, plain, RANDOM, RUNNER, madeText, pointsOf, moment } = D;
for (const f of fs.readdirSync(path.join(root, 'js/content'))) if (f.endsWith('.js') && !files.includes('js/content/' + f)) err('index.html', `does not load js/content/${f}, so nothing in it is checked here or shown on the site: add <script src="js/content/${f}"></script> ${/^\d/.test(f) ? 'beside the other lessons, before js/content/shared.js' : 'in the order of assets/starter/index.html'}`);

/* ---------- helpers ---------- */
const count = s => String(s ?? '').replace(/<[^>]*>/g, ' ').split(/\s+/).filter(Boolean).length;
const short = (s, n = 50) => { const t = plain(s); return t.length > n ? t.slice(0, n) + '…' : t; };
const secs = new Map(LESSONS.map(l => [l.id, l.blocks.filter(b => b.t === 'h').map(b => b.id)]));
const terms = new Set(GLOSSARY.flatMap(g => [g.term, ...(g.aliases || [])]).map(t => t.toLowerCase())), used = new Set();
const hasSec = (w, lesson, sec) => { if (!secs.has(lesson)) err(w, `points at the lesson “${lesson}”, which does not exist`); else if (!secs.get(lesson).includes(sec)) err(w, `points at the section “${sec}” of “${lesson}”, which does not exist (${secs.get(lesson).join(', ')})`); };
const unique = (w, list) => { const s = new Set(); for (const x of list) { if (!x) err(w, 'something has no id'); else if (s.has(x)) err(w, `the id “${x}” is used twice`); s.add(x); } };
/* '\text' and '\rho' in a JavaScript string are a tab and a line break, '\cdot' is the letters cdot: TEX draws what is left without an error */
const LOST = /[\b\f\v]|\t(?:ext|heta|imes|au|an|op|ilde|o\b)|\r(?:ho|ight|angle|ceil|floor)|\n(?:eq|abla|otin|u\b|e\b|eg\b)|cdot|approx|frac|sqrt|mathbf|mathrm|infty|partial|qquad|[lgn]eq(?![a-z])|alpha|beta|gamma|delta|lambda|sigma|theta|omega|epsilon/;
const formula = (w, src, block) => { const bare = src.replace(/\\(?:text|mathrm|operatorname|begin|end)\s*\{[^}]*\}/g, ' ').replace(/\\[a-zA-Z]+/g, ' '); if (LOST.test(bare)) return err(w, `the formula “${short(src.replace(/\s/g, ' '), 50)}” has lost its backslashes: in a JavaScript string each one is written twice, '$\\\\frac{1}{n}$'`); try { TEX(src, block); } catch (e) { err(w, `the formula “${src.slice(0, 50)}” does not work: ${e.message}`); } };

/* a number that the text calls a probability or a chance, outside 0 to 1 (or 0% to 100%): “a chance of 1.4”, “P(win) = 1.2”, “a 130% chance”.
   A count after it is not one (“the chance of 3 heads”, “1 in 256”) */
const CHANCE = /\b(?:probability|chance|likelihood)\b(?:\s+of\s+[^.;:,]{1,40}?(?=\s+(?:is|was|equals|becomes)\b|\s*[=≈]))?(?:\s+(?:is|was|of|=|≈|equals|becomes|falls to|rises to|about|roughly|around|only|just|exactly|nearly|below|above|under|over|then|now|still)){0,3}\s*([-−]?\d[\d.,]*)(?:\s*(%|percent\b)|(?=\s*(?:[.,;:)!?]|$)|\s+(?:but|so|when|if|after|before|while)\b))|\bP\s*\([^)]{1,40}\)\s*[=≈]\s*([-−]?\d[\d.,]*)(?!\s*(?:%|percent))|([-−]?\d[\d.,]*)\s*(%|percent)\s+(?:probability|chance|likelihood)\b/gi;
const oddChance = t => { for (const m of String(t).replace(/(\d),(?=\d{3}(?!\d))/g, '$1').matchAll(CHANCE)) { const x = +(m[1] ?? m[3] ?? m[4]).replace(/−/, '-').replace(/[.,]$/, ''), pc = m[2] || m[5]; if (Number.isFinite(x) && (x < 0 || x > (pc ? 100 : 1))) return m[0].trim(); } return ''; };
/* every text inside a value: links, terms and formulas have to work */
const NOT_TEXT = new Set(['code', 'html', 'cmd', 'src', 'svg', 'make', 'solution', 'tests', 'vary', 'calc', 'id', 't', 'lab', 'lesson', 'sec']);
function texts(w, v) {
  if (typeof v === 'string') {
    for (const m of v.matchAll(INERT)) if (m[2] != null) formula(w, m[2], false);
    const t = v.replace(INERT, ' ');
    /* '$\frac' written with one backslash is a form feed and “rac”: the formula is not even found, and the page shows it raw */
    const ctl = t.match(/\$[^$\n]*?([\b\t\v\f\r])([a-zA-Z]+)|\$[^$\n]*?(\n)(eq|abla|otin|u\b|e\b|eg\b)/);
    if (ctl) { const [c, rest] = ctl[1] ? [ctl[1], ctl[2]] : [ctl[3], ctl[4]], k = { '\b': 'b', '\t': 't', '\v': 'v', '\f': 'f', '\r': 'r', '\n': 'n' }[c]; warn(w, `a formula in “${(x => x.length > 50 ? x.slice(0, 50) + '…' : x)(v.replace(/[\b\t\v\f\r\n]/g, x => '\\' + { '\b': 'b', '\t': 't', '\v': 'v', '\f': 'f', '\r': 'r', '\n': 'n' }[x]))}” holds the control character \\${k}: it was \\${k}${rest} with one backslash, and the page shows it raw. In a JavaScript string each backslash is written twice: '$\\\\${k}${rest}…$'`); }
    if (/\\[a-zA-Z]{2,}/.test(t)) err(w, `LaTeX outside $…$ in “${short(v)}”`);
    if (/(^|[\s\w])(->|=>|<-)(?=[\s\w])/.test(t)) warn(w, `“->” in “${short(v)}”: write a word, or → where a sequence is meant`);
    if (/`[^`\n]+`/.test(t)) warn(w, `backticks \`…\` are shown literally in “${short(v)}”: use ‹…› for inline code`);
    if (/\$\$/.test(v)) warn(w, `$$…$$ is not supported in “${short(v)}”: use $…$ inline or FORM('$…$', note) for a display formula`);
    for (const m of t.matchAll(/\[\[([^\]|]+)/g)) { const k = m[1].toLowerCase(); used.add(k); if (!terms.has(k)) err(w, `[[${m[1]}]] is not in the glossary`); }
    for (const m of t.matchAll(/\{([^{}|]+)\|([^{}]+)\}/g)) {
      if (/^#[0-7]$/.test(m[1])) continue;                       // a colour, not a link
      const k = m[1].match(/^([a-z0-9-]+)(?::([a-z0-9-]+))?$/);
      if (!k) err(w, `the link {${m[1]}|…} is shown as it is written: ids are small letters, digits and hyphens`);
      else if (k[2]) hasSec(w, k[1], k[2]); else if (!secs.has(k[1])) err(w, `links to the lesson “${k[1]}”, which does not exist`);
    }
    if ((v.match(/‹/g) || []).length !== (v.match(/›/g) || []).length) err(w, `‹ and › do not match in “${short(v)}”`);
    const odd = oddChance(plain(t)); if (odd) warn(w, `“${odd}”: a probability lies between 0 and 1, and as a percentage between 0% and 100%. Is the number or the word wrong?`);
    if ((t.match(/\*\*/g) || []).length % 2) err(w, `** is opened and not closed in “${short(v)}”`);
  } else if (Array.isArray(v)) v.forEach(x => texts(w, x));
  else if (v && typeof v === 'object') Object.entries(v).forEach(([k, x]) => { if (k === 'f' && typeof x === 'string') { const m = x.trim().match(/^\$([^$]+)\$$/); if (m) formula(w, m[1], true); else texts(w, x); } else if (!NOT_TEXT.has(k)) texts(w, x); });
}

/* Wordiness. Technical terms are never the problem: filler and long sentences are. */
const FILLER = /\b(it is (important|worth|crucial|essential) to (note|mention|remember|understand)|(it is )?worth noting|in this (section|lesson),? (we|you) (will|are going to)|as (we|you) (have )?(seen|mentioned) (above|before|earlier)|plays? an? (key|crucial|vital|important) role|in order to|basically|simply put|needless to say|as you (may|might) know|let'?s (dive|delve)|dive into|delve|when it comes to|at the end of the day)\b/i;
function wordy(w, v) {
  if (Array.isArray(v)) return v.forEach(x => wordy(w, x));
  if (v && typeof v === 'object') return v.t ? wordy(w, words(v)) : undefined;
  if (typeof v !== 'string') return;
  const t = plain(v.replace(INERT, 'x').replace(/<[^>]*>/g, ' ')), f = t.match(FILLER);
  if (f) warn(w, `filler: “${f[0]}”`);
  for (const s of t.split(/(?<=[.!?])\s+/)) if (count(s) > 32) warn(w, `a sentence of ${count(s)} words: “${s.slice(0, 60)}…”`);
}
/* the text of a block that the learner reads */
const MADE = ['time', 'flow', 'tree', 'bars', 'lines'];
const words = b => MADE.includes(b.t) ? made(b) : [b.s, b.note, b.intro, b.given, b.end, b.cap, b.habit, b.t === 'say' ? [b.q, b.a] : [], b.items || [], b.rows || [], b.t === 'tabs' ? b.tabs.map(t => t.s) : [], b.t === 'walk' ? b.steps.map(s => s.d) : ['ex', 'try'].includes(b.t) ? b.steps.flat() : []].flat(4).filter(Boolean);

/* the texts of a ready-made picture, one by one */
const parts = n => { const [name, note, kids] = [n].flat(1); return [name, note, ...(Array.isArray(kids) ? kids.flatMap(parts) : [])]; };
const made = b => [b.cap, ...(b.t === 'time' ? b.items.flatMap(i => i.slice(1)) : b.t === 'flow' ? [b.steps, typeof b.loop === 'string' ? b.loop : ''].flat(2) : b.t === 'tree' ? parts(b.root) : [])].filter(Boolean);
function picture(w, b) {
  const list = (x, n, what) => { if (Array.isArray(x) && x.length >= n) return true; err(w, `needs ${n} or more ${what}`); };
  if (b.t === 'time' && list(b.items, 2, 'moments')) { b.items.forEach(i => { if (!i[0] || !i[1]) err(w, 'each moment is [when, what happened, one sentence]'); });
    const at = b.items.map(i => moment(String(i[0]))); if (at.every(Boolean) && new Set(at.map(m => m.u)).size === 1) at.forEach((m, i) => { if (i && m.a < Math.floor(at[i - 1].a)) err(w, `“${b.items[i][0]}” stands after “${b.items[i - 1][0]}”: put the moments in order`); }); }
  if (b.t === 'flow' && list(b.steps, 2, 'steps') && b.steps.length > 7) warn(w, `${b.steps.length} steps: seven at most can be seen at once, split it or group them`);
  if (b.t === 'tree') { const depth = n => { const k = Array.isArray(n) && n[2]; if (k && !Array.isArray(k)) err(w, 'each node is [name, note, [parts]]'); return 1 + (Array.isArray(k) ? Math.max(0, ...k.map(depth)) : 0); }, d = depth(b.root); if (d < 2) err(w, 'the root has no parts: [name, note, [parts]]'); if (d > 4) warn(w, `${d} levels: more than four are hard to follow on a phone`); }
  if (b.t === 'bars' && list(b.rows, 2, 'rows')) { const v = b.rows.map(r => r[1]), sum = v.reduce((a, x) => a + x, 0); if (!v.every(x => typeof x === 'number' && x >= 0)) return err(w, 'each row is [name, number], and the numbers are not below zero: for those use TABLE or LINES'); if (b.whole && b.unit === '%' && Math.abs(sum - 100) > 1) err(w, `the shares add up to ${+sum.toFixed(2)}%, not to 100%`); if (b.mark != null && !b.rows[b.mark]) err(w, 'mark is the number of a row, from 0'); if (!b.unit) warn(w, 'no unit: what do the numbers count?'); if (v.length > 12) warn(w, `${v.length} bars: group the small ones`); }
  if (b.t === 'lines') { if (!b.x || !b.y) err(w, 'needs x and y: what the axes show, with the unit'); if (list(b.series, 1, 'series')) { if (b.series.length > 5) warn(w, `${b.series.length} lines: more than five cannot be told apart`); b.series.forEach(([n, p]) => { if (typeof p === 'function' && !(b.to > b.from)) return err(w, 'a line that is computed needs from and to'); const q = pointsOf(p, b); if (!Array.isArray(q) || q.length < 2 || q.some(a => !Number.isFinite(a[0]) || !Number.isFinite(a[1]))) err(w, `“${n}” has fewer than two points, or one that is not a number`); }); } }
}

function figure(w, f) {
  if (!f) return err(w, 'has no figure (fig)');
  if (!f.src === !f.svg) err(w, 'a figure needs src or svg, and only one of them');
  if (!f.alt) err(w, 'the figure has no alt: say in words what it shows, for people who cannot see it');
  if (f.src && /^https?:/.test(f.src)) warn(w, 'the picture is on another server: copy it into the site'); else if (f.src && !has(f.src)) err(w, `the picture ${f.src} does not exist`);
  if (f.src && !(f.w && f.h)) warn(w, 'the picture has no w and h: the text jumps when it loads');
  if (f.svg) { const px = Math.min(Infinity, ...smallLetters(f.svg)); if (px < 10) warn(w, `letters of about ${px.toFixed(1)} pixels on a phone: 11 or more, which is font-size = viewBox width / 30`); if (!/viewBox=/.test(f.svg)) err(w, 'the drawing has no viewBox, so it does not scale'); if (/(fill|stroke)\s*[=:]\s*["']?\s*(#[\da-f]{3,8}|black|white)\b/i.test(f.svg)) warn(w, 'the drawing has fixed colours, which vanish in the dark theme: use var(--ink), var(--rule), var(--t0) and so on. A thing that keeps its colour, such as a flag, gets a name of its own in css/theme.css'); }
}

/* ---------- questions ---------- */
const took = [], headed = {};      // headed: the lists of --vary and --labs have been given their heading   // what each lesson looks like it takes, in minutes
const deaf = new Set();      // questions that play a sound and cannot play what was chosen
const choice = { n: 0, longest: 0, yes: 0, odd: 0, where: [] }, longs = new Map(), open = [], codeChecks = [], codeSeen = new Set();
function question(w, q0, where = null) {
  place = where;
  if (!q0.vary) { one(w, q0, false); return; }
  if (args.includes('--vary')) try { reseed('show ' + w); versions(w, q0); } catch (e) {}
  /* made again each time it is asked: try it 300 times, and say how often something goes wrong. The same 300 on every run, whatever else the site holds */
  reseed(w); const was = [new Set(errors), new Set(warnings)], seen = new Map(), shown = new Set(), keys = new Set(); let base;
  for (let k = 0; k < 300; k++) {
    let v; try { v = q0.vary(RANDOM); } catch (e) { errors.clear(); warnings.clear(); was[0].forEach(x => errors.add(x)); was[1].forEach(x => warnings.add(x)); return err(w, 'vary fails: ' + e.message); }
    const q = { ...q0, ...v }; shown.add(plain(q.q) + JSON.stringify([q.code, q.opts, q.items, q.order, q.fill, q.write, played(q.sound)])); keys.add(String(q.opts ? q.opts[q.a] : q.num ?? q.text ?? k)); errors.clear(); warnings.clear(); one(w, q, true, v);
    for (const [list, t] of [['E', errors], ['W', warnings]]) for (const m of t) { const key = list + m.replace(/-?[\d.]+/g, '#'); const e = seen.get(key) || { list, m, n: 0 }; e.n++; seen.set(key, e); }
  }
  [base] = [was]; errors.clear(); warnings.clear(); base[0].forEach(x => errors.add(x)); base[1].forEach(x => warnings.add(x));
  for (const { list, m, n } of seen.values()) if (/counts as right/.test(m) ? n > 15 : true) (list === 'E' ? errors : warnings).add(n === 300 ? m : `${m} (in ${n} of 300 versions)`);
  if (shown.size < 3) warn(w, `vary makes only ${shown.size} different questions`);
  else if (keys.size === 1) warn(w, `vary changes the words, but the answer is “${short(plain([...keys][0]), 40)}” in all 300 versions: in the review the learner remembers it without reading. Add situations or numbers that lead to another answer`);
}
/* node check_content.mjs path/to/site --labs: what each simulation says in each state, to be read: does the sentence fit the numbers beside it?
   node check_content.mjs path/to/site --vary: four versions of each question that is made anew, to be read: a script does not hear that “Reading novels protects against life” is no sentence */
function versions(w, q0) {
  const t = v => plain(String(v ?? '')).replace(/\s+/g, ' '); if (!headed.vary) { headed.vary = true; console.log('\n===== Questions made anew: four versions of each, to be read'); } console.log(`\n${w}`);
  for (let k = 0; k < 4; k++) { const q = { ...q0, ...q0.vary(RANDOM) }, no = (Array.isArray(q.no) ? q.no.flat() : Object.values(q.no || {})).filter(x => typeof x === 'string' && x); console.log([`  ${k + 1}. ${t(q.q)}`, q.opts && '     options: ' + q.opts.map(t).join(' | '), q.items && '     cases: ' + q.items.map(i => t(i[0])).join(' | '), q.num != null && `     answer: ${+q.num.toFixed(3)} ${q.unit || ''}`, '     why: ' + t(q.why), no.length && '     no: ' + no.map(t).join(' / ')].filter(Boolean).join('\n')); }
}
/* a sound is a file, or a function that plays it: called once with an audio context that accepts everything. Or a list of them, played one after the other, as soundEl does */
function sound(at, s, name = 'Listen') {
  if (Array.isArray(s)) return s.length && s.every(x => typeof x === 'string' || typeof x === 'function') ? s.forEach(x => sound(at, x, name)) : err(at, `the sound “${name}” is a list, but not of files and functions (ctx, t) => …`);
  if (typeof s === 'string') { if (!has(s)) err(at, `the sound ${s} does not exist`); return; }
  if (typeof s !== 'function') return err(at, `the sound “${name}” is neither a file nor a function (ctx, t) => …`);
  const any = new Proxy(function () {}, { get: (_, k) => k === Symbol.toPrimitive ? () => 0 : any, set: () => true, apply: () => any }); try { s(any, 0); } catch (e) { err(at, `the sound “${name}” fails: ${e.message}`); }
}
/* what a sound plays, to tell two versions apart: the file, or the numbers that the function gives to the audio context */
const played = s => { if (Array.isArray(s)) return s.map(played).join(' | '); if (typeof s !== 'function') return s ?? ''; const log = [], any = new Proxy(function () {}, { get: (_, k) => k === Symbol.toPrimitive ? () => 0 : any, set: (_, k, v) => { log.push(`${String(k)}=${v}`); return true; }, apply: (_, __, a) => { log.push(a.filter(x => typeof x !== 'object' && typeof x !== 'function').join(',')); return any; } }); try { s(any, 0); } catch (e) {} return log.join(';'); };
const sounds = (at, b) => !Array.isArray(b.list) || !b.list.length || b.list.some(x => !Array.isArray(x) || !x[0] || !x[1]) ? err(at, "SOUND([[name, 'audio/x.mp3' or (ctx, t) => …], …], what to listen for)") : b.list.forEach(([n, s]) => sound(at, s, n));
/* a task that asks for a prediction: “before you” only with a word that commits, since “play it before you go on” predicts nothing. Again and again: one ASK above collects only the first */
const PREDICTS = /\b(predict\w*|guess\w*|decide first|what do you expect)\b/i, predicts = t => PREDICTS.test(t) || /\bbefore you\b/i.test(t) && /\b(say|decide|choose|pick|commit|write down|note down)\b/i.test(t), AGAIN = /\b(each|every) (time|round|step|run|request|block|turn)\b|\bbefore (you \w+ )?each\b/i;
const english = !has('index.html') || /<html[^>]*\blang="?en/i.test(fs.readFileSync(path.join(root, 'index.html'), 'utf8'));
/* Where a question is read decides what it may lean on. A quiz question, a card, a challenge, an explanation or the situation
   comes back in the review weeks later, alone, without the lesson or even its name: “back”. A question in the text is read after
   its paragraph, but on a phone that has scrolled away: “text”. Both say what they are about instead of pointing at where it stood.
   Only the plain pointing words are found here; what is merely left out is found by a reader: blind_test.mjs --cold */
/* “above” with something after it says where a thing is in the subject, not on the page: above the average, above 40, above-ground */
const POINTS = [/\bthe above\b(?!-)/, /\b(as|see|shown|given|described|defined|listed|mentioned|explained|discussed) (above|earlier)\b(?!-|\s*[\d$€£−+]|\s+(?:the|a|an|its|their|zero|average|normal|freezing|ground|sea)\b)/, /(?<=^\s*|[.!?:]\s+)as before\b/,
  /(?<!\b(?:or|and) )\babove(?=\s*(?:[,;:?!)]|\.(?!\d)|$))/,
  /\b(example|program|code|loop|table|figure|drawing|simulation|list|model|formula|case|numbers|text|picture|chart|diagram|kernel|function|class|array|queue) above\b(?!-|\s*[\d$€£−+]|\s+(?:the|a|an|its|their|zero|average|normal|freezing|ground|sea)\b)/,
  /\b(this|the) lesson\b/, /\bthis section\b/, /\b(of|in|from) the (worked )?example\b/, /\bour example\b/, /\b(in|under|by) (this|that|our) model\b/,
  /\b(in|from) the (previous|last|earlier|preceding|next|following) (section|lesson|part|paragraph|step)\b(?!\s+of\b)/, /\b(in|from) the (last|earlier) example\b/,
  /\bthe (previous|preceding) (section|lesson|paragraph|example)\b(?!\s+of\b)/,
  /\b(in|from|using) (this|that|the) (simulation|animation|interactive)\b/];
/* these can mean what the question brings along: its code or its drawing */
const POINTS_ALONE = [/\b(of|in|from) the (text|table|figure|drawing|diagram|chart)\b/, /\b(in|from) the (next|following) example\b/, /\b(example|program|code|loop|table|figure|drawing|list|formula) below\b(?!\s*[\d$€£−+-])/];
/* the words that give a reason in an option. A wrong option gives one in more ways: “No: …”, “…; so …” */
const BECAUSE = /\b(?:because|since(?!\s+(?:\d|then\b|when\b|before\b|the (?:start|beginning)\b))|so that|as it|which means)\b/i, GIVES_REASON = new RegExp(`${BECAUSE.source}|\\b(?:therefore|thus|hence|so)\\b|[:;—]`, 'i');
/* words that leave no exception, in a wrong option and not in the right one: in one question chance, in most of a lesson a habit */
const NO_EXCEPTION = /\b(?:never|always|completely|entirely|totally|impossible|only)\b/i;
/* a first word that goes on from something before: in the review nothing came before. In the text only “Continuing” says so for certain */
const GOES_ON = /^\s*(?:continuing|continued|then|next(?!\s+(?:year|month|week|day|time)s?\b)|now|again|also|still|instead|this time|likewise|similarly|in the same (?:way|setting|situation|example))\b(?!-)[,:]?/i;
const ALONE = 'In the review this item stands alone: say what it refers to in its own words, or keep it out of the review';
let place = null;
function pointing(w, texts, brings, where = place) {
  if (!where || !english) return;
  const first = typeof texts[0] === 'string' ? plain(texts[0]).match(GOES_ON) : null;
  if (first && (where === 'back' || /^\s*contin/i.test(first[0]))) warn(w, where === 'back' ? `begins with “${first[0].trim()}”, as if it went on from another question. ${ALONE}` : `begins with “${first[0].trim()}”: on a phone what it goes on from has scrolled away. Say the situation again in one sentence`);
  const t = plain(texts.flat(3).filter(x => typeof x === 'string').map(x => x.replace(/‹[^›]*›/g, 'X')).join(' \n '));
  const found = [...POINTS, ...(brings ? [] : POINTS_ALONE)].map(re => t.match(new RegExp(re.source, 'im'))).find(Boolean);
  if (found) warn(w, where === 'back'
    ? `points at the page (“${found[0]}”): the review asks this alone, without the lesson or its name. Say what it is about and what the answer depends on, or give it the code or the drawing (code:, fig:)`
    : `points at another place of the page (“${found[0]}”): on a phone it has scrolled away. Say what you mean: “if the voltage follows the clock”, not “in the model of the example”`);
}
/* What a review item may not lean on: the names on the controls of the simulations (“Run both”, “Use this one as reference”) and the titles
   of the steps of worked examples (“What the clerk saw”). Found in quotation marks, with their capitals in the middle of a sentence, as “your guess”
   or “the Rate slider”. A name that is a term of the glossary, or that the lessons write themselves (“the black king”), is a word of the subject, and so is a name with its number (“RSA-4096”) */
const controls = new Map(), CONTROL_WORDS = /^(?:play|play again|pause|back|next|next step|previous|step|reset|start|start again|restart|stop|run|go|check|clear|undo|redo|again|try again|show|hide|open|close|ok|done|submit|random|new|shuffle|more|less|on|off|yes|no|none|all|both|other)$/i;
function alone() {
  const norm = t => plain(String(t ?? '')).replace(/[’‘]/g, "'").replace(/[“”«»„]/g, '"'), esc = x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), own = x => x.length > 2 && /\p{L}/u.test(x) && !/^\p{Lu}[\p{L}\d]*[- ]?\d+$/u.test(x) && !terms.has(x.toLowerCase());
  const prose = norm(LESSONS.flatMap(l => l.blocks.filter(b => b.t !== 'ask').flatMap(words)).filter(x => typeof x === 'string').join(' \n ')).replace(/"[^"\n]*"/g, ' ');
  const KIND = { slider: 'slider', select: 'setting', choice: 'choice', button: 'button', field: 'field' }, names = new Map(), titles = new Map();
  for (const [id, list] of controls) for (const [k, t] of list) { const x = norm(t).replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N})]+$/gu, ''); if (own(x) && !CONTROL_WORDS.test(x) && !names.has(x.toLowerCase())) names.set(x.toLowerCase(), { x, what: `a ${KIND[k]} of the simulation ${id}` }); }
  for (const l of LESSONS) for (const b of l.blocks) if (b.t === 'ex') for (const [h] of b.steps) { const x = norm(h).trim(); if (own(x) && !titles.has(x.toLowerCase())) titles.set(x.toLowerCase(), { x, what: `the title of a step of a worked example in ${l.id}` }); }
  /* the lessons write the name themselves, with or without its capital, “the black king”: then it is a word of the subject */
  const spoken = x => new RegExp(`(?<![\\p{L}\\p{N}])${esc(x)}(?![\\p{L}\\p{N}])`, 'iu').test(prose);
  const quoted = x => new RegExp(`"${esc(x)}[.,;:!?]?"`, 'iu'), capital = x => new RegExp(`(?<=[\\p{Ll}\\d,;)] )${esc(x)}(?![\\p{L}\\p{N}])`, 'u'), control = x => new RegExp(`(?<!\\p{L})your ${esc(x)}(?!\\p{L})|(?<!\\p{L})${esc(x)} (?:slider|button|menu|switch|control|field|box)\\b`, 'iu');
  const leans = (t, back) => [...(back ? [...names.values()].map(n => ({ ...n, x: quoted(n.x).test(t) || english && /\p{Lu}/u.test(n.x) && capital(n.x).test(t) && !spoken(n.x) ? n.x : english && (t.match(control(n.x)) || [])[0] })) : []),
    ...[...titles.values()].filter(({ x }) => quoted(x).test(t) || english && new RegExp(`\\bstep:? ${esc(x)}(?![\\p{L}\\p{N}])`, 'iu').test(t))].filter(n => n.x);
  const look = (w, list, back) => { const t = list.map(x => norm(x)).join(' \n '), hit = leans(t, back); hit.forEach(({ x, what }) => warn(w, back ? `names “${x}”, ${what}. ${ALONE}` : `quotes “${x}”, ${what}: on a phone it has scrolled away. Say what it showed, in its own words`)); };
  const shown = q => { if (!q.vary) return [[q.q, q.opts]].flat(2); const all = [q.q, q.opts]; for (let k = 0; k < 5; k++) try { const v = { ...q, ...q.vary(RANDOM) }; all.push(v.q, v.opts); } catch (e) {} return all.flat(2).filter(x => typeof x === 'string'); };
  for (const l of LESSONS) {
    if (!Array.isArray(l.quiz) || !Array.isArray(l.blocks)) continue;
    l.quiz.forEach(q => { look(`${l.id}, quiz ${q.id}`, shown(q), true); vague(`${l.id}, quiz ${q.id}`, q.vary ? [] : [q.q], q.order || q.items || q.fill); });
    (l.cards || []).forEach(c => { look(`${l.id}, card ${c.id}`, [c.q], true); vague(`${l.id}, card ${c.id}`, [c.q]); });
    (l.challenges || []).forEach(c => { look(`${l.id}, challenge ${c.lab}`, [c.q], true); vague(`${l.id}, challenge ${c.lab}`, [c.q]); });
    if (l.situation) { look(`${l.id}, situation`, [l.situation.q], true); vague(`${l.id}, situation`, [l.situation.q]); }
    l.blocks.forEach((b, i) => { if (b.t === 'ask') look(`${l.id}, block ${i + 1} (ask)`, shown(b.q), false); if (b.t === 'ex') b.steps.forEach(([, d], k) => [].concat(d).forEach(x => { if (x && x.t === 'ask') look(`${l.id}, block ${i + 1} (ex), step ${k + 1}`, shown(x.q), false); })); });
  }
  EXPLAIN.forEach(x => { look(`explain ${x.id}`, [x.q], true); vague(`explain ${x.id}`, [x.q]); });
}
/* A challenge or a task with a number that the slider it names cannot reach: “how many blocks … below 0.1%?”, answer 89, a slider from 0 to 60.
   A number of the question or the task belongs to a slider when a word of its label stands just after it (“3 floors above”) or just before it with the
   same unit (“a prevalence of 1%”). A number of the answer belongs to it when the question asks for that slider (“how many blocks”, “how low must the
   false positive rate be”) and it is the first number of its first sentence that the question does not give: an answer names other numbers too, to explain. Only words that
   no other slider of the same simulation has count. The ends are those that the slider shows, when it shows two different ones */
const sliders = new Map(), ASKS = /^(?:how (?:many|much|low|high|large|small|long|far|big|often)|what|which)$/;
const valueOf = t => { if (/× 10[⁻⁰¹²³⁴⁵⁶⁷⁸⁹]/.test(t ?? '')) return null; const m = String(t ?? '').replace(/−/g, '-').replace(/(\d)[,\u00a0\u2009\u202f](?=\d{3}(?!\d))/g, '$1').match(/-?\d*\.?\d+/); return m ? { x: +m[0], unit: String(t).slice(String(t).indexOf(m[0].replace(/^-/, '')) + m[0].replace(/^-/, '').length).trim().split(/\s+/)[0] || (/[$€£]/.exec(String(t).slice(0, String(t).indexOf(m[0].replace(/^-/, '')))) || [''])[0] } : null; };
function reach(w, lab, q, a) {
  const all = (sliders.get(lab) || []).map(c => { const [lo, hi] = c.low !== c.high ? [valueOf(c.low), valueOf(c.high)] : []; return { ...c, lo: lo ? lo.x : c.min, hi: hi ? hi.x : c.max, unit: (lo || hi || { unit: '' }).unit, said: lo && hi ? `${c.low} to ${c.high}` : `${c.min} to ${c.max}`, words: [...stems(c.label)] }; }).filter(c => c.lo <= c.hi);
  if (!all.length || !english) return; all.forEach(c => { c.own = c.words.filter(x => !/^\d/.test(x) && all.filter(d => d.words.includes(x)).length === 1); });
  const cut = t => plain(String(t || '').replace(INERT, ' ')).replace(/−/g, '-').replace(/(\d),(?=\d{3}(?!\d))/g, '$1').match(/\d+\p{Lu}[\p{L}\d]*|\p{L}+\d[\p{L}\d]*|-?\d*\.?\d+|[\p{L}’']+|[%$€£]|[.;:!?]/gu) || [];      // 101A, B12: a name, not a number
  const stem = x => x.toLowerCase().replace(/[’']s$/, '').replace(/(ing|ed|es|s)$/, ''), num = x => /^-?\d*\.?\d+$/.test(x), word = x => /^\p{L}/u.test(x);
  const unitAt = (t, i) => t[i + 1] === '%' ? '%' : /^[$€£]$/.test(t[i - 1] || '') ? t[i - 1] : t[i + 1] && word(t[i + 1]) ? t[i + 1] : '';
  const fits = (c, u) => !c.unit ? !/^[%$€£]$/.test(u) : /^[%$€£]$/.test(c.unit) ? u === c.unit : stem(u) === stem(c.unit);
  const near = (t, i, back) => { const out = []; for (let k = i + (back ? -1 : 1); k >= 0 && k < t.length && Math.abs(k - i) <= 2; k += back ? -1 : 1) { if (/^[.;:!?]$/.test(t[k])) break; if (word(t[k])) out.push(stem(t[k])); } return out; };
  const owner = (t, i) => { const u = unitAt(t, i), after = near(t, /^[%$€£]$/.test(t[i + 1] || '') ? i + 1 : i, false), before = near(t, i, true);
    return all.find(c => fits(c, u) && c.own.some(x => after.includes(x))) || all.find(c => fits(c, u) && c.own.some(x => before.includes(x))) || all.find(c => c.unit.length > 1 && /^\p{L}/u.test(c.unit) && stem(t[i + 1] || '') === stem(c.unit) && all.filter(d => d.unit === c.unit).length === 1 && c.own.some(x => [...t].map(stem).includes(x))); };
  const tq = cut(q), ta = cut(a), out = new Map();
  tq.forEach((x, i) => { if (!num(x)) return; const c = owner(tq, i); if (c) out.set('q' + i, [c, +x, unitAt(tq, i)]); });
  /* “how many blocks …?”: the first number of the answer that the question does not give */
  const asked = tq.map((x, i) => [x, i]).filter(([x, i]) => ASKS.test(x.toLowerCase()) || /^how$/i.test(x) && ASKS.test(`how ${String(tq[i + 1]).toLowerCase()}`)).map(([, i]) => { const next = tq.slice(i + 1, i + 5).filter(word).map(stem); return all.find(c => c.own.some(x => next.includes(x))); }).find(Boolean);
  if (asked) { const end = ta.findIndex(x => /^[.;:!?]$/.test(x)), i = ta.slice(0, end < 0 ? undefined : end).findIndex(x => num(x) && !tq.includes(x)); if (i >= 0 && fits(asked, unitAt(ta, i))) out.set('a' + i, [asked, +ta[i], unitAt(ta, i)]); }
  for (const [c, x, u] of out.values()) if (x < c.lo - 1e-9 * Math.abs(c.lo) || x > c.hi + 1e-9 * Math.abs(c.hi)) { warn(w, `${a ? 'its answer' : 'its task'} ${x}${u === '%' ? '%' : ''} lies outside “${c.label}” (${c.said}): the learner cannot reach it with the controls. Widen the range, or change the ${a ? 'challenge' : 'task'}`); break; }
}
/* What a review item leaves to the lesson: a “how much” without its measure, a work without its author, a set that the lesson counted.
   “By how much for a pump with 10% more power?” (litres? the cost?), “In the study of night shifts” (whose?), “Which three questions …” (of which list?).
   A work counts as named with a capitalised name or a year in the item, a set when “of” names it (“the rule of 72”) or the item said it before.
   “The paper” of a course on one paper is that paper: only works of which a subject has many are asked for */
const WORKS = 'study|studies|experiment|survey|trial|report|researchers', SETS = 'method|steps|questions|rules|stages|phases|checks|tests|criteria|principles|signs|ways';
const NUMS = '(?:two|three|four|five|six|seven|eight|nine|ten|\\d+)';
function vague(w, list, pieces) {      // pieces: the item shows what “the steps” are, as pieces to order or sort
  if (!english) return;
  for (const t of list.filter(x => typeof x === 'string').map(x => plain(x))) {
    const much = t.match(/\bby how much\b/i); if (much && !/\bhow (?:many \w+|long|far)\b/i.test(t.slice(0, much.index)) && !/\b(?:in|as an?|measured in) (?:percentage points?|percent|per ?cent|%|euros?|dollars?|pounds?|points?|years?|months?|days?|hours?|minutes?|seconds?|units?|(?:kilo|centi|milli)?(?:metres?|meters?|grams?|litres?|liters?)|km|kg|cm|mm|ml|watts?|volts?|degrees?|calories?|steps?|times?|[a-z]+s per [a-z]+)\b|\bhow many (?:more|fewer)\b|,\s*(?:in|measured in) [a-z]+s\s*\?|\bwhat factor\b|\bhow many times\b/i.test(t)) { warn(w, `asks “by how much” without the measure: which unit, an amount or a percentage? Say it: “how many more litres”, “by how many percentage points”. ${ALONE}`); continue; }
    const work = t.match(new RegExp(`\\bthe (${WORKS})\\b`, 'i')), named = /\b(1\d{3}|20\d\d)\b/.test(t) || /(?<=[\p{Ll}\d,;)’'] )\p{Lu}[\p{Ll}’'-]+/u.test(t);
    if (work && !named && !new RegExp(`\\b(?:a|an|one|this) (?:\\w+ ){0,2}${work[1]}\\b`, 'i').test(t.slice(0, work.index))) { warn(w, `speaks of “${work[0]}” without saying whose: name the author or the work and its year. ${ALONE}`); continue; }
    const set = t.match(new RegExp(`\\b(?:the|which|what) (?:${NUMS} )?(${SETS})\\b(?! of\\b)`, 'i')), counted = set && new RegExp(`\\b(?:the|which|what) ${NUMS} `, 'i').test(set[0]);
    if (set && !pieces && (counted || /^the /i.test(set[0])) && !new RegExp(`\\b${set[1]}\\b`, 'i').test(t.slice(0, set.index))) warn(w, `speaks of “${set[0]}” as if the reader knew which: say what they are about, “the three questions about the second chart”. ${ALONE}`);
  }
}
/* the options of one lesson, the quiz and the questions in the text: what passes whoever only looks at the form? A question with vary counts in twelve versions */
let lessonLong = 0;
function giveaways(w, l) {
  const asks = l.blocks.flatMap((b, i) => b.t === 'ask' ? [[`block ${i + 1}`, b.q]] : b.t === 'ex' ? b.steps.flatMap(([, d], k) => [].concat(d).filter(x => x && x.t === 'ask').map(x => [`block ${i + 1}, step ${k + 1}`, x.q])) : []);
  const long = [], cue = []; let n = 0;
  for (const [id, q0] of [...l.quiz.map(q => [`quiz ${q.id}`, q]), ...asks]) {
    if (q0.vary) reseed(`${w}, ${id}`); const all = q0.vary ? Array.from({ length: 12 }, () => { try { return { ...q0, ...q0.vary(RANDOM) }; } catch (e) { return null; } }).filter(Boolean) : [q0];
    if (!all.length || !all[0].opts || q0.keep) continue; n++;
    const share = f => all.filter(q => Array.isArray(q.opts) && q.opts[q.a] != null && f(q.opts.map(o => plain(o)), q.a)).length > all.length / 2;
    if (share((o, a) => { const rest = Math.max(...o.filter((_, i) => i !== a).map(x => x.length)); return o[a].length > rest * 1.2 && o[a].length - rest > 5; })) long.push(id);
    if (english && share((o, a) => !NO_EXCEPTION.test(o[a]) && o.some((x, i) => i !== a && NO_EXCEPTION.test(x)))) cue.push(id);
  }
  if (n >= 4 && long.length > n / 2) { lessonLong++; warn(w, `the right answer is the longest option in ${long.length} of ${n} questions: a learner can pass by picking the longest. Give the wrong options their reason too, as somebody who believes them would say it, instead of cutting the right one (${long.join('; ')})`); }
  if (n >= 4 && cue.length > n / 2) warn(w, `in ${cue.length} of ${n} questions a wrong option says “never”, “always”, “only” or “completely”, and the right one does not: a learner can pass by avoiding those words. Let the right option be as sure as the facts allow, and the wrong ones as careful as somebody who believes them (${cue.join('; ')})`);
}
function one(w, q, varied, fresh) {
  const no = q.no || (q.opts || q.num != null || q.text != null || q.spots ? [] : {});
  wordy(w, [q.q, q.why, q.hint, q.opts, Array.isArray(no) ? no.flat() : Object.values(no), q.sort ? q.items.flat() : []].flat());
  texts(w, varied ? { ...q, vary: null } : []);
  if (varied) { const m = JSON.stringify([q.q, q.why, q.hint, q.opts, q.items, q.order, q.write, q.solution, q.code, q.unit, Object.values(no)]).match(/.{0,25}(undefined(?! behaviou?r)|NaN|\[object Object\]).{0,10}/); if (m && !/undefined|NaN/.test(String(q.vary))) err(w, `vary writes “${m[0]}”: a value is missing in some versions`); }
  if (!q.q) err(w, 'has no question');
  pointing(w, [q.q, q.opts, (q.items || []).map(i => i[0]), q.order, q.extra, q.fill, place === 'back' ? [q.why, Object.values(no).flat(), (q.items || []).map(i => i[2])] : []], q.code || q.fig || q.spots || q.make != null || q.write != null);
  if (!q.why) err(w, 'does not explain the answer (why)');
  /* “1 books”, but not “Test 1 finds”, “1 axis” or another language */
  if (varied && english) for (const m of plain([q.q, q.why, q.opts, Object.values(no)].flat(3).filter(x => typeof x === 'string').join(' ')).matchAll(/(?:^|[^\p{L}\d.,/])(?<![\p{Lu}][\p{L}-]*\s)1 (?!(?:is|was|has|less|plus|minus|times|as|always|this|its|series|species|means|news|lens|does|gives|makes|says|gets|takes|needs|costs|finds|shows|stays|across|versus|vs)\b)([a-z]{3,}s)\b/gu)) if (!/(ss|is|us|as)$/.test(m[1]) && !/\b(test|step|option|case|group|player|machine|box|day|week|lesson|task|item|line|row|page|figure|table|version|sample|trial|number|type|level|stage|part|question|example|server|process|node|person|worker) $/i.test(plain(m.input.slice(0, m.index + 1)))) { warn(w, `“1 ${m[1]}”: the plural is wrong for one`); break; }
  const kinds = kindsOf(q);
  if (kinds.length !== 1) return err(w, `needs exactly one of ${KINDS.join(', ')} (found: ${kinds.join(', ') || 'none'})`);
  const mute = list => { const t = list.filter(x => !no[x]); if (t.length) warn(w, `no feedback for ${t.map(x => `“${short(x, 30)}”`).join(', ')} (no: { 'the wrong piece': 'why not' })`); };
  if (q.opts || q.spots) {
    const list = q.opts || q.spots.map(s => s[2]);
    if (!(q.a >= 0 && q.a < list.length)) return err(w, 'a is not the position of an answer');
    if (new Set(list).size !== list.length) err(w, 'two answers are the same');
    list.forEach((o, i) => { if (i !== q.a && !no[i]) warn(w, `no feedback for the wrong answer “${short(o)}”`); });
    if (Array.isArray(no) && no.length > list.length) err(w, `no has ${no.length} texts for ${list.length} answers: one is too many, and those after it stand beside the wrong answer`);
    if (no[q.a]) err(w, 'no has a text at the position of the right answer: the list has to follow the order of the answers');
  }
  if (q.opts) {
    if (q.opts.length > (q.sound != null ? 7 : 5)) warn(w, `${q.opts.length} options: three or four good ones are enough${q.sound != null ? ', and seven at most when they name what is heard' : ''}`);      // in a drill by ear or by eye the names of everything that can be heard or seen are the real choice: a small set of categories, kept within what a reader holds at once
    if (q.opts.some(o => /\b(all|none) of the (above|others|these)\b/i.test(o))) warn(w, 'avoid “all/none of the above”: options are shuffled, and it tests reading');
    /* “A E F#m D”, “A E F# D”, “A D F#m E”: when each wrong option changes one piece of the right one, a vote on each piece finds it */
    const cut = q.opts.map(o => plain(o).trim().split(/[\s,]+/)); if (cut.length > 2 && cut[0].length > 2 && cut.every(c => c.length === cut[0].length)) { const vote = cut[0].map((_, i) => { const n = {}; cut.forEach(c => { n[c[i]] = (n[c[i]] || 0) + 1; }); return Object.keys(n).find(k => n[k] > cut.length / 2); }); if (vote.join(' ') === cut[q.a].join(' ')) warn(w, 'the most common piece in each position gives the right option: let the wrong ones share a mistake'); }
    /* “never enforced anywhere”, “completely froze all wages”: words that leave no exception mark a wrong option for whoever knows nothing */
    if (english && q.opts.length > 2) { const flat = o => /\b(never|always|all|none|nobody|no one|nothing|completely|entirely|totally|every|everyone|anywhere|impossible|overnight|no .{2,20} at all)\b/i.test(plain(o)), wrong = q.opts.filter((_, i) => i !== q.a); if (wrong.every(flat) && !flat(q.opts[q.a])) warn(w, 'every wrong option has a word such as “never”, “all” or “completely”, and the right one has none: that gives it away. Write what somebody would really believe');
      /* “…, because the valve closes first” beside bare claims: the one with a reason looks right to whoever knows nothing */
      const why = plain(q.opts[q.a]).match(BECAUSE); if (why && wrong.length > 1 && !wrong.some(o => GIVES_REASON.test(plain(o)))) warn(w, `only the right option gives a reason (“${why[0]}…”): a learner picks it without knowing why. Give each wrong option the reason somebody who believes it would give`); }
    if (!q.keep) { const len = q.opts.map(o => plain(o).length), t = longs.get(w) || longs.set(w, { n: 0, hit: 0, by: 0 }).get(w); t.n++; t.by += 1 / len.length; if (len[q.a] > Math.max(...len.filter((_, i) => i !== q.a))) t.hit++; }
    if (!q.keep && !varied) { choice.n++; const len = q.opts.map(o => plain(o).length), rest = Math.max(...len.filter((_, i) => i !== q.a)); const yes = q.opts.map(o => (plain(o).match(/^(yes|no)\b/i) || [])[1]?.toLowerCase()); if (q.opts.length > 2 && yes.every(Boolean)) { choice.yes++; if (yes.filter(x => x === yes[q.a]).length === 1) choice.odd++; } if (len[q.a] > rest * 1.25 && len[q.a] - rest > 5) { choice.longest++; choice.where.push(w); } }
  }
  if (q.fig && !q.spots) figure(w, q.fig);
  if (q.spots) { figure(w, q.fig); q.spots.forEach(([x, y, name]) => { if (!(x >= 0 && x <= 100 && y >= 0 && y <= 100) || !name) err(w, 'each place is [x, y, name], with x and y from 0 to 100'); }); }
  if (q.text != null) { const all = [q.text, ...(q.also || [])].map(x => String(x).toLowerCase()); if (count(q.text) > 4) warn(w, 'text takes a word or a name: a longer answer can be right in too many ways, use write'); if (!no.length) warn(w, 'no feedback for typical wrong answers (no: [[answer, why people think so]])'); if (!q.exact) no.forEach(([v]) => { if (all.includes(String(v).toLowerCase())) err(w, `the “wrong” answer ${v} counts as right`); }); }
  if (q.sound != null) sound(w, q.sound);
  /* what they chose, beside what was there: one sound or picture for each option, in their order */
  for (const [k, beside, what] of [['heard', 'sound', 'sound'], ['shown', 'fig', 'picture']]) { const v = q[k]; if (v == null) continue; if (q[beside] == null) err(w, `${k} needs ${beside}: what ${k === 'heard' ? 'played' : 'was shown'}, to stand beside what they chose`); else if (!Array.isArray(v) || !(q.opts || q.spots) || v.length !== (q.opts || q.spots).length) err(w, `${k} has ${Array.isArray(v) ? v.length : 'no list of'} ${what}s for ${(q.opts || q.spots || []).length || 'no'} options: one for each option, in their order`); else v.forEach((x, i) => k === 'heard' ? sound(w, x, `heard ${i + 1}`) : figure(w, x)); }
  if (q.sound != null && q.opts && q.heard == null) deaf.add(w);
  if (q.num != null) {
    if (typeof q.num !== 'number' || !isFinite(q.num)) return err(w, 'num is not a number');
    const tol = tolerance(q), calc = fresh ? fresh.calc : q.calc;
    /* the page accepts 2% around a whole number that is computed: 172 for 170. Right for an amount, wrong for a count */
    if (q.tol == null && Number.isInteger(q.num) && !q.unit && (q.calc || q.vary) && tol >= 1) warn(w, `a whole-number answer from ${q.vary ? 'vary' : 'calc'} accepts ${q.num}±2% (${Math.ceil(q.num - tol)} to ${Math.floor(q.num + tol)}): if it is a count, set tol: 0`);
    if (calc) { const v = calc(), d = Math.abs(v - q.num); if (!(d <= tol)) err(w, `num is ${q.num}, but calc gives ${v}`); else if (d > tol / 2) warn(w, `calc gives ${v}: num ${q.num} is close to the edge of what counts as right`); }
    else if (!varied) open.push(w);
    if (!no.length) warn(w, 'no feedback for typical wrong numbers (no: [[value, how people get it]])');
    else if (!varied && no.length < 2) warn(w, 'only one wrong number in no: add at least two typical calculation mistakes so feedback diagnoses how the learner got there');
    no.forEach(([v, t]) => { if (typeof v !== 'number' || !t) err(w, 'each entry of no is [number, text]'); else if (Math.abs(v - q.num) <= tol) err(w, `the “wrong” number ${v} counts as right (tolerance ${tol})`); });
    /* a number in a formula with a letter is part of the method, not the answer: “more than N / 2” */
    const hinted = q.hint ? plain(q.hint).replace(/\p{L}[\p{L}\d]*\s*[/×*·+−-]\s*\d[\d.,]*|\d[\d.,]*\s*[/×*·+−-]\s*\p{L}/gu, ' ').match(/-?\d[\d.,]*/g) || [] : [];
    if (hinted.length && hinted.length < 5 && hinted.some(t => +t.replace(/[.,]$/, '').replace(/,/g, '') === q.num) && !plain(q.q).includes(q.num)) warn(w, 'the hint contains the answer');
  }
  if (q.lines) { const n = lines(q.code).length; if (q.all && q.lines.length >= n) err(w, 'every line is right: leave some that are fine'); if (q.all && q.lines.some(i => !(q.missed || {})[i])) warn(w, 'no feedback for the right lines that people overlook (missed: { 3: \'what line 3 does\' })'); q.lines.forEach(i => { if (!(i >= 1 && i <= n)) err(w, `line ${i} is not in the code (${n} lines)`); }); const nonTarget = n - q.lines.length; if (!Object.keys(no).length) warn(w, 'no feedback for the lines that people pick by mistake (no: { 3: \'about line 3\' })'); else if (nonTarget >= 3 && Object.keys(no).length < 2) warn(w, 'only one wrong line in no: comment on at least two plausible wrong lines'); Object.keys(no).forEach(i => { if (q.lines.includes(+i)) err(w, `no has a text for line ${i}, which is right`); }); }
  if (q.fill) { const marks = new Set((q.code || '').match(/[①-⑥]/g) || []); if (marks.size !== q.fill.length) err(w, `${marks.size} gaps in the code, ${q.fill.length} lists of choices`); q.fill.forEach(o => { if (o.length < 2 || new Set(o).size !== o.length) err(w, 'each gap needs two or more different choices'); }); mute([...new Set(q.fill.flatMap(o => o.slice(1)))].filter(x => !q.fill.some(o => o[0] === x))); }
  if (q.order) { const all = [...q.order, ...(q.extra || [])]; if (q.order.length < 3) warn(w, 'two pieces are a coin toss: use three or more'); if (new Set(all).size !== all.length) err(w, 'two pieces are the same, so the right order is not unique'); if (q.prose === false && all.some(s => s.search(INERT) >= 0 || /\*\*[^*\n]+\*\*/.test(s))) err(w, 'prose: false on order pieces that contain formulas or markup: they will render as raw code'); mute(q.extra || []); }
  if (q.sort) {
    if (q.sort.length < 2 || !(q.items || []).length) return err(w, 'sort needs two or more groups, and items');
    q.items.forEach(([t, g, why]) => { if (!(g >= 0 && g < q.sort.length)) err(w, `“${short(t)}” belongs to group ${g}, which does not exist`); if (!why) err(w, `“${short(t)}” does not say why it belongs there`); });
    q.sort.forEach((g, i) => { if (!q.items.some(x => x[1] === i)) warn(w, `nothing belongs to the group “${g}”`); }); if (q.items.length < 4) warn(w, 'fewer than four cases: too easy to guess');
  }
  if (q.write != null) {
    if (!q.solution || typeof q.solution !== 'string') return err(w, 'write needs a solution: one good version');
    if (q.prose === false && (q.solution.search(INERT) >= 0 || /\*\*[^*\n]+\*\*/.test(q.solution))) err(w, 'prose: false on a write solution that contains formulas or markup: it will render as raw code');
    if ((q.points || []).length === 2) warn(w, 'write has only two points: one that is missing already makes the answer a miss. Three to six');
    if ((q.points || []).length < 2) err(w, 'write needs points (2 to 5): what a good version has, so that the learner can judge their own'); if (varied && !fresh.solution) warn(w, 'vary changes the task, but not the solution');
  }
  if (q.make != null) {
    if (!(q.tests || []).length || !q.solution) return err(w, 'an exercise with code needs tests and a solution');
    const lang = normalizeLang(q.lang);
    if (lang === 'js') {
      const good = runCode(RUNNER, q.solution, q.tests, q.setup), start = runCode(RUNNER, q.make, q.tests, q.setup);
      if (good.error) err(w, 'the solution does not run: ' + good.error); else good.out.forEach((o, i) => { if (!o.ok) err(w, `the solution fails the test ${q.tests[i][0]}: it gives ${o.got}`); });
      if (!start.error && start.out.every(o => o.ok)) err(w, 'the starting code already passes every test');
    } else {
      if (varied) err(w, 'vary works only for make in JavaScript: for another language write several make questions, or use write with vary');
      const key = `${w}|${lang}|${q.solution}`;
      if (!codeSeen.has(key)) { codeSeen.add(key); codeChecks.push({ w, q, lang }); }
    }
    if (q.tests.length < 3) warn(w, 'fewer than three tests: add an edge case');
  }
}
/* the numbers of a sentence that say a quantity: with %, €, $ or £, with decimals, or above 12. “2 of 3”, “P1” and “twelve pairs” are counts and names */
const marked = s => [...plain(String(s)).replace(/(\d),(?=\d{3}(?!\d))/g, '$1').matchAll(/(?<![\p{L}\d.])([$€£]\s?)?(\d*\.?\d+)(\s?%)?/gu)].filter(m => m[1] || m[3] || !Number.isInteger(+m[2]) || +m[2] > 12).map(m => +m[2]).filter(x => x !== 0);
/* “Like the 28% of the example above”, “as in lesson 1, 64%”: the number has to stand above, or in that lesson, as written or rounded. Only the numbers of the
   same clause count, before the pointing words, or just after them when a clause ends there: “above 40 degrees” is a limit, not a place */
const BACK = /\b(?:the above\b(?!-)|(?:as|see|shown|given|described|defined|listed|mentioned|explained|discussed|found|computed|worked out|seen|met) (?:above|earlier)\b|(?:example|program|code|table|figure|drawing|simulation|list|model|formula|case|numbers|text|picture|chart|diagram|rule|calculation|sum|plan|fund|result|step|answer) above\b)(?!-|\s*[\d$€£−+]|\s+(?:the|a|an|its|their|zero|average|normal|freezing|ground|sea)\b)|\b(?:in|of|from) lesson (\d+)\b/i;
function pointsBack(l) {
  const seen = [], half = x => { const [i, d] = String(x).split('.'); return .5 * 10 ** (d ? -d.length : i.replace(/0+$/, '').length > 1 ? i.match(/0*$/)[0].length : 0); }, stands = (x, list) => list.some(y => Math.abs(Math.abs(y) - x) <= half(x) * 1.0001);
  l.blocks.forEach((b, i) => {
    const said = ['p', 'key', 'trap', 'ul', 'ol'].includes(b.t) ? words(b) : b.t === 'ex' ? [b.title, b.given, b.steps.flat(3), b.end] : b.t === 'ask' && !b.q.vary ? [b.q.q, b.q.opts, b.q.why] : [shownText(b)];
    for (const s of [said].flat(9).filter(x => typeof x === 'string').flatMap(sentences)) {
      const parts = s.split(/(?<=[,;:])\s+|\s+—\s+/); parts.forEach((c, k) => { const m = c.match(BACK); if (!m) return;
        const lesson = m[1] && LESSONS[+m[1] - 1], before = c.slice(0, m.index), after = c.slice(m.index + m[0].length).replace(/^[\s,;:—)]+/, '') ? '' : (parts[k + 1] || '').match(/^\D{0,6}[\d.,]+\s?%?/)?.[0] || '', list = lesson ? numbersIn(shownText(lesson)) : seen;
        const lost = [...marked(before), ...marked(after)].filter(x => !stands(x, list)); if (lost.length && (lesson || !m[1])) warn(`${l.id}, block ${i + 1}`, `says “${short(c, 70)}”, but ${lost[0]} stands nowhere ${lesson ? `in lesson ${m[1]}` : 'above it'}: point to the number that is there, or say it again in full`); });
      seen.push(...numbersIn(s));
    }
  });
}
/* A prediction is worth nothing when a heading or the title of a simulation says the answer */
const SMALL = new Set('the a an of to in on is are it and or not that this with for as by at be has have more less than when does do no yes its from'.split(' '));
const CODE_WORDS = new Set(Object.values(SITE.code || {}).join(' ').toLowerCase().split(/\s+/));
const TERM_WORDS = new Set();      // the words of the glossary belong to every question of the subject
const stems = s => new Set(plain(s).toLowerCase().match(/[a-z]{3,}|\d[\d.]*/g)?.filter(x => !SMALL.has(x)).map(x => x.replace(/(ing|ed|es|s)$/, '')) || []);
function reveals(w, q, heads) {
  if (!q.opts || q.vary) return; const asked = stems(q.q), key = [...stems(q.opts[q.a])].filter(x => !asked.has(x)); if (key.length < 2) return;
  for (const h of heads) { const s = stems(h); if (key.filter(x => s.has(x)).length / key.length >= .75) warn(w, `the title or goal “${short(h)}” gives the answer away`); }
}

/* the words of the subject: in 30% of the blocks of a lesson or more (dough, flour and water in baking). Sharing them says nothing about a case */
const commons = new Map(), flatText = v => typeof v === 'string' ? v.replace(/<svg[\s\S]*?<\/svg>/g, ' ') + ' ' : v && typeof v === 'object' ? Object.values(v).map(flatText).join(' ') : '';
const commonOf = blocks => { if (!commons.has(blocks)) { const bl = blocks.filter(b => b.t !== 'h'), df = new Map(); bl.forEach(b => stems(flatText(b)).forEach(x => df.set(x, (df.get(x) || 0) + 1))); commons.set(blocks, new Set(bl.length < 6 ? [] : [...df].filter(([, n]) => n >= .3 * bl.length).map(([x]) => x))); } return commons.get(blocks); };
/* The sentence just above a prediction must not contain its answer either */
function toldAbove(w, q, above, common = new Set()) {
  if (!q.opts || q.vary) return; const asked = stems(q.q), key = [...stems(q.opts[q.a])].filter(x => !asked.has(x) && !common.has(x)); if (key.length < 2) return;
  const s = above.flat(9).filter(x => typeof x === 'string').flatMap(sentences).find(x => { const t = stems(x); return key.every(k => t.has(k)); }); if (s) warn(w, `the text above this prediction already says the answer: “${short(s, 70)}”`);
}

GLOSSARY.forEach(g => [g.term, ...(g.aliases || [])].forEach(t => stems(t).forEach(x => TERM_WORDS.add(x))));
/* The same thing asked twice, as a card and as a question: the learner notices, and the review asks both. */
function twice(w, l) {
  const all = [...l.cards.map(c => [`card ${c.id}`, c.q, c.a]), ...l.quiz.filter(q => q.q && !q.vary).map(q => [`quiz ${q.id}`, q.q, q.write != null ? q.solution : '']), ...l.blocks.filter(b => b.t === 'ask' && b.q.write != null).map(b => ['a question in the text', b.q.q, b.q.solution]), ...(l.blocks.filter(b => b.t === 'say').map(b => ['SAY', b.q, b.a])), ...EXPLAIN.filter(x => x.lesson === l.id).map(x => [`explain ${x.id}`, x.q, x.answer]), ...(l.situation ? [['situation', l.situation.q, l.situation.a]] : [])].map(([n, q, a]) => [n, stems(q), stems(a || '')]);
  const part = (a, b, least) => { const [s, t] = a.size < b.size ? [a, b] : [b, a]; return s.size < least ? 0 : [...s].filter(x => t.has(x)).length / s.size; };
  /* two answers say the same when they are of a size: a short answer inside a written argument is one step of it, not the same question */
  const like = (a, b) => Math.max(a.size, b.size) <= 2 * Math.min(a.size, b.size) && part(a, b, 6) >= .7;
  all.forEach(([n, q, a], i) => all.slice(i + 1).forEach(([m, r, b]) => { if (part(q, r, 4) >= .75 || like(a, b)) warn(w, `${n} and ${m} seem to ask the same thing: keep one, or ask about something else`); }));
}

/* A quiz question in the words of an example or a paragraph above it tests memory of that text */
const asked = q => JSON.stringify([q.q, (q.code || '').replace(/\d+/g, '#'), q.num ?? (q.opts ? q.opts[q.a] : q.lines || (q.fill || []).map(f => f[0]))]).toLowerCase().replace(/(\\n|\s)+/g, ' ');
function repeats(w, q, blocks) {
  if (q.code && blocks.some(b => b.t === 'ask' && !b.q.vary && b.q.code && asked(b.q) === asked(q))) return warn(w, 'the text already asks this question, about the same code and with the same answer: ask it about another case');
  const all = v => typeof v === 'string' ? v.replace(/<svg[\s\S]*?<\/svg>/g, ' ') + ' ' : v && typeof v === 'object' ? Object.values(v).map(all).join(' ') : '';      // the letters inside a drawing are not the words of the lesson
  const common = commonOf(blocks), own = new Set([...stems([q.q, q.opts && q.opts[q.a], q.code, all((q.fill || []).map(f => f[0])), all((q.items || []).map(i => i[0])), all(q.order)].join(' '))].filter(x => !CODE_WORDS.has(x) && !TERM_WORDS.has(x) && !common.has(x))); if (own.size < 8) return;
  for (const b of blocks) { const t = stems(all(b.t === 'ask' ? [b.q.q, b.q.why, b.q.opts] : b)), k = [...own].filter(x => t.has(x)).length / own.size; if (k >= .55) return warn(w, `${Math.round(k * 100)}% of its words are in “${short(all(b.t === 'ask' ? b.q.q : b.title || b.s || b.given || b.intro || b), 60)}”: ask it about another case`); }
}

/* Every number that the learner reads in a lesson: 11,460  11\\,460  0.5  −3  6.02 × 10²³  1/8 */
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹', NOT_SHOWN = new Set(['id', 't', 'sec', 'lab', 'lane', 'src', 'sums', 'more', 'claims', 'rules', 'checked', 'second', 'still', 'mins', 'needs', 'w', 'h', 'tol']);
function shownText(v, k) {
  if (v && ['bars', 'lines'].includes(v.t)) return [madeText(v), v.cap, v.series ? v.series.map(s => Array.isArray(s[1]) ? s[1].flat() : '') : ''].flat(3).join('\n') + '\n';
  if (typeof v === 'string') return v + '\n';
  if (typeof v === 'number') return k === 'num' ? v + '\n' : '';
  if (Array.isArray(v)) return v.map(x => shownText(x)).join('');
  return v && typeof v === 'object' ? Object.entries(v).map(([k, x]) => NOT_SHOWN.has(k) ? '' : k === 'svg' ? x.replace(/<[^>]*>/g, ' ') + '\n' : shownText(x, k)).join('') : '';
}
const WORDS = 'zero one two three four five six seven eight nine ten eleven twelve'.split(' ');
function numbersIn(s) {
  const t = s.replace(new RegExp(`\\b(${WORDS.join('|')})\\b`, 'gi'), x => ` ${WORDS.indexOf(x.toLowerCase())} `).replace(/[⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, x => '^' + [...x].map(c => c === '⁻' ? '-' : SUP.indexOf(c)).join('')).replace(/<sup>/g, '^').replace(/<\/?(?:p|br|b|i|em|strong|span|sup|sub|div|ul|ol|li|a|table|thead|tbody|tr|td|th|code|small|kbd|mark|h[1-6])(?=[\s/>])[^>]*>/g, ' ').replace(/−/g, '-')
    .replace(/(\d)(?:\{,\}|\\,|,|[\u00a0\u2009\u202f ])(?=\d{3}(?!\d))/g, '$1'), out = [];
  for (const m of t.matchAll(/(\d*\.?\d+)\s*(?:×|·|\\times|\\cdot)\s*10\^\{?(-?\d+)/g)) out.push(+m[1] * 10 ** +m[2]);
  for (const m of t.matchAll(/(\d+)\s*\/\s*(\d+)|\\frac\{(\d+)\}\{(\d+)\}/g)) out.push((m[1] ?? m[3]) / (m[2] ?? m[4]));
  for (const m of t.matchAll(/\d*\.?\d+/g)) out.push(+m[0]);
  return out;
}

/* A number after “about”, “roughly”, “around”, “≈” or “~” is rounded on purpose, and its digits say how far. It may differ from what is computed or found
   by half a unit of a digit that is surely written on purpose, a decimal or a last digit that is not 0, as rounding gives (“about 0.3” for 0.33, “about 3” for 3.4);
   by one unit of its last non-zero digit as long as that is within 5% (“about 28%” for 28.65%, “about 40%” for 38.6%, “about 1,000” for 987);
   and by 0.5% in any case. Zeros at the end of a whole number may be only places, so they never allow more than 5%: “about €207,000” allows 205,965 to 208,035,
   and €205,088 is “about €205,000”, while a copy that was not updated is not */
const ROUGH = /(?:\b(?:about|roughly|around|approximately|nearly|almost)\s+|[≈~∼]\s*|\\approx\s*)[$€£]?\s?(\d[\d.,\u00a0\u2009\u202f]*(?:\s*(?:×|·|\\times|\\cdot)\s*10\^?\{?[-−⁻⁰¹²³⁴⁵⁶⁷⁸⁹\d]+\}?)?)/gi;
/* u: one unit of the last non-zero digit written, and sure: true when that digit is a decimal or the last digit. 207,000: 1000, not sure. 0.30: 0.01. 2.5 × 10^5: 10,000 */
const unitOf = (w, x) => { const man = w.split(/\s*(?:×|·|\\times|\\cdot)/)[0].replace(/(\d)[,\u00a0\u2009\u202f ](?=\d{3}(?!\d))/g, '$1'), dec = man.match(/\.(\d+)$/), zeros = dec ? 0 : (man.match(/[1-9](0*)$/) || [, ''])[1].length, k = +man ? Math.abs(x / +man) : 1; return { u: (dec ? 10 ** -dec[1].length : 10 ** zeros) * k, sure: !!dec || !zeros }; };
const roughIn = s => [...String(s).matchAll(ROUGH)].map(m => { const w = m[1].replace(/[.,\s]+$/, ''), x = numbersIn(w)[0]; return { x, ...unitOf(w, x) }; }).filter(o => Number.isFinite(o.x));
const slackOf = (x, o) => Math.max(o.sure ? o.u / 2 : 0, Math.min(o.u, .05 * Math.abs(x)), .005 * Math.abs(x)), near = (x, v, o) => Math.abs(v - x) <= slackOf(x, o) * 1.0001;

/* A sum is looked for in all the texts of the lesson: one copy is enough. A number in an answer, a feedback, a card, a case or an exam that stands
   nowhere in what the learner is given may be a guess, or a copy that was not updated: “1.5 points” beside a sum of 1.6. It is named when it is
   written short (three digits or fewer: a number with more was computed by somebody), lies within 10% of a sum, and is not that sum rounded (81,500 for 81,498,
   250,000 for 245,609, but 60 is not 64).
   Wider, it names every other quantity of a lesson full of related numbers; factors near 1 (1.02, 0.98) are all near each other. A number that no sum is near is not seen: only a sum can check it */
const noTexts = q => (Array.isArray(q.no) ? q.no.map(n => Array.isArray(n) ? n.slice(1) : n) : Object.values(q.no || {})), answerOf = q => q.vary ? [] : [q.why, q.solution, q.points, q.num == null ? noTexts(q) : []];      // the feedback of a wrong number retells a wrong calculation
/* what the learner is given: the text, the questions with their options and numbers, the story of a case or a task. A number there is not a copy */
const givenOf = q => [q.q, q.opts, q.code, (q.items || []).map(i => i[0]), q.order, String(q.num ?? ''), Array.isArray(q.no) ? q.no.map(n => Array.isArray(n) ? String(n[0]) : '') : []];
/* the numbers of a calculation are its data: “9 / 59 ≈ 15%”, “€245,609 − €108,000 = €137,609” keep only 15 and 137,609 */
const results = t => t.replace(/−/g, '-').replace(/\d[\d,.]*/g, (m, i, all) => /[/×*+÷·-]\s*[$€£(]?\s*$/.test(all.slice(Math.max(0, i - 4), i)) || /^\s*%?\)?\s*(?:[/×*+÷·=]|-\s*[$€£(]?\d)/.test(all.slice(i + m.length, i + m.length + 6)) ? ' ' : m);
function nearSums(sums, fields, given) {
  const said = sums.map(([name, x, l, f]) => [name, Math.abs(x), l, (() => { try { return Math.abs(f()); } catch (e) { return NaN; } })()]).filter(([, x]) => x > 0), known = numbersIn(shownText(given)).map(Math.abs).flatMap(y => [y, y / 100, y * 100]);      // 15% given, 0.15 in the answer
  /* how far a written number may lie from what it rounds: half a unit of its last digit, 50 for 81,500. What the sum computes, rounded as written, is it too: 82.4 beside a sum of 82 that computes 82.41 */
  const half = x => { const [i, d] = String(x).split('.'); return .5 * 10 ** (d ? -d.length : i.replace(/0+$/, '').length > 1 ? i.match(/0*$/)[0].length : 0); }, same = (x, y) => Math.abs(x - y) <= half(x) * 1.0001;
  for (const [at, v] of fields) {
    const s = results(plain(shownText(v))), years = new Set(yearsIn(s).map(Number)), rough = roughIn(s);
    for (const x of new Set(numbersIn(s).map(Math.abs))) {
      if (Number.isInteger(x) && x <= 12 || String(x).replace('.', '').replace(/^0+|0+$/g, '').length > 3 || years.has(x) || said.some(([, y, , v]) => same(x, y) || same(x, v)) || known.some(y => same(x, y))) continue;
      const hit = said.find(([, y]) => Math.abs(x - y) <= NEAR * y && !(Math.abs(x - 1) < .1 && Math.abs(y - 1) < .1) && !rough.some(o => Math.abs(o.x - x) <= 1e-9 * x && near(o.x, y, o)));
      if (hit) warn(at, `${x} is within ${NEAR * 100}% of the sum “${hit[0]}”${hit[2] ? ` of ${hit[2]}` : ''}, ${hit[1]}, and stands nowhere else ${hit[2] ? 'in the case or task' : 'in the lesson'}: if it is the same quantity, write ${hit[1]}. If it is another one, add a sum that computes it${hit[2] ? ` to ${hit[2]}` : ''}`);
    }
  }
}
/* a lesson: its answers, feedback, cards, challenges and explanations against its sums */
const nearLesson = (w, l) => { const asks = l.blocks.flatMap((b, i) => b.t === 'ask' ? [[`block ${i + 1} (ask)`, b.q]] : b.t === 'ex' ? b.steps.flatMap(([, d], k) => [].concat(d).filter(x => x && x.t === 'ask').map(x => [`block ${i + 1} (ex), step ${k + 1}`, x.q])) : []), stem = b => b.t === 'ask' ? givenOf(b.q) : b.t === 'ex' ? b.steps.map(([h, d]) => [h, [].concat(d).map(x => x && x.t === 'ask' ? givenOf(x.q) : x)]) : b;
  nearSums(l.sums.map(([n, x, f]) => [n, x, undefined, f]), [...(l.challenges || []).map(c => [`challenge ${c.lab}`, c.a]), ...labTexts(l).map(([id, t]) => [`simulation ${id}`, t]), ...l.cards.map(c => [`card ${c.id}`, c.a]), ...l.quiz.map(q => [`quiz ${q.id}`, answerOf(q)]), ...asks.map(([at, q]) => [at, answerOf(q)]), ...EXPLAIN.filter(x => x.lesson === l.id).map(x => [`explain ${x.id}`, [x.answer, x.points]])].map(([at, v]) => [`${w}, ${at}`, v]),
    [l.title, l.idea, l.goals, l.blocks.map(stem), l.quiz.map(givenOf), l.cards.map(c => c.q), (l.challenges || []).map(c => c.q), l.situation]); };
const NEAR = .1;
/* what a simulation of the lesson tells the learner in words, beside the drawing: its blurb and its model. [[id, [blurb, model]], …] */
const labTexts = l => Object.entries(LABS).filter(([, v]) => v.lesson === l.id).map(([id, v]) => [id, [v.blurb, v.model].filter(x => typeof x === 'string')]);

/* ---------- claims: what the lesson says about the world, and where that comes from ---------- */
/* the fifth place “Via a tool: …”: the page was read only through a tool that summarises it, so it cannot be kept in a file and compared. Said to the user once, never fetched */
const VIA = /^\s*via a tool:\s*/i; let viaTool = 0;
const DOUBT = /\b(not confirmed|unconfirmed|not verified|unverified|could not (be )?(confirm|verif)|nobody has confirmed|no reliable source|uncertain|disputed)/i;
const NO_SOURCE = /\b(general|common) knowledge\b|\b(from|by) memory\b|\bwell[- ]known\b|\b(claude|chatgpt|gemini|language model)\b/i;
const YEAR = /(?:\b(?:in|of|since|until|by|from|between|after|before|around|and|to|january|february|march|april|may|june|july|august|september|october|november|december)|[(,–-])\s*(1\d{3}|20\d\d)\b(?!\s*(?:[%€$×·/=+]|people|patients|units|items|tasks|rows|words|bytes|steps|times|kg|m\b|km|s\b|ms|°|years|euros|dollars|pounds))/gi;
const FACT = /\b([Ss]tud(y|ies)|[Ss]urveys?|[Rr]esearchers?|[Ee]xperiments?|[Tt]rials?|[Mm]eta-analys[ie]s|[Ss]tatistics|[Hh]istorians?|[Ss]cientists?|[Ee]vidence)\b[^.]{0,60}\b(show|find|found|report|measure|suggest|estimat|agree|argue)|\b(was|were) (discovered|invented|founded|introduced|coined|abolished|signed|adopted|passed|born|executed|published)\b|\b(Act|Directive|Regulation|Convention|Statute|Constitution) (of|\(|\d)|\b(Article|Section|§) ?\d+|\baccording to\b|\b(law|statute) (requires|gives|forbids|allows|says)\b/;
const yearsIn = s => [...String(s).matchAll(YEAR)].map(m => m[1]);
const listed = new Set(LESSONS.flatMap(l => (Array.isArray(l.claims) ? l.claims : []).flatMap(c => String(c[0]).match(/\b(1\d{3}|20\d\d)\b/g) || [])));
const sentences = v => plain(String(v).replace(INERT, 'x').replace(/<[^>]*>/g, ' ')).split(/(?<=[.!?])\s+(?=[A-Z“"(])/);
function claimsOf(l, w) {
  const list = l.claims;
  if (!Array.isArray(list)) return err(w, 'claims is missing: list each statement about the world with the source that you compared it with, [statement, section, source, address, what the source says]. claims: [] only if everything here is defined, derived or computed on the page');
  if (list.length && !/^\d{4}-\d\d-\d\d$/.test(l.checked || '')) err(w, 'checked is missing: the day on which the claims were compared with their sources, 2026-12-24');
  if (list.length && !/^\d{4}-\d\d-\d\d: \S/.test(l.second || '')) warn(w, 'nobody but the author has checked the facts. Let a fresh agent or a person open the sources, then write second: \'YYYY-MM-DD: who, how many sources opened, what was corrected\'. If there is nobody, tell the user. Never invent a reader');
  if (l.checked && Date.now() - Date.parse(l.checked) > 400 * 864e5) warn(w, `the claims were checked on ${l.checked}: compare again what may have changed`);
  const text = sec => { const i = l.blocks.findIndex(b => b.t === 'h' && b.id === sec); if (i < 0) return ''; const j = l.blocks.findIndex((b, k) => k > i && b.t === 'h'); return shownText(l.blocks.slice(i, j < 0 ? undefined : j)); };
  const nums = numbersIn(shownText([l, EXPLAIN.filter(x => x.lesson === l.id), CASES, GLOSSARY.filter(g => g.lesson === l.id), labTexts(l).map(x => x[1])]));
  list.forEach((c, i) => {
    const [s, sec, from, url] = c, at = `${w}, claim ${i + 1} “${short(s, 40)}”`; if (!s) return err(at, 'has no statement'); hasSec(at, w, sec); texts(at, s);
    if (!from) { if (!DOUBT.test(text(sec))) err(at, 'has no source, and its section does not tell the learner. Search again, on the web too. What stays without a source is left out, or the text says beside it that it is not confirmed'); return; }
    if (VIA.test(c[4] || '')) { if (count(String(c[4]).replace(VIA, '')) < 4) err(at, 'after “Via a tool:” write the sentence as the tool relayed it'); else viaTool++; }
    else if (/^not opened/i.test(c[4] || '')) warn(at, 'nobody has opened its source, and the page tells the learner. Open it with source.mjs, outside the sandbox if that blocks the network. If it cannot be opened, tell the user');
    else if (/\b(not|never) (yet )?(been )?(opened|checked|verified|confirmed)\b|could not be (opened|reached|checked)|\bunverified\b|\boffline\b|\bsandbox\b/i.test(c[4] || '')) err(at, 'the fifth place says that nobody opened the source, but the learner sees a confirmed fact. Begin it with “Not opened”: then the page says so too');
    if (NO_SOURCE.test(from)) err(at, `“${from}” is not a source: name a page, a paper, a book, a law or a dataset that you have opened`);
    if (url ? !/^https?:\/\//.test(url) && !has(url) : !/\d/.test(from)) err(at, url ? 'the address does not work' : 'needs an address, or the page or paragraph of the book');
    if (/^https?:\/\/[^/]+\/?$/.test(url || '')) warn(at, `${url} is the front page of a site: give the page that says it`);
    if (url && !c[4]) warn(at, 'say in a few words what the source says about it (fifth place): whoever cannot has not opened it');
    const lost = /[“"].{8,}[”"]/.test(c[4] || '') ? [] : numbersIn(plain(s).replace(/\b[A-Z][A-Za-z]*-?\d+\S*/g, ' ').replace(/\b\d{1,2}(?= (January|February|March|April|May|June|July|August|September|October|November|December)\b)|\b(January|February|March|April|May|June|July|August|September|October|November|December) \d{1,2}\b/g, ' ')).filter(x => (x > 12 || x % 1) && !nums.some(y => Math.abs(x - y) <= 1e-9 * Math.abs(x))); if (lost.length) warn(at, `${lost.join(', ')} is not in the lesson: which number was checked?`);
  });
  /* one encyclopedia page behind most of the lesson: its errors become the errors of the lesson */
  { const web = list.map(c => c[3]).filter(u => /^https?:/.test(u || '')), ency = web.filter(u => /\bwikipedia\.org|britannica\.com|investopedia\.com/.test(u)), n = {}; web.forEach(u => { const k = u.split('#')[0]; n[k] = (n[k] || 0) + 1; }); const [top, k] = Object.entries(n).sort((a, b) => b[1] - a[1])[0] || ['', 0];
    if (web.length > 3 && ency.length > web.length / 2) warn(w, `${ency.length} of ${web.length} claims rest on an encyclopedia: open the works that it cites, and name those`); else if (web.length > 3 && k > web.length / 2) warn(w, `${k} of ${web.length} claims rest on one page, ${top}: find an independent source for what the lesson rests on`); }
  /* statements that look like facts and that no claim covers. “Section 4 adds a cost to every block” in a lesson on a paper says where something stands in the paper:
     it is passed over when the sources of the lesson are cited by section, none of them is a law, and nothing else in the sentence looks like a fact */
  const PLACE = /^(?:Section|§) ?\d+(?:\.\d+)*\b/, froms = list.map(c => String(c[2] || '')), paper = froms.some(f => /\bsections? \d|§ ?\d/i.test(f)) && !froms.some(f => /\b(act|code|law|statute|directive|regulation|constitution|treaty|convention|gdpr|u\.?s\.?c)\b/i.test(f));
  const places = s => { if (!paper || !PLACE.test(s)) return false; const rest = s.replace(PLACE, ''); return !/\d/.test(rest) && !FACT.test(rest) && !/\b(shows?|proves?|finds?|found|claims?|reports?|says?) that\b/i.test(rest); };
  const known = list.map(c => ({ sec: c[1], st: stems(c[0]), y: String(c[0]).match(/\b\d{3,4}\b/g) || [] })), missing = []; let sec = null;
  const look = (v, sec) => { for (const s of [v].flat(9).filter(x => typeof x === 'string').flatMap(sentences)) {
    const ys = yearsIn(s); if (!ys.length && (!FACT.test(s) || /\?[”"’)]*$/.test(s.trim()) || places(s))) continue; if (ys.length && ys.every(y => listed.has(y))) continue;
    const st = stems(s); if (!ys.length && known.some(k => { const n = [...k.st].filter(x => st.has(x)).length; return n >= 3 || n >= .4 * Math.min(k.st.size, st.size); })) continue; missing.push(s); } };
  l.blocks.forEach(b => { if (b.t === 'h') sec = b.id; else { look(b.t === 'real' ? [b.items.map(i => i.slice(0, 2)), b.habit] : words(b), sec); if (b.q) look([b.q.why, b.q.no], sec); } if (b.t === 'real') realOnes(b, sec); });
  if (SITE.real && !l.blocks.some(b => b.t === 'real')) err(w, 'site.js says real: true, and there is no real application (REAL): show two or three cases in which somebody really used this, with name, place or date, and a source. Section 7 of references/lesson-design.md');
  look([l.idea, l.cards.flatMap(c => [c.q, c.a]), l.quiz.map(q => q.why), labTexts(l).map(x => x[1])], null);
  function realOnes(b, sec) {
    const items = b.items || [], n = list.filter(c => c[1] === sec && c[2]).length; if (!items.length) err(`${w}, ${sec}`, 'REAL is empty');
    if (n < items.length) err(`${w}, ${sec}`, `${items.length} real applications, ${n} claims with a source in this section: each one needs its own. What nobody can confirm is an invented scenario, and belongs in a question or a case`);
    items.forEach(([name, s]) => { const t = plain(`${name}. ${s}`); if (!/\d/.test(t) && !/[^.!?:“"]\s+[A-Z][\p{L}&-]+/u.test(t)) warn(`${w}, ${sec}`, `“${short(name, 40)}” names nobody: who used it, where or when?`); if (count(s) < 12) warn(`${w}, ${sec}`, `“${short(name, 40)}”: say what they did with the idea, and what came of it`); });
  }
  const uniq = [...new Set(missing)]; if (uniq.length) warn(w, `${plural(uniq.length, 'statement looks', 'statements look')} like facts, and no claim covers them. Check them against a source and list them, or leave them out: ${uniq.slice(0, 6).map(s => `“${short(s, 70)}”`).join('; ')}${uniq.length > 6 ? `; and ${uniq.length - 6} more` : ''}`);
}
const plural = (n, a, b) => `${n} ${n === 1 ? a : b}`;

/* ---------- rules: what the lesson promises for every case, tried on every case ----------
   { s: the sentence as it stands in the lesson, sec, all: () => [cases], when: c => does it speak of this one?, then: c => does it hold?, show: c => 'the case in words' }
   or, where nothing can be computed, { s, sec, tried: 'who looked for which exceptions, and what they found' }, or { s, sec, untested: 'why' }: then the page tells the learner.
   Fewer than five cases are asked about only when the condition left some out: without one, all() is every case, and the list printed below shows them */
const tested = [], untested = [], MOSTLY = /\b(usually|mostly|most|often|nearly|almost|as a rule|habit|rule of thumb|start with|first try|exceptions?)\b/i;
function rulesOf(l, w) {
  const list = l.rules || [], letters = s => plain(s).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim(), whole = letters(shownText([l, GLOSSARY.filter(g => g.lesson === l.id), l.blocks.filter(b => b.t === 'lab' && LABS[b.id]).map(b => [LABS[b.id].blurb, LABS[b.id].model])]));
  if (!Array.isArray(list)) return err(w, 'rules is a list: rules: [{ s: \'the sentence\', sec, all, when, then, show }]');
  list.forEach((r, i) => {
    const at = `${w}, rule ${i + 1} “${short(r.s, 50)}”`; if (!r.s) return err(`${w}, rule ${i + 1}`, 'has no sentence (s)'); hasSec(at, w, r.sec);
    if (!whole.includes(letters(r.s))) err(at, 'does not stand in the lesson in these words. Copy the sentence: what is tested has to be what the learner reads');
    if (r.untested != null) { untested.push(`  ${l.id}: ${plain(r.s)} (${r.untested})`); if (count(r.untested) < 4) err(at, 'untested: say why nobody could test it'); return warn(at, 'nobody has tried to break it, and the page tells the learner'); }
    if (r.tried != null) { if (count(r.tried) < 8) err(at, 'tried: say who looked for which exceptions, where, and what they found'); return; }
    if (typeof r.all !== 'function' || typeof r.then !== 'function') return err(at, 'needs all: () => every case, and then: c => does the sentence hold? Where nothing can be computed: tried, or untested');
    /* “when: x > y, then: x > y” and “then: () => true” hold in every case, whatever the sentence says */
    const body = f => { const t = String(f), m = t.match(/^\s*(?:async\s*)?(?:\(\s*([\w$]*)[^)]*\)|([\w$]+))\s*=>\s*([^]*)$/); if (!m) return t.replace(/\s+/g, ''); const p = m[1] || m[2]; return (p ? m[3].replace(new RegExp(`(?<![\\w$.])${p.replace(/\$/g, '\\$&')}(?![\\w$])`, 'g'), '§') : m[3]).replace(/\s+/g, '').replace(/^\((.*)\)$/, '$1'); };
    if (/^(true|1|!0|\{return(true|1|!0);?\})$/.test(body(r.then)) || r.when && body(r.when) === body(r.then)) return err(at, 'its test repeats its own condition, so it can never fail and proves nothing. then has to work out, in another way, whether what the sentence promises really happens');
    const say = c => { try { return r.show ? String(r.show(c)) : JSON.stringify(c); } catch (e) { return '?'; } }; let n = 0, out = 0, bad = 0, first, left; const began = Date.now();
    try { for (const c of r.all()) { if (r.when && !r.when(c)) { out++; if (left === undefined || out % 997 === 0) left = c; continue; } n++; if (!r.then(c)) { bad++; if (first === undefined) first = c; } } } catch (e) { return err(at, `its test breaks: ${e.message}`); }
    if (Date.now() - began > 15000) console.log(`${at}: its test took ${Math.round((Date.now() - began) / 1000)} seconds. Names such as Math are slow in here: take them into constants, compute tables once.`);
    if (r.mostly != null) { const share = n ? (n - bad) / n : 0; if (!(r.mostly > 0 && r.mostly < 1)) err(at, 'mostly: the least share of cases in which it holds, such as 0.9'); else if (!n) err(at, 'its test never meets a case of which the sentence speaks'); else if (share < r.mostly) err(at, `holds in ${Math.floor(share * 100)}% of ${n} cases, less than its mostly says`); else { if (!MOSTLY.test(plain(r.s))) err(at, `holds in ${Math.floor(share * 100)}% of the cases, and the sentence does not say that there are exceptions (“usually”, “nearly always”, “a habit”), such as ${say(first)}`); tested.push(`  ${l.id}: “${short(r.s, 90)}” holds in ${Math.floor(share * 1000) / 10}% of ${n} cases.${bad ? ` Not for ${say(first)}: does the lesson say what to do there?` : (/\b(certainly|likely|probabl[ey]|chances?|odds|random(?:ly)?|in \d[\d,]* (?:cases|tries))\b|\b1 in \d/i.test(plain(r.s)) ? ' No exception in these cases: a chance this small needs more or rarer cases to show; keep the hedge if the exception is real.' : ' No exception in these cases: test more or rarer cases, or say it without “usually” if there truly is none.')}`); } return; }
    if (bad) err(at, `is false in ${bad} of ${n} cases, for example: ${say(first)}. Look for a mistake in the test first: an edge case, a rounding. If the test is right, correct the sentence wherever it stands`);
    else if (!n) err(at, 'its test never meets a case of which the sentence speaks: it proves nothing');
    else { tested.push(`  ${l.id}: “${short(r.s, 90)}” holds in ${n === 1 ? 'its only case' : `all ${n} cases`}.${out ? ` Its condition leaves out ${out}, such as ${say(left)}: does the sentence say so?` : ''}`); if (n < 5 && out) warn(at, `tried on ${plural(n, 'case', 'cases')} only: is that every case, or the examples of the lesson?`); }
  });
  const known = [...list.map(r => stems(r.s || '')), ...(Array.isArray(l.claims) ? l.claims : []).map(c => stems(c[0] || ''))], open = new Set();
  const look = v => [v].flat(9).filter(x => typeof x === 'string').flatMap(sentences).forEach(s => { if (!promises(s)) return; if (/\b(usually|often|mostly|sometimes|some|rarely|almost)\b|^\W*(always|never)\b/i.test(s)) return; const st = stems(s); if (st.size > 2 && !known.some(k => [...k].filter(x => st.has(x)).length >= .5 * Math.min(k.size, st.size))) open.add(s); });
  l.blocks.forEach(b => { if (['p', 'key', 'trap', 'ul', 'ol', 'form'].includes(b.t)) look(words(b)); if (b.t === 'ex') look(b.end); if (b.t === 'real') look(b.habit); }); look(l.cards.map(c => c.a)); look(l.idea);
  if (open.size) warn(w, `${plural(open.size, 'sentence promises', 'sentences promise')} something for every case, and nobody has looked for the exception: ${[...open].slice(0, 6).map(s => `“${short(s, 80)}”`).join('; ')}${open.size > 6 ? `; and ${open.size - 6} more` : ''}. List them in rules with a test, or say what limits them`);
}

/* ---------- what moves: a lesson has a simulation or an animation, or says why not ---------- */
const MOVES = /\b(increas|decreas|grow|shrink|rises?\b|falls?\b|faster|slower|over time|step by step|cycles?\b|spreads?\b|flows?\b|depends? on|proportional|feedback loop|then[^.]{3,60}then\b|chain of|leads? to|triggers?\b)/gi;
const quiet = [];
function movesOf(l, w) {
  const still = l.still && typeof l.still === 'object' ? l.still : {}, parts = new Map([[null, { lab: 0, form: 0, said: 0 }]]); let sec = null;
  if (l.still && typeof l.still !== 'object') err(w, "still is a list: still: { lesson: 'why nothing here can be shown by a simulation' }, or { section: 'why' }");
  for (const b of l.blocks) { if (b.t === 'h') { sec = b.id; parts.set(sec, { lab: 0, form: 0, said: 0 }); continue; } const p = parts.get(sec); if (b.t === 'lab') p.lab++; if (b.t === 'form') p.form++; if (b.t === 'ask' && b.q?.vary) p.vary = 1; p.said += (words(b).join(' ').match(MOVES) || []).length; }
  for (const [k, why] of Object.entries(still)) { if (k !== 'lesson') hasSec(`${w}, still`, w, k); if (count(why) < 5) err(w, `still, ${k}: too short. In five words or more: what the idea is, and why seeing it move adds nothing`); else quiet.push(`${w}${k === 'lesson' ? '' : ', ' + k}: ${why}`); }
  const labs = [...parts.values()].reduce((a, p) => a + p.lab, 0);
  if (!labs && !still.lesson) warn(w, "no simulation or animation, and no reason. Where something changes, depends on a value or happens in steps, section 6 of references/lesson-design.md says how to show it, also for history, law or language. Where nothing does, write still: { lesson: 'why' }: that is as good an answer");
  /* a section practised with questions made anew (vary: a run, a trace, a case each time) has its own movement: a written exam or a proof is learned so */
  (l.quiz || []).forEach(q => { if (q.vary && parts.has(q.sec)) parts.get(q.sec).vary = 1; });
  const teach = [...parts.keys()].filter(k => k && k !== 'real').length, excused = Object.keys(still).filter(k => k !== 'lesson' && !parts.get(k)?.vary).length;
  if (teach >= 3 && labs <= 1 && excused >= teach - 1) warn(w, `almost every section is excused with still while the lesson has only ${labs} simulation: check whether another concept changes, depends on a parameter, or runs in steps. A section practised with questions made anew (vary) does not count here`);
  const all = [...parts]; for (const [i, [k, p]] of all.entries()) { const near = p.lab || all[i - 1]?.[1].lab || all[i + 1]?.[1].lab; if (k && k !== 'real' && !near && !still[k] && !still.lesson && labs && (p.said >= 3 || p.form)) warn(`${w}, ${k}`, "describes something that changes or depends, and has no simulation or animation: add one, or say why not, still: { " + (/-/.test(k) ? `'${k}'` : k) + ": 'why' }"); }
}

/* ---------- lessons ---------- */
const TEMPLATE = [[SITE.name, 'Site name', 'name'], [SITE.key, 'site-name', 'key'], [SITE.title, 'What you learn here, in one line', 'title'], [SITE.lead, 'What is inside and what you do with it', 'lead'], [SITE.map, 'In which order to go, and where you can begin', 'map'], [(SITE.apply || [])[1], 'What the learner does outside the site', 'apply']].filter(([v, t]) => String(v || '').startsWith(t)).map(x => x[2]);
/* key is where the progress of every learner is stored: a warning never asks to change it, only says when it may be named */
{ const left = TEMPLATE.filter(k => k !== 'key'), key = TEMPLATE.includes('key'), never = 'Never change `key` once anybody has studied with the site: their progress is stored under it';
  if (left.length) warn('site.js', `still has the text of the template: ${left.join(', ')}. Write the site's own.${key ? ' `key` is still “site-name” too: give it the site\'s name only if nobody has studied with the site yet.' : ''} ${never}`);
  else if (key) warn('site.js', `still has the text of the template: key “site-name”. If nobody has studied with the site yet, give it the site's name, so that two sites in one browser keep their progress apart. ${never}`); }
for (const f of ['index.html', 'manifest.webmanifest']) if (has(f)) { const t = fs.readFileSync(path.join(root, f), 'utf8'); if (/Site name|One sentence that says what you learn/.test(t)) warn(f, 'still has the name or the description of the template'); else if (!t.includes(SITE.name)) warn(f, `does not contain the name of the site, “${SITE.name}”`); }
for (const m of html.matchAll(/<(?:script|link|img|iframe)\b[^>]*(?:src|href)="(https?:[^"]+)"/g)) warn('index.html', `loads ${m[1].slice(0, 60)}: it tells another server who is learning, and it fails offline`);
if (!/^[a-z0-9-]+$/.test(SITE.key)) err('site.js', 'key: use small letters, digits and hyphens');
if (LESSONS.length > 1 && LESSONS.some(l => l.id === 'base-rates' && l.title === 'What a positive test means')) warn('01-base-rates.js', 'the example lesson is still there: delete it, its simulation and its entries in shared.js');
/* a title in which no word belongs to the subject is an invented name or a slogan */
const inText = l => stems([l.short, l.idea, l.goals, l.blocks, l.quiz, l.cards].map(x => shownText(x || '')).join(' ')), foreign = (t, set) => { const s = [...stems(t)].filter(x => x.length > 3); return s.length && !s.some(x => set.has(x)); };
if (!TEMPLATE.includes('name') && foreign(SITE.name, new Set(LESSONS.flatMap(l => [...inText(l)])))) warn('site.js', `no word of the name “${SITE.name}” is used in the lessons: call the site what it teaches`);
LESSONS.forEach(l => { if (foreign(l.title, inText(l))) warn(l.id, `no word of the title “${short(l.title)}” is used in the lesson: does it say the topic?`); });
unique('lessons', LESSONS.map(l => l.id));
const PAGES = ['home', 'review', 'forms', 'labs', 'lab', 'test', 'progress', 'settings', 'glossary', 'main'], ACTIVE = new Set(['ask', 'say', 'lab', 'ex', 'try', 'walk']);
const seen = new Set(), rows = [];
for (const l of LESSONS) { const began = performance.now();
  const w = l.id, ids = secs.get(l.id);
  if (!/^[a-z0-9-]+$/.test(l.id) || PAGES.includes(l.id)) err(w, `the id must be small letters, digits or hyphens, and not the name of a page (${PAGES.join(', ')})`);
  if (!SITE.lanes[l.lane]) err(w, `the lane “${l.lane}” is not in site.js`);
  for (const k of ['title', 'short', 'idea', 'mins']) if (!l[k]) err(w, `${k} is missing`);
  const lost = ['goals', 'blocks', 'quiz', 'cards'].filter(k => !Array.isArray(l[k])); lost.forEach(k => err(w, `${k} is missing`)); if (lost.length) continue;
  (l.needs || []).forEach(n => { if (!secs.has(n)) err(w, `needs “${n}”, which does not exist`); else if (!seen.has(n)) err(w, `needs “${n}”, which comes later`); });
  seen.add(l.id);
  unique(`${w}, sections`, ids); unique(`${w}, quiz`, l.quiz.map(q => q.id)); unique(`${w}, cards`, l.cards.map(c => c.id));
  texts(w, [l.title, l.short, l.idea, l.goals.map(g => g[0]), l.blocks, l.quiz, l.cards, l.situation, l.challenges]);
  if (count(l.idea) > 40) warn(w, `the main idea has ${count(l.idea)} words: say it in one or two sentences`);

  if (l.goals.length < 2 || l.goals.length > 6) warn(w, `${l.goals.length} goals: three to five work best`);
  l.goals.forEach(([g, ...ss]) => { ss.length ? ss.forEach(s => hasSec(`${w}, goal “${short(g, 40)}”`, w, s)) : err(w, `the goal “${short(g, 40)}” names no section`); if (/^(understand|know|learn|be aware|appreciate|be familiar)\b/i.test(g)) warn(w, `the goal “${short(g, 40)}” cannot be checked: say what the learner can do`); });

  /* section by section: how long until the learner has something to do? */
  let sec = null, run = 0; const acts = new Map(ids.map(i => [i, 0])), n = { ask: 0, ex: 0, lab: 0, say: 0, try: 0 }, kinds = new Set(); let long = 0;
  const heads = [l.title, l.short || '', ...l.goals.map(g => g[0]), ...l.blocks.filter(b => b.t === 'h').map(b => b.text), ...l.blocks.filter(b => b.t === 'lab' && LABS[b.id]).flatMap(b => [LABS[b.id].title, LABS[b.id].blurb])];
  const flush = () => { if (run > 200) warn(`${w}, ${sec}`, `${run} words in a row without anything to do`); long = Math.max(long, run); run = 0; };
  l.blocks.forEach((b, i) => {
    const at = `${w}, ${sec || 'start'}, block ${i + 1} (${b.t})`;
    if (b.t === 'h') { flush(); sec = b.id; if (!/^[a-z0-9-]+$/.test(b.id || '')) err(at, 'H(text, id): the id must be small letters, digits or hyphens'); return; }
    wordy(at, words(b));
    if (n[b.t] != null) n[b.t]++;
    if (ACTIVE.has(b.t)) { flush(); acts.set(sec, (acts.get(sec) || 0) + 1); }
    else run += count([b.title, words(b)].flat().join(' '));
    if (b.t === 'ask') { question(at, b.q, 'text'); kindsOf(b.q).forEach(k => kinds.add(k === 'opts' && b.q.sound != null ? 'heard' : k)); if (!b.tag) { reveals(at, b.q, heads); toldAbove(at, b.q, l.blocks.slice(Math.max(0, i - 3), i).filter(x => ['p', 'key', 'trap', 'ul', 'ol'].includes(x.t)).map(words), commonOf(l.blocks)); } }
    if ((b.t === 'ul' || b.t === 'ol') && /[:：]\s*$/.test(plain(b.items[0] || '')) && b.items.length > 2 && !/[:：]\s*$/.test(plain(b.items[1]))) warn(at, `“${short(b.items[0], 40)}” introduces the list, but it stands in it as the first point: put it into a P above`);
    if (b.t === 'sound') sounds(at, b);
    if (b.t === 'fig') figure(at, b); if (MADE.includes(b.t)) picture(at, b);
    if (b.t === 'lab' && !LABS[b.id]) err(at, `the simulation “${b.id}” does not exist`);
    if (b.t === 'ex') b.steps.forEach(([, d], k) => [].concat(d).forEach(x => { if (x && x.t === 'sound') sounds(`${at}, step ${k + 1}`, x); if (x && x.t === 'ask') { question(`${at}, step ${k + 1}`, x.q, 'text'); if (x.q.make != null) err(`${at}, step ${k + 1}`, 'code to write has no place in a worked example: put it below, as a “your turn”'); } }));
    if (b.t === 'lab' && !b.opts?.task) warn(at, "a simulation without a task is only moved about: LAB('id', { task: 'what to find or to bring about, and to predict first' })");
    /* a task that asks for a prediction needs a place where the learner commits to it: the ASK just above, or a choice inside the simulation (motion.md, section 3) */
    if (b.t === 'lab' && english && predicts(plain(b.opts?.task || ''))) { const near = l.blocks[i - 1], above = near?.t === 'ask' && near.q.vary ? { t: 'ask', q: (() => { try { return { ...near.q, ...near.q.vary(RANDOM) }; } catch (e) { return near.q; } })() } : near, task = plain(b.opts.task), src = LABS[b.id] ? String(LABS[b.id].mount) : '';
      if (b.opts.predict) { if (LABS[b.id] && !/\bpredict\b/.test(src)) warn(`${w}, LAB ${b.id}`, 'passes predict: true, but its mount never reads opts.predict, so nothing asks: add if (opts.predict) with a choice inside the simulation'); }
      else if (!(above?.t === 'ask' && (above.q.opts || above.q.num != null))) warn(`${w}, LAB ${b.id}`, 'its task asks for a prediction, but nothing collects it: put an ASK with options just above it, or pass predict: true and ask inside the simulation');
      else if (AGAIN.test(task)) warn(`${w}, LAB ${b.id}`, `its task asks for a prediction again and again (“${short(task.match(AGAIN)[0], 30)}”), but the ASK above collects only one: pass predict: true and ask inside the simulation at each step, or ask for one prediction`);
      /* nothing earlier in the lesson may say the result: a sentence with two numbers of the task and one more (“a 3% fee costs 3% of the pot; charges of 1.8% cost 28%”), or, in its section, the words of the right option of the ASK that collects it */
      const given = new Set(marked(task)), told = given.size >= 2 && l.blocks.slice(0, i).filter(x => ['p', 'key', 'trap', 'ul', 'ol'].includes(x.t)).flatMap(x => words(x).flat(9)).filter(x => typeof x === 'string').flatMap(sentences).find(x => { const n = new Set(marked(x)); return [...given].filter(y => n.has(y)).length >= 2 && [...n].some(y => !given.has(y)); });
      if (told) warn(`${w}, LAB ${b.id}`, `the text above may already say what its task asks them to predict: “${short(told, 90)}”. Move it below the simulation`);
      if (above?.t === 'ask' && !above.tag) { const h = l.blocks.slice(0, i - 1).map(x => x.t).lastIndexOf('h'); toldAbove(`${w}, LAB ${b.id}`, above.q, l.blocks.slice(h + 1, i - 1).filter(x => ['p', 'key', 'trap', 'ul', 'ol'].includes(x.t)).map(words), commonOf(l.blocks)); } }
    if (b.t === 'ex' && b.steps.some(([h]) => /^\s*(\d+|step \d+)\s*[.):]/i.test(h))) warn(at, 'the page numbers the steps itself: take the numbers out of their titles');
    if (b.t === 'ex' && b.steps.length < 2) warn(at, 'a worked example with a single step hides the reasoning');
    if (b.t === 'table') b.rows.forEach(r => { if (r.length !== b.head.length) err(at, `a row has ${r.length} cells, the head has ${b.head.length}`); });
    if (b.t === 'walk') { const max = lines(b.code).length; b.steps.forEach(s => s.lines.flat().forEach(x => { if (x < 1 || x > max) err(at, `line ${x} is not in the code (${max} lines)`); })); }
    if (b.t === 'try') (b.files || []).forEach(f => { if (!has(f)) err(at, `${f} does not exist`); });
    if (b.t === 'raw') {
      for (const m of b.html.matchAll(/<img\b[^>]*>/g)) { if (!/\balt=/.test(m[0])) err(at, 'a picture without alt: use FIG'); const s = (m[0].match(/\bsrc="([^"]+)"/) || [])[1]; if (s && !/^(https?|data):/.test(s) && !has(s)) err(at, `the picture ${s} does not exist`); }
      if (/<script\b/i.test(b.html)) err(at, 'a script inside RAW never runs: make it a simulation');
    }
  });
  flush();
  for (const [s, k] of acts) if (!k && s !== 'real') warn(`${w}, ${s}`, 'nothing to do in this section: no question, example or simulation');
  if (!n.ask) err(w, 'no question inside the text');
  if (!n.ex && !(l.mins <= 15 && ids.length <= 3)) warn(w, 'no worked example');
  const own = [...l.blocks.filter(b => b.t === 'ask').map(b => b.q), ...l.quiz].filter(q => q.write != null || q.make), older = [n.say && 'SAY', EXPLAIN.some(x => x.lesson === l.id) && 'EXPLAIN', l.situation && 'situation'].filter(Boolean);
  if (!own.length && !older.length) warn(w, 'nothing to answer in your own words: give the quiz a question of the kind write');
  if (older.length) warn(w, `${older.join(', ')}: older forms of the same thing. They still work. In a new lesson use write, in the text or in the quiz`);
  twice(w, l);
  if (ids.length > 8) warn(w, `${ids.length} sections: two lessons would be easier to finish`);
  if (l.quiz.length < l.goals.length) warn(w, `${l.quiz.length} quiz questions for ${l.goals.length} goals`);

  l.quiz.forEach(q => { question(`${w}, quiz ${q.id}`, q, 'back'); kindsOf(q).forEach(k => kinds.add(k === 'opts' && q.sound != null ? 'heard' : k)); hasSec(`${w}, quiz ${q.id}`, w, q.sec); });
  const quiz = l.quiz.map(q => { try { return q.vary ? { ...q, ...q.vary(RANDOM) } : q; } catch (e) { return q; } });
  l.quiz.filter(q => !q.vary).forEach(q => repeats(`${w}, quiz ${q.id}`, q, l.blocks));
  const fixed = l.quiz.filter(q => q.num != null && q.calc && !q.vary), moving = l.quiz.some(q => q.vary); if (fixed.length && !moving) warn(w, `${fixed.map(q => q.id).join(', ')}: calculations with fixed numbers, and nothing in this quiz varies. In the review the learner recognises the result: give vary to the main method`);
  const same = l.quiz.filter(q => !q.vary && q.num == null && q.make == null), moves = l.quiz.some(q => { try { return q.vary && kindsOf({ ...q, ...q.vary(RANDOM) })[0] !== 'num'; } catch (e) { return true; } });
  if (l.quiz.length > 3 && same.length > 2 && !moves) warn(w, `none of the ${same.length} quiz questions about ideas has vary, so the review asks each in the same words every time, and after some weeks its look gives the answer. Give the two that matter most three or four situations that need the same idea and do not all have the same answer (${same.slice(0, 5).map(q => q.id).join(', ')})`);
  giveaways(w, l);
  const picks = quiz.filter(q => q.opts && q.sound == null).length; if (l.quiz.length > 3 && picks > l.quiz.length / 2) warn(w, `${picks} of ${l.quiz.length} quiz questions are multiple choice: at most half, because producing an answer trains more than recognising it${quiz.some(q => q.opts && q.sound != null) ? ' (those that ask to name a sound are not counted)' : ''}`);      // naming what you hear is producing it
  if (kinds.size === 1 && kinds.has('opts')) warn(w, 'every question is multiple choice: ask for a number, an order, a group or a sentence somewhere');
  wordy(`${w}, cards`, l.cards.flatMap(c => [c.q, c.a]));
  [...l.quiz, ...l.cards].forEach(x => { if (x.fixed != null && !/^\d{4}-\d\d-\d\d$/.test(x.fixed)) err(`${w}, ${x.id}`, "fixed is the day of the correction, '2027-01-11'"); });
  l.cards.forEach(c => { const at = `${w}, card ${c.id}`; hasSec(at, w, c.sec); if (!c.q || !c.a) err(at, 'needs q and a'); pointing(at, [c.q, c.a], false, 'back'); if (count(c.a) > 70) warn(at, `the answer has ${count(c.a)} words: one card, one idea`); if (/^(is|are|does|do|can|did|was|were|will|should)\b/i.test(c.q || '')) warn(at, 'yes or no is a coin toss: ask why, when or how'); });
  (l.challenges || []).forEach(c => { hasSec(`${w}, challenge ${c.lab}`, w, c.sec); pointing(`${w}, challenge ${c.lab}`, [c.q, c.a], false, 'back'); if (!LABS[c.lab]) err(w, `challenge: the simulation “${c.lab}” does not exist`); });
  if (n.lab && !(l.challenges || []).length) warn(w, 'has a simulation but no challenges: add at least one challenge so the simulation returns in the review as a task (predict first, then test)');
  if (l.situation) { hasSec(`${w}, situation`, w, l.situation.sec); pointing(`${w}, situation`, [l.situation.q, l.situation.a], false, 'back'); }
  /* numbers in the text, recomputed: sums: [['what it is', 64, () => 80 / 125 * 100]] */
  const mine = [...CASES.filter(c => (c.ideas || []).some(i => i[0] === l.id) || c.steps.some(q => (q.at || [])[0] === l.id)), ...EXAMS.flatMap(x => (x.tasks || []).filter(t => (t.at || []).some(a => a[0] === l.id)))];      // a sum may stand in a case or a task of an exam that names this lesson
  const prose = l.sums ? shownText([l, EXPLAIN.filter(x => x.lesson === l.id), mine]) : '', shown = numbersIn(prose), rough = roughIn(prose);
  (l.sums || []).forEach(([name, said, f]) => { const a = Math.abs(said), exact = shown.some(x => Math.abs(x - a) <= 1e-9 * a), r = rough.find(o => Math.abs(o.x - a) <= 1e-9 * a) || !exact && rough.find(o => near(o.x, a, o)); if (!exact && !r) err(`${w}, sum “${name}”`, `${said} is nowhere in the texts of the lesson: is another number written there?`); const d = (String(said).split('.')[1] || '').length, v = f(); if (!(Math.abs(v - said) <= .5 * 10 ** -d * 1.0001) && !(r && near(Math.sign(said) * r.x, v, r))) err(`${w}, sum “${name}”`, `the text says ${r ? `about ${said}` : said}, the computation gives ${v}${r ? (k => `: after “about”, “roughly”, “≈” or “~” the digits written say how far it may be, so about ${said} allows ${+(said - k).toPrecision(12)} to ${+(said + k).toPrecision(12)}. Write the number rounded from ${v}`)(slackOf(said, r)) : ''}`); });
  if (l.sums) nearLesson(w, l);
  claimsOf(l, w); rulesOf(l, w); movesOf(l, w); if (english) pointsBack(l);
  if (!(l.more || []).length) warn(w, 'no source or further reading (more)'); else l.more.forEach(m => { if (!/^https?:\/\//.test(m[1] || '') && !has(m[1] || '?')) err(w, `the source “${short(m[0])}” has no working address`); });
  const back = new Set([...l.quiz, ...l.cards].map(x => x.sec));
  l.goals.forEach(([g, ...ss]) => {
    if (!ss.some(s => back.has(s))) warn(w, `the goal “${short(g, 40)}” never comes back: no quiz question or card from “${ss.join('”, “')}”`);
    else if (/^(write|draft|compose|formulate|word)\b/i.test(g) && !quiz.some(q => q.write != null || q.make)) warn(w, `the goal “${short(g, 40)}” is about writing, but nothing in the quiz of this lesson makes the learner write: a “your turn” is asked once, only quiz questions return. Use write with vary, or make (with vary in JavaScript only)`);
  });
  /* a method practised once and never asked again: the calculation of a “your turn” whose section has no calculation in the quiz */
  { let sec = ''; const once = new Set(), calcSecs = new Set(); for (const b of l.blocks) { if (b.t === 'h' && b.id) sec = b.id; if (b.t === 'ask' && b.q.num != null && sec) { calcSecs.add(sec); if (b.tag && !l.quiz.some(q => q.sec === sec && (q.num != null || q.vary))) once.add(sec); } } for (const q of l.quiz) if (q.num != null && q.sec) calcSecs.add(q.sec); for (const s of once) warn(`${w}, ${s}`, 'its “your turn” is a calculation, but no quiz question of this section asks for one, so the method never returns: add one with vary'); if (n.ex < 2 && calcSecs.size >= 3) warn(w, `only ${n.ex} worked example for ${calcSecs.size} calculation sections: give each distinct method its own worked example`); }
  for (const s of ids) if (back.has(s) && s !== 'real' && !l.goals.some(g => g.slice(1).includes(s))) warn(`${w}, ${s}`, 'its questions return, but no goal names this section, so mistakes in it show nowhere: add it to a goal, [text, section, section]');
  for (const s of ids) if (!back.has(s) && s !== 'real' && acts.get(s) && !l.goals.some(g => g.slice(1).includes(s))) warn(`${w}, ${s}`, 'nothing of this section ever comes back: give it a quiz question or a card, or join it to another section');
  const gCount = GLOSSARY.filter(g => g.lesson === l.id).length;
  if (gCount < l.goals.length) warn(w, `only ${gCount} glossary ${gCount === 1 ? 'term' : 'terms'} for this lesson: add every technical term, keyword, acronym, or named method used here to GLOSSARY and link its first use with [[…]]`);
  const guess = Math.round(count(shownText([l.blocks, l.quiz])) / 160 + (n.ask + l.quiz.length) * .8 + n.ex * 1.5 + n.lab * 3 + (n.say + own.length) * 2 + n.try * 8);
  const rounded = Math.max(5, Math.round(guess / 5) * 5);
  if (Math.abs(l.mins - rounded) > Math.max(5, Math.round(rounded * .2))) warn(w, `mins says ${l.mins}, but it looks like about ${rounded}: people plan their evening with it`);
  took.push(guess);
  if (process.env.GUESS) console.log(w, l.mins, guess);
  rows.push([l.id, ids.length, n.ask, n.ex, l.blocks.filter(b => b.t === 'real').reduce((a, b) => a + (b.items || []).length, 0), n.lab, n.say, l.quiz.length, l.cards.length, (l.claims || []).length, long]);
  slow(`lesson ${l.id}`, began);
}

if (LESSONS.length > 1 && !LESSONS.at(-1).blocks.some(b => b.t === 'try')) warn(LESSONS.at(-1).id, 'the course ends without a task outside the site (TRY): what does the learner now do with their own material?');

/* a translated interface: what is missing or damaged in js/content/ui.js shows in English, or loses a number, and nobody who made the site sees it */
uiProblems(root).forEach(([bad, t]) => (bad ? err : warn)('js/content/ui.js', t));

/* the time the user agreed to, against what the lessons take */
{ const total = Math.round(took.reduce((a, b) => a + b, 0) / 5) * 5; if (SITE.agreed > 0 && total > SITE.agreed * 1.2) warn('time', `the user agreed to ${SITE.agreed} minutes, and the lessons take about ${total}: cut, or tell them before you hand over`); }

/* ---------- what is shared ---------- */
/* a simulation can be written before its lesson: the path of the plan says that the lesson is coming */
const planned = (() => { try { const f = planOf(root); return f ? plannedIds(fs.readFileSync(f, 'utf8')) : []; } catch (e) { return []; } })();
for (const [id, v] of Object.entries(LABS)) { const w = `simulation ${id}`; if (!secs.has(v.lesson)) { if (planned.includes(v.lesson)) warn(w, `lesson “${v.lesson}” is not written yet: the simulation is shown with it once it is`); else err(w, `belongs to “${v.lesson}”, which does not exist. If that lesson is still to be written, give it its row in the path of course-plan.md beside the site: until it is written, this is then a warning`); } if (!v.title || !v.blurb || typeof v.mount !== 'function') err(w, 'needs title, blurb and mount'); wordy(w, v.blurb); texts(w, v.blurb); texts(w, v.model); wordy(w, v.model); if (!v.model) warn(w, "has no model: say in one or two sentences what it computes and from which source, what it leaves out, and which numbers are invented. A constant chosen to make the picture work is an invented fact"); if (typeof v.mount === 'function') { if (args.includes('--labs')) { let last = '', n = 0; if (!headed.labs) { headed.labs = true; console.log('\n===== What each simulation says: in each state, after each button, and when its timers have run'); } console.log(`\nsimulation ${id}`); let presses = 0, changed = 0; const lr = runLab(site, id, (where, said) => { const press = /^after “/.test(where); presses += press; changed += said !== last; if (n++ < 80) console.log(`  ${where}: ${said === last && n > 1 ? '(says the same as before)' : said || '(no words)'}`); last = said; }); console.log(`  ${lr.errors.length ? `stopped: ${lr.errors[0]}` : `${presses ? plural(presses, 'button', 'buttons') + ' pressed' : 'no button to press'}, no error`}; what it says changed ${plural(Math.max(0, changed - 1), 'time', 'times')}${n > 80 ? `; the first 80 of ${n} states are shown` : ''}`); } const lr = runLab(site, id); controls.set(id, lr.labels || []); sliders.set(id, lr.controls || []); lr.errors.forEach(m => err(w, m)); lr.warnings.forEach(m => warn(w, m)); } }
alone();
LESSONS.forEach(l => { if (!Array.isArray(l.blocks)) return; (l.challenges || []).forEach(c => reach(`${l.id}, challenge ${c.lab}`, c.lab, c.q, c.a)); l.blocks.forEach(b => { if (b.t === 'lab' && b.opts?.task) reach(`${l.id}, LAB ${b.id}`, b.id, b.opts.task, ''); }); });
/* boxes with arrows, lit one after the other: fine for a real chain of steps, but nothing is seen of a curve, a ray or a texture */
{ const all = Object.keys(LABS).length, boxes = files.map(f => has(f) ? fs.readFileSync(path.join(root, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '') : '').join('\n').split(/\bLABS(?=[.[])/).slice(1).filter(s => /^(?:\.\w+|\[[^\]]+\])\s*=\s*STEPS\(/.test(s) && /\bflow:/.test(s)).length; if (boxes > 2 && boxes > all / 2) warn('simulations', `${boxes} of ${all} only light up boxes with words (STEPS with flow). Whoever moves them reads, and sees nothing change. Draw the thing itself with a mount of your own: the curve with its points, the ray and what it hits`); }
/* the home page: a short film of what the course is about. Sites with an older engine cannot show one */
if (SITE.preview) { const w = 'preview of the home page', { caption, alt, mount } = SITE.preview;
  if (!caption || !alt || typeof mount !== 'function') err(w, 'needs caption, alt and mount');
  else { if (count(caption) > 25) warn(w, `the caption has ${count(caption)} words: one short sentence in everyday words`); if (/\[\[/.test(caption)) warn(w, 'the caption uses a term of the course: whoever reads it knows none yet'); const r = runLab(site, null);
    /* it is a cover for somebody who knows nothing yet. Whether the scene means something, only a reader can tell: check.md */
    if (r.words.length > 1) warn(w, `${r.words.length} texts in the drawing (${r.words.slice(0, 5).map(x => `“${short(x, 20)}”`).join(', ')}): a scene that needs labels explains instead of presenting. Show something that a stranger recognises, with one everyday word at most (design.md, section 3)`);
    const caps = [...new Set([caption, ...r.words].join(' ').match(/\b[A-Z]{2,}\d*\b/g) || [])].filter(x => !SITE.name.includes(x)); if (caps.length) warn(w, `${caps.map(x => `“${x}”`).join(', ')}: whoever sees the home page for the first time does not know this abbreviation. Say it in everyday words`);
    r.errors.forEach(m => err(w, m)); r.warnings.forEach(m => warn(w, m.startsWith('“the moment”') ? 'nothing moves in the drawing: mount has to return t => { draw the moment t, from 0 to 1 }' : m)); }
} else if (has('js/components.js') && /function previewEl/.test(fs.readFileSync(path.join(root, 'js/components.js'), 'utf8'))) warn('home page', `${SITE.heroLab ? 'shows a simulation of a lesson, which means little to somebody new' : 'shows nothing of the subject'}: make SITE.preview in js/labs.js, a cover that a stranger understands (design.md, section 3)`);
if (SITE.heroLab && !LABS[SITE.heroLab]) err('site.js', `heroLab “${SITE.heroLab}” does not exist`);
GLOSSARY.forEach(g => { const own = [g.term, ...(g.aliases || [])].map(t => t.toLowerCase()); if (new Set(own).size < own.length) err(`glossary, ${g.term}`, 'an alias differs from the term only in capitals: leave it out, capitals do not count'); });
unique('glossary', GLOSSARY.flatMap(g => [...new Set([g.term, ...(g.aliases || [])].map(t => t.toLowerCase()))]));
GLOSSARY.forEach(g => { const w = `glossary, ${g.term}`; if (![g.term, ...(g.aliases || [])].some(t => used.has(t.toLowerCase()))) warn(w, 'no text links to it with [[…]]: is the term defined where the lesson uses it?'); if (!secs.has(g.lesson)) err(w, `the lesson “${g.lesson}” does not exist`); if (!g.def) err(w, 'has no definition'); texts(w, g.def); wordy(w, g.def); });
unique('explain', EXPLAIN.map(x => x.id));
EXPLAIN.forEach(x => { const w = `explain ${x.id}`; hasSec(w, x.lesson, x.sec); if ((x.points || []).length < 2 || !x.answer) err(w, 'needs points (3 to 6) and an answer'); pointing(w, [x.q, x.points, x.answer], false, 'back'); texts(w, x); wordy(w, [x.q, x.points, x.answer].flat()); });
unique('cases', CASES.map(c => c.id));
CASES.forEach(c => { const w = `case ${c.id}`; if (!c.wrap) err(w, 'needs wrap: what to take from it'); c.steps.forEach((q, i) => question(`${w}, step ${i + 1}`, q)); c.ideas.forEach(([l, s]) => hasSec(w, l, s)); if (new Set(c.ideas.map(i => i[0])).size < 2 && LESSONS.length > 1) warn(w, 'uses a single lesson: a case should make the learner choose between ideas'); texts(w, [c.story, c.steps, c.wrap, c.short]); c.story.forEach(b => wordy(w, words(b))); wordy(w, [c.short, c.wrap]); });
/* a case or a task of an exam: its answers against the sums of the lessons it names, a sum marked as from elsewhere */
const sumsOf = ids => LESSONS.filter(l => ids.includes(l.id)).flatMap(l => (l.sums || []).map(([n, x, f]) => [n, x, l.id, f]));
CASES.forEach(c => nearSums(sumsOf([...(c.ideas || []).map(i => i[0]), ...c.steps.map(q => (q.at || [])[0])]), c.steps.map((q, i) => [`case ${c.id}, step ${i + 1}`, answerOf(q)]), [c.story, c.short, c.steps.map(givenOf)]));
EXAMS.forEach(x => (x.tasks || []).forEach((t, i) => nearSums(sumsOf((t.at || []).map(a => a[0])), [[`exam ${x.id}, task ${i + 1}`, [t.solution, (t.points || []).map(p => p[0])]]], [t.q, t.story, t.code])));
unique('exams', EXAMS.map(x => x.id));
EXAMS.forEach(x => { const w = `exam ${x.id}`; if (!x.title || !(x.mins > 0) || !(x.tasks || []).length) return err(w, 'needs title, mins and tasks');
  x.tasks.forEach((t, i) => { const at = `${w}, task ${i + 1}`; if (!t.q || !(t.pts > 0) || !t.solution) err(at, 'needs q, pts and a solution'); const sum = (t.points || []).reduce((a, p) => a + p[1], 0); if (!(t.points || []).length) err(at, "needs points: [['what earns them', 3], …]"); else if (Math.abs(sum - t.pts) > 1e-6) err(at, `points add up to ${+sum.toFixed(6)}, pts says ${t.pts}`); if (!(t.at || []).length) err(at, 'needs at: [[lesson, section]], where the learner reads again'); else t.at.forEach(a => Array.isArray(a) ? hasSec(at, ...a) : err(at, 'at is a list of pairs: [[lesson, section]]')); texts(at, [t.q, t.story, t.points, t.solution]); wordy(at, t.q); repeats(at, { q: t.q, code: t.code }, LESSONS.flatMap(l => l.blocks)); }); });
unique('forms', ROSETTA.map(r => r.id));
ROSETTA.forEach(r => r.forms.forEach(f => hasSec(`forms ${r.id}, ${f.name}`, f.lesson, f.sec)));
IDEAS.forEach(i => i.at.forEach(([l, s]) => hasSec(`idea “${i.name}”`, l, s)));
if (deaf.size) warn(deaf.size === 1 ? [...deaf][0] : 'questions by ear', `${deaf.size === 1 ? 'a miss' : `in ${deaf.size} questions that play a sound, a miss`} cannot play what they chose beside what played: add heard, one sound for each option in their order${deaf.size > 1 ? ` (${[...deaf].slice(0, 5).join('; ')}${deaf.size > 5 ? '; …' : ''})` : ''}`);
if (open.length) warn('numbers', `nothing recomputes the answer of ${open.length === 1 ? open[0] : `${open.length} questions (${open.slice(0, 4).join('; ')}${open.length > 4 ? '; …' : ''})`}: add calc: () => … or vary`);
if (choice.odd > 2 && choice.odd / choice.yes > .5) warn('all questions', `in ${choice.odd} of ${choice.yes} yes-or-no questions the right option is the only “yes” or the only “no”: people learn to pick the odd one out`);
/* one long right option gives nothing away: a habit does */
if (lessonLong) {}      // said per lesson already
else if (choice.longest > 1 && choice.longest / choice.n > .34) warn('all questions', `the right option is clearly the longest in ${choice.longest} of ${choice.n}, and people learn to pick it. Give wrong options their reason too, as somebody who believes them would say it, instead of cutting the right one: ${choice.where.slice(0, 6).join('; ')}`);
/* a small difference in length, but in most of the questions, is a habit too. How many would it be by chance? */
else { const all = [...longs], hit = all.filter(([, t]) => t.hit / t.n > .5), by = all.reduce((a, [, t]) => a + t.by / t.n, 0), spread = Math.sqrt(all.reduce((a, [, t]) => a + t.by / t.n * (1 - t.by / t.n), 0)); if (all.length > 7 && hit.length > by + 2 * spread) warn('all questions', `the right option is the longest in ${hit.length} of ${all.length}, by chance it would be about ${Math.round(by)}: whoever picks the longest passes. Give the wrong options as much to say: ${hit.slice(0, 6).map(([x]) => x).join('; ')}`); }
/* the home page and the menu show the lessons by group: a group that begins again later puts lesson 4 under lesson 1 */
{ const order = LESSONS.map(l => l.lane), i = order.findIndex((k, j) => j && k !== order[j - 1] && order.slice(0, j).includes(k)); if (i > 0) warn('site.js', `lesson ${i + 1}, “${short(LESSONS[i].title, 40)}”, belongs to a group that began earlier, so the home page and the menu show it right after lesson ${order.lastIndexOf(order[i], i - 1) + 1}, before those that come first. Give the lessons of a group neighbouring places, or name the groups after the order of the course`); }
if (LESSONS.length > 2 && !CASES.length) warn('shared.js', 'no case that needs several lessons (CASES): the course has no end');
LESSONS.slice(0, -1).forEach(l => { if (!l.leads) warn(l.id, 'no leads: the open question that makes somebody want the next lesson'); });
CASES.forEach(c => { if (!c.steps.some(q => q.at)) warn(`case ${c.id}`, 'no step has at: [lesson, section], so a mistake does not bring that section back'); c.steps.forEach((q, i) => { if (q.at) hasSec(`case ${c.id}, step ${i + 1}`, ...q.at); }); });

/* years in the shared texts: a real case, a term with its origin */
{ const y = [...new Set([GLOSSARY.map(g => g.def), CASES.map(c => [shownText(c.story), c.wrap])].flat(9).filter(Boolean).flatMap(yearsIn))].filter(y => !listed.has(y)); if (y.length) warn('shared.js', `${y.join(', ')}: is this a real date? Then list it in the claims of the lesson it belongs to`); }

/* Does every address still answer, and does the page say it? The words quoted “…” in the fifth place of a claim have to stand on the page,
   and so do the years and larger numbers of the claim. A source made up afterwards, or a number remembered wrongly, seldom passes */
let netTold = 0;
if (args.includes('--links')) {
  process.stderr.write('  opening the addresses of the claims and sources…\n');
  const claims = LESSONS.flatMap(l => (l.claims || []).filter(c => !VIA.test(c[4] || '')).map(c => ({ l: l.id, s: c[0], u: c[3], said: String(c[4] || '') }))), urls = [...new Set([...claims.map(c => c.u), ...LESSONS.flatMap(l => [...(l.more || []).map(m => m[1]), ...l.blocks.filter(b => b.t === 'real').flatMap(b => b.items.map(i => i[2]))])].filter(u => /^https?:/.test(u || '')))], where = u => LESSONS.filter(l => JSON.stringify([l.claims, l.more, l.blocks.filter(b => b.t === 'real')]).includes(u)).map(l => l.id).join(', '); let ok = 0, read = 0, far = 0; const unsure = [], shut = new Set(), pages = new Map(), cut = new Map();
  const letters = new Map(), bare = x => { if (!letters.has(x)) letters.set(x, x.replace(/[^\p{L}\p{N}]+/gu, '')); return letters.get(x); };      // spaces, signs and raised numbers come out differently on every page: letters and digits decide
  await Promise.all(urls.map(async u => { const r = await source(u); if (r.gone) err(where(u), `${u} does not exist (${r.status})`); else if (r.ok) { ok++; pages.set(u, flat(r.text || '')); } else if (r.net) cut.set(u, r.why); else unsure.push(`${u} (${r.status})`); }));
  for (const c of claims.filter(c => /^https?:/.test(c.u || ''))) {
    if (cut.has(c.u)) { far++; continue; } if (!pages.has(c.u)) continue;      // not reached from here, or turned away: said below
    const t = pages.get(c.u), at = `${c.l}, claim “${short(c.s, 50)}”`; if (!t || t.length < (/doi\.org|pubmed/.test(c.u) ? 200 : 1500)) { shut.add(c.u); continue; } read++;      // a page of a few words builds itself in the browser, or asks for a login
    const quotes = [...c.said.matchAll(/[“"]([^“”"]{8,})[”"]/g)].map(m => m[1]), lost = quotes.filter(q => flat(q).split(/\s*(?:…|\.\.\.|\[[^\]]*\])\s*/).map(x => x.replace(/^[\s.,;:]+|[\s.,;:]+$/g, '')).some(x => bare(x) && !bare(t).includes(bare(x))));
    if (lost.length) warn(at, `the page does not contain the words “${lost[0].slice(0, 80)}”: open ${c.u} again and copy the sentence, or correct the claim`);
    const nums = numbersIn(t), rough = roughIn(plain(c.s)), gone = lost.length || quotes.length ? [] : numbersIn(plain(c.s).replace(/\b[A-Z][A-Za-z]*-?\d+\S*/g, ' ')).filter(x => (x > 12 || x % 1) && !nums.some(y => Math.abs(x - y) <= 1e-9 * Math.abs(x)) && !rough.some(o => Math.abs(o.x - x) <= 1e-9 * Math.abs(x) && nums.some(y => near(o.x, y, o))));
    if (gone.length) warn(at, `${gone.join(', ')} is not on the page ${c.u}. If you worked it out, quote what the page says, in “…”, in the fifth place. If not, the claim or its source is wrong`);
    /* whom the claim speaks of has to be on the page too: “Clark (2007) found” with a page that never names Clark */
    const names = [...new Set([...plain(c.s).matchAll(/(?<![.!?:]\s|^|[“"(])\b\p{Lu}[\p{Ll}’'-]{3,}/gu)].map(m => m[0].replace(/[’']s$/, '')))].filter(x => !/^(January|February|March|April|May|June|July|August|September|October|November|December|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)$/.test(x)), absent = names.filter(x => !t.includes(flat(x)));
    if (absent.length && absent.length >= names.length / 2) warn(at, `${absent.join(', ')} ${absent.length === 1 ? 'is' : 'are'} not named on the page ${c.u}: cite the page or the work that says it`);
    else if (!gone.length && !quotes.length) warn(at, 'quote the words of the source that carry it, in “…”, in the fifth place: then this check can compare them with the page');
  }
  /* claims from a book or from files of the user: their text, when they lie beside the site. A quotation can run over the end of a page, where a header stands between its halves */
  const books = claims.filter(c => c.u !== undefined && !/^https?:/.test(c.u || '') || c.u === undefined && c.said), mine = localTexts(root), all = books.length ? await mine : []; let found = 0;
  if (all.length) for (const c of books) {
    const at = `${c.l}, claim “${short(c.s, 50)}”`, quotes = [...c.said.matchAll(/[“"]([^“”"]{8,})[”"]/g)].map(m => m[1]);
    const stands = q => { const x = bare(q), w = q.split(/\s+/); return !x || all.some(d => d.bare.includes(x) || w.length > 7 && w.some((_, i) => i > 2 && i < w.length - 2 && d.bare.includes(bare(w.slice(0, i).join(' '))) && d.bare.includes(bare(w.slice(i).join(' '))))); };
    if (!quotes.length) { warn(at, `quote the words of the source that carry it, in “…”, in the fifth place: ${all.map(d => d.name).join(', ')} ${all.length === 1 ? 'lies' : 'lie'} beside the site, and this check can compare them`); continue; }
    const lost = quotes.filter(q => !flat(q).split(/\s*(?:…|\.\.\.|\[[^\]]*\])\s*/).every(stands)); if (lost.length) warn(at, `the words “${lost[0].slice(0, 80)}” stand in none of the sources beside the site (${all.map(d => d.name).join(', ')}): copy the sentence, or say it in your own words without quotation marks`); else found++;
  }
  if (books.length) console.log(all.length ? `Claims from books and files: ${found} of ${books.length} quotations stand in the sources beside the site.` : `${books.length} claims cite a book or a file that this check cannot read. Put it beside the site (PDF, text), or compare the words yourself and say so.`);
  const why = [...new Set([...cut.values()].map(v => v.replace(/ [\w.-]+\.[a-z]{2,}(:\d+)?$/i, '')))].join('; '), none = cut.size === urls.length;
  console.log(`Links: ${ok} of ${urls.length} answer. Hosts asked: ${[...contacted].sort().join(', ') || 'none'}, the hosts of the site's own addresses${[...contacted].some(h => /^(api\.openalex\.org|eutils\.ncbi\.nlm\.nih\.gov)$/.test(h)) ? ', and the open catalogues that give the abstract of a DOI or a PubMed page' : ''}.${cut.size ? (none ? ` The web could not be reached from Node: ${why}.` : ` ${cut.size} could not be reached from Node (${why}): ${[...cut.keys()].join('; ')}.`) + (proxied ? '' : ` HTTPS_PROXY is set, but Node ${process.versions.node} does not use it: Node 22.21 or newer does.`) : ''}${unsure.length ? ` Open these yourself, they turn scripts away or did not answer: ${unsure.join('; ')}` : ''}\nClaims compared with the text of their page: ${read} of ${claims.length - books.length}.${shut.size ? ` These answered without text that a script can read (a scan, a login, a page built in the browser), so open them yourself: ${[...shut].join('; ')}` : ''}\nThat the words stand on the page does not mean that the lesson draws the right conclusion from them.\n`);
  /* a computer without the web is no fault of the site, but nobody compared these quotations: it is said every time, and the user hears it */
  if (far) warn('sources', `${none ? 'the web could not be reached from Node' : `${cut.size} of ${urls.length} addresses could not be reached from Node`} (${why}), so the quoted words of ${plural(far, 'claim were', 'claims were')} not compared with their pages. Run this check where Node reaches the web, or open each page with a tool that can, keep the page itself in a file and compare with source.mjs --file. If neither can be done, tell the user`);
  netTold = far;
} else { const n = LESSONS.reduce((a, l) => a + (Array.isArray(l.claims) ? l.claims : []).filter(c => c[2] && !VIA.test(c[4] || '')).length, 0); if (n) console.log(`Not checked in this run: whether the sources of ${n} ${n === 1 ? 'claim' : 'claims'} say what is quoted. With --links this script opens them; check.mjs does it too.\n`); }

if (codeChecks.length) {
  /* one at a time: compilers that run side by side miss the time limit of a run */
  for (const { w, q, lang } of codeChecks) {
    const good = await runExercise({ ...q, lang }, q.solution, SITE.runners || {});
    if (good.missingRuntime) { warn(w, `cannot verify ${lang} exercise here: ${good.error}`); continue; }
    if (good.error) { err(w, `the solution does not run (${lang}): ${good.error}`); continue; }
    good.out.forEach((o, i) => { if (!o.ok) err(w, `the solution fails the test ${q.tests[i][0]}: it gives ${o.got}`); });
    const start = await runExercise({ ...q, lang }, q.make, SITE.runners || {});
    if (!start.error && start.out.every(o => o.ok)) err(w, 'the starting code already passes every test');
  }
}

/* a colour or size with a name that nobody defines comes out black, or as nothing, and in the dark it disappears */
{ const files = ['css/style.css', 'css/theme.css', 'js/labs.js', ...fs.readdirSync(path.join(root, 'js/content')).map(f => 'js/content/' + f), ...fs.readdirSync(path.join(root, 'js')).filter(f => f.endsWith('.js')).map(f => 'js/' + f)].filter((f, i, a) => has(f) && a.indexOf(f) === i), all = new Map(files.map(f => [f, fs.readFileSync(path.join(root, f), 'utf8')])), known = new Set([...all.values()].flatMap(t => [...t.matchAll(/(--[\w-]+)['"]?\s*[:,]/g)].map(m => m[1])));
  all.forEach((t, f) => new Set([...t.matchAll(/var\((--[\w-]*\w)\)/g)].map(m => m[1])).forEach(v => { if (!known.has(v)) warn(f, `var(${v}) is defined nowhere, so it has no colour or size. The names: references/design.md, section 4`); })); }

/* local/ is missing on purpose in a site for others: references/ai.md */
if (has('icon.svg') && has('manifest.webmanifest') && !iconsFit(root)) warn('icon.svg', 'its pictures for the phone are missing or older than it: node <skill>/scripts/make_icons.mjs <site>');
const old = outdated(root).filter(f => !LOCAL_FILES.includes(f) || has('local'));
if (old.length) warn('engine', `${old.join(', ')} ${old.length === 1 ? 'is' : 'are'} not as in this skill. The engine is copied, never rewritten: scripts/update_site.mjs brings it up to date`);

/* ---------- report ---------- */
const head = ['lesson', 'sections', 'questions', 'examples', 'real', 'labs', 'say', 'quiz', 'cards', 'claims', 'longest read'];
const wide = head.map((h, i) => Math.max(h.length, ...rows.map(r => String(r[i]).length)));
console.log([head, ...rows].map(r => r.map((c, i) => String(c)[i ? 'padStart' : 'padEnd'](wide[i])).join('  ')).join('\n') + '\n');
/* a warning that stays for a reason: a line of accepted-warnings.txt beside the site, “part of the warning  # why it stays” */
if (has('accepted-warnings.txt')) warn('accepted-warnings.txt', `lies inside the site, so it would be published with it: move it beside the site, into ${path.dirname(root)}`);
/* digits in a line stand for any digits: “61% of its words” stays accepted at 63%. A line that begins with the id of a lesson and a comma or colon,
   as the warnings do, accepts only the warnings of that lesson */
const accepted = [root, path.dirname(root)].map(d => path.join(d, 'accepted-warnings.txt')).filter(f => fs.existsSync(f)).map(f => fs.readFileSync(f, 'utf8')).join('\n').split('\n').map(l => l.match(/^([^#].*?)\s+#\s*(\S.*)$/)).filter(m => m && m[1].replace(/\s/g, '').length >= 12).map(([, a]) => {
  const re = new RegExp('^(?:[^:]{0,80}?[,:] )?' + a.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\d+/g, '\\d+')), id = (a.match(/^([a-z0-9-]+)[,:]/) || [])[1], own = id && secs.has(id);
  return w => (!own || w.startsWith(id + ',') || w.startsWith(id + ':')) && re.test(w); });
const READER = /nobody but the author has checked the facts|nobody has opened its source|nobody has tried to break it|could not be reached from Node/, LATER = /the course ends without a task|the course has no end/;
const stays = [...warnings].filter(w => !READER.test(w) && !w.startsWith('accepted-warnings.txt:') && accepted.some(fits => fits(w)));      // a missing reader is no matter of taste: it stays visible, and does not make --strict fail
stays.forEach(w => warnings.delete(w));
/* course-plan.md says that only the author checks: the missing reader of each lesson is one line for the user, not a warning on every run */
const authorAlone = (() => { try { const f = planOf(root); return !!f && authorOnly(fs.readFileSync(f, 'utf8')); } catch (e) { return false; } })(), unread = authorAlone ? [...warnings].filter(w => /nobody but the author has checked the facts/.test(w)) : [];
unread.forEach(w => warnings.delete(w));
errors.forEach(e => console.log('ERROR    ' + e));
warnings.forEach(e => console.log('WARNING  ' + e));
stays.forEach(e => console.log('ACCEPTED ' + e));
if (stays.length) console.log('\nLeft as they are, with a reason. Tell the user, in your words, each one and why:\n' + stays.map(w => '  ' + w).join('\n') + '\n');
if (quiet.length) console.log('\nWithout a simulation, by decision. Read each reason again:\n' + quiet.map(q => '  ' + q).join('\n') + '\n');
if (tested.length) console.log('\nRules tried on every case. Read each one with its condition:\n' + tested.join('\n') + '\n'); if (untested.length) console.log('\nRules that nobody has tried to break. Tell the user:\n' + untested.join('\n') + '\n');
const doubt = LESSONS.flatMap(l => (Array.isArray(l.claims) ? l.claims : []).filter(c => !c[2]).map(c => `  ${l.id}: ${plain(c[0])}`)); if (doubt.length) console.log('\nNot confirmed. Tell the user:\n' + doubt.join('\n') + '\n');
const unverified = [...warnings].filter(w => /nobody but the author has checked the facts/.test(w)).length, shut = [...warnings].filter(w => /nobody has opened its source|nobody has tried to break it/.test(w)).length, later = [...warnings].filter(w => LATER.test(w)).length, net = [...warnings].filter(w => /could not be reached from Node/.test(w)).length, otherWarns = warnings.size - unverified - shut - later - net;
if (errors.size || warnings.size) console.log('\nRepair every error and warning at its cause, then run this again. Accept a warning only if you tried and its cause cannot be repaired here: copy the whole warning into accepted-warnings.txt, beside the site, and write after “#” what you tried.');
console.log(`${errors.size} errors, ${warnings.size} warnings${unverified || shut || later || net ? ` (${unverified} missing second reader, ${shut ? `${shut} not opened or not tried, ` : ''}${net ? 'sources not reached from here, ' : ''}${later ? `${later} for the end of the course, ` : ''}${otherWarns} content/lab)` : ''}.`);
if (unverified) console.log(`Better: let a fresh reader check the facts (references/check.md, section 2). Otherwise:\nTell the user: nobody but me has checked the facts${unverified > 1 ? ` of ${unverified} lessons` : ''}.`);
if (unread.length) console.log(`Tell the user: nobody but me has checked the facts of ${unread.length === LESSONS.length && unread.length > 1 ? `the ${unread.length} lessons` : unread.map(w => w.split(':')[0]).join(', ')}.`);
if (netTold) console.log(`Tell the user: the sources of ${plural(netTold, 'claim', 'claims')} could not be opened from here, so nobody compared ${netTold === 1 ? 'its quotation' : 'their quotations'} with the page.`);
if (viaTool) console.log(`Tell the user: ${plural(viaTool, 'claim was', 'claims were')} read only through a tool that summarises pages: ${viaTool === 1 ? 'its' : 'their'} exact words were not compared.`);
{ const k = [...warnings].filter(w => /nobody has opened its source/.test(w)).length; if (k) console.log(`Tell the user: nobody opened the sources of ${plural(k, 'claim', 'claims')}; the page says so beside ${k === 1 ? 'it' : 'them'}.`); }
process.exit(errors.size || (args.includes('--strict') && otherWarns) ? 1 : 0);      // a reader who cannot be had is no reason to fail, but it is said every time
