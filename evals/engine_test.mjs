#!/usr/bin/env node
/* Tests of the engine and the scripts, for whoever changes them:   node evals/engine_test.mjs
   Each line is something that was wrong once. The pages themselves: scripts/browser_check.mjs assets/starter */
import fs from 'node:fs';
import vm from 'node:vm';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { load, runLab, smallLetters, tolerance, uiProblems } from '../scripts/load.mjs';
import { planProblems } from '../scripts/plan.mjs';

const root = new URL('../assets/starter/', import.meta.url), read = f => fs.readFileSync(new URL(f, root), 'utf8');
let now = Date.UTC(2027, 0, 4, 9), n = 0; const test = async (name, f) => { try { await f(); n++; } catch (e) { process.exitCode = 1; console.log(`FAILED  ${name}\n        ${e.message.split('\n').slice(0, 6).join('\n        ')}`); } };
class Clock extends Date { constructor(...a) { a.length ? super(...a) : super(now); } static now() { return now; } getTimezoneOffset() { return 0; } }
const noop = () => {}, fresh = () => {
  const ctx = vm.createContext({ console: { ...console, error: noop }, Date: Clock, localStorage: { getItem: () => null, setItem: noop }, addEventListener: noop, matchMedia: () => ({ matches: false, addEventListener: noop }), location: { hash: '' }, setTimeout, document: { documentElement: { dataset: {} }, addEventListener: noop, querySelector: () => null, querySelectorAll: () => [] } });
  for (const f of ['js/content/site.js', 'js/core.js', 'js/components.js', 'js/labs.js', 'js/content/01-base-rates.js', 'js/content/shared.js']) vm.runInContext(read(f), ctx);
  vm.runInContext('LESSONS[0].challenges.push({ lab: "screening", sec: "count", q: "second", a: "x" }); const refreshCounts = () => {}, cleanLook = () => ({}), applyLook = () => {}, plural = (n, w) => n + " " + w;' + read('js/memory.js') + ';globalThis.X = { pitch, S, ITEMS, ITEM, LESSONS, learn, grade, gradeQuiz, plan, today, plain, md, readNumber, looksLikeCode, siteReport, itemsOf, dueOf, mergeProgress, dropWrongPast, fillState, repair, hashParts }', ctx); return ctx.X;
};
const day = () => { now += 864e5; };
const X = fresh(), eq = (a, b) => assert.deepEqual(JSON.parse(JSON.stringify(a)), b);

