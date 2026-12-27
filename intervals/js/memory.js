/* What you have learned, how well it should still be there, and when to ask again.
   Everything that can come back is an “item”:
     c:LESSON:ID    a recall card               q:LESSON:ID    a question of a lesson quiz
     r:IDEA:n       an idea in one of its forms e:ID           something to explain in your own words
     l:LESSON:LAB   a challenge in a simulation (:2, :3 for further ones) s:LESSON       a situation from real life
   For each item S.cards keeps { ivl, due, last, n, ok, miss, e, t }:
     ivl   days between the last answer and the next      due, last   day numbers
     n     answers given      ok, miss   right and wrong ones
     e     how fast the interval grows      t   when it was added, in ms
     back  after a mistake or a guess: the interval to go on from, once it is known on another day
     wait  1 while it waits, after a break, for what another question of its section shows (regroup)
     doubt 1 while right answers come with “Not sure”: the first returns tomorrow, the next ones count as hard
     run   misses in a row, on different days
     kept  1 once it was known again on a later day, without doubt: before that, a right answer proves little
     rest, rests   the day until which it rests after many misses, and how often it has rested
     redo  the day of the last correction of its key that these answers know (fixed)
   S.weak keeps, for each LESSON/SECTION, the day on which an answer to the AI or a step of a case showed that it was not understood. */
'use strict';

const headings = l => l.blocks.filter(b => b.t === 'h');
const secName = (l, id) => (headings(l).find(h => h.id === id) || { text: '' }).text;

/* ---------- the catalogue ----------
   Every card and question carries its own id and the id of the section that explains it (sec).
   Progress is saved by id: rewording is safe, giving an old id to a new question is not. */
const ITEMS = [];
LESSONS.forEach(l => {
  const add = (id, kind, sec, first, rest) => ITEMS.push({ id, kind, lesson: l, sec: 's-' + sec, secName: secName(l, sec), first, ...rest });
  l.cards.forEach(c => add(`c:${l.id}:${c.id}`, 'card', c.sec, 1, { q: c.q, a: c.a, fixed: c.fixed }));
  l.quiz.forEach((q, i) => add(`q:${l.id}:${q.id}`, 'quiz', q.sec, 2 + i % 3, { q: q.q, quiz: q }));
  /* the first challenge of a simulation keeps the plain id, a second one gets its number */
  const labs = {}; (l.challenges || []).forEach((c, i) => { const n = labs[c.lab] = (labs[c.lab] || 0) + 1; add(`l:${l.id}:${c.lab}${n > 1 ? ':' + n : ''}`, 'lab', c.sec, 4 + i, { q: c.q, a: c.a, lab: c.lab }); });
  if (l.situation) add('s:' + l.id, 'real', l.situation.sec, 6, { q: l.situation.q, a: l.situation.a });
  let k = 0;
  ROSETTA.forEach(r => r.forms.forEach((f, i) => {
    if (f.lesson !== l.id) return;
    add(`r:${r.id}:${i}`, 'code', f.sec, 3 + k++ % 4, { q: tr('**{0}**: what does it look like in the form “{1}”?', r.name, f.name), a: f.note, code: f.code, ros: r.id });
  }));
  EXPLAIN.filter(x => x.lesson === l.id).forEach((x, i) => add('e:' + x.id, 'explain', x.sec, 5 + i, { q: x.q, ex: x }));
});
const ITEM = new Map(ITEMS.map(i => [i.id, i]));
const itemsOf = id => ITEMS.filter(i => i.lesson.id === id);

const secKey = it => it.lesson.id + it.sec.replace('s-', '/');

/* fixed: 'YYYY-MM-DD' on a question or a card whose key or text was wrong until that day. What was answered before it proves nothing:
   the item starts again, tomorrow at the latest, and a note about it is settled */
const fixedDay = i => { const f = i && (i.quiz || i).fixed, d = f ? Math.floor(Date.parse(f + 'T00:00:00Z') / 864e5) : 0; return d && d <= today() ? d : 0; };
function dropWrongPast() {
  let some = false;
  ITEMS.forEach(i => { const f = fixedDay(i); if (!f) return; const c = S.cards[i.id], n = S.notes[i.id]; if (n && (n.d < f || n.d === f && n.f !== f)) { delete S.notes[i.id]; S.notesDel[i.id] = Date.now(); some = true; } if (c && c.n && (c.last < f || c.last === f && !(c.redo >= f))) { S.cards[i.id] = { ivl: 1, due: Math.min(c.due, today() + 1), last: today(), n: 0, ok: 0, miss: 0, t: Date.now(), redo: f }; some = true; } });
  if (some) save();
}
dropWrongPast();

/* Lessons can receive new material. Whoever has already studied them gets the new items too. */
function addNewItems() {
  let some = false;
  Object.keys(S.learn).forEach(id => { const l = lessonById(id); if (l && S.learn[id] && itemsOf(id).some(i => !S.cards[i.id])) { learn(l); some = true; } });
  if (some) save();
}
addNewItems();

