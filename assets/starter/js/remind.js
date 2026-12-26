/* Things that come back while you study: reminders, the way back, the warm-up, the progress page. Their settings: js/settings.js. */
'use strict';

/* ---------- going to look something up, and coming back ---------- */
let wayBack = null, parkedReview = null;
const backPill = el('div', { class: 'way-back', hidden: true });
document.body.append(backPill);
const hrefOf = it => `#${it.lesson.id}/${it.sec}`;
/* A link to the exact section that explains an item. It remembers where you were. */
const visiting = it => e => {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
  const c = S.cards[it.id];                                    // you wanted to read it again: ask soon
  if (c && c.last < today() && c.due > today() + 1) { c.due = today() + 1; save(); }
  leaveFor();
};
const visitLink = (it, text, cls = 'btn quiet') => el('a', { class: cls, href: hrefOf(it), onclick: visiting(it) }, text);
/* the same for the links inside the texts */
document.addEventListener('click', e => { const a = e.target.closest('a.to'); if (a && !(e.metaKey || e.ctrlKey || e.shiftKey || e.button)) leaveFor(); });
function leaveFor() { wayBack = { hash: location.hash || '#home', y: scrollY, label: document.title.replace(/^\(\d+\) /, '').replace(', ' + NAME, ''), hops: 0 }; }
function drawWayBack() {
  const here = location.hash || '#home';
  if (wayBack && wayBack.hash === here) wayBack = null;
  if (wayBack && wayBack.hops++ > (wayBack.from ? 0 : 2)) wayBack = null;   // you have moved on
  backPill.hidden = !wayBack; document.body.classList.toggle('has-back', !!wayBack);
  if (!wayBack) return;
  const w = wayBack;
  backPill.replaceChildren(
    el('button', { class: 'btn primary', type: 'button', onclick: () => { if (!w.from) { location.hash = w.hash; return; } wayBack = null; drawWayBack(); if (w.at) history.replaceState(null, '', w.at); scrollTo(0, w.y); if (w.from.isConnected) w.from.focus({ preventScroll: true }); } },
      w.from ? tr('Back to where you were') : tr('Back to {0}', w.hash.startsWith('#review') ? tr('your review') : w.label === NAME ? tr('Home') : w.label)),
    el('button', { class: 'x', type: 'button', 'aria-label': tr('Stay here'), onclick: () => { wayBack = null; drawWayBack(); } }, '×'));
}

/* ---------- one thing to remember, answered on the spot ---------- */
const TITLES = { card: tr('Do you remember?'), quiz: tr('Do you remember?'), code: tr('Can you still picture it?'), explain: tr('Could you explain it?'), lab: tr('Can you still do it?'), real: tr('What would you do?') };
const titleOf = it => { const c = S.cards[it.id]; return c && c.miss && !c.ivl ? tr('You missed this one') : TITLES[it.kind]; };
const inline = it => it.kind === 'card' || it.kind === 'code' || it.kind === 'real' || (it.kind === 'quiz' && it.quiz.opts && !it.quiz.code);
function answerEl(it) { return el('div', { class: 'ans' }, it.code ? formEl(it.code, tr('One way to write it')) : null, el('p', { html: md(it.a) })); }
function recallBox(it, { onDone = () => {}, extra = null, note = '' } = {}) {
  const row = el('div', { class: 'row' }), root = el('div', { class: 'recall' }), put = (...k) => row.replaceChildren(...k.filter(Boolean));
  const c0 = S.cards[it.id];
  const finish = g => {
    const c = grade(it.id, g), n = dueOf(it.id) - today();
    row.before(el('p', { class: 'after', role: 'status' }, g ? tr('Good. It comes back {0}.', inDays(n)) : c.rest ? tr('You have missed it several times, so it rests for a while. Read its section once more.') : tr('Now you have seen it again. It is in the review of today.')));
    put(visitLink(it, g ? tr('Open the lesson') : tr('Reread that section'), g ? 'btn sm quiet' : 'btn sm'), extra); onDone(g);
  };
  root.append(el('p', { class: 'from' }, (c0 ? tr('From an earlier lesson, {0}.', ago(c0.last)) : tr('From an earlier lesson.')) + (note ? ' ' + note : '')));
  if (it.kind === 'quiz' && inline(it)) {
    root.append(questionEl({ ...it.quiz, rid: it.id }, (ok, sure, helped) => { countSure(ok && !helped, sure); finish(gradeOf(ok, sure, helped)); }, { sure: S.set.sure }), row); put(extra);
    return root;
  }
  root.append(el('p', { class: 'ask-q', html: it.q ? md(it.q) : tr('A question from “{0}”. It comes with other numbers or another case each time.', esc(it.lesson.title)) }), row);
  if (inline(it)) {
    put(el('button', { class: 'btn sm primary', type: 'button', onclick: () => {
      row.before(answerEl(it));
      put(el('button', { class: 'btn sm primary', type: 'button', onclick: () => finish(2) }, tr('I knew it')), el('button', { class: 'btn sm', type: 'button', onclick: () => finish(0) }, tr('Not quite')));
      $('button', row).focus({ preventScroll: true });
    } }, tr('Show answer')), extra);
  } else put(el('a', { class: 'btn sm primary', href: '#review/item/' + encodeURIComponent(it.id), onclick: () => { leaveFor(); onDone(null); } }, it.kind === 'lab' ? tr('Try it') : tr('Answer it')), extra);
  return root;
}