test('numbers: one reading where there is only one', () => { eq(X.readNumber('0.015'), [0.015]); eq(X.readNumber('1,000,000'), [1000000]); eq(X.readNumber('1,234.5'), [1234.5]); eq(X.readNumber('−5/−2'), [2.5]); eq(X.readNumber('0,5'), [0.5]); eq(X.readNumber('5/16'), [0.3125]); eq(X.readNumber('3 or 9'), []); });
test('numbers: two readings where both are possible', () => { eq(X.readNumber('1,500'), [1.5, 1500]); assert(X.readNumber('30,000').includes(30000)); assert(X.readNumber('30 000').includes(30000)); });
test('plain text keeps code and formulas', () => { assert.equal(X.plain('Use ‹std::vector<int>› and <b>care</b>'), 'Use std::vector<int> and care'); assert.equal(X.plain('When $a < 15$ and $b > 20$, *stop*'), 'When a < 15 and b > 20, stop'); });
test('notes have their frequencies', () => { assert.equal(Math.round(X.pitch('A4')), 440); assert.equal(X.pitch('E2').toFixed(1), '82.4'); assert.equal(X.pitch('Bb3').toFixed(1), X.pitch('A#3').toFixed(1)); assert.throws(() => X.pitch('H4')); });
test('prose is not code', () => { for (const s of ['P(positive | disease) is the sensitivity', 'It takes O(n) steps', 'CO2(g) escapes', 'The proof(s) hold', 'Add log(n) to it', 'The closure of S is {S}, so S alone is no key. Add P to it, and {P, S} is one.']) assert.equal(X.looksLikeCode(s), false, s); for (const s of ['lo = mid + 1', 'print(total)', 'for (let i = 0; i < n; i++) {', 'SELECT name FROM t WHERE x = 1', 'return sum(xs)']) assert.equal(X.looksLikeCode(s), true, s); });
test('an item missed on four days rests, also when it is right again minutes later', () => { const Y = fresh(); Y.learn(Y.LESSONS[0]); const id = 'c:base-rates:how'; for (let d = 0; d < 4; d++) { day(); Y.grade(id, 0); if (!Y.S.cards[id].rest) Y.grade(id, 2); } assert.equal(Y.S.cards[id].rest, Y.today() + 7); });
test('an early or second answer does not lengthen the pause', () => { const t = X.today(); assert.equal(X.plan({ ivl: 30, due: t + 29, last: t - 1, n: 3, e: 2.5 }, 2).ivl, 30); assert.equal(X.plan({ ivl: 30, due: t + 29, last: t - 1, n: 3, e: 2.5 }, 3).ivl, 30); const c = X.plan({ ivl: 5, due: t + 10, last: t, n: 2, e: 2.5 }, 2); eq([c.ivl, c.due], [5, t + 10]); });
test('an answer on time lengthens it', () => { const t = X.today(); assert.equal(X.plan({ ivl: 4, due: t, last: t - 4, n: 3, e: 2.5 }, 2).ivl, 10); });
test('a card does not put off the questions of its section, a question does', () => { const Y = fresh(); Y.learn(Y.LESSONS[0]); day(); day(); const q = Y.S.cards['q:base-rates:dominate'], was = q.due; Object.assign(Y.S.cards['c:base-rates:why-rare'], { ivl: 40, last: Y.today() - 40, n: 3 }); Y.grade('c:base-rates:why-rare', 2); assert.equal(Y.S.cards['q:base-rates:dominate'].due, was); Object.assign(Y.S.cards['q:base-rates:lever'], { ivl: 40, last: Y.today() - 40, n: 3 }); Y.grade('q:base-rates:lever', 2); assert(Y.S.cards['q:base-rates:dominate'].due > was); });
test('two challenges in one simulation are two items', () => { assert(X.ITEM.has('l:base-rates:screening') && X.ITEM.has('l:base-rates:screening:2')); });
test('a question whose key was wrong starts again once', () => { const Y = fresh(); Y.learn(Y.LESSONS[0]); day(); const id = 'q:base-rates:evidence'; Y.grade(id, 0); Y.S.notes[id] = { q: '', k: '', t: '', a: '', l: '', s: '', d: Y.today() }; day(); Y.ITEM.get(id).quiz.fixed = new Date(now).toISOString().slice(0, 10); Y.dropWrongPast(); assert.equal(Y.S.cards[id].miss, 0); assert(!Y.S.notes[id]); day(); Y.grade(id, 0); const m = Y.S.cards[id].miss; Y.dropWrongPast(); assert.equal(Y.S.cards[id].miss, m); });
test('the report holds notes and missed questions, a copy brings notes along', () => { const Y = fresh(); Y.learn(Y.LESSONS[0]); day(); Y.grade('q:base-rates:lever', 0); Y.S.notes['q:base-rates:lever'] = { q: 'Of 1000 people', k: 'The answer looks wrong', t: 'why?', a: '50', l: 'base-rates', s: 'rare', d: Y.today() }; const r = Y.siteReport(); assert.match(r, /The answer looks wrong/); assert.match(r, /QUESTIONS MISSED/); const Z = fresh(); Z.mergeProgress(JSON.parse(JSON.stringify({ app: 'site-name', ...Y.S }))); assert.equal(Z.S.notes['q:base-rates:lever'].t, 'why?'); });
test('a simulation that uses $$ is seen to move', () => { const s = load(new URL('.', root).pathname); vm.runInContext(`LABS.g = { title: 'g', lesson: 'base-rates', blurb: 'b', mount(h) { const w = el('div', { role: 'img' }, el('i', { class: 'fill' })); h.append(w, sliderEl('Level', { min: 0, max: 9, value: 1, set: v => $$('.fill', w).forEach(x => { x.style.width = v + 'px'; }) })); } }`, s.ctx); eq(runLab(s, 'g'), { errors: [], warnings: [] }); });
test('small letters are found', () => { assert(Math.min(...smallLetters('<svg viewBox="0 0 800 300"><text font-size="14">x</text></svg>')) < 6); assert(Math.min(...smallLetters('<svg viewBox="0 0 360 300"><text font-size="13">x</text></svg>')) > 11); });
test('a sum or a list is no number, a unit and a power of ten are fine', () => { for (const t of ['15 + 3', '15 * 2', '15 / 3 / 5', '15, maybe 20', '1,000,00', '1 2', '', 'abc', '1.2.3']) eq(X.readNumber(t), []); for (const [t, v] of [['15%', 15], ['15 kg', 15], ['15 m/s', 15], ['15 m/s²', 15], ['$30', 30], ['~30', 30], ['.5', .5], ['5.', 5], ['1e-3', .001], ['3 × 10^8', 3e8], ['3·10⁻²', .03], ['10^6', 1e6], ['1/2 cup', .5], ['-3', -3], ['37.5 °C', 37.5], ['12 people', 12], ["1'000'000", 1e6], ['1 234,5', 1234.5]]) eq(X.readNumber(t), [v]); });
test('a damaged state loses its bad part, not the site', () => { for (const bad of [{ cards: null }, { rev: null }, { cards: { x: null, y: { due: 5 } } }, { sure: {} }, { notes: { a: null } }, { read: { a: 3 } }, { done: [] }, { set: 'x' }]) { const s = X.fillState(JSON.parse(JSON.stringify(bad))); X.repair(s); eq(s.cards, {}); assert(Array.isArray(s.sure.y)); } const ok = { cards: { a: { ivl: 1, due: 9, last: 8, n: 1 } }, own: { q: { q: '', t: 'x', d: 1 } }, theme: 'dark' }, s = X.fillState(ok); eq(s.cards, ok.cards); eq(s.own, ok.own); assert.equal(s.theme, 'dark'); });
test('a right answer on the same day does not end the rest', () => { const Y = fresh(); Y.learn(Y.LESSONS[0]); const id = 'q:base-rates:lever'; for (let d = 0; d < 4; d++) { day(); Y.grade(id, 0); } const r = Y.S.cards[id].rest; assert.equal(r, Y.today() + 7); Y.gradeQuiz(id, true); assert.equal(Y.S.cards[id].due, r); Y.grade(id, 2); assert.equal(Y.S.cards[id].due, r); day(); Y.gradeQuiz(id, true); assert(!Y.S.cards[id].rest); });
test('whoever answers the corrected question keeps the answer, a second correction counts too', () => { const Y = fresh(), id = 'q:base-rates:evidence', iso = () => new Date(now).toISOString().slice(0, 10); Y.ITEM.get(id).quiz.fixed = iso(); Y.learn(Y.LESSONS[0]); Y.gradeQuiz(id, true); Y.dropWrongPast(); assert.equal(Y.S.cards[id].n, 1); day(); day(); Y.dropWrongPast(); assert.equal(Y.S.cards[id].n, 1); Y.ITEM.get(id).quiz.fixed = iso(); Y.dropWrongPast(); assert.equal(Y.S.cards[id].n, 0); delete Y.ITEM.get(id).quiz.fixed; });
test('smaller and larger signs are no tags', () => assert.equal(X.plain('Cost < 50 and gain > 10, <b>always</b>'), 'Cost < 50 and gain > 10, always'));
test('COUNT(*) is not italic', () => { assert(!/<em>/.test(X.md('COUNT(*) counts rows, COUNT(x) does not; SELECT *, COUNT(*)'))); assert.match(X.md('*this*'), /<em>this/); });
test('what a simulation says in each state can be read', () => { const s = load(new URL('.', root).pathname), said = []; runLab(s, 'screening', (w, t) => said.push(t)); assert(said.length > 5 && said.every(t => /PPV|No positives/.test(t))); });
test('a small number is not right by being small', () => { const s = load(new URL('.', root).pathname); for (const [x, ok, no] of [[1 / 250, 1 / 252, 1 / 200], [.015, .0153, .02], [1 / 3, .33, .36], [.1, .105, .12], [50, 51, 52], [.0875, .088, .09]]) { const t = s.ctx.slack(x); assert(Math.abs(ok - x) <= t && Math.abs(no - x) > t, String(x)); assert.equal(tolerance({ num: x, unit: 'm' }), t); } });
test('a bracket stays with its formula', () => { assert.match(X.md('light ($a/b$), then'), /<span class="nb">\(<math.*<\/math>\),<\/span>/); assert.match(X.md('see (‹x›).'), /see \(<code/); });
test('units of letters', () => { assert(Math.min(...smallLetters('<svg viewBox="0 0 360 300"><text font-size="1rem">x</text></svg>')) > 13); });
test('a rule is tried on every case, a sentence that promises too much is found', () => { const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sw-')); fs.cpSync(new URL('.', root).pathname, dir, { recursive: true }); const f = path.join(dir, 'js/content/01-base-rates.js'), was = fs.readFileSync(f, 'utf8'), out = more => { fs.writeFileSync(f, was.replace("    H('Low prevalence'", "    P('A square of a whole number is always even.'),\n    H('Low prevalence'").replace('  quiz: [', more + '\n  quiz: [')); return spawnSync(process.execPath, [new URL('../scripts/check_content.mjs', import.meta.url).pathname, dir], { encoding: 'utf8' }).stdout; };
  const rule = (s, rest) => `  rules: [{ s: '${s}', sec: 'count', ${rest} }],`, all = 'all: () => [1, 2, 3, 4, 5, 6, 7, 8], then: c => c * c % 2 === 0, show: c => `the number ${c}`';
  assert.match(out(''), /promises something for every case/); assert.match(out(rule('A square of a whole number is always even.', all)), /is false in 4 of 8 cases, for example: the number 1/); assert.match(out(rule('A square of a whole number is always even.', all + ', when: c => c % 2 === 0')), /holds in all 4 cases\. Its condition leaves out 4/); assert.match(out(rule('A square of a whole number is always even.', all + ', when: c => c > 9')), /it proves nothing/); assert.match(out(rule('Squares are even.', all)), /does not stand in the lesson/); assert.match(out(rule('A square of a whole number is always even.', all + ', mostly: .9')), /holds in 50% of 8 cases, less than/); assert.match(out(rule('A square of a whole number is always even.', all + ', mostly: .4')), /does not say that there are exceptions/); });
test('lost backslashes, an answer that never changes, feedback too many and boxes instead of drawings are found', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sw-')), B = '\\'; fs.cpSync(new URL('.', root).pathname, dir, { recursive: true });
  const f = path.join(dir, 'js/content/01-base-rates.js'), g = path.join(dir, 'js/labs.js'), was = fs.readFileSync(f, 'utf8'), labs = fs.readFileSync(g, 'utf8');
  const check = (blocks, quiz, more) => { fs.writeFileSync(f, was.replace("    H('Low prevalence'", () => `    ${blocks}\n    H('Low prevalence'`).replace('  quiz: [', () => '  quiz: [' + quiz)); fs.writeFileSync(g, labs + more); return spawnSync(process.execPath, [new URL('../scripts/check_content.mjs', import.meta.url).pathname, dir], { encoding: 'utf8' }).stdout; };
  const tex = ['text{bytes} = w', 'rho', 'nu', 'beta', 'frac{1}{n}', 'cdot h', 'approx 3', 'lambda'], forms = b => tex.map(s => `FORM('$${b}${s}$', 'x'),`).join(' ');
  const vary = n => `{ id: 'v', sec: 'count', vary: r => { const k = r.int(2, 90); return { q: 'What about ' + k + ' coins?', num: ${n}, calc: () => ${n}, no: [[-1, 'x'], [-2, 'y']], why: 'z' }; } },`;
  const opts = no => `ASK({ q: 'Which?', opts: ['one', 'two', 'three'], a: 0, no: ${no}, why: 'z' }),`;
  const three = how => ['a', 'b', 'c'].map(i => `\nLABS.${i} = STEPS({ title: '${i}', lesson: 'base-rates', blurb: 'b', model: 'm', ${how} });`).join('');
  const bad = check(forms(B) + opts("['', 'a', 'b', 'c']"), vary('7'), three("flow: ['A', 'B'], frames: [['1', 0, 'x'], ['2', 1, 'y']]"));
  assert.equal(bad.match(/has lost its backslashes/g)?.length, tex.length); assert.match(bad, /no has 4 texts for 3 answers/); assert.match(bad, /quiz v: vary changes the words, but the answer is “7”/); assert.match(bad, /3 of 4 only light up boxes/);
  const good = check(forms(B + B) + `FORM('$${B}${B}text{the fraction alpha times delta}$', 'x'),` + opts("['', 'a', 'b']"), vary('k'), three("bars: ['A', 'B'], frames: [['1', [1, 2], 'x'], ['2', [2, 1], 'y']]"));
  assert.match(good, /base-rates/); assert.doesNotMatch(good, /lost its backslashes|texts for 3 answers|vary changes the words|only light up boxes/); });
test('a question that points at the page is found, a number above a limit is not', () => { const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sw-')); fs.cpSync(new URL('.', root).pathname, dir, { recursive: true }); const f = path.join(dir, 'js/content/01-base-rates.js'), was = fs.readFileSync(f, 'utf8');
  const q = (id, text) => `{ id: '${id}', sec: 'count', q: '${text}', opts: ['one', 'two', 'three'], a: 0, no: ['', 'b', 'c'], why: 'z' },`;
  const quiz = q('place', 'In the model of the example, by what factor does it change?') + q('over', 'In the program above, what is printed?') + q('prev', 'In the previous section, which rate mattered most?') + q('sim', 'In this simulation, what happens at 1%?') + q('prior', 'What did the previous section show?') + q('own', 'What is printed in the following example?').replace('opts:', "code: 'x = 1', opts:") + q('bare', 'What is printed in the following example?') + q('sonata', 'In the last section of the sonata, which key returns?') + q('number', 'How low must the rate be for a value above 50%?') + q('below', 'Which line of the code below is wrong?').replace("opts:", "code: 'x = 1', opts:")
    + q('mean', 'Which numbers above the average are kept?') + q('dose', 'What happens to a dose given above 40 mg?') + q('start', 'Complete the code below.').replace("opts:", "write: 'x = ', opts:");
  fs.writeFileSync(f, was.replace('  quiz: [', () => '  quiz: [' + quiz).replace("    H('Low prevalence'", () => "    ASK({ q: 'In this model, what grows?', opts: ['one', 'two', 'three'], a: 0, no: ['', 'b', 'c'], why: 'z' }),\n    H('Low prevalence'"));
  const out = spawnSync(process.execPath, [new URL('../scripts/check_content.mjs', import.meta.url).pathname, dir], { encoding: 'utf8' }).stdout;
  assert.match(out, /quiz place: points at the page \(“of the example”\)/); assert.match(out, /quiz over: points at the page/); assert.match(out, /quiz prev: points at the page \(“In the previous section”\)/); assert.match(out, /quiz sim: points at the page \(“In this simulation”\)/); assert.match(out, /points at another place of the page \(“In this model”\)/); assert.match(out, /quiz prior: points at the page \(“the previous section”\)/); assert.match(out, /quiz bare: points at the page/); assert.doesNotMatch(out, /quiz (own|sonata|number|below|mean|dose|start): points/); });
test('the cold read gives the questions without the lesson, and lists what a reader could not tell', () => { const run = (...a) => spawnSync(process.execPath, [new URL('../scripts/blind_test.mjs', import.meta.url).pathname, new URL('.', root).pathname, ...a], { encoding: 'utf8' });
  const sheet = run('--cold', '1').stdout; assert.match(sheet, /Cold read, part 1 of \d/); assert.match(sheet, /Question 1\. /); assert.doesNotMatch(sheet, /A diagnostic test has two error parameters|key:/); assert.match(sheet, /of the site “[^”]+”: \S/);
  const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'sw-')), 'answers.txt'); fs.writeFileSync(f, '1: ? which test is meant\n'); const g = run('--cold', '--grade', f); assert.equal(g.status, 1); assert.match(g.stdout, /UNCLEAR  question 1 [^]*missing: which test is meant/); });