/* ---------- scheduling ---------- */
/* Chance that you still know it: 90% on the day it is due, then falling more and more slowly. */
function strength(c) {
  const days = Math.max(0, today() - c.last), pause = Math.max(c.ivl, c.due - c.last);      // longer than ivl when another item of the section was known
  if (!c.ivl) return days ? .5 : .7;                         // missed last time
  return Math.pow(1 + 19 / 81 * days / (c.n ? pause : 2), -.5);
}
/* The state after an answer. g: 0 again, GUESS right but not sure, 1 hard, 2 good, 3 easy */
const GUESS = .5;
function plan(c, g) {
  const now = today(), days = Math.max(0, now - c.last), e = c.e || 2.5;
  const r = { ...c, last: now, n: (c.n || 0) + 1, ok: (c.ok || 0) + (g ? 1 : 0), miss: (c.miss || 0) + (g ? 0 : 1), e: clamp(e + [-.25, -.1, 0, .12][Math.ceil(g)], 1.5, 3) };
  if (g === 0) return { ...r, kept: 0, ivl: 0, due: now, back: Math.max(1, Math.round(Math.max(c.ivl || 0, c.back || 0) * .25)) };
  delete r.doubt; if (days && c.n && g > GUESS) r.kept = 1;
  if (g === GUESS && !(c.doubt && days)) return { ...r, ivl: 1, due: now + 1, doubt: 1, back: Math.max(c.n ? c.ivl : 0, c.back || 1) };
  if (g === GUESS) { g = 1; r.doubt = 1; }                                             // right again on another day: it was not luck
  if (!c.ivl && !days) return { ...r, ivl: 1, due: now + 1 };                                   // right after a mistake: only tomorrow shows whether it stays
  else if (!days && c.n) return { ...r, ivl: Math.max(1, c.ivl), due: Math.max(now + 1, c.due) };      // twice in a day teaches little: keep the date
  else {
    // an answer before its date counts for the days that really passed, a late one earns a little extra
    const d = days < c.ivl ? days : c.ivl + (days - c.ivl) / 2, back = c.doubt ? Math.max((c.back || 0) + 1, Math.round((c.back || 0) * 1.2)) : c.back || 0;
    if (days) delete r.back;
    r.ivl = g === 1 ? Math.max(c.ivl + (days < c.ivl ? 0 : 1), Math.round(d * 1.2)) : g === 2 ? Math.max(c.ivl + (days < c.ivl ? 0 : 1), Math.round(d * e)) : Math.max(c.ivl + (days < c.ivl ? 0 : 2), Math.round(d * e * 1.4));
    if ((g > 1 || c.doubt) && days) r.ivl = Math.max(r.ivl, back);
  }
  r.ivl = clamp(r.ivl, 1, 180);
  r.due = now + r.ivl;
  return r;
}
const stateOf = id => S.cards[id] || { ivl: 0, due: today(), last: today(), n: 0, ok: 0, miss: 0, t: Date.now() };
/* Call it before the new state is stored. Only things that were due use up the daily portion:
   the quiz of a new lesson and a second try after a mistake do not. */
const reviewed = () => S.rev.d === today() ? S.rev.n : 0;
function countDay(id) {
  const d = today(), c = S.cards[id]; S.days[d] = (S.days[d] || 0) + 1;
  if (c && dueOf(id) <= d && c.last < d) S.rev = { d, n: reviewed() + 1 };
}
/* sure: true or false if the learner said so, otherwise undefined. helped: right only after a correction.
   Neither a right guess nor a corrected answer is knowledge: they return tomorrow. */
const gradeOf = (ok, sure, helped) => ok ? sure === false || helped ? GUESS : 2 : 0;
function countSure(ok, sure) { if (sure == null) return; const k = S.sure[sure ? 'y' : 'n']; k[1]++; if (ok) k[0]++; }
/* Asking the same question once more does not repair an explanation that did not get through: after STUCK misses
   on different days an item rests, for longer each time, and the page sends the learner back to the section */
const STUCK = 4, RESTS = [7, 21, 60], resting = c => c.rest > today();
function settleMiss(c, before) { delete c.rest; if (before.last < today() || !before.n) c.run = (before.run || 0) + 1; if (c.run >= STUCK) { c.rests = (before.rests || 0) + 1; c.due = c.rest = today() + RESTS[Math.min(c.rests, RESTS.length) - 1]; c.run = STUCK - 2; } return c; }
/* One question for each idea: a right answer also recalls what its section is about, so the other items of the section wait,
   at most as long again as their own pause. They take turns, and the idea returns in another form.
   A card covers only cards: who knows the sentence can still fail on a new case.
   After a break they are long overdue: then they wait one pause of their own from today, so that one question a section shows what is still there */