/* ---------- choosing what to ask ---------- */
/* Fair game: not answered today, and either starting to fade or learned a while ago in this session */
function recallable(it) {
  const c = S.cards[it.id]; if (!active(it) || resting(c)) return false;
  if (c.n && c.last >= today()) return false;
  return c.last < today() ? strength(c) <= .96 : Date.now() - (c.t || 0) > 15 * 6e4;
}
function chooseRecall({ not = '', near = null, skip = new Set(), only = () => true } = {}) {
  const needs = near && lessonById(near) ? lessonById(near).needs || [] : [];
  return studied().filter(i => i.lesson.id !== not && !skip.has(i.id) && only(i) && recallable(i))
    .map(i => { const c = S.cards[i.id]; return [1 - strength(c) + (needs.includes(i.lesson.id) ? .25 : 0) + (c.miss ? .12 : 0) + (dueOf(i.id) <= today() ? .1 : 0) + Math.random() * .12, i]; })
    .sort((a, b) => b[0] - a[0]).map(x => x[1]);
}

/* ---------- reminders ---------- */
const toasts = el('div', { id: 'toasts', 'aria-live': 'polite' });
document.body.append(toasts);
const Remind = (() => {
  const GAP = { often: 5, normal: 12, rare: 30 }, started = Date.now();
  let lastKind = '', open = null, before = null;
  const close = () => { const had = toasts.contains(document.activeElement); toasts.replaceChildren(); open = null; if (had) (before && before.isConnected ? before : main).focus({ preventScroll: true }); };
  function show(title, body, { lane = 'var(--strong)', onSkip = () => {} } = {}) {
    close();
    open = el('section', { class: 'toast', 'aria-label': title, style: '--lane:' + lane },
      el('header', {}, el('h2', {}, title), el('button', { class: 'x', type: 'button', 'aria-label': tr('Not now'), title: tr('Not now'), onclick: () => { close(); onSkip(); } }, '×')), body);
    before = document.activeElement; toasts.replaceChildren(open); return open;
  }
  const quietPlace = () => { const n = hashParts()[0]; return lessonById(n) || ['lab', 'forms', 'glossary'].includes(n); };
  const busy = () => document.hidden || open || AI.open || pal.open || document.body.classList.contains('nav-open') || (document.activeElement && document.activeElement.matches('textarea,input:not([type=range]):not([type=checkbox])')) || !pop.hidden;
  /* Called at natural pauses: a page just opened, a section just finished */
  function nudge(force) {
    if (!force && AI.waiting) return false;
    const R = S.rem, now = Date.now();
    if (!force) {
      if (!GAP[S.set.nudge] || R.pause === today() || !quietPlace() || busy()) return false;
      if (now - Math.max(R.at, started - (GAP[S.set.nudge] - 1.5) * 6e4) < GAP[S.set.nudge] * 6e4) return false;
    }
    const here = hashParts()[0], fresh = new Set(Object.keys(R.shown).filter(k => R.shown[k] >= today() - 1));
    const list = chooseRecall({ not: here, near: here, skip: fresh }), it = list.find(i => i.kind !== lastKind) || list[0];
    if (!it) return false;
    lastKind = it.kind; R.at = now; R.shown[it.id] = today();
    Object.keys(R.shown).forEach(k => { if (R.shown[k] < today() - 3) delete R.shown[k]; });
    save();
    const near = lessonById(here) && (lessonById(here).needs || []).includes(it.lesson.id);
    const ask = () => show(titleOf(it), recallBox(it, { note: near ? tr('This lesson builds on it.') : '', onDone: g => { S.rem.skips = 0; save(); if (g) setTimeout(() => { if (open && !open.matches(':hover,:has(:focus-visible)')) close(); }, 12000); } }), {
      lane: laneOf(it.lesson.id).color,
      onSkip: () => { S.rem.skips++; if (S.rem.skips >= 3) { S.rem.skips = 0; S.rem.pause = today(); message(tr('Reminders are off until tomorrow'), tr('You closed three in a row, so I will leave you to your reading. You can choose how often they appear in '), link('#settings/reminders', tr('Settings')), '.'); } save(); }
    });
    /* It asks for attention without covering what is being read: a button first, the question when it is opened */
    if (force) ask(); else { close(); open = el('button', { class: 'btn nudge', type: 'button', onclick: () => { ask(); $('button:not(.x)', open)?.focus({ preventScroll: true }); } }, tr('Do you remember? One question')); toasts.replaceChildren(open); }
    return true;
  }
  function message(title, ...text) { return show(title, el('p', { class: 'msg' }, ...text)); }
  return { nudge, close, message, get open() { return !!open && open.matches('.toast'); } };
})();
/* It stays on every page: whoever goes on would lose the whole session */
onSaveProblem = () => { if (!$('#unsaved')) main.before(el('p', { id: 'unsaved', role: 'alert' }, el('b', {}, tr('Your progress is not being saved. ')), tr('This browser does not let the page store data, perhaps because of a private window or a full disk. Before you close it, '), el('button', { class: 'link-btn', type: 'button', onclick: exportProgress }, tr('save a copy in a file')), '.')); };