test('the preview of the home page is asked for, runs, and has to move', () => { const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sw-')); fs.cpSync(new URL('.', root).pathname, dir, { recursive: true }); const g = path.join(dir, 'js/labs.js'), was = fs.readFileSync(g, 'utf8');
  const check = more => { fs.writeFileSync(g, was + more); return spawnSync(process.execPath, [new URL('../scripts/check_content.mjs', import.meta.url).pathname, dir], { encoding: 'utf8' }).stdout; };
  const film = body => `\nSITE.preview = { caption: 'What is it?', alt: 'a ball', mount(h) { const c = el('circle', { r: 5 }); h.append(el('svg', { viewBox: '0 0 360 200' }, c)); return t => { ${body} }; } };`;
  assert.doesNotMatch(check(''), /preview|home page/); assert.doesNotMatch(check(film("c.setAttribute('cx', 300 * t);")), /preview|home page/);
  assert.match(check(film('')), /nothing moves in the drawing/); assert.match(check(film('nope();')), /preview of the home page[^]*nope/); assert.match(check(film("h.append(String(t / 0 - t / 0));")), /NaN/);
  assert.match(check('\ndelete SITE.preview;'), /shows nothing of the subject/); assert.match(check("\ndelete SITE.preview; SITE.heroLab = 'screening';"), /shows a simulation of a lesson/); });