function cover(it, c) {
  const now = today(), to = now + Math.ceil(c.ivl / 2);
  itemsOf(it.lesson.id).forEach(i => { const o = S.cards[i.id]; if (i === it || i.sec !== it.sec || it.kind === 'card' && i.kind !== 'card' || !o || !o.ivl || o.last >= now || o.due >= to) return; const end = o.last + 2 * o.ivl; o.due = Math.max(o.due, Math.min(to, end < now ? now + o.ivl : end)); });
}
function grade(id, g) {
  countDay(id); const before = stateOf(id), c = S.cards[id] = plan(before, g), it = ITEM.get(id);
  if (g) { if (before.last < today()) { delete c.run; delete c.rest; } if (g >= 2 && it && S.weak[secKey(it)] < today() && (it.kind === 'quiz' || !itemsOf(it.lesson.id).some(i => i.kind === 'quiz' && i.sec === it.sec))) delete S.weak[secKey(it)]; } else settleMiss(c, before);
  delete c.wait; if (!g && it) itemsOf(it.lesson.id).forEach(i => { const o = S.cards[i.id]; if (i.sec === it.sec && o && o.wait) { o.due = Math.min(o.due, today() + 1); delete o.wait; } });
  const f = fixedDay(it); if (f) c.redo = f; if (g && resting(c)) c.due = Math.max(c.due, c.rest);      // right again on the same day: the rest goes on
  if (g >= 2 && it) cover(it, c); save(); refreshCounts(); return c;
}
/* An answer given in a quiz: right ones return after a few days, guesses and wrong ones tomorrow */
function gradeQuiz(id, ok, sure, helped) {
  const before = S.cards[id], c = plan(stateOf(id), gradeOf(ok, sure, helped));
  if (!ok) c.due = today() + 1;                              // the pause stays 0: “missed last time”, first in line tomorrow
  else if (gradeOf(ok, sure, helped) > 1 && (!before || !before.n)) { c.ivl = 3; c.due = today() + 3; }
  if (ok && !(before && before.last >= today())) { delete c.run; delete c.rest; }       // right again minutes after a mistake does not end a row of misses
  const f = fixedDay(ITEM.get(id)); if (f) c.redo = f; if (resting(c)) c.due = Math.max(c.due, c.rest); else delete c.rest;
  countDay(id); if (!before || !before.n || before.last < today()) countSure(ok && !helped, sure);      // a retry minutes later says nothing about the feeling
  S.cards[id] = c; save(); refreshCounts(); return c;
}
/* Something else than the review showed that a section is not understood: its questions come tomorrow, now or once the lesson enters the review. Returns how to undo it */
function flag(l, sec) {
  const now = today(); const k = l.id + '/' + sec, had = S.weak[k], moved = []; S.weak[k] = now;
  itemsOf(l.id).filter(i => i.sec === 's-' + sec && active(i)).forEach(i => { const c = S.cards[i.id]; if (c.due > now + 1 && !c.rest) { moved.push([c, c.due]); c.due = now + 1; } });
  save(); refreshCounts(); return () => { if (had) S.weak[k] = had; else delete S.weak[k]; moved.forEach(([c, d]) => { if (c.due === now + 1) c.due = d; }); save(); refreshCounts(); };
}
/* Studying a lesson puts its items on the calendar, spread over the next days */
function learn(l) {
  const now = today(); if (!S.learn[l.id]) S.learn[l.id] = now;
  itemsOf(l.id).forEach(i => { if (!S.cards[i.id]) S.cards[i.id] = { ivl: i.first, due: now + i.first, last: now, n: 0, ok: 0, miss: 0, t: Date.now() }; if (S.weak[secKey(i)]) S.cards[i.id].due = Math.min(S.cards[i.id].due, now + 1); });
}
const active = i => { const c = S.cards[i.id], k = S.learn[i.lesson.id]; return !!c && k !== 0 && (!!k || c.n > 0); };
const studied = () => ITEMS.filter(i => active(i) && !cantDo(i.quiz));

/* ---------- an exam ----------
   Optional: S.set.exam, a date from the settings. Without one, or after it, nothing here has an effect.
   The usual pauses go on. But in the last days every item comes once more, also if its pause is longer: otherwise what is known well
   can stay silent for weeks before the exam. The saved dates do not change, so taking the exam away brings the usual review back.
   Too many items for two weeks: then one of each section, the weakest, until a right answer. */
const dayOf = s => { const t = /^\d{4}-\d\d-\d\d$/.test(s) ? Date.parse(s + 'T00:00:00Z') : NaN; return Number.isFinite(t) ? t / 864e5 : 0; };
const examDay = () => { const d = dayOf(S.set.exam); return d >= today() ? d : 0; };
const LAST = { least: 3, most: 14 };
let round = { key: '' };
function lastRound() {
  const x = examDay(), now = today(), key = `${saves}/${now}/${x}`; if (round.key === key) return round;
  round = { key, x, from: Infinity, days: new Map() }; if (!x) return round;
  const list = studied().filter(i => !resting(S.cards[i.id]) || S.cards[i.id].rest >= x), pace = Math.max(5, Math.floor(S.set.daily * .6)), groups = new Map();
  list.forEach(i => { const k = list.length <= pace * LAST.most ? i.id : secKey(i); groups.set(k, [...(groups.get(k) || []), i]); });
  const n = clamp(Math.ceil(groups.size / pace), LAST.least, LAST.most), from = round.from = x - n; let k = 0;
  for (const g of groups.values()) {
    const at = from + k++ % n, seen = i => { const c = S.cards[i.id]; return c.n && c.ivl && c.last >= from; };
    if (g.some(seen)) continue; const it = g.reduce((a, b) => strength(S.cards[b.id]) < strength(S.cards[a.id]) ? b : a);
    round.days.set(it.id, Math.max(at, S.cards[it.id].last + 1));
  }
  return round;
}
/* The day on which an item is asked again. returns: the same for a date that is not stored yet, on a button that offers a grade */
const dueOf = id => Math.min(S.cards[id].due, lastRound().days.get(id) ?? Infinity);
const returns = (id, due) => { const r = lastRound(); return today() < r.from ? Math.min(due, r.days.get(id) ?? (r.x && due > r.x ? r.from : Infinity)) : due; };

const dueItems = () => studied().filter(i => dueOf(i.id) <= today()).sort((a, b) => Math.round(strength(S.cards[a.id]) * 20) - Math.round(strength(S.cards[b.id]) * 20) || dayHash(a.id) - dayHash(b.id));   // equal ones in an order that changes every day
/* null until something has been answered: a page that was read says nothing about memory */
const lessonStrength = id => { if (!S.learn[id]) return null; const s = itemsOf(id).filter(i => active(i) && S.cards[i.id].n).map(i => strength(S.cards[i.id])); return s.length ? s.reduce((a, b) => a + b, 0) / s.length : null; };
/* What the answers say about one goal, from the items of the sections that teach it:
   miss: something there is still wrong. holds: every quiz question (or a card, if there is none) was known again on a later day. due: it was, and fades. new: no proof yet */