/* ---------- warm-up at the start of a lesson ---------- */
function warmUp(l) {
  if (S.rem.warm[l.id] === today()) return null;
  if (studied().filter(i => i.lesson !== l && S.cards[i.id].last === today()).length > 2) return null;      // you come from the review, or from the lesson before
  /* what the lesson builds on comes first, taking turns between the lessons; anything else only fills up */
  const pool = chooseRecall({ not: l.id, near: l.id, only: i => inline(i) }), turn = new Map(), base = i => (l.needs || []).includes(i.lesson.id) ? 0 : 1;
  const items = pool.map(i => { const k = turn.get(i.lesson.id) || 0; turn.set(i.lesson.id, k + 1); return [base(i), k, i]; }).sort((a, b) => a[0] - b[0] || a[1] - b[1]).slice(0, 3).map(x => x[2]);
  if (!items.length) return null;
  let k = 0, knew = 0; const box = el('section', { class: 'warm', 'aria-label': tr('Warm-up') }), body = el('div');
  const end = () => { S.rem.warm[l.id] = today(); save(); };
  const draw = () => {
    if (k >= items.length) { end(); body.replaceChildren(el('p', { style: 'margin:0', role: 'status' }, tr('Warm-up done: you remembered {0} of {1}. On to the new ideas.', knew, items.length))); return; }
    const next = el('button', { class: 'btn sm primary', type: 'button', hidden: true, onclick: () => { k++; draw(); } }, k + 1 < items.length ? tr('Next') : tr('Done'));
    body.replaceChildren(recallBox(items[k], { extra: next, onDone: g => { if (g) knew++; if (g != null) { next.hidden = false; } } }));
    head.textContent = tr('Before you start: {0} of {1}', k + 1, items.length);
  };
  const head = el('h2', {}, tr('Before you start'));
  box.append(el('header', {}, head, el('button', { class: 'link-btn', type: 'button', onclick: () => { end(); box.remove(); } }, tr('Skip'))), body);
  draw(); return box;
}