test('deleted notes and exam date changes/removals survive mergeProgress', () => {
  const A = fresh(), B = fresh();
  A.S.notes['q:base-rates:lever'] = { q: 'q', k: 'k', t: 'note', a: '', l: 'base-rates', s: 'rare', d: A.today(), at: now };
  B.mergeProgress(JSON.parse(JSON.stringify({ app: 'site-name', ...A.S })));
  assert(B.S.notes['q:base-rates:lever']);
  delete B.S.notes['q:base-rates:lever']; B.S.notesDel['q:base-rates:lever'] = now + 5000;
  A.mergeProgress(JSON.parse(JSON.stringify({ app: 'site-name', ...B.S })));
  assert(!A.S.notes['q:base-rates:lever']); assert.equal(A.S.notesDel['q:base-rates:lever'], now + 5000);
  A.S.set.exam = '2027-02-10'; A.S.set.examAt = now + 1000;
  B.mergeProgress(JSON.parse(JSON.stringify({ app: 'site-name', ...A.S })));
  assert.equal(B.S.set.exam, '2027-02-10');
  B.S.set.exam = '2027-02-20'; B.S.set.examAt = now + 2000;
  A.mergeProgress(JSON.parse(JSON.stringify({ app: 'site-name', ...B.S })));
  assert.equal(A.S.set.exam, '2027-02-20');
  A.S.set.exam = ''; A.S.set.examAt = now + 3000;
  B.mergeProgress(JSON.parse(JSON.stringify({ app: 'site-name', ...A.S })));
  assert.equal(B.S.set.exam, '');
  A.S.done['base-rates'] = A.today(); A.S.doneAt['base-rates'] = now + 4000;
  B.mergeProgress(JSON.parse(JSON.stringify({ app: 'site-name', ...A.S })));
  assert.equal(B.S.done['base-rates'], A.today());
  delete B.S.done['base-rates']; B.S.learn['base-rates'] = 0; B.S.doneAt['base-rates'] = now + 5000;
  A.mergeProgress(JSON.parse(JSON.stringify({ app: 'site-name', ...B.S })));
  assert.equal(A.S.done['base-rates'], undefined);
  assert.equal(A.S.learn['base-rates'], 0);
});
await test('sync preserves unknown remote progress and disconnects across tabs', async () => {
  const store = new Map(), listeners = {};
  let patched = null;
  const remote = { 'site-name': { app: 'site-name', cards: { 'q:future:1': { ivl: 5, due: 20900, last: 20895, n: 2 } }, done: { future: 20895 }, learn: { future: 20895 }, days: {}, set: {} } };
  const ls = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
  store.set('site-name-sync', JSON.stringify({ token: 'tok', gistId: 'abc123', auto: true, lastAt: 0 }));
  const ctx = vm.createContext({
    console: { ...console, error: noop }, Date: Clock, localStorage: ls, navigator: { onLine: true },
    AbortController, Event: class { constructor(t) { this.type = t; } },
    addEventListener: (t, f) => { (listeners[t] ??= []).push(f); },
    removeEventListener: noop, dispatchEvent: noop, matchMedia: () => ({ matches: false, addEventListener: noop }),
    location: { hash: '' }, setTimeout, clearTimeout,
    document: { documentElement: { dataset: {} }, visibilityState: 'visible', addEventListener: noop, querySelector: () => null, querySelectorAll: () => [] },
    fetch: async (url, opts = {}) => {
      if (opts.method === 'PATCH') { patched = JSON.parse(JSON.parse(opts.body).files['stickwell-progress.json'].content); return { ok: true, status: 200, json: async () => ({ id: 'abc123' }) }; }
      return { ok: true, status: 200, json: async () => ({ id: 'abc123', files: { 'stickwell-progress.json': { content: JSON.stringify(remote) } } }) };
    }
  });
  for (const f of ['js/content/site.js', 'js/core.js', 'js/components.js', 'js/labs.js', 'js/content/01-base-rates.js', 'js/content/shared.js']) vm.runInContext(read(f), ctx);
  vm.runInContext('const refreshCounts = () => {}, cleanLook = () => ({}), applyLook = () => {}, plural = (n, w) => n + " " + w;' + read('js/memory.js') + '\n' + read('js/sync.js') + ';globalThis.SYNC = SYNC;', ctx);
  const r = await ctx.SYNC.now({ silent: true });
  assert.equal(r.ok, true);
  assert(patched['site-name'].cards['q:future:1'], 'unknown remote card must be preserved');
  assert.equal(patched['site-name'].done.future, 20895, 'unknown remote lesson must be preserved');
  store.delete('site-name-sync');
  (listeners.storage || []).forEach(f => f({ key: 'site-name-sync' }));
  assert.equal(ctx.SYNC.configured, false);
  assert.equal(store.has('site-name-sync'), false);
  store.set('site-name-sync', JSON.stringify({ token: 'tok', gistId: 'abc123', auto: false, lastAt: 0 }));
  (listeners.storage || []).forEach(f => f({ key: 'site-name-sync' }));
  ctx.fetch = async () => ({ ok: false, status: 403, headers: { get: k => k.toLowerCase() === 'x-ratelimit-remaining' ? '0' : null }, json: async () => ({ message: 'API rate limit exceeded' }) });
  const rl = await ctx.SYNC.now({ silent: true });
  assert.equal(rl.ok, false);
  assert.match(rl.error, /rate limit/i);
});
/* the interface: every text goes through tr(), stands in js/content/ui.js, and a damaged translation is named */
await test('every text that the engine shows is in ui.js', () => {
  const box = vm.createContext({}); vm.runInContext(read('js/content/ui.js') + ';globalThis.U = UI_STRINGS;', box);
  const used = new Set(); for (const f of fs.readdirSync(new URL('js/', root)).filter(f => f.endsWith('.js'))) for (const m of read('js/' + f).matchAll(/\btr\(\s*('(?:[^'\\\n]|\\.)*')/g)) used.add(vm.runInNewContext(m[1]));
  assert(used.size > 800, `only ${used.size} texts found`); assert.deepEqual([...used].filter(k => !Object.hasOwn(box.U, k)), []); assert.deepEqual(Object.keys(box.U).filter(k => box.U[k] !== k), []);
  /* sentences that would show in English on a translated site. What the AI is told, and the report for whoever makes the site, stay in English */
  const bare = /(?<!\btr\()'(?:[A-Z][a-z’]+ (?:[a-z’]+ ){2,}[^'\n]*[.?…])'/g; assert.deepEqual(['ai', 'components', 'app', 'remind', 'settings', 'sync', 'look'].flatMap(f => (read(`js/${f}.js`).replace(/\/\*[^]*?\*\//g, '').match(bare) || []).map(x => f + ': ' + x)), []); });
await test('a translated ui.js: lost placeholders, missing, unknown and English texts are named', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ui-')); fs.mkdirSync(path.join(dir, 'js/content'), { recursive: true }); const was = read('js/content/ui.js'), put = (s, lang = 'it') => { fs.writeFileSync(path.join(dir, 'js/content/ui.js'), s); fs.writeFileSync(path.join(dir, 'index.html'), `<html lang="${lang}">`); return uiProblems(dir); };
  assert.deepEqual(put(was, 'en'), []); assert.deepEqual(put(was.replace('  "Quiz": "Quiz",\n', ''), 'en'), []);      // an older English site: the key itself is shown
  const it = was.replace("UI_LANG = 'en'", "UI_LANG = 'it'").replace(/^(  "(?:[^"\\]|\\.)*": )"((?:[^"\\]|\\.)*)"/gm, '$1"$2 (it)"'); assert.deepEqual(put(it), []);
  const says = (a, b, lang) => { assert(it.includes(a), a); return put(it.replace(a, b), lang).map(([bad, t]) => (bad ? 'ERROR ' : '') + t).join('\n'); };
  assert.match(says('"{0} left (it)"', '"rimaste"'), /ERROR “\{0\} left” has \{0\}, its translation has none/); assert.match(says('"Best result: {0}%. (it)"', '"Migliore: {1}%"'), /ERROR .*has \{0\}, its translation has \{1\}/);
  assert.match(says('  "Quiz": "Quiz (it)",\n', ''), /1 texts are missing or empty and appear in English: “Quiz”/); assert.match(says('"Quiz": "Quiz (it)"', '"Prova": "Prova"'), /1 keys are not known to the engine: “Prova”/);
  assert.match(says('"Say the answer aloud first. (it)"', '"Say the answer aloud first."'), /1 texts are still in English/); assert.match(says("UI_LANG = 'it'", "UI_LANG = 'en'", 'en'), /UI_LANG still says English/); assert.match(says('"Quiz (it)"', '"Quiz (it)"', 'en'), /index\.html says lang="en"/); assert.match(says('"Quiz (it)",', '"Quiz (it)"'), /ERROR cannot be read/); });
await test('a lesson that is not done does not offer to finish, and texts of older translations are missed by name', () => {
  assert.match(read('js/app.js'), /d \? tr\('Finish'\) : tr\('Back to home'\)/); const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ui-')); fs.mkdirSync(path.join(dir, 'js/content'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'js/content/ui.js'), read('js/content/ui.js').replace("UI_LANG = 'en'", "UI_LANG = 'it'").replace(/^(  "(?:[^"\\]|\\.)*": )"((?:[^"\\]|\\.)*)"/gm, '$1"$2 (it)"').replace(/  "(Back to home|All \{0\})": .*\n/g, ''));
  assert.match(uiProblems(dir).map(x => x[1]).join(), /2 texts are missing.*“Back to home”, “All \{0\}”/); });
await test('the cover of the home page needs no labels and no abbreviations', () => { const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'co-')); fs.cpSync(new URL('.', root).pathname, dir, { recursive: true }); const g = path.join(dir, 'js/labs.js'), was = fs.readFileSync(g, 'utf8');
  const check = (caption, labels) => { fs.writeFileSync(g, was + `\nSITE.preview = { caption: '${caption}', alt: 'two locks', mount(h) { const c = el('circle', { r: 5 }); h.append(el('svg', { viewBox: '0 0 360 200' }, c, ${labels.map(x => `el('text', { 'font-size': 14 }, '${x}')`).join(', ')})); return t => { c.setAttribute('cx', 300 * t); }; } };`); return spawnSync(process.execPath, [new URL('../scripts/check_content.mjs', import.meta.url).pathname, dir], { encoding: 'utf8' }).stdout; };
  const bad = check('What keeps a secret safe when RSA falls?', ['RSA / ECC', 'Broken', 'PQC']); assert.match(bad, /3 texts in the drawing \(“RSA \/ ECC”, “Broken”, “PQC”\)/); assert.match(bad, /“RSA”, “ECC”, “PQC”: whoever sees the home page/); assert.doesNotMatch(check('Is the letter still safe?', ['Bank']), /preview of the home page/); });
await test('Open.sh starts the site, or says where it is when nothing can open it', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sh-')), site = path.join(dir, 'my site'), bin = path.join(dir, 'bin'); if (process.platform === 'win32') return; fs.mkdirSync(path.join(site, 'local'), { recursive: true }); fs.mkdirSync(bin);
  assert(fs.statSync(new URL('Open.sh', root)).mode & 0o100, 'Open.sh is not executable'); fs.copyFileSync(new URL('Open.sh', root), path.join(site, 'Open.sh')); fs.writeFileSync(path.join(site, 'local/ai.mjs'), ''); fs.writeFileSync(path.join(site, 'index.html'), '');
  const tool = (name, body) => { fs.writeFileSync(path.join(bin, name), '#!/bin/sh\n' + body + '\n', { mode: 0o755 }); }; for (const t of ['dirname', 'ls', 'sort', 'tail']) tool(t, `PATH=/usr/bin:/bin exec ${t} "$@"`);
  const run = () => spawnSync('/bin/sh', [path.join(site, 'Open.sh')], { encoding: 'utf8', env: { PATH: bin, HOME: dir }, cwd: dir }).stdout;
  if (!['/usr/local/bin', '/snap/bin', '/home/linuxbrew/.linuxbrew/bin'].some(d => fs.existsSync(path.join(d, 'node')) || fs.existsSync(path.join(d, 'xdg-open')))) { const out = run(); assert.match(out, /needs Node/); assert.match(out, /Open this file in your browser: .*my site\/index\.html/); }
  tool('xdg-open', `echo "$1" > "${dir}/opened"; echo noise`); tool('node', 'echo "node $1 in $(pwd)"'); assert.match(run(), /^node local\/ai\.mjs in .*my site\n$/); assert(!fs.existsSync(path.join(dir, 'opened')));
  fs.rmSync(path.join(site, 'local'), { recursive: true }); assert.equal(run(), ''); assert.equal(fs.readFileSync(path.join(dir, 'opened'), 'utf8').trim(), 'index.html'); });
/* six things that a finished-looking site can hide */
const copyOf = () => { const dir = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'six-')), 'site'); fs.cpSync(new URL('.', root).pathname, dir, { recursive: true }); return dir; };
const change = (dir, f, ...pairs) => { const p = path.join(dir, f); let t = fs.readFileSync(p, 'utf8'); for (const [a, b] of pairs) { assert(t.includes(a), `${f}: ${a.slice(0, 50)}`); t = t.replace(a, () => b); } fs.writeFileSync(p, t); };
const checked = (dir, ...more) => spawnSync(process.execPath, [new URL('../scripts/check_content.mjs', import.meta.url).pathname, dir, ...more], { encoding: 'utf8' }).stdout, LESSON1 = 'js/content/01-base-rates.js';
await test('the plan: what is open in it, and what it says against the site', () => {
  const L = [{ id: 'a', title: 'First', second: '2026-12-26: somebody', blocks: [{ t: 'lab', id: 'x' }] }, { id: 'b', title: 'Second', blocks: [] }];
  const plan = (yes, states, sims, checks) => `- **Path approved by the user:** ${yes}\n\n| # | id | Lesson | Simulation or animation | State |\n|---|---|---|---|---|\n| 1 | \`a\` | First | ${sims[0]} | ${states[0]} |\n| 2 | \`b\` | Second | ${sims[1]} | ${states[1]} |\n\n| Lesson | check_content | blind_test | second fact-check |\n|---|---|---|---|\n| 1. First | ${checks[0]} |\n| 2. Second | ${checks[1]} |\n`;
  assert.deepEqual(planProblems(plan('26 December, without lesson 3', ['tested by a reader', 'checked'], ['a cannon', 'none: a list of names'], ['0/0 | done | 5 sources opened', '0/1 | not run: no second agent here | not run: no second agent here']), L), []);
  const out = planProblems(plan('*(awaiting approval)*', ['planned', 'written'], ['a cannon + a table that fills', 'a slider'], ['pending | pending | pending', '0/0 | done | done']), L).join('\n');
  assert.match(out, /approval of the path is open/); assert.match(out, /lesson 1, “First”: its state in the plan is “planned”/); assert.match(out, /lesson 1, “First”: the plan promises 2 simulations .*the lesson has 1/); assert.match(out, /lesson 2, “Second”: the plan promises a simulation .*the lesson has none/);
  assert.match(out, /check_content, blind_test, second fact-check are open/); assert.match(out, /second reader checked the facts, and the plan says “pending”/); assert.doesNotMatch(out, /lesson 2, “Second”: its state/);
  assert(planProblems(fs.readFileSync(new URL('../assets/course-plan.md', import.meta.url), 'utf8'), L).length > 3, 'an empty plan passes'); });