function goalState(l, secs) {
  const its = itemsOf(l.id).filter(i => secs.includes(i.sec.slice(2)) && active(i) && !cantDo(i.quiz)), cs = its.map(i => S.cards[i.id]), asked = its.filter(i => i.kind === 'quiz').map(i => S.cards[i.id]);
  if (secs.some(s => S.weak[l.id + '/' + s]) || cs.some(c => c.n && !c.ivl || c.rest || c.back && c.miss && !c.doubt)) return 'miss';
  const kept = cs.filter(c => c.kept); return !kept.length || asked.some(c => !c.kept) ? 'new' : kept.some(c => !c.doubt && strength(c) >= .85) ? 'holds' : 'due';
}
/* What went wrong lately in a lesson, in words: the AI aims at it */
const trouble = l => [...headings(l).filter(h => S.weak[l.id + '/' + h.id]).map(h => 'Not understood yet: the section “' + plain(h.text) + '”'), ...itemsOf(l.id).filter(i => { const c = S.cards[i.id]; return c && c.miss && (!c.ivl || c.back || c.rest); }).map(i => 'Missed in the review: ' + plain(typeof i.q === 'string' ? i.q : 'a question about “' + i.secName + '”'))].slice(0, 6);
const doneToday = () => S.days[today()] || 0;

/* Neighbours from different lessons: mixing topics makes you choose the idea, not only repeat it */
function mix(list) {
  const rest = list.slice(), out = [];
  while (rest.length) {
    const p = out[out.length - 1], k = p ? rest.findIndex(i => i.lesson !== p.lesson && i.kind !== p.kind) : 0, j = k < 0 ? rest.findIndex(i => i.lesson !== p.lesson) : k;
    out.push(rest.splice(Math.max(0, j), 1)[0]);
  }
  return out;
}
/* Today's portion: the weakest first, but one of each section before a second one, because a right answer covers the others. Never more than the daily amount */
const dayHash = id => { let h = today(); for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) % 9973; return h; };
function portion() {
  const seen = new Map(), turn = new Map(dueItems().map(i => { const k = i.lesson.id + '/' + i.sec, n = seen.get(k) || 0; seen.set(k, n + 1); return [i, S.cards[i.id].ivl ? n : 0]; }));
  const d = [...turn.keys()].sort((a, b) => turn.get(a) - turn.get(b)), missed = d.filter(i => S.cards[i.id].last >= today()), rest = d.filter(i => S.cards[i.id].last < today()), room = Math.max(0, S.set.daily - reviewed());
  return { items: mix([...rest.slice(0, room), ...missed]), waiting: Math.max(0, rest.length - room), due: d.length };
}
/* More than two days of review are waiting: a pause from new lessons helps more than another one */
const behind = p => p.waiting > 2 * S.set.daily, BEHIND = tr('More than two days of review are waiting. Do that first, and leave new lessons for later: what you have learned fades faster than you can add to it.');
/* After a break nearly everything is due at once, and most of it is still known. So each section first gets one question, its weakest.
   The others get a day of their own, a few a day: a right answer puts them off further (cover), a wrong one calls them for tomorrow (grade).
   What was missed the last time is asked in any case. Called when the page opens and when the day changes */
function regroup() {
  const now = today(); if (now - S.regroup < 7 || !behind(portion())) return;
  const rank = new Map(), wait = [], due = dueItems().filter(i => S.cards[i.id].due <= now);
  due.forEach(i => { if (!S.cards[i.id].ivl) return; const k = secKey(i), n = rank.get(k) || 0; rank.set(k, n + 1); if (n) wait.push([n, i]); });
  const from = now + Math.ceil((due.length - wait.length) / S.set.daily), half = S.set.daily / 2;
  wait.sort((a, b) => a[0] - b[0]).forEach(([, i], k) => { const c = S.cards[i.id]; c.due = from + Math.floor(k / half); c.wait = 1; });
  S.regroup = now; save();
}
regroup();
const SECONDS = { card: 25, quiz: 40, code: 45, explain: 100, lab: 100, real: 50 };
const minutes = list => Math.max(1, Math.round(list.reduce((a, i) => a + SECONDS[i.kind], 0) / 60));

const ago = d => { const n = today() - d; return n <= 0 ? tr('earlier today') : n === 1 ? tr('yesterday') : n < 14 ? tr('{0} days ago', n) : tr('{0} weeks ago', Math.round(n / 7)); };
const inDays = n => n <= 0 ? tr('later today') : n === 1 ? tr('tomorrow') : n < 21 ? tr('in {0} days', n) : n < 60 ? tr('in {0} weeks', Math.round(n / 7)) : tr('in {0} months', Math.round(n / 30));

/* ---------- the path through the course ----------
   One next step at a time: what is due, then a case whose lessons are all done, then the next lesson. null: the course is finished */
const nextLesson = () => LESSONS.find(l => !S.done[l.id]);
const passed = c => S.cases[c.id] >= 60, AGAIN = 3;                            // a case that went wrong is offered again after some days, and only then counts again
const caseCounts = c => S.cases[c.id] == null || today() - (S.tried[c.id] || 0) >= AGAIN;
const nextCase = () => CASES.find(c => !passed(c) && caseCounts(c) && c.ideas.every(([l]) => S.done[l]));
const nextStep = () => { const c = nextCase(), l = nextLesson(); return c ? { href: '#test/cases/' + c.id, text: tr('Solve a case: {0}', c.title), why: l ? tr('It needs what you have learned so far, and nobody says which idea applies.') : tr('The last step: it needs the whole course, and nobody says which idea applies.') } : l ? { href: '#' + l.id + (S.pos[l.id] ? '/' + S.pos[l.id] : ''), text: S.pos[l.id] ? tr('Continue: {0}', l.title) : Object.keys(S.done).length ? tr('Next lesson: {0}', l.title) : tr('Start: {0}', l.title), why: leadTo(l) } : null; };
/* The open question with which the lesson before it ended */
const leadTo = l => { const p = LESSONS[LESSONS.indexOf(l) - 1]; return p && S.done[p.id] && p.leads ? plain(p.leads) : ''; };

/* ---------- how long a section takes ----------
   The minutes of the lesson, shared out by what there is to read and to do. An estimate, like mins itself. The last one is the quiz */
