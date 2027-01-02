#!/usr/bin/env node
/* Can somebody who has only the site answer its questions? The author cannot tell: they know the subject.
   A reader without your context (a fresh agent that has not been given this conversation, or a person) works through a lesson one question at a time:

     node blind_test.mjs path/to/site                    the lessons and their number of parts
     node blind_test.mjs path/to/site LESSON 1           the text up to the first question, and the question. Then 2, 3, … to the quiz
     node blind_test.mjs path/to/site LESSON --grade answers.txt

   The text after a question often holds its answer, so the reader answers each part before opening the next.
   The last part holds what the review asks later: cards, challenges, explanations, the situation. They have no key: --grade prints the model answers to compare.
   answers.txt has one line for each question:   3: B     and optionally   3: B ? the reason why it was hard

   The cold read asks something else: does a question say what it asks, for somebody who does not have the page? The reader above cannot tell,
   having just read the lesson. This one knows the subject and has NOT read it. Every question stands alone and shuffled, as in the review:

     node blind_test.mjs path/to/site --cold 1                    all lessons, part 1, then 2, 3 …
     node blind_test.mjs path/to/site LESSON --cold 1             the questions of one lesson
     node blind_test.mjs path/to/site [LESSON] --cold --grade answers.txt */
import fs from 'node:fs';
import path from 'node:path';
import { load, seeded, starterOnly, runCode, lines, kindsOf, tolerance, promises } from './load.mjs';
import { runExercise, normalizeLang } from '../assets/starter/local/code.mjs';
import { saveReview } from './plan.mjs';