/* ---------- home: today ----------
   One thing to do, with its reason, and what comes after it */
function todayPanel() {
  const p = portion(), up = studied().map(i => dueOf(i.id)).filter(d => d > today()).sort((a, b) => a - b)[0], nx = nextStep(), due = p.items.length, act = el('div', { class: 'row' }), say = el('p', {});
  if (due) {
    act.append(link('#review', tr('Review {0}', plural(due, 'question')), 'btn primary'));
    say.append(`${tr('About {0}. Stop whenever you like: every answer is saved.', plural(minutes(p.items), 'minute'))}${p.waiting ? ' ' + tr('{0} more can wait until tomorrow.', p.waiting) : ''}${S.regroup === today() ? ' ' + tr('It has been a while, so each topic gets one question first. Where you still know it, the others on it are put off.') : ''}${behind(p) ? ' ' + BEHIND : ''} `,
      ...nx && !behind(p) ? [tr('Then: '), link(nx.href, nx.text.replace(new RegExp('^' + tr('Next lesson: {0}', '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')), '')), '.'] : !nx && CASES.every(passed) ? [tr('You have finished all the lessons. What is left is to keep them.')] : []);
  } else if (nx) {
    act.append(link(nx.href, nx.text, 'btn primary'));
    say.append(`${nx.why ? nx.why + ' ' : ''}${tr('Nothing to recall now.')}${up ? ' ' + tr('The next questions come back {0}.', inDays(up - today())) : ''}`);
  } else {
    const open = CASES.find(c => !passed(c)), gs = LESSONS.flatMap(l => l.goals.map(([, ...secs]) => goalState(l, secs))), n = gs.filter(x => x === 'holds').length;
    act.append(link('#progress/goals', tr('See your goals'), 'btn primary'), link('#test', tr('Test yourself'), 'btn'));
    say.append(el('b', {}, open ? tr('Almost finished. ') : tr('You have finished the course. ')), open ? tr('The case “{0}” comes once more {1}. Until then its ideas come back in the review.', plain(open.title), inDays(Math.max(1, AGAIN - today() + (S.tried[open.id] || 0)))) : tr('{0} of {1} goals remembered on a later day.', n, gs.length) + (up ? ' ' + tr('The review goes on by itself, less and less often: the next things come back {0}.', inDays(up - today())) : ''));
  }
  return el('div', { class: 'today' }, act, say);
}
/* Below it, only with an exam in the settings: how long there is, and what the plan has for today */
function examPanel() {
  const x = examDay(); if (!x) return null;
  const n = x - today(), r = lastRound(), open = LESSONS.filter(l => !S.done[l.id]).length, p = planState(), on = r.from <= today();
  const say = n === 0 ? tr('Your exam is today. Good luck.') : [tr('Your exam is {0}.', inDays(n)), open ? tr('{0} still open.', plural(open, 'lesson')) : '', studied().length ? on ? tr('The last round is on: everything comes once more before the day.') : tr('The last round of the review starts {0}.', inDays(r.from - today())) : ''].filter(Boolean).join(' ');
  const mock = !open && n && EXAMS.find(e => S.exams[e.id] == null);
  return el('div', { class: 'exam' }, el('p', {}, say, ' ', link('#settings/exam', p ? tr('See the plan') : tr('Change'))), mock ? el('p', {}, link('#test/exam/' + mock.id, tr('Take the practice exam: {0}', plural(mock.mins, 'minute'))), tr('. Early enough to repair what it shows.')) : null,
    p && p.today.length ? el('ul', { class: 'plan' }, p.today.map(planRow)) : null,
    p && p.late.length ? el('p', {}, tr('Behind the plan: {0}. Do that first, or ', p.late.map(w => plain(planned(w))).join('; ')), link('#settings/exam', tr('make the plan again')), '.') : null);
}
const planRow = t => el('li', { class: t.done ? 'done' : '' }, el('b', {}, t.d === today() ? tr('Today') : planDay(t.d)), el('span', {}, link(t.w === 'test' ? '#test' : t.w.startsWith('case:') ? '#test/cases/' + t.w.slice(5) : '#' + t.w, plain(planned(t.w))), t.done ? tr(', {0} min, done', t.m) : tr(', {0} min', t.m), el('small', {}, t.t)));
/* What the learner can do, goal by goal, from their answers. No percentages: the state says what to do */
const GOAL = { holds: () => tr('Remembered'), due: () => link('#review', tr('Due for review')), new: () => tr('Too early to say') };
const goalsNow = () => el('div', { class: 'goals-now' }, LESSONS.filter(l => S.learn[l.id]).map(l => el('section', {}, el('h3', {}, l.title), el('ul', {}, l.goals.map(([g, ...secs]) => { const s = goalState(l, secs), sec = secs.find(x => goalState(l, [x]) === 'miss') || secs[0]; return el('li', { class: s }, el('span', { html: md(g) }), el('b', {}, s === 'miss' ? el('a', { href: `#${l.id}/s-${sec}` }, tr('Missed: read again')) : GOAL[s]())); })))));
const meter = (v, color) => el('span', { class: 'meter', style: '--lane:' + color }, el('i', { 'aria-hidden': 'true' }, el('b', { style: `width:${Math.round(v * 100)}%` })), el('span', {}, `${Math.round(v * 100)}%`));