const LONG = { ask: .8, ex: 1.5, lab: 3, say: 2, try: 8 }, UNSEEN = new Set(['id', 't', 'sec', 'src', 'svg', 'w', 'h', 'tol']), TIMES = new Map();
const wordsIn = v => typeof v === 'string' ? v.split(/\s+/).length : Array.isArray(v) ? v.reduce((a, x) => a + wordsIn(x), 0) : v && typeof v === 'object' ? Object.entries(v).reduce((a, [k, x]) => a + (UNSEEN.has(k) ? 0 : wordsIn(x)), 0) : 0;
function sectionMins(l) {
  if (TIMES.has(l)) return TIMES.get(l); const own = q => q && (q.write != null || q.make) ? 2 : 0, w = headings(l).map(() => 0); let k = -1;
  l.blocks.forEach(b => { if (b.t === 'h') k++; if (w.length) w[Math.max(k, 0)] += wordsIn(b) / 160 + (LONG[b.t] || 0) + own(b.q); });
  w.push(l.quiz.reduce((a, q) => a + wordsIn(q) / 160 + .8 + own(q), 0)); const all = w.reduce((a, b) => a + b, 0) || 1, r = w.map(x => Math.max(1, Math.round(x / all * l.mins)));
  TIMES.set(l, r); return r;
}

/* ---------- the study plan ----------
   Worked out by the page (ownPlan), or by the AI when the learner asks for it, from the facts below, and read line by line: 2027-01-04 | lesson | 45 | what to do.
   The page checks it: only days before the exam, only lessons and cases that exist and are still open. The review keeps its own calendar.
   S.plan = { exam, days: [[day, what, minutes, text, read], …], note, own }      what: the id of a lesson, case:ID or test
   own: true when the page made it. read: how many sections of the lesson are read when this part is done, 0 for the last part */
const dateOf = d => new Date(d * 864e5).toISOString().slice(0, 10);
const planDay = (d, o = { weekday: 'short', day: 'numeric', month: 'short' }) => new Date(d * 864e5).toLocaleDateString(UI_LOCALE, { ...o, timeZone: 'UTC' });
const planned = w => w === 'test' ? tr('Mixed quiz') : w.startsWith('case:') ? (CASES.find(c => 'case:' + c.id === w) || {}).title : (lessonById(w) || {}).title;
function cleanPlan(o) {
  if (!o || !dayOf(o.exam) || !Array.isArray(o.days)) return {};
  const days = o.days.filter(r => Array.isArray(r) && Number.isInteger(r[0]) && r[0] < dayOf(o.exam) && typeof r[1] === 'string' && planned(r[1]) && r[2] > 0 && r[2] <= 600 && typeof r[3] === 'string').slice(0, 400).map(([d, w, m, t, k]) => [d, w, Math.round(m), t.slice(0, 240), ...(Number.isInteger(k) && k > 0 ? [k] : [])]).sort((a, b) => a[0] - b[0]);
  return days.length ? { exam: o.exam, days, note: typeof o.note === 'string' ? o.note.slice(0, 400) : '', ...(o.own === true ? { own: true } : {}) } : {};
}
function readPlan(text) {
  const now = today(), days = [], open = w => w === 'test' || (w.startsWith('case:') ? CASES.some(c => 'case:' + c.id === w && !passed(c)) : lessonById(w) && !S.done[w]); let note = '';
  for (const l of text.split('\n')) {
    const m = l.match(/^[\s*•`-]*(\d{4}-\d\d-\d\d)[^|]*\|\s*`?([a-z0-9:-]+)`?\s*\|\s*(\d{1,3})[^|]*\|\s*(.+?)[\s|`]*$/i), n = l.match(/^\W*NOTE\W+(.+)$/); if (n) note = n[1];
    if (m && dayOf(m[1]) >= now && open(m[2])) days.push([dayOf(m[1]), m[2], +m[3], m[4].replace(/\*\*/g, '')]);
  }
  return cleanPlan({ exam: S.set.exam, days, note });
}
const reviewMins = () => clamp(minutes(portion().items), 5, 15);
/* New lessons end before this day if there is time: then the last round, cases and tests */
const lastPart = () => { const now = today(), x = examDay(); return Math.max(now, Math.min(lastRound().from, x - clamp(Math.round((x - now) / 4), LAST.least, LAST.most))); };
/* The plan without an AI. What is unread of each open lesson, in their order, in parts that fit into a day. With time to spare the parts
   lie up to three days apart, which leaves days free; without it they share days, and take those of the last round too.
   A case comes on the first free day after its lessons, a mixed quiz when the last round begins and on the day before the exam */