await test('quotations: said when nobody compared them, and looked for in a file beside the site', () => {
  const dir = copyOf(); assert.match(checked(dir), /Not checked in this run: whether the sources of 2 claims/);
  change(dir, LESSON1, ["  claims: [", "  claims: [\n    ['Warm dough rises faster.', 'real', 'A book on bread, p. 12', '', '“Dough that stands in a warm place rises much faster than dough in the cold”'],\n    ['Salt slows the yeast.', 'real', 'A book on bread, p. 13', '', '“Salt always kills every yeast cell at once”'],\n    ['Rye has less gluten.', 'real', 'A book on bread, p. 14', '', 'says that rye has less'],"]);
  const none = checked(dir, '--links'); assert.match(none, /3 claims cite a book or a file that this check cannot read/); assert.doesNotMatch(none, /stand in none of the sources/);
  fs.writeFileSync(path.join(dir, '../bread.txt'), 'Chapter 1. ' + 'Flour and water make dough. '.repeat(20) + 'Dough that stands in a warm place rises\n\n12   A BOOK ON BREAD\n\nmuch faster than dough in the cold. Salt slows the yeast.'); const out = checked(dir, '--links');
  assert.match(out, /1 of 3 quotations stand in the sources/); assert.match(out, /“Salt slows the yeast\.”.*stand in none of the sources beside the site \(bread\.txt\)/); assert.match(out, /“Rye has less gluten\.”: quote the words/); assert.doesNotMatch(out, /“Warm dough rises faster\.”: the words/); });