/* ---------- progress page ---------- */
/* What the learner wrote in the lessons, the newest first: it is theirs to use elsewhere */
function ownTexts() {
  const list = Object.values(S.own).sort((a, b) => b.d - a.d); if (!list.length) return '';
  return el('section', { class: 'section', id: 'own' }, el('h2', {}, tr('What you have written')), el('p', { class: 'lead' }, tr('Your own versions from the lessons, the newest of each.')),
    el('dl', { class: 'gl' }, list.map(w => el('div', {}, el('dt', {}, plain(w.q)), el('dd', {}, el('p', { class: 'own' }, w.t))))),
    el('button', { class: 'btn', type: 'button', onclick: () => download(KEY + '-my-texts.txt', 'text/plain', list.map(w => plain(w.q) + '\n\n' + w.t).join('\n\n----\n\n') + '\n') }, tr('Save them in a file')));
}
/* What the learner noted, and the report made from it */
function notesPart() {
  const list = () => Object.entries(S.notes).sort((a, b) => b[1].d - a[1].d); if (!list().length && !Object.values(S.cards).some(c => c.n)) return '';
  const box = el('section', { class: 'section', id: 'notes' }), msg = el('p', { class: 'small', role: 'status' });
  const copy = async () => { const t = siteReport(); try { await navigator.clipboard.writeText(t); msg.textContent = tr('Copied. Paste it where the site was made, for example in the chat with your AI.'); } catch (e) { msg.textContent = tr('The browser does not allow copying here. Copy the text yourself.'); const a = $('textarea', box) || el('textarea', { class: 'inp', rows: 10, readonly: true, 'aria-label': tr('The report') }); a.value = t; msg.after(a); a.focus(); a.select(); } };
  const draw = () => box.replaceChildren(el('h2', {}, tr('Make this site better')), el('p', { class: 'lead' }, tr('One report with your notes, and with the goals and questions that give you trouble. Whoever made the site, or the AI that did, can correct the lessons with it and shape the next one.')),
    list().length ? el('dl', { class: 'gl' }, list().map(([id, w]) => el('div', {}, el('dt', {}, w.k), el('dd', {}, el('p', {}, lessonById(w.l) ? link(`#${w.l}${w.s ? '/s-' + w.s : ''}`, w.q) : w.q), w.t ? el('p', { class: 'own' }, w.t) : null, el('button', { class: 'link-btn small', type: 'button', onclick: () => { delete S.notes[id]; S.notesDel[id] = Date.now(); save(); draw(); $('.btn', box).focus({ preventScroll: true }); } }, tr('Remove')))))) : el('p', { class: 'small muted' }, tr('You have noted no problem. Below the explanation of each answer there is a link for it.')),
    el('div', { class: 'row' }, el('button', { class: 'btn', type: 'button', onclick: copy }, tr('Copy the report'))), msg);
  draw(); return box;
}
function pageProgress(part) {
  const now = today(), st = studied(), T = S.set;
  /* memory, lesson by lesson */
  const rows = LANE_IDS.flatMap(k => inLane(k).map(l => {
    const v = lessonStrength(l.id), due = itemsOf(l.id).filter(i => active(i) && !cantDo(i.quiz) && dueOf(i.id) <= now).length, hs = headings(l).length, rd = (S.read[l.id] || []).length;
    const state = v == null && !S.learn[l.id] ? (rd ? tr('{0} of {1} sections read', rd, hs) : S.seen[l.id] ? tr('Opened') : tr('Not started')) : S.learn[l.id] === 0 ? tr('Paused') : due ? tr('{0} due', due) : v == null ? tr('Not asked yet') : tr('Nothing due');
    return el('li', {}, el('a', { href: '#' + l.id + (S.pos[l.id] && !S.done[l.id] ? '/' + S.pos[l.id] : '') }, l.title, el('span', { class: 'mins' }, tr('{0} min', l.mins))), v == null ? el('span', { class: 'meter' }) : meter(v, LANES[k].color), el('span', { class: 'st' }, state), v == null && !S.learn[l.id] ? el('span') : link('#review/' + l.id, tr('Review'), 'btn sm quiet'));
  }));
  /* what is coming back */
  const N = 14, cnt = Array.from({ length: N }, (_, d) => st.filter(i => { const x = dueOf(i.id) - now; return d ? x === d : x <= 0; }).length), top = Math.max(1, ...cnt);
  const dn = d => new Date(Date.now() + d * 864e5).toLocaleDateString(UI_LOCALE, { weekday: 'short', day: 'numeric' });
  const ahead = el('ol', { class: 'ahead', 'aria-label': tr('Things coming back in the next two weeks') }, cnt.map((c, d) => el('li', { title: `${d ? dn(d) : tr('Today')}: ${c}` }, el('b', {}, c ? String(c) : ''), el('i', { style: `height:${c / top * 110}px`, 'aria-hidden': 'true' }), el('span', {}, ...(d ? [dn(d).split(' ')[0], el('br'), dn(d).split(' ')[1]] : [tr('Now')])))));
  /* days studied */
  const wd = (new Date().getDay() + 6) % 7, from = now - wd - 28, cells = Array.from({ length: 35 }, (_, i) => { const d = from + i, n = S.days[d] || 0; return el('i', { class: d > now ? 'fut' : n >= 15 ? 'l3' : n >= 5 ? 'l2' : n ? 'l1' : '', title: d > now ? '' : `${dn(d - now)}: ${plural(n, 'answer')}` }); });
  /* how well “I’m sure” predicts a right answer */
  const [ry, ny] = S.sure.y, [rn, nn] = S.sure.n, pc = (a, b) => Math.round(a / b * 100);
  const sure = ny + nn < 10 ? null : el('section', { class: 'section', id: 'sure' }, el('h2', {}, tr('How well you judge yourself')),
    el('p', { class: 'lead' }, !ny ? tr('You never said that you were sure. Trust yourself now and then, and see what happens.') : ny >= 10 && pc(ry, ny) < 80 ? tr('You are often sure and wrong. When a question looks easy, say the reason to yourself before you answer.') : ny < 5 || nn < 5 ? tr('Too few answers of one kind for a verdict. Say “Not sure” whenever you hesitate.') : pc(rn, nn) > 75 && pc(ry, ny) - pc(rn, nn) < 15 ? tr('You know more than you think: most of your “not sure” answers are right.') : tr('Your feeling is a good guide: trust it when you decide what to repeat.')),
    el('ul', { class: 'judge' }, [[tr('When you were sure'), ry, ny], [tr('When you were not'), rn, nn]].map(([t, r, n]) => el('li', {}, el('span', {}, t), n ? meter(r / n, 'var(--accent)') : el('span', { class: 'meter' }), el('span', { class: 'st' }, n ? tr('{0} of {1} right', r, n) : tr('No answers yet'))))));
  const nd = Object.keys(S.days).filter(d => +d > now - 28).length;
  const msg = el('p', { class: 'small', role: 'status', style: 'margin:12px 0 0' }), say = t => { msg.textContent = t; };
  const file = el('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { const { n, exam } = mergeProgress(JSON.parse(await f.text()), (here, there) => confirm(tr('Your exam is on {0} here, and on {1} in the copy. Take the date of the copy?', planDay(dayOf(here)), planDay(dayOf(there))))); OPENED.clear(); pageProgress('data'); const m = $('#data [role=status]'); m.textContent = tr('Loaded. {0} updated from the copy.', plural(n, 'item')) + (exam ? ' ' + tr('Your exam on {0} came along.', planDay(dayOf(exam))) : ''); m.tabIndex = -1; m.focus({ preventScroll: true }); refreshCounts(); } catch (x) { say(x.message === 'another site' ? tr('This copy belongs to another site. Nothing was changed.') : tr('This file is not a copy of your progress. Nothing was changed.')); } } });
  main.replaceChildren(el('div', { class: 'page progress' }, el('h1', { class: 'pgt' }, tr('Progress')), el('p', { class: 'pgl' }, tr('What should still be in your memory, and what is about to come back.')),
    el('section', { class: 'section', id: 'memory' }, el('h2', {}, tr('What you still remember')), el('p', { class: 'lead' }, st.length ? tr('An estimate, from your answers and the days that have passed. It drops slowly on its own and rises when you recall something.') : tr('Nothing to estimate yet. Finish the quiz of a lesson, or mark it as done, and its ideas start coming back.')), el('ul', { class: 'mem' }, rows), st.length || !nextLesson() ? null : link('#' + nextLesson().id, tr('Start: {0}', nextLesson().title), 'btn primary')),
    st.length && LESSONS.some(l => S.learn[l.id]) ? el('section', { class: 'section', id: 'goals' }, el('h2', {}, tr('What you can do')), el('p', { class: 'lead' }, tr('A goal counts once you remember it on a later day.')), goalsNow()) : '',
    ownTexts(),
    sure || '',
    notesPart(),
    !st.length && !nd ? '' : el('section', { class: 'section two-up' }, el('div', {}, el('h2', {}, tr('Coming back')), el('p', { class: 'lead' }, tr('Each right answer makes the pause longer. {0} in the review.', plural(st.length, 'question')) + (cnt[0] > T.daily ? ' ' + tr('You get {0} a day, so today’s bar is spread over the next days.', T.daily) : '')), ahead),
      el('div', {}, el('h2', {}, tr('Days you studied')), el('p', { class: 'lead' }, tr('{0} of the last 28. Several short days teach more than one long one.', nd)), el('div', { class: 'days', role: 'img', 'aria-label': tr('{0} days with answers in the last four weeks', nd) }, [tr('Mon'), tr('Tue'), tr('Wed'), tr('Thu'), tr('Fri'), tr('Sat'), tr('Sun')].map(d => el('span', {}, d)), cells))),
    el('section', { class: 'section', id: 'data' }, el('h2', {}, tr('Your data')), el('p', { class: 'lead' }, tr('Every answer is saved at once, in this browser. Clearing the browser data deletes it, so keep a copy now and then.') + (S.saved ? ' ' + tr('Last copy: {0}.', ago(S.saved)) : '')),
      el('div', { class: 'row' }, el('button', { class: 'btn primary', type: 'button', onclick: () => { exportProgress(); say(tr('Copy saved in your downloads folder.')); } }, tr('Save a copy')), el('button', { class: 'btn', type: 'button', onclick: () => file.click() }, tr('Load a copy')), file, el('button', { class: 'link-btn', type: 'button', onclick: () => { if (confirm(tr('Delete everything that this site keeps in this browser? Progress, answers, reviews and settings go, and so does a saved AI key. This cannot be undone.'))) forgetEverything(); } }, tr('Reset progress'))),
      el('p', { class: 'small muted', style: 'margin:12px 0 0' }, tr('Loading a copy joins it with what is here. For each question the most recent answer wins, so you can also use it to move between two computers.')), msg)));
  const t = part && document.getElementById(part); if (t) requestAnimationFrame(() => t.scrollIntoView());
}