function ownPlan() {
  const now = today(), x = examDay(); if (x <= now) return {};
  const end = Math.min(x, now + 200), from = Math.min(lastPart(), end), most = Math.max(10, S.set.mins - reviewMins()) * 1.2, five = m => Math.max(5, Math.round(m / 5) * 5), parts = [], days = [], used = new Map(), last = new Map(), short = [];
  for (const l of LESSONS.filter(l => !S.done[l.id])) {
    const hs = headings(l), ms = sectionMins(l), read = S.read[l.id] || [], left = hs.map((h, i) => [h, ms[i]]).filter(([h]) => !read.includes('s-' + h.id)), cut = [[]]; let sum = 0;
    for (const s of [...left, [null, ms.at(-1)]]) { if (sum && sum + s[1] > most) { cut.push([]); sum = 0; } cut.at(-1).push(s); sum += s[1]; }
    let k = read.length; cut.forEach((c, i) => {
      const quiz = i === cut.length - 1, names = c.filter(s => s[0]).map(s => `“${plain(s[0].text)}”`); k += names.length;
      parts.push({ w: l.id, m: five(c.reduce((a, s) => a + s[1], 0)), k: quiz ? 0 : k, end: quiz, t: !names.length ? tr('The quiz.') : (names.length === hs.length ? (quiz ? tr('The whole lesson') : tr('Everything but the quiz')) : names.length > 1 ? tr('From {0} to {1}', names[0], names.at(-1)) : names[0]) + (quiz ? tr(', then the quiz.') : '.') });
    });
  }
  const put = (d, p) => { days.push([d, p.w, p.m, p.t, p.k || 0]); used.set(d, (used.get(d) || 0) + p.m); if (p.end) last.set(p.w, d); }, room = from - now;
  if (parts.length <= room) parts.forEach((p, i) => put(now + Math.floor(i * Math.min(3, room / parts.length)), p));
  else {
    const loads = []; let sum = Infinity; for (const p of parts) { if (sum + p.m > most) { loads.push([]); sum = 0; } loads.at(-1).push(p); sum += p.m; }
    loads.forEach((g, i) => { const d = now + (loads.length <= room ? Math.floor(i * room / loads.length) : i); g.forEach(p => d < end ? put(d, p) : short.push(p.w)); });
  }
  const free = (a, m) => { for (let d = a; d < end; d++) if (!used.get(d) || used.get(d) + m <= most && m) return d; return -1; }, lost = [];
  for (const c of CASES.filter(c => !passed(c))) {
    const need = [...new Set(c.ideas.map(i => i[0]))].filter(i => !S.done[i]), after = Math.max(now - 1, ...need.map(i => last.get(i) ?? Infinity)) + 1;
    const d = after > end ? -1 : [free(after, 0), free(Math.max(now, after - 1), 20)].find(d => d >= 0) ?? -1; if (d < 0) lost.push(plain(c.title)); else put(d, { w: 'case:' + c.id, m: 20, t: tr('Decide every step before you look anything up.') });
  }
  const test = { w: 'test', m: 15, t: tr('Mixed questions from the lessons you have studied.') }, eve = end - 1, mid = end - from > 5 ? free(from, 0) : -1;
  if (mid >= 0 && mid < eve - 1) put(mid, test); if (x === end && (!used.get(eve) || used.get(eve) + 15 <= most)) put(eve, test);
  const cutOff = [...new Set(short)].filter(w => days.some(r => r[1] === w)).map(w => plain(lessonById(w).title));
  return cleanPlan({ exam: S.set.exam, days, own: true, note: [cutOff.length ? tr('Only a part fits: {0}.', cutOff.join('; ')) : '', lost.length ? tr('No day left for the case: {0}.', lost.join('; ')) : ''].filter(Boolean).join(' ') });
}
/* What the model gets: every date is worked out here, so that it only has to distribute */
function planFacts() {
  const now = today(), x = examDay(), end = Math.min(x, now + 200), list = LESSONS.filter(l => !S.done[l.id]), weak = LESSONS.filter(l => S.done[l.id] && l.goals.some(([, ...s]) => goalState(l, s) === 'miss'));
  const left = l => { const n = headings(l).length, k = (S.read[l.id] || []).length; return Math.max(10, Math.round(l.mins * (1 - Math.min(k / n, 1) * .8) / 5) * 5); };
  return [`Exam: ${S.set.exam}. Time a day: ${S.set.mins} minutes, of which the daily review takes about ${reviewMins()}.`,
    `Last round of the review: from ${dateOf(lastPart())}. New lessons end before that day if there is time. After it only cases and tests.`,
    'Days, in order:\n' + Array.from({ length: end - now }, (_, i) => `${dateOf(now + i)} ${planDay(now + i, { weekday: 'short' })}`).join(', '),
    'Open lessons, in the order in which they build on each other:\n' + (list.map(l => `${l.id} | ${plain(l.title)} | ${left(l)} minutes left`).join('\n') || 'none'),
    'Cases:\n' + (CASES.filter(c => !passed(c)).map(c => `case:${c.id} | ${plain(c.title)} | 20 minutes | after ${[...new Set(c.ideas.map(i => i[0]))].join(', ')}`).join('\n') || 'none'),
    'Finished lessons with mistakes: ' + (weak.map(l => plain(l.title)).join('; ') || 'none')].join('\n\n');
}
/* What does not fit, said by the page and not by the model */
function planGaps(p) {
  const out = [], first = w => p.days.findIndex(r => r[1] === w), lost = LESSONS.filter(l => !S.done[l.id] && first(l.id) < 0), sum = new Map(); p.days.forEach(([d, , m]) => sum.set(d, (sum.get(d) || 0) + m));
  if (lost.length) out.push(tr('Not in the plan: {0}. There may not be enough time: take more minutes a day, or choose what matters most for the exam.', lost.map(l => plain(l.title)).join('; ')));
  const late = LESSONS.filter(l => first(l.id) >= 0 && (l.needs || []).some(n => first(n) > first(l.id))); if (late.length) out.push(tr('{0}: planned before a lesson that it builds on.', late.map(l => plain(l.title)).join('; ')));
  const full = [...sum].filter(([, m]) => m > S.set.mins * 1.25).length; if (full) out.push(full === 1 ? tr('1 day is longer than {0} minutes.', S.set.mins) : tr('{0} days are longer than {1} minutes.', full, S.set.mins));
  return out;
}
/* A lesson over several days: a part counts as done once as much of it was read */
function planState() {
  const p = S.plan, now = today(); if (!p.days || p.exam !== S.set.exam || !examDay()) return null;
  const parts = new Map(), at = new Map(); p.days.forEach(r => parts.set(r[1], (parts.get(r[1]) || 0) + 1));
  const rows = p.days.map(([d, w, m, t, need]) => { const k = (at.get(w) || 0) + 1, l = lessonById(w), c = CASES.find(c => 'case:' + c.id === w); at.set(w, k); return { d, w, m, t, done: l ? !!S.done[w] || (need ? (S.read[w] || []).length >= need : !p.own && k < parts.get(w) && (S.read[w] || []).length / headings(l).length >= k / parts.get(w)) : c ? passed(c) : d < now }; });
  return { rows, today: rows.filter(r => r.d === now), late: [...new Set(rows.filter(r => r.d < now && !r.done).map(r => r.w))] };
}