await test('a rule whose test repeats its condition is found, one that computes is not', () => {
  const s = 'False positives dominate as soon as $(1 - \\\\pi)\\\\,\\\\alpha > \\\\pi s$.', rule = more => { const dir = copyOf(); change(dir, LESSON1, ["  sums: [", `  rules: [{ s: '${s}', sec: 'rare', all: () => [1, 2, 3, 4, 5, 6, 7], ${more} }],\n  sums: [`]); return checked(dir); };
  assert.match(rule('when: c => c > 2, then: x => (x > 2)'), /repeats its own condition/); assert.match(rule('then: () => true'), /repeats its own condition/); assert.doesNotMatch(rule('when: c => c > 2, then: c => c * c > 4'), /repeats its own condition|rule 1/); });
await test('a simulation without a picture is named, one with a drawing or a sound is not', () => {
  const lab = body => { const dir = copyOf(); fs.appendFileSync(path.join(dir, 'js/labs.js'), `\nLABS.extra = { title: 'Extra', lesson: 'base-rates', blurb: 'What changes?', model: 'Invented numbers.', mount(host) { const out = el('div'), draw = v => { ${body} }; host.append(sliderEl('Speed', { min: 0, max: 9, value: 2, set: draw }), out); draw(2); } };`); return checked(dir).split('\n').filter(x => /simulation extra/.test(x)).join('\n'); };
  assert.match(lab("out.replaceChildren(el('p', {}, 'It is ' + v), el('div', { style: `width:${v * 10}%;background:red` }));"), /shows no thing/);
  assert.doesNotMatch(lab("out.replaceChildren(el('svg', { viewBox: '0 0 360 100' }, el('circle', { cx: v * 30, cy: 50, r: 9 })));"), /shows no thing/); assert.doesNotMatch(lab("out.textContent = 'note ' + v; out.onclick = () => tones(null, 0, [v]);"), /shows no thing/); });