const args = process.argv.slice(2), root = path.resolve(args[0] || '.'); starterOnly(root);
const { D, ctx, reseed } = load(root, (w, t) => console.log(`ERROR    ${w}: ${t}`));
const { SITE, LESSONS, CASES, EXAMS, LABS, EXPLAIN, INERT, plain, RUNNER, madeText } = D;
/* the same order on every run, so that A means the same thing when the answers are graded */
const tools = key => { const r = seeded(key), pick = a => a[Math.floor(r() * a.length)]; return { int: (a, b) => a + Math.floor(r() * (b - a + 1)), pick, shuffle: a => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; } }; };
const text = s => String(s ?? '').replace(INERT, (_, code, tex) => code != null ? '`' + code + '`' : '$' + tex.replace(/\\hue\{?\d\}?/g, '') + '$').replace(/\[\[(?:[^\]|]+\|)?([^\]]+)\]\]/g, '$1').replace(/\{[#a-z0-9:-]+\|([^}]+)\}/g, '$1').replace(/<\/?[a-z][^>]*>/gi, ' ');
const numbered = code => '```\n' + lines(code).map((l, i) => `${String(i + 1).padStart(3)}  ${l}`).join('\n') + '\n```';
const L = i => String.fromCharCode(65 + i);

function block(b) {
  const list = v => [].concat(v || []).map(x => typeof x === 'string' ? text(x) : block(x)).join('\n\n');
  switch (b.t) {
    case 'h': return '## ' + text(b.text);
    case 'h3': return '### ' + text(b.text);
    case 'p': case 'key': return text(b.s);
    case 'trap': return `${text(b.title)}. ${text(b.s)}`;
    case 'ul': case 'ol': return b.items.map(i => '- ' + text(i)).join('\n');
    case 'form': return text(b.f) + (b.note ? '\n' + text(b.note) : '');
    case 'fig': return `[Figure: ${b.alt}] ${text(b.cap)}`;
    case 'sound': return `[Sounds to compare: ${b.list.map(x => x[0]).join(', ')}] ${text(b.cap)}`;
    case 'table': return [b.head, ...b.rows].map(r => r.map(text).join(' | ')).join('\n');
    case 'code': return numbered(b.src);
    case 'walk': return [text(b.title), text(b.intro), numbered(b.code), ...b.steps.map(s => `- lines ${s.lines.map(r => [].concat(r).join('–')).join(', ')}: ${text(s.h)}. ${text(s.d)}`)].join('\n');
    case 'tabs': return b.tabs.map(t => `${t.name}: ${text(t.s)}${t.code ? '\n' + numbered(t.code) : ''}`).join('\n\n');
    case 'ex': return [`Worked example: ${text(b.title)}`, list(b.given), ...b.steps.map(([h, d], i) => `${i + 1}. ${text(h)}: ${list(d)}`), text(b.end)].filter(Boolean).join('\n');
    case 'lab': return LABS[b.id] ? `[Simulation, not available here: ${LABS[b.id].title}. ${text(LABS[b.id].blurb)}${b.opts?.task ? ' Task: ' + text(b.opts.task) : ''}]` : '';
    case 'try': return [`To do outside the site: ${text(b.title)}`, text(b.intro), b.cmd || '', ...b.steps.map(([w, t, see]) => `- ${w}. ${text(t)}${see ? ' (The expected result stays closed on the page.)' : ''}`)].join('\n');
    case 'real': return b.items.map(([n, s]) => `- ${n}: ${text(s)}`).join('\n') + '\n' + text(b.habit);
    case 'time': case 'flow': case 'tree': case 'bars': case 'lines': return madeText(b).map(text).join('\n');
    default: return text(b.html);
  }
}

/* How a question looks on paper, and how an answer to it is judged */
function sheet(q0, key) {
  reseed(key); const r = tools(key), q = q0.vary ? { ...q0, ...q0.vary(r) } : q0, k = kindsOf(q)[0], name = s => s.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  const letters = (list, right) => { const o = r.shuffle(list.map((_, i) => i)); return { show: o.map((i, n) => `${L(n)}) ${text(list[i]).replace(/\n/g, '\n   ')}`).join('\n'), key: L(o.indexOf(right)), at: a => o[a.charCodeAt(0) - 65] }; };
  const code = (q.sound ? '[A sound that a reader cannot hear: answer only if the text is enough]\n' : '') + (q.code && !q.fill ? numbered(q.code) + '\n' : ''), out = { q, k };
  if (k === 'opts') { const c = letters(q.opts, q.a); Object.assign(out, { ask: code + c.show, how: 'one letter', key: c.key, ok: a => name(a) === c.key, said: a => (q.no || [])[c.at(name(a))] }); }
  if (k === 'spots') { const c = letters(q.spots.map(s => s[2]), q.a); Object.assign(out, { ask: `[Figure: ${q.fig.alt}]\nThe learner points at a place. Here, choose its name:\n${c.show}`, how: 'one letter', key: c.key, ok: a => name(a) === c.key }); }
  if (k === 'num') Object.assign(out, { ask: code, how: `a number${q.unit ? ' in ' + q.unit : ''}`, key: `${+q.num.toPrecision(4)} ± ${+tolerance(q).toPrecision(2)}`, ok: a => ctx.readNumber(a).some(v => Math.abs(v - q.num) <= tolerance(q)) });
  if (k === 'text') { const same = s => String(s).trim().replace(/\s+/g, ' ').replace(/[.!]$/, '')[q.exact ? 'toString' : 'toLowerCase'](), all = [q.text, ...(q.also || [])]; Object.assign(out, { ask: code, how: 'a word, a name or a symbol', key: all.join(' or '), ok: a => all.some(x => same(x) === same(a)) }); }
  if (k === 'lines' && q.all) { const set = a => [...new Set(a.match(/\d+/g) || [])].map(Number).sort((x, y) => x - y).join(' '); Object.assign(out, { ask: code, how: 'the numbers of all the lines that it asks for, such as 2 5', key: set(q.lines.join(' ')), ok: a => set(a) === set(q.lines.join(' ')) }); }
  else if (k === 'lines') Object.assign(out, { ask: code, how: 'the number of one line', key: q.lines.join(' or '), ok: a => q.lines.includes(parseInt(a, 10)) });
  if (['order', 'sort', 'write'].includes(k) && q.code) q.q += '\n' + numbered(q.code);
  if (k === 'order') { const all = [...q.order, ...(q.extra || [])], o = r.shuffle(all.map((_, i) => i)), right = q.order.map((_, i) => L(o.indexOf(i))).join(''); Object.assign(out, { ask: o.map((i, n) => `${L(n)}) ${text(all[i]).replace(/\n/g, '\n   ')}`).join('\n') + (q.extra ? '\nNot every piece belongs.' : ''), how: 'the letters in order, such as CAB', key: right, ok: a => name(a) === right }); }
  if (k === 'fill') { const cs = q.fill.map(o => letters(o, 0)); Object.assign(out, { ask: numbered(q.code) + '\n' + cs.map((c, i) => `Gap ${'①②③④⑤⑥'[i]}\n${c.show}`).join('\n'), how: 'one letter for each gap, such as BA', key: cs.map(c => c.key).join(''), ok: a => name(a) === cs.map(c => c.key).join('') }); }
  if (k === 'sort') { const o = r.shuffle(q.items.map((_, i) => i)), right = o.map(i => L(q.items[i][1])).join(''); Object.assign(out, { ask: `Groups: ${q.sort.map((g, i) => `${L(i)}) ${g}`).join('   ')}\n${o.map((i, n) => `${n + 1}. ${text(q.items[i][0])}`).join('\n')}`, how: 'the letter of the group for case 1, 2, 3, …, such as ABBA', key: right, ok: a => name(a) === right }); }
  if (k === 'make') {
    const lang = normalizeLang(q.lang), js = lang === 'js';
    Object.assign(out, { ask: '```' + lang + '\n' + q.make + '\n```\nIt has to pass: ' + q.tests.map(([c, v, say]) => say ? text(say) : `${c} gives ${JSON.stringify(v)}`).join('; '), how: js ? 'the whole code on one line' : 'the whole code on one line, with \\n for each line break', key: q.solution.trim(),
      ok: async a => { const x = js ? runCode(RUNNER, a, q.tests, q.setup) : await runExercise(q, a.replace(/\\n(?=(?:[^'"]|'[^']*'|"[^"]*")*$)/g, '\n'), SITE.runners || {}); return !x.error && x.out.every(t => t.ok); } });
  }
  if (k === 'write') Object.assign(out, { k: 'open', q: { ...q, why: q.solution + '\n' + q.points.map(p => '- ' + p).join('\n') }, ask: q.write ? numbered(q.write) + '\n' : '', how: 'your version, on one line. If the lesson does not give the basis, add “ ? ” and what is missing' });
  if (q.fig && k !== 'spots') out.ask = `[Figure: ${q.fig.alt}]\n` + out.ask;
  return out;
}
/* parts: the text up to a question, then the question. Then the quiz, and what only the review asks */
function parts(l) {
  const out = [], n = { q: 0 }; let buf = [`# ${text(l.title)}`, text(l.short), 'After this lesson you can:\n' + (l.goals || []).map(g => '- ' + text(g[0])).join('\n')];
  const add = (q, note) => { n.q++; return { n: n.q, note, ...sheet(q, `${l.id} ${n.q}`) }; };
  const free = (note, c) => ({ n: ++n.q, note, k: 'open', q: { q: c.q, why: c.a, id: c.id }, ask: c.lab && LABS[c.lab] ? `[The learner has the simulation ${LABS[c.lab].title}. If you need it, answer “?”]\n` : '', how: 'one or two sentences on one line. If the lesson does not give the basis, add “ ? ” and what is missing' });
  /* a worked example in which the learner solves a step: the text up to that step, then the question */
  const steps = b => b.t !== 'ex' || !b.steps.some(s => [].concat(s[1]).some(x => x && x.t === 'ask')) ? [b] : [{ t: 'p', s: `Worked example: ${b.title}` }, ...[].concat(b.given || []).map(x => typeof x === 'string' ? { t: 'p', s: x } : x), ...b.steps.flatMap(([h, d], i) => [{ t: 'p', s: `${i + 1}. ${h}` }, ...[].concat(d).map(x => typeof x === 'string' ? { t: 'p', s: x } : x)]), ...(b.end ? [{ t: 'p', s: b.end }] : [])];
  l.blocks.flatMap(steps).forEach(b => { if (b.t === 'say') { out.push({ text: buf.join('\n\n'), qs: [free('own words', b)] }); buf = [`(One way to say it: ${text(b.a)})`]; return; } if (b.t !== 'ask') return buf.push(block(b)); const s = add(b.q, b.tag ? 'practice' : 'prediction'); out.push({ text: buf.join('\n\n'), qs: [s] }); buf = [`(The lesson then explains: ${text(s.q.why)})`]; });
  out.push({ text: buf.join('\n\n'), qs: l.quiz.map(q => add(q, 'quiz')) });
  const open = [...l.cards.map(c => ['card', c]), ...(l.challenges || []).map(c => ['challenge', c]), ...EXPLAIN.filter(x => x.lesson === l.id).map(x => ['explain', { q: x.q, a: [...x.points.map(p => '- ' + p), x.answer].join('\n') }]), ...(l.situation ? [['situation', l.situation]] : [])];
  if (!l.quiz.length) out.pop();
  if (open.length) out.push({ text: '(The review asks these on later days, without the text.)', qs: open.map(([note, c]) => free(note, c)) });
  return out;
}

/* one line for each question: the number, a colon, the answer */
function answers(file) {
  const given = new Map(fs.readFileSync(file, 'utf8').split('\n').map(x => x.match(/^[\s>*#-]*(?:question\s+|q)?(\d+)\s*(?:\*\*)?\s*[:.)]\s*(?:\*\*\s*)?([^]*?)\s*(?:\*\*)?\s*$/i)).filter(Boolean).map(m => [+m[1], m[2].replace(/\s+§\s*['"“‘«„](?:.*?['"”’»“](?=\s+\?|\s*$)|.*$)/, '')]));
  if (!given.size) { console.log(`No answer found in ${file}. One line for each question: the number, a colon, the answer, such as “3: B”.`); process.exit(1); }
  return given;
}
const doubted = line => line.split(/\s+\?\s*|\?\s+|\?$|^\?/);

/* ---------- the cold read ---------- */
/* Every question of these lessons on its own: what the review asks alone (quiz, cards, challenges, the situation, explanations), and
   the questions in the text, which a phone shows without the paragraphs around them. Cases and exams stay with their story. */
function alone(lessons, one) {
  const items = [];
  const inText = blocks => blocks.flatMap(b => b.t === 'ask' ? [b.q] : b.t === 'ex' ? inText(b.steps.flatMap(s => [].concat(s[1])).filter(x => x && x.t)) : []);
  for (const l of lessons) {
    const asked = (q, note, i) => { const s = sheet(q, `${l.id} cold ${note} ${i}`); if (s.k === 'make') { s.k = 'open'; s.how = '“ok” if you could start writing (do not write the code), or “?” and what is missing'; } else if (s.k === 'open') s.how = '“ok” if you know what is asked, or “?” and what is missing'; items.push({ ...s, note, at: `${l.id}, ${note}${q.id ? ' ' + q.id : ''}` }); };
    const free = (note, c, extra = '') => items.push({ k: 'open', note, at: `${l.id}, ${note}${c.id ? ' ' + c.id : c.lab ? ' ' + c.lab : ''}`, q: { q: c.q }, ask: extra, how: '“ok” if you know what is asked, or “?” and what is missing' });
    inText(l.blocks).forEach((q, i) => asked(q, 'in the text', i + 1));
    l.quiz.forEach((q, i) => asked(q, 'quiz', i + 1));
    l.cards.forEach(c => free('card', c));
    (l.challenges || []).forEach(c => free('challenge', c, '[A button: Open the simulation here]\n'));
    EXPLAIN.filter(x => x.lesson === l.id).forEach(x => free('explain', x));
    if (l.situation) free('situation', l.situation);
  }
  /* shuffled, so that one question does not explain the next */
  return tools(`cold ${one || ''}`).shuffle(items).map((x, i) => ({ ...x, n: i + 1 }));
}
const coldAt = args.indexOf('--cold');
if (coldAt > 0) {
  const one = coldAt === 2 ? args[1] : '', chosen = one ? LESSONS.filter(l => l.id === one) : LESSONS;
  if (!chosen.length) { console.log(`No lesson “${one}”.`); process.exit(1); }
  const items = alone(chosen, one), SIZE = 40, count = Math.ceil(items.length / SIZE);
  if (args[coldAt + 1] === '--grade') {
    const given = answers(args[coldAt + 2]); let unclear = 0, differ = 0, silent = 0;
    for (const s of items) {
      const line = given.get(s.n);
      if (line == null) { silent++; continue; }
      const [a, ...rest] = doubted(line), why = rest.join(' ').trim(), doubt = /^\s*\?|(^|\s)\?(\s|$)|\?\s/.test(line.trim());
      const ok = s.k === 'open' || (a !== '' && await s.ok(a));
      if (!doubt && ok) continue;
      doubt ? unclear++ : differ++;
      console.log(`\n${doubt ? 'UNCLEAR' : 'DIFFERS FROM THE KEY'}  question ${s.n} (${s.at}): ${text(s.q.q)}\n  answer: ${a || '–'}${why ? `   missing: ${why}` : ''}${s.key ? `\n  key:    ${s.key}` : ''}`);
    }
    console.log(`\n${items.length} questions: ${unclear} unclear, ${differ} with another answer than the key, ${silent} without an answer.`);
    console.log('Unclear: put what is missing into the question. Another answer: a condition that the question does not state, a habit of the lesson that it does not name, or a wrong key.\nA question in the text may lean on what stands directly above it: look there before you change it.');
    process.exit(unclear || differ || silent ? 1 : 0);
  }
  const k = parseInt(args[coldAt + 1] || '1', 10), part = items.slice((k - 1) * SIZE, k * SIZE);
  if (!part.length) { console.log(`There are ${count} parts.`); process.exit(1); }
  console.log(`Cold read, part ${k} of ${count}, of the site “${text(SITE.name)}”: ${text(SITE.title)}
You know the subject. You have not read these lessons and you must not: each question stands alone, as a learner meets it weeks later, without the text or its title.
For each question write one line:
  12: your answer              when it says what it is about, and every condition that the answer depends on
  12: ? what is missing        when you would have to guess what it refers to, or two reasonable assumptions give two answers (say which answer under which)
Do not fill a gap silently: the gap is what you are looking for. Using an idea that a course would teach is fine; needing a sentence, a program or a picture that is not here is not.\n`);
  part.forEach(s => console.log(`---\nQuestion ${s.n}. ${text(s.q.q)}\n${s.ask}\nAnswer with ${s.how}.\n`));
  process.exit(0);
}

/* a case is read like a lesson: the story, then one decision after the other */
LESSONS.push(...EXAMS.map(x => ({ id: 'exam-' + x.id, title: x.title, short: x.note || '', blocks: x.tasks.flatMap(t => [...(t.story || []), { t: 'ask', tag: 'exam', q: { q: t.q + (t.code ? '\n' + t.code : ''), write: '', solution: typeof t.solution === 'string' ? t.solution : t.solution.map(block).join('\n\n'), points: t.points.map(([p, n]) => `${p} (${n})`), why: '' } }]), quiz: [], cards: [] })));
LESSONS.push(...CASES.map(c => ({ id: 'case-' + c.id, title: c.title, short: c.short, blocks: [...c.story, ...c.steps.map(q => ({ t: 'ask', q, tag: 'case' }))], quiz: [], cards: [] })));
const lesson = LESSONS.find(l => l.id === args[1]);
if (args[1] && !lesson) { console.log(`No lesson “${args[1]}”. Lessons: ${LESSONS.map(l => l.id).join(', ')}.`); process.exit(1); }
if (!lesson) { LESSONS.forEach(l => { const p = parts(l); console.log(`${l.id}: ${p.length} parts, ${p.flatMap(x => x.qs).length} questions`); }); process.exit(0); }
const all = parts(lesson);
/* what the lesson promises and what it says about the world, for somebody whose task is to find the exception */
if (args[2] === '--refute') {
  const said = [...(lesson.rules || []).map(r => [r.s, r.sec]), ...(lesson.claims || []).map(c => [c[0], c[1]])], has = new Set(said.map(([s]) => text(s)));
  let sec = ''; const look = s => text(s).split(/(?<=[.!?])\s+(?=[A-Z“"(])/).forEach(x => { x = x.replace(/^[-\d.\s]+/, '').trim(); if (promises(x) && !has.has(x)) { has.add(x); said.push([x, sec]); } });
  lesson.blocks.forEach(b => { if (b.t === 'h') sec = b.id; else if (b.t !== 'ask') look(block(b)); }); sec = 'cards'; lesson.cards.forEach(c => look(c.a));
  console.log(`Try to break each of these sentences of “${text(lesson.title)}”. You win when you find the case in which one is false, not when you agree.
- Read the sentence alone and take it literally, as somebody would who follows it. What does it promise, and for which cases?
- Where cases can be computed, write your own test from the sentence, run it over all of them, and do not look at the tests of the author in the files of the site.
- Where they cannot, search for the exception: another country, year, size, edition, a study with the opposite result, an extreme value. Open the page that says it.
- Is a condition missing, or so vague that two readers would apply it differently?
For each number answer: BROKEN and the case; UNCLEAR and the two readings; or HOLDS and what you tried, in a few words. “Seems right” is no answer.\n`);
  said.forEach(([s, at], i) => console.log(`${i + 1}. [${at}] ${text(s).replace(/\s+/g, ' ')}`)); saveReview(root, lesson, 'refute', { sentences: said.length }); process.exit(0);
}
if (args[2] === '--grade') {
  const given = answers(args[3]);
  const tally = {}; let bad = 0, open = 0;
  for (const s of all.flatMap(p => p.qs)) {
    if (s.k === 'open') { const gap = /(^|\s)\?(\s|$)/.test((given.get(s.n) ?? '').trim()) && s.note !== 'challenge'; if (gap) open++; console.log(`\n${gap ? 'NOT TAUGHT?' : 'COMPARE'}  question ${s.n} (${s.note}${s.q.id ? ', ' + s.q.id : ''}): ${text(s.q.q)}\n  answer: ${given.get(s.n) ?? '–'}\n  model:  ${text(s.q.why)}`); continue; }
    const line = given.get(s.n), [a, why] = line == null ? [null] : s.k === 'make' ? [line] : line.split(/\s+\?\s*|\?\s+|\?$/), t = tally[s.note] ??= [0, 0], ok = a != null && await s.ok(a); t[1]++; if (ok) t[0]++;
    if (ok && why == null) continue;
    if (!ok && s.note !== 'prediction') bad++;
    console.log(`\n${ok ? 'RIGHT, WITH A DOUBT' : a == null ? 'NO ANSWER' : 'WRONG'}  question ${s.n} (${s.note}${s.q.id ? ', ' + s.q.id : ''}): ${text(s.q.q)}\n  answer: ${a ?? '–'}${why ? `   doubt: ${why}` : ''}\n  key:    ${s.key}\n  why:    ${text(s.q.why)}`);
  }
  console.log('\n' + Object.entries(tally).map(([k, [r, t]]) => `${k}: ${r} of ${t} right`).join(', ') + '.');
  console.log('A wrong prediction is fine if the question can be reasoned about. A wrong practice or quiz answer means one of three things: the key is wrong, the question can be read in two ways, or the lesson does not teach it.');
  console.log('A model answer may only say what the lesson teaches: look for the basis of each of its claims.' + (open ? ` The reader found no basis for ${open}.` : ''));
  saveReview(root, lesson, 'blind', { wrong: bad, untaught: open });
  process.exit(bad || open ? 1 : 0);
}
const k = parseInt(args[2] || '1', 10), p = all[k - 1];
if (!p) { console.log(`There are ${all.length} parts.`); process.exit(1); }
console.log(`Part ${k} of ${all.length}. Answer from this text and the parts before it, not from what you know. If you had to guess, could find the answer by comparing the options, or could read a question in two ways, write it after a question mark.\n\n${p.text}\n`);
p.qs.forEach(s => console.log(`---\nQuestion ${s.n}. ${text(s.q.q)}\n${s.ask}\nAnswer with ${s.how}.\n`));