/* ---------- the report ----------
   For whoever makes the site, a person or an AI: what the learner noted, and where the answers show trouble. It corrects lessons, and shapes the next one */
function siteReport() {
  const at = (l, s) => { const x = lessonById(l); return x ? `lesson ${l}${s ? `, section ${s} (${plain(secName(x, s))})` : ''}` : 'a case or a mixed page'; };
  const notes = Object.entries(S.notes).map(([id, n], i) => [`${i + 1}. ${n.k}. In ${at(n.l, n.s)}${/^[nt]:/.test(id) ? '' : `, id ${id}`}`, `   About: ${n.q}`, n.a && `   My answer: ${n.a}`, n.t && `   My words: ${n.t.replace(/\n+/g, ' ')}`].filter(Boolean).join('\n'));
  const done = LESSONS.filter(l => S.learn[l.id]), goals = s => done.flatMap(l => l.goals.filter(([, ...x]) => goalState(l, x) === s).map(([g]) => `- ${l.id}: ${plain(g)}`)), part = (t, a) => a.length ? `${t}\n${a.join('\n')}` : '';
  const hard = studied().map(i => [i, S.cards[i.id]]).filter(([, c]) => c.miss > 1 || c.miss && !c.ivl).sort((a, b) => b[1].miss - a[1].miss).slice(0, 12).map(([i, c]) => `- ${i.id}: wrong ${c.miss} of ${c.n} times. ${typeof i.q === 'string' ? plain(i.q).slice(0, 140) : `A question on “${plain(i.secName)}”`}`);
  return [`Report from the site “${NAME}” (${KEY}), ${stamp()}. It comes from a learner. Check each note against the sources: the learner can be mistaken too.`, part('NOTES', notes), part('LESSONS STUDIED', done.map(l => `- ${l.id}${S.quiz[l.id] != null ? `: best quiz result ${S.quiz[l.id]}%` : ''}`)), part('GOALS WITH MISTAKES', goals('miss')), part('GOALS REMEMBERED ON A LATER DAY', goals('holds')), part('QUESTIONS MISSED REPEATEDLY', hard), S.sure.y[1] >= 10 ? `SURE OF THE ANSWER: right ${S.sure.y[0]} of ${S.sure.y[1]} times.` : ''].filter(Boolean).join('\n\n');
}

/* ---------- a copy of the progress in a file ---------- */
const pad = n => String(n).padStart(2, '0');
const stamp = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
function download(name, type, text) {
  const url = URL.createObjectURL(new Blob([text], { type })), a = el('a', { href: url, download: name });
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
}
function exportProgress() { S.saved = today(); save(); download(`${KEY}-progress-${stamp()}.json`, 'application/json', JSON.stringify({ app: KEY, ...S }, null, 1)); }
/* Loading a copy joins it with what is here: for each item the most recent answer wins. An exam comes along with its plan; if there is another one here,
   which(here, there) decides. Returns how many items changed, and the date of the exam if it came from the copy */