await test('the longest answer as a habit, and groups that break the order of the lessons', () => {
  const quiz = (long, vary) => Array.from({ length: 12 }, (_, i) => { const o = [i < long ? 'a red house here' : 'a red one', 'a blue house', 'a green door'], q = `q: 'Which one is number ${i}?', opts: ${JSON.stringify(o)}, a: 0, no: ['', 'b', 'c'], why: 'z'`; return `{ id: 'x${i}', sec: 'count', ${vary ? `vary: r => ({ ${q} })` : q} },`; }).join('\n');
  for (const vary of [false, true]) { const at = n => { const dir = copyOf(); change(dir, LESSON1, ['  quiz: [', '  quiz: [' + quiz(n, vary)]); return checked(dir); }; assert.match(at(11), /right option is (clearly )?the longest in/); assert.doesNotMatch(at(4), /right option is (clearly )?the longest in/); }
  const lanes = order => { const dir = copyOf(); change(dir, 'js/content/site.js', ["lanes: { basics: 'Basics' }", "lanes: { basics: 'Basics', more: 'More' }"]); change(dir, 'index.html', ['<script src="js/content/shared.js">', '<script src="js/content/02-more.js"></script>\n<script src="js/content/shared.js">']);
    fs.writeFileSync(path.join(dir, 'js/content/02-more.js'), order.map((k, i) => `addLesson({ id: 'l${i}', lane: '${k}', title: 'Number ${i + 2}', mins: 10, short: 's', idea: 'i', goals: [['g', 'a']], blocks: [H('A', 'a'), P('t')], quiz: [], cards: [], claims: [] });`).join('\n')); return checked(dir); };
  assert.match(lanes(['more', 'basics']), /lesson 3, “Number 3”, belongs to a group that began earlier.*right after lesson 1/); assert.doesNotMatch(lanes(['basics', 'more', 'more']), /belongs to a group that began earlier/); });
await test('the example of an event passes the checks', () => { const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ev-')); fs.cpSync(new URL('.', root).pathname, dir, { recursive: true });
  fs.appendFileSync(path.join(dir, 'js/labs.js'), '\n' + fs.readFileSync(new URL('../references/example-event-lab.js', import.meta.url), 'utf8').replace("lesson: 'stopping-distance'", "lesson: 'base-rates'"));
  const f = path.join(dir, 'js/content/01-base-rates.js'); fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace("    TRAP('Correlated errors'", "    LAB('braking', { task: 'Find the highest speed that still stops on a wet road.' }),\n$&"));
  const out = spawnSync(process.execPath, [new URL('../scripts/check_content.mjs', import.meta.url).pathname, dir], { encoding: 'utf8' }).stdout; assert.match(out, /base-rates +4 +3 +2 +2 +2/); assert.doesNotMatch(out, /braking|ERROR/); });
console.log(process.exitCode ? 'Some tests failed.' : `${n} tests passed.`);
