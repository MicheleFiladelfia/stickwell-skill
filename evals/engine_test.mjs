#!/usr/bin/env node
/* Tests of the engine and the scripts, for whoever changes them:   node evals/engine_test.mjs
   Each line is something that was wrong once. The pages themselves: scripts/browser_check.mjs assets/starter */
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import { load, runLab, smallLetters } from '../scripts/load.mjs';

const root = new URL('../assets/starter/', import.meta.url), read = f => fs.readFileSync(new URL(f, root), 'utf8');
let now = Date.UTC(2027, 0, 4, 9), n = 0; const test = (name, f) => { try { f(); n++; } catch (e) { process.exitCode = 1; console.log(`FAILED  ${name}\n        ${e.message.split('\n').slice(0, 6).join('\n        ')}`); } };
class Clock extends Date { constructor(...a) { a.length ? super(...a) : super(now); } static now() { return now; } getTimezoneOffset() { return 0; } }
const noop = () => {}, fresh = () => {
  const ctx = vm.createContext({ console: { ...console, error: noop }, Date: Clock, localStorage: { getItem: () => null, setItem: noop }, addEventListener: noop, matchMedia: () => ({ matches: false, addEventListener: noop }), location: { hash: '' }, setTimeout, document: { documentElement: { dataset: {} }, addEventListener: noop, querySelector: () => null, querySelectorAll: () => [] } });
  for (const f of ['js/content/site.js', 'js/core.js', 'js/components.js', 'js/labs.js', 'js/content/01-base-rates.js', 'js/content/shared.js']) vm.runInContext(read(f), ctx);
  vm.runInContext('LESSONS[0].challenges.push({ lab: "screening", sec: "count", q: "second", a: "x" }); const refreshCounts = () => {}, cleanLook = () => ({}), applyLook = () => {}, plural = (n, w) => n + " " + w;' + read('js/memory.js') + ';globalThis.X = { S, ITEMS, ITEM, LESSONS, learn, grade, gradeQuiz, plan, today, plain, md, readNumber, looksLikeCode, siteReport, itemsOf, dueOf, mergeProgress }', ctx); return ctx.X;
};
const day = () => { now += 864e5; };
const X = fresh(), eq = (a, b) => assert.deepEqual(JSON.parse(JSON.stringify(a)), b);

test('numbers: one reading where there is only one', () => { eq(X.readNumber('0.015'), [0.015]); eq(X.readNumber('1,000,000'), [1000000]); eq(X.readNumber('1,234.5'), [1234.5]); eq(X.readNumber('−5/−2'), [2.5]); eq(X.readNumber('0,5'), [0.5]); eq(X.readNumber('5/16'), [0.3125]); eq(X.readNumber('3 or 9'), []); });
test('numbers: two readings where both are possible', () => { eq(X.readNumber('1,500'), [1.5, 1500]); assert(X.readNumber('30,000').includes(30000)); assert(X.readNumber('30 000').includes(30000)); });
test('plain text keeps code and formulas', () => { assert.equal(X.plain('Use ‹std::vector<int>› and <b>care</b>'), 'Use std::vector<int> and care'); assert.equal(X.plain('When $a < 15$ and $b > 20$, *stop*'), 'When a < 15 and b > 20, stop'); });
test('prose is not code', () => { for (const s of ['P(positive | disease) is the sensitivity', 'It takes O(n) steps', 'CO2(g) escapes', 'The proof(s) hold', 'Add log(n) to it', 'The closure of S is {S}, so S alone is no key. Add P to it, and {P, S} is one.']) assert.equal(X.looksLikeCode(s), false, s); for (const s of ['lo = mid + 1', 'print(total)', 'for (let i = 0; i < n; i++) {', 'SELECT name FROM t WHERE x = 1', 'return sum(xs)']) assert.equal(X.looksLikeCode(s), true, s); });
test('an item missed on four days rests, also when it is right again minutes later', () => { const Y = fresh(); Y.learn(Y.LESSONS[0]); const id = 'c:base-rates:how'; for (let d = 0; d < 4; d++) { day(); Y.grade(id, 0); if (!Y.S.cards[id].rest) Y.grade(id, 2); } assert.equal(Y.S.cards[id].rest, Y.today() + 7); });
test('an early or second answer does not lengthen the pause', () => { const t = X.today(); assert.equal(X.plan({ ivl: 30, due: t + 29, last: t - 1, n: 3, e: 2.5 }, 2).ivl, 30); assert.equal(X.plan({ ivl: 30, due: t + 29, last: t - 1, n: 3, e: 2.5 }, 3).ivl, 30); const c = X.plan({ ivl: 5, due: t + 10, last: t, n: 2, e: 2.5 }, 2); eq([c.ivl, c.due], [5, t + 10]); });
test('an answer on time lengthens it', () => { const t = X.today(); assert.equal(X.plan({ ivl: 4, due: t, last: t - 4, n: 3, e: 2.5 }, 2).ivl, 10); });
test('a card does not put off the questions of its section, a question does', () => { const Y = fresh(); Y.learn(Y.LESSONS[0]); day(); day(); const q = Y.S.cards['q:base-rates:dominate'], was = q.due; Object.assign(Y.S.cards['c:base-rates:why-rare'], { ivl: 40, last: Y.today() - 40, n: 3 }); Y.grade('c:base-rates:why-rare', 2); assert.equal(Y.S.cards['q:base-rates:dominate'].due, was); Object.assign(Y.S.cards['q:base-rates:lever'], { ivl: 40, last: Y.today() - 40, n: 3 }); Y.grade('q:base-rates:lever', 2); assert(Y.S.cards['q:base-rates:dominate'].due > was); });
test('two challenges in one simulation are two items', () => { assert(X.ITEM.has('l:base-rates:screening') && X.ITEM.has('l:base-rates:screening:2')); });
test('the report holds notes and missed questions, a copy brings notes along', () => { const Y = fresh(); Y.learn(Y.LESSONS[0]); day(); Y.grade('q:base-rates:lever', 0); Y.S.notes['q:base-rates:lever'] = { q: 'Of 1000 people', k: 'The answer looks wrong', t: 'why?', a: '50', l: 'base-rates', s: 'rare', d: Y.today() }; const r = Y.siteReport(); assert.match(r, /The answer looks wrong/); assert.match(r, /QUESTIONS MISSED/); const Z = fresh(); Z.mergeProgress(JSON.parse(JSON.stringify({ app: 'site-name', ...Y.S }))); assert.equal(Z.S.notes['q:base-rates:lever'].t, 'why?'); });
test('a simulation that uses $$ is seen to move', () => { const s = load(new URL('.', root).pathname); vm.runInContext(`LABS.g = { title: 'g', lesson: 'base-rates', blurb: 'b', mount(h) { const w = el('div', { role: 'img' }, el('i', { class: 'fill' })); h.append(w, sliderEl('Level', { min: 0, max: 9, value: 1, set: v => $$('.fill', w).forEach(x => { x.style.width = v + 'px'; }) })); } }`, s.ctx); eq(runLab(s, 'g'), { errors: [], warnings: [] }); });
test('small letters are found', () => { assert(Math.min(...smallLetters('<svg viewBox="0 0 800 300"><text font-size="14">x</text></svg>')) < 6); assert(Math.min(...smallLetters('<svg viewBox="0 0 360 300"><text font-size="13">x</text></svg>')) > 11); });
console.log(process.exitCode ? 'Some tests failed.' : `${n} tests passed.`);