function mergeProgress(o, which = () => false) {
  if (o && o.app && o.app !== KEY) throw Object.assign(new Error(tr('This progress belongs to another site.')), { other: true });
  if (!o || !['cards', 'learn', 'days', 'done'].every(k => o[k] && typeof o[k] === 'object')) throw new Error(tr('This is not a file with progress.'));
  const num = v => typeof v === 'number' && isFinite(v), fresh = !Object.values(S.cards).some(c => c.n);   // nothing answered here yet: take the settings too
  let n = 0;
  for (const [id, c] of Object.entries(o.cards || {})) {
    if (!ITEM.has(id) || !c || ![c.ivl, c.due, c.last].every(num)) continue;
    const m = S.cards[id];
    const theirs = +c.n > 0, mine = !!m && m.n > 0;            // a lesson that was only marked as done there proves nothing against an answer here
    if (!m || (theirs !== mine ? theirs : c.last > m.last || (c.last === m.last && (+c.n || 0) > (m.n || 0)))) { S.cards[id] = Object.fromEntries(['ivl', 'due', 'last', 'n', 'ok', 'miss', 'e', 't', 'back', 'doubt', 'run', 'rest', 'rests', 'kept', 'wait', 'redo'].filter(k => num(c[k])).map(k => [k, c[k]])); n++; }
  }
  const join = (k, f, good) => Object.entries(o[k] || {}).forEach(([id, v]) => { if (good(id) && num(v)) S[k][id] = S[k][id] == null ? v : f(S[k][id], v); });
  const isLesson = id => !!lessonById(id);
  const doneIds = new Set([...Object.keys(S.done), ...Object.keys(o.done || {}), ...Object.keys(S.doneAt || {}), ...Object.keys(o.doneAt || {})].filter(isLesson));
  for (const id of doneIds) {
    const hAt = num(S.doneAt[id]) ? S.doneAt[id] : 0, tAt = num(o.doneAt && o.doneAt[id]) ? o.doneAt[id] : 0;
    const hDone = S.done[id], tDone = o.done && num(o.done[id]) ? o.done[id] : undefined;
    if (tAt > hAt) {
      S.doneAt[id] = tAt;
      if (tDone != null) { S.done[id] = tDone; if (o.learn && num(o.learn[id])) S.learn[id] = o.learn[id]; }
      else { delete S.done[id]; S.learn[id] = 0; }
    } else if (hAt === tAt && tDone != null) {
      S.done[id] = hDone == null ? tDone : Math.min(hDone, tDone);
    }
  }
  join('learn', Math.max, id => isLesson(id) && !(num(S.doneAt[id]) && !S.done[id])); join('seen', Math.max, isLesson); join('quiz', Math.max, isLesson);
  join('explain', Math.max, id => EXPLAIN.some(x => x.id === id)); join('days', Math.max, id => /^\d+$/.test(id)); join('cases', Math.max, id => CASES.some(x => x.id === id)); join('exams', Math.max, id => EXAMS.some(x => x.id === id)); join('tried', Math.max, id => CASES.some(x => x.id === id));
  for (const [id, w] of Object.entries(o.own || {})) if (w && typeof w.t === 'string' && typeof w.q === 'string' && num(w.d) && !(S.own[id] && S.own[id].d >= w.d)) S.own[id] = { q: w.q, t: w.t.slice(0, 4000), d: w.d };
  const noteAt = w => w ? (num(w.at) ? w.at : num(w.d) ? w.d * 864e5 : 0) : 0;
  for (const [id, t] of Object.entries(o.notesDel || {})) if (num(t)) S.notesDel[id] = Math.max(S.notesDel[id] || 0, t);
  for (const [id, w] of Object.entries(o.notes || {})) if (w && ['q', 'k', 't', 'a', 'l', 's'].every(k => typeof w[k] === 'string') && num(w.d)) {
    const at = noteAt(w);
    if ((S.notesDel[id] || 0) >= at) continue;
    if (!S.notes[id] || at > noteAt(S.notes[id])) S.notes[id] = { q: w.q.slice(0, 600), k: w.k.slice(0, 60), t: w.t.slice(0, 1000), a: w.a.slice(0, 400), l: w.l, s: w.s, d: w.d, ...(num(w.at) ? { at: w.at } : {}), ...(num(w.f) ? { f: w.f } : {}) };
  }
  for (const [id, t] of Object.entries(S.notesDel)) if (S.notes[id] && t >= noteAt(S.notes[id])) delete S.notes[id];
  join('weak', Math.max, k => { const l = lessonById(k.split('/')[0]); return !!l && headings(l).some(h => k === l.id + '/' + h.id); });
  for (const [id, r] of Object.entries(o.read || {})) if (isLesson(id) && Array.isArray(r)) S.read[id] = [...new Set([...(S.read[id] || []), ...r.filter(x => typeof x === 'string' && /^s-[a-z0-9-]*$/.test(x))])];
  for (const [id, x] of Object.entries(o.pos || {})) if (isLesson(id) && S.pos[id] == null && /^s-[a-z0-9-]*$/.test(x)) S.pos[id] = x;
  if (!S.last && isLesson(o.last)) S.last = o.last;
  const pair = v => Array.isArray(v) && v.length === 2 && v.every(num);          // both counts come from the same answers, so the larger one wins
  if (o.sure && pair(o.sure.y) && pair(o.sure.n) && o.sure.y[1] + o.sure.n[1] > S.sure.y[1] + S.sure.n[1]) S.sure = { y: o.sure.y, n: o.sure.n };
  if (o.rev && o.rev.d === today() && num(o.rev.n)) S.rev = { d: today(), n: Math.max(reviewed(), o.rev.n) };       // today's portion is not done twice
  const coming = v => typeof v === 'string' && dayOf(v) >= today() ? v : '', here = coming(S.set.exam), there = coming(o.set && o.set.exam), EXAM = ['exam', 'mins', 'wish'];
  const hereAt = num(S.set.examAt) ? S.set.examAt : 0, thereAt = num(o.set && o.set.examAt) ? o.set.examAt : 0;
  let take = false;
  if (thereAt > hereAt) {
    take = true;
    EXAM.forEach(k => { if (o.set && typeof o.set[k] === typeof S.set[k]) S.set[k] = o.set[k]; });
    S.set.examAt = thereAt;
    if (!S.set.exam) S.plan = {};
    else if (o.plan && o.plan.exam === S.set.exam) S.plan = cleanPlan(o.plan);
  } else if (hereAt === thereAt && !!there && there !== here && (!here || which(here, there))) {
    take = true;
    EXAM.forEach(k => { if (typeof o.set[k] === typeof S.set[k]) S.set[k] = o.set[k]; });
  }
  if (fresh) { Object.keys(S.set).forEach(k => { if (!(here && EXAM.includes(k)) && k !== 'examAt' && o.set && typeof o.set[k] === typeof S.set[k]) S.set[k] = o.set[k]; }); if (['', 'light', 'dark'].includes(o.theme)) setTheme(o.theme); S.look = cleanLook(o.look); applyLook(S.look); }
  if (o.plan && o.plan.exam === S.set.exam && !(S.plan.days && S.plan.exam === S.set.exam)) S.plan = cleanPlan(o.plan);
  repair(S); dropWrongPast(); addNewItems(); regroup(); save(); return { n, exam: take && S.set.exam ? S.set.exam : '' };
}

/* ---------- a repeating event for the calendar app ---------- */
function calendarFile(time, days) {
  const [h, m] = time.split(':'), d = new Date(); if (days === 'week') while (d.getDay() % 6 === 0) d.setDate(d.getDate() + 1);
  const day = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', `PRODID:-//${NAME}//EN`, 'BEGIN:VEVENT', `UID:review-${Date.now()}@${KEY}`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, '')}`,
    `DTSTART:${day}T${h}${m}00`, 'DURATION:PT10M', 'RRULE:FREQ=' + (days === 'week' ? 'WEEKLY;BYDAY=MO,TU,WE,TH,FR' : 'DAILY'),
    'SUMMARY:' + tr('{0}: ten minutes of review', NAME), 'DESCRIPTION:' + tr('Open {0} and do the review of the day.', NAME), 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + tr('{0}: ten minutes of review', NAME), 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n');
}
