/* App shell: navigation, pages, review deck, self-tests, search. */
'use strict';

const main = $('#main'), side = $('#side'), pop = $('#pop'), pal = $('#palette');
const LANE_IDS = Object.keys(LANES);
const inLane = k => LESSONS.filter(l => l.lane === k);
const laneOf = id => LANES[(lessonById(id) || LESSONS[0]).lane];
const plural = (n, w) => tr(n === 1 ? `{0} ${w}` : `{0} ${w}s`, n);
const link = (href, text, cls) => el('a', { href, class: cls }, text);
const SEARCH_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>';
/* Pages without content do not appear */
const FORMS = SITE.forms || tr('One idea, several forms');
const NAV = [['home', tr('Home')], ['review', tr('Review')], ROSETTA.length && ['forms', FORMS], ['test', tr('Test yourself')], ['progress', tr('Progress')], GLOSSARY.length && ['glossary', tr('Glossary')], ['settings', tr('Settings')]].filter(Boolean);

/* ---------- side navigation ---------- */
let navNow = 'home', pageTitle = '';
const setTitle = () => {
  const n = portion().items.length; document.title = (n ? `(${n}) ` : '') + pageTitle;
  const d = $('#due-m'); d.hidden = !n; d.setAttribute('aria-label', tr('Review, {0} due', n)); $('.badge', d).textContent = n;
  if (navigator.setAppBadge) (n ? navigator.setAppBadge(n) : navigator.clearAppBadge()).catch(() => {});   // the icon of the installed site
};
function refreshCounts() { drawSide(navNow); setTitle(); }
function drawSide(route) {
  navNow = route; const due = portion().items.length, top = side.scrollTop;
  const cur = r => r === route ? 'page' : null;
  side.replaceChildren(
    el('a', { class: 'brand', href: '#home' }, el('span', { class: 'brand-mark', 'aria-hidden': 'true' }), NAME),
    el('button', { class: 'side-search', type: 'button', onclick: openPalette, html: SEARCH_ICON + esc(tr('Search')) + '<kbd>' + (/Mac/.test(navigator.platform) ? '⌘K' : 'Ctrl K') + '</kbd>' }),
    ...NAV.filter(n => n[0] !== 'settings').map(([id, name]) => el('a', { class: 'nav-link', href: '#' + id, 'aria-current': cur(id) }, name, id === 'review' && due ? el('span', { class: 'badge', 'aria-label': tr('{0} due', due) }, String(due)) : null)),
    ...LANE_IDS.flatMap(k => [
      el('div', { class: 'lane-title' }, LANES[k].name),
      el('ul', { class: 'track', style: '--lane:' + LANES[k].color }, inLane(k).map(l => el('li', {}, el('a', { href: '#' + l.id, class: S.done[l.id] ? 'done' : '', 'aria-current': cur(l.id) }, l.title, S.done[l.id] ? el('span', { class: 'sr' }, tr(' (done)')) : null))))]),
    el('div', { class: 'side-foot' }, el('a', { class: 'nav-link', href: '#settings', 'aria-current': cur('settings') }, tr('Settings')), segEl([['', tr('Auto')], ['light', tr('Light')], ['dark', tr('Dark')]], S.theme || '', v => { setTheme(v); if (navNow === 'settings') $('#look').replaceWith(lookSettings()); }, tr('Theme'))));
  side.scrollTop = top; const at = $('.track a[aria-current]', side), foot = $('.side-foot', side); if (at) { const a = at.getBoundingClientRect(), f = foot.getBoundingClientRect(); if (a.bottom > f.top || a.top < 0) side.scrollTop += a.bottom - f.top + 60; }
}
/* On a small screen the navigation is a drawer, and the AI a sheet: what is hidden, and what lies behind them, cannot take the focus */
const small = matchMedia('(max-width:860px)'), phone = matchMedia('(max-width:640px)');
function veil() {
  const nav = document.body.classList.contains('nav-open'), sheet = phone.matches && AI.open;
  main.inert = nav || sheet; $$('.topbar,.skip,.way-back,#toasts,.ai-fab').forEach(x => { x.inert = nav || sheet; }); const ai = $('#ai'); if (ai) ai.inert = nav;
}
/* The Back gesture of a phone closes what lies over the page, instead of leaving the lesson. An open drawer or sheet is an entry
   of the history: closing it takes the entry away, a link inside it takes its place */
let layer = null, linked = false;
const openLayer = close => { if (layer || !small.matches) return; layer = close; history.scrollRestoration = 'manual'; history.pushState({ layer: 1 }, ''); };
const dropLayer = close => { if (layer !== close || linked) return; layer = null; if (history.state && history.state.layer) history.back(); };
addEventListener('popstate', () => { const c = layer; layer = null; if (c) c(); setTimeout(() => { if (!layer) history.scrollRestoration = 'auto'; }, 50); });
document.addEventListener('click', e => { linked = !!layer && !!e.target.closest('a[href^="#"]') && !(e.metaKey || e.ctrlKey || e.shiftKey || e.button); }, true);
const setNav = open => { const was = document.body.classList.contains('nav-open'); document.body.classList.toggle('nav-open', open); $('#menu-btn').setAttribute('aria-expanded', String(open)); side.inert = small.matches && !open; veil(); if (open) openLayer(closeNav); else if (was) dropLayer(closeNav); };
const closeNav = () => setNav(false);
small.addEventListener('change', closeNav);
$('#menu-btn').addEventListener('click', () => { const o = !document.body.classList.contains('nav-open'); setNav(o); if (o) $('.brand', side).focus(); });
$('#scrim').addEventListener('click', closeNav);
side.addEventListener('click', e => { if (e.target.closest('a')) closeNav(); });
$('#search-btn-m').addEventListener('click', () => openPalette());

/* ---------- home ---------- */
function pageHome() {
  const done = LESSONS.filter(l => S.done[l.id]).length, back = studied().length > 0 || done > 0;     // people who return want today's work, not the introduction
  /* The path opens every home page, for newcomers and for people who return. A site of one lesson shows the sections of that lesson */
  const at = nextLesson(), now = l => l === at;
  const stop = l => {
    const rd = (S.read[l.id] || []).length, m = lessonStrength(l.id);
    const note = [now(l) ? (rd || S.seen[l.id] ? tr('You are here') : back ? tr('Next') : tr('Start here')) : '', S.done[l.id] ? tr('Done') : rd >= headings(l).length ? tr('the quiz is left') : rd ? tr('{0} of {1} sections', rd, headings(l).length) : ''].filter(Boolean).join(', ');
    return el('a', { class: 'stop' + (S.done[l.id] ? ' done' : now(l) ? ' now' : ''), href: '#' + l.id + (S.pos[l.id] && !S.done[l.id] ? '/' + S.pos[l.id] : ''), 'aria-current': now(l) ? 'step' : null }, el('b', {}, l.title), el('span', {}, l.short), el('span', { class: 'mins' }, LESSONS.length > 1 ? tr('Lesson {0}, {1} min', LESSONS.indexOf(l) + 1, l.mins) : tr('{0} min', l.mins)), note ? el('em', { class: S.done[l.id] ? '' : 'part' }, note[0].toUpperCase() + note.slice(1), S.done[l.id] && m != null ? el('i', {}, ', ' + tr('memory {0}%', Math.round(m * 100))) : null) : null);
  };
  const part = (l, h) => { const r = h.id === 'check-yourself' ? !!S.done[l.id] : (S.read[l.id] || []).includes('s-' + h.id); return el('a', { class: 'stop stop-part' + (r ? ' done' : ''), href: `#${l.id}/s-${h.id}` }, el('b', { html: md(h.text) }), el('span', { class: 'mins' }, tr('{0} min', sectionMins(l).at(headings(l).indexOf(h)))), r ? el('em', {}, h.id === 'check-yourself' ? tr('Done') : tr('Read')) : null); };      // the quiz is no section: at(-1), the last of the minutes, is its own
  const heroLab = back ? '' : SITE.preview ? previewEl(SITE.preview) : SITE.heroLab ? labEl(SITE.heroLab, { hero: true }, 'h2') : '';      // heroLab: sites made before there was a preview
  const hours = LESSONS.reduce((a, l) => a + l.mins, 0), long = hours < 90 ? plural(hours, 'minute') : tr('{0} hours', Math.round(hours / 30) / 2), nx = nextStep();
  const map = el('div', { class: 'map' }, el('div', { class: 'lanes' }, LANE_IDS.filter(k => inLane(k).length).map(k => el('div', { class: 'lane', style: '--lane:' + LANES[k].color }, el('h3', {}, LANES[k].name), LESSONS.length > 1 ? inLane(k).map(stop) : [stop(LESSONS[0]), ...[...headings(LESSONS[0]), { id: 'check-yourself', text: tr('Quiz') }].map(h => part(LESSONS[0], h))]))),
    CASES.length ? el('div', { class: 'join-stop' }, el('p', {}, el('b', {}, CASES.length > 1 ? tr('At the end: cases that need several lessons') : tr('At the end: a case that needs several lessons')), tr('A situation, and nobody tells you which idea applies.')), CASES.every(passed) ? el('b', {}, tr('Solved')) : link('#test/cases', CASES.length > 1 ? tr('See the cases') : tr('See the case'), 'btn')) : '');
  main.replaceChildren(el('div', { class: 'page' },
    el('section', { class: 'hero' + (heroLab ? '' : ' alone') + (back ? ' back' : '') }, el('div', {},
      el('h1', {}, SITE.title), back ? todayPanel() : [el('p', { class: 'lead' }, SITE.lead), el('div', { class: 'row' }, link(nx.href, nx.text, 'btn primary'))], examPanel()), heroLab),
    el('section', { class: 'section path' }, el('h2', {}, tr('Your learning path')), el('p', { class: 'lead' }, back ? (LESSONS.length > 1 ? tr('{0} of {1} lessons done.', done, LESSONS.length) : tr('{0} of {1} done.', done, LESSONS.length)) : SITE.map), map,
      back ? '' : el('p', { class: 'facts' }, tr('{0}, about {1}. No account: your progress stays in this browser.', plural(LESSONS.length, 'lesson'), long))),
    !IDEAS.length ? '' : el('section', { class: 'section' }, el('h2', {}, tr('Ideas that keep coming back')), el('p', { class: 'lead' }, tr('When something new looks strange, ask which of these it is.')),
      el('dl', { class: 'gl ideas' }, IDEAS.map(i => el('div', {}, el('dt', {}, i.name), el('dd', {}, el('p', { html: md(i.s) }), el('ul', {}, i.at.map(([id, sec, how]) => el('li', {}, el('a', { class: 'to', href: `#${id}/s-${sec}` }, how))))))))),
    /* before the first answer only: later it would be read by nobody */
    back ? '' : el('section', { class: 'section' }, el('h2', {}, tr('How to study with it')), el('div', { class: 'loop' },
      [[tr('Predict'), tr('Questions come before the explanation. Commit to an answer: a wrong guess, followed by the reason, helps you remember the right one.')], [tr('Work it out'), tr('Worked examples open one step at a time, so try each step first. Then solve a similar one yourself.')], SITE.apply, [tr('Recall'), tr('What you study comes back after a day, then after longer and longer pauses. A few minutes a day: that is where most of the learning happens.')]].map(([h, p]) => el('div', {}, el('h3', {}, h), el('p', {}, p))))),
    installEl(), el('p', { class: 'small muted', style: 'margin-top:2.5rem' }, tr('Your progress is saved in this browser after every answer. '), link('#progress/data', tr('Save a copy')), tr(' now and then. Exam date, colours, AI and reminders are in the '), link('#settings', tr('settings')), '.')));
}

/* ---------- lesson ---------- */
/* The lessons opened in this visit, with the answers given on them: looking something up elsewhere loses nothing */
const OPENED = new Map(); let byLink = false, shown = '';
/* where each other page was when it was left: the Back button of the browser returns there */
const PLACE = new Map(); addEventListener('scroll', () => { if (shown === location.hash) PLACE.set(shown, scrollY); }, { passive: true });
document.addEventListener('click', e => { byLink = !!e.target.closest('a[href]'); }, true);
let stayHere = null;                                        // moves inside the open lesson: building the page again would throw away the answers on it
function pageLesson(l, sec) {
  const was = OPENED.get(l.id); if (was && was.day === today()) { const y = was.y, h = was.h; S.last = l.id; save(); was.start(sec); if (!sec && (!byLink || !S.done[l.id])) requestAnimationFrame(() => scrollTo(0, y * (h ? document.documentElement.scrollHeight / h : 1))); return; }
  const L = LANES[l.lane], i = LESSONS.indexOf(l), prev = LESSONS[i - 1], next = LESSONS[i + 1];
  S.last = l.id; S.seen[l.id] = 1; save();
  const jump = id => { const h = document.getElementById(id); if (!h) return; h.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); h.tabIndex = -1; h.focus({ preventScroll: true }); history.replaceState(null, '', `#${l.id}/${id}`); };
  const here = (id, text, cls, ...more) => el('a', { class: cls, href: `#${l.id}/${id}`, onclick: e => { e.preventDefault(); if (!e.currentTarget.closest('.secnav')) { wayBack = { hash: '', at: location.hash, y: scrollY, from: e.currentTarget, hops: 0 }; drawWayBack(); } jump(id); } }, text, ...more);
  const body = el('div', { class: 'page lesson' }, goalsEl(l, here), warmUp(l), l.blocks.map((b, idx) => renderBlock(b.t === 'ask' && b.q?.make != null ? { ...b, q: { ...b.q, mid: `b:${l.id}:${idx}` } } : b)));
  { const n = {}; $$('.lab', body).forEach(x => { const k = n[x.id] = (n[x.id] || 0) + 1; if (k > 1) x.id += '--' + k; }); }      // one simulation twice, with other presets
  /* The end of a lesson: the main idea, what happens now, the way on */
  const doneBox = el('div', { class: 'fin' }), onward = el('div', { class: 'next-row' });
  const readAll = () => { S.read[l.id] = headings(l).map(h => 's-' + h.id); ticks(); };
  let ran = false;                                          // the quiz was taken in this visit, so the missed questions are at hand
  const drawDone = () => {
    const d = S.done[l.id], c = d && nextCase(), to = c ? ['#test/cases/' + c.id, tr('Now a case: {0}', c.title)] : next ? ['#' + next.id, tr('Next: {0}', next.title)] : ['#home', d ? tr('Finish') : tr('Back to home')];
    const set = on => { if (on) { S.done[l.id] = today(); learn(l); readAll(); } else { delete S.done[l.id]; S.learn[l.id] = 0; } S.doneAt[l.id] = Date.now(); save(); drawDone(); refreshCounts(); $('button', doneBox).focus({ preventScroll: true }); };
    doneBox.replaceChildren(...(d ? [el('p', { class: 'big' }, tr('Lesson done'))] : []), d || S.quiz[l.id] != null ? el('p', { html: `<b>${esc(tr('The main idea.'))}</b> ` + md(l.idea) }) : '', ...(d ? [el('p', {}, tr('From tomorrow its ideas come back in the review, a few at a time.'), ...(S.set.calHas ? [] : [tr(' A closed page cannot remind you: '), link('#settings/calendar', tr('put the review in your calendar')), '.'])), next && l.leads ? el('p', { html: `<b>${esc(tr('Still open.'))}</b> ` + md(l.leads) }) : '', el('button', { class: 'link-btn small', type: 'button', onclick: () => set(false) }, tr('Mark as not done'))]
      : [el('p', {}, S.quiz[l.id] == null ? tr('The quiz above finishes the lesson. You can also finish without it.') : [el('b', {}, tr('Not finished yet. ')), ran ? tr('Retry the questions you missed, and the lesson is done. Or mark it as done yourself.') : tr('Take the quiz again, and the lesson is done if it goes well. Or mark it as done yourself.')]), el('button', { class: 'btn sm', type: 'button', onclick: () => set(true) }, tr('Mark as done'))]));
    onward.replaceChildren(prev ? link('#' + prev.id, tr('Previous: {0}', prev.title), 'btn quiet') : el('span'), link(to[0], to[1], 'btn' + (d ? ' primary' : '')));
  };
  drawDone();
  /* The quiz finishes the lesson if it went well, or once the missed questions are right too. Then its cards enter the review.
     Questions that were answered come back in any case. */
  let tookQuiz = S.quiz[l.id];
  let cleared = false; const plant = () => { if (!S.done[l.id] && S.learn[l.id] !== 0 && (cleared || tookQuiz >= 60)) { learn(l); S.done[l.id] ||= today(); S.doneAt[l.id] = Date.now(); readAll(); save(); drawDone(); refreshCounts(); } };
  const note = (q, ok, sure, helped) => { const t = quizNote(q, ok, sure, helped), it = ITEM.get(q.rid); return ok || !it ? t : [t + ' ', here(it.sec, tr('Reread “{0}”', it.secName))]; };
  body.append(renderBlock(H(tr('Quiz'), 'check-yourself')), quizEl(l.quiz.map(q => ({ ...q, rid: `q:${l.id}:${q.id}` })), { id: l.id, onAnswer: note, onDone: p => { ran = true; S.quiz[l.id] = Math.max(p, S.quiz[l.id] || 0); tookQuiz = p; if (S.learn[l.id] === 0) delete S.learn[l.id]; plant(); drawDone(); save(); refreshCounts(); }, onCleared: () => { cleared = true; plant(); } }), doneBox, onward,
    !(l.more || []).length ? '' : el('div', { class: 'sources' }, el('h3', {}, tr('To go deeper')), el('ul', {}, l.more.map(([t, u, s]) => el('li', {}, el('a', { href: u, target: '_blank', rel: 'noopener' }, t), el('span', { html: md(s) }))))),
    sourcesOf(l), noteEl(s => ({ id: `n:${l.id}:${s}`, q: tr('The section “{0}”', plain(secName(l, s))), l: l.id, s }), tr('Something wrong or unclear in this lesson?'), headings(l).map(h => [h.id, plain(h.text)])));
  const hs = $$(':scope > h2', body);
  const nav = el('nav', { class: 'secnav', 'aria-label': tr('Sections of this lesson') }, el('div', {}, hs.map((h, j) => here(h.id, h.textContent, null, ' ', el('small', {}, tr('{0} min', sectionMins(l)[j]))))));
  nav.addEventListener('focusin', e => { const b = nav.firstChild; if (b.scrollWidth > b.clientWidth) b.scrollLeft += e.target.getBoundingClientRect().left - b.getBoundingClientRect().left - 24; });
  const cols = el('div', { class: 'cols-l', style: `--lane:${L.color}` },
    el('header', { class: 'lesson-head' }, el('div', {}, el('p', { class: 'crumb' }, el('span', {}, L.name), el('span', { class: 'sr' }, ', '), el('span', { class: 'sep', 'aria-hidden': 'true' }, '·'), el('span', { class: 'crumb-idx' }, tr('Lesson {0} of {1}', i + 1, LESSONS.length)), el('span', { class: 'sr' }, ', '), el('span', { class: 'sep', 'aria-hidden': 'true' }, '·'), el('span', { class: 'crumb-time' }, tr('About {0} min', l.mins))), el('h1', {}, l.title), el('p', { class: 'idea', html: md(l.short) }))),
    nav, body);
  const links = $$('a', nav), strip = nav.firstChild; let on = -1, tick = 0, since = Date.now();
  const ticks = () => links.forEach((a, j) => a.classList.toggle('read', (S.read[l.id] || []).includes(hs[j].id)));
  const isRead = j => { const r = S.read[l.id] = S.read[l.id] || []; if (j < hs.length - 1 && !r.includes(hs[j].id)) { r.push(hs[j].id); ticks(); save(); } };
  const moved = (from, to) => {
    if (to === from + 1 && Date.now() - since > 8000) { isRead(from); clearTimeout(pause); pause = setTimeout(() => { if (to === hs.length - 1) return; if (from >= 0 && AI.pauseAt(l, hs[from].id.slice(2))) return; Remind.nudge(); }, 1200); }
    since = Date.now(); if (from >= 0 || sec) { S.pos[l.id] = hs[to].id; save(); }
  };
  let pause = 0;
  const spy = () => { tick = 0; const y = 190; let k = 0; hs.forEach((h, j) => { if (h.getBoundingClientRect().top < y) k = j; }); if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) k = hs.length - 1; if (k !== on) { moved(on, k); on = k; links.forEach((a, j) => { a.classList.toggle('on', j === k); j === k ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'); }); const a = links[k]; if (strip.scrollWidth > strip.clientWidth) strip.scrollTo({ left: a.offsetLeft - strip.clientWidth / 2 + a.offsetWidth / 2 }); } };
  const onScroll = () => { if (!tick) tick = requestAnimationFrame(spy); };
  /* Runs at each opening: what the page listens to stops when it is left, and the simulations begin again */
  let again = false; const kept = { day: today(), y: 0, start(sec) {
    main.replaceChildren(cols); if (again) { $$('.lab', body).forEach(x => { if (!x.again) return; const n = x.again(); n.id = x.id; x.replaceWith(n); }); drawDone(); } again = true;
    stayHere = id => { if (id) jump(id); else scrollTo(0, 0); }; pause = setTimeout(() => Remind.nudge(), 9000); ticks(); on = -1; since = Date.now();
    const where = () => { if (shown === location.hash) { kept.y = scrollY; kept.h = document.documentElement.scrollHeight; } }; addEventListener('scroll', onScroll, { passive: true }); addEventListener('scroll', where, { passive: true });
    onLeave(() => { stayHere = null; clearTimeout(pause); removeEventListener('scroll', onScroll); removeEventListener('scroll', where); }); spy(); arrive(sec);
  } };
  function arrive(sec) { if (sec) { const h = document.getElementById(sec); if (h) requestAnimationFrame(() => { h.scrollIntoView(); h.classList.remove('arrived'); void h.offsetWidth; h.classList.add('arrived'); h.tabIndex = -1; h.focus({ preventScroll: true }); }); } }
  OPENED.set(l.id, kept); kept.start(sec);
}

/* Where each claim of the lesson comes from. What nobody could confirm says so */
function sourcesOf(l) {
  const open = (l.rules || []).filter(r => r.untested != null); if (!(l.claims || []).length && !open.length) return '';
  return el('details', { class: 'sources claims' }, el('summary', {}, l.checked ? tr('Where the facts come from, checked on {0}', new Date(l.checked + 'T12:00').toLocaleDateString(UI_LOCALE, { day: 'numeric', month: 'long', year: 'numeric' })) : tr('Where the facts come from')),
    el('ul', {}, (l.claims || []).map(([s, , from, url, said]) => el('li', {}, el('span', { html: md(s) + ' ' }), from ? [/^not opened/i.test(said || '') ? el('b', {}, tr('Named, but not opened by the author: ')) : '', url ? el('a', { href: url, target: '_blank', rel: 'noopener' }, from) : el('span', {}, `(${from})`)] : el('b', {}, said ? tr('Not confirmed: {0}', said) : tr('Not confirmed.')))), open.map(r => el('li', {}, el('span', { html: md(r.s) + ' ' }), el('b', {}, tr('Not tested for exceptions: {0}', r.untested))))));
}

/* What the lesson is for */
function goalsEl(l, here) {
  const n = (l.needs || []).map(lessonById);
  return el('section', { class: 'warm goals', 'aria-label': tr('Goals of this lesson') }, el('h2', {}, tr('After this lesson you can')), el('ul', {}, l.goals.map(([g]) => el('li', { html: md(g) }))),
    n.length ? el('p', { class: 'small muted' }, tr('It builds on '), n.flatMap((x, k) => [k ? (k === n.length - 1 ? tr(' and ') : ', ') : '', link('#' + x.id, x.title)]), '.') : null,
    S.done[l.id] ? el('p', { class: 'small muted' }, tr('You finished this lesson {0}. Its exercises are empty again, so that you can test yourself.', ago(S.done[l.id]))) : null,
    S.quiz[l.id] == null ? el('p', { class: 'small muted' }, tr('You can do this already? '), here('s-check-yourself', tr('Take the quiz first')), tr(' and read only what you miss.')) : null,
    S.done[l.id] ? null : el('p', { class: 'small muted' }, tr('Stop whenever you like: the site remembers where you were.')));
}

/* ---------- simulations ---------- */
const programs = () => LESSONS.flatMap(l => { let sec = ''; return l.blocks.flatMap(b => { if (b.t === 'h') sec = 's-' + b.id; return b.t === 'try' ? [{ ...b, h: `#${l.id}/${sec}`, lesson: l }] : []; }); });

function pageLab(id) {
  const v = LABS[id]; if (!v) return pageHome();
  const l = lessonById(v.lesson);
  main.replaceChildren(el('div', { class: 'page' }, el('p', {}, link('#' + l.id, tr('Back to {0}', l.title))), v.bare ? [el('h1', { class: 'pgt' }, v.title), el('p', { class: 'pgl', html: md(v.blurb) })] : el('h1', { class: 'sr' }, v.title),
    labEl(id, {}, 'h1'), el('p', {}, tr('Explained in the lesson '), link('#' + l.id, l.title), '.')));
}

/* ---------- one idea, several forms ----------
   A form is code by default. Give it block constructors (P, TABLE, FORM…) when the subject is not programming. */
const formEl = (c, label) => typeof c === 'string' ? codeEl(c, label) : el('div', {}, [].concat(c).map(renderBlock));
function pageForms(id) {
  let cur = ROSETTA.find(r => r.id === id) || ROSETTA[0], hide = false; const out = el('div', { class: 'out' }), list = el('div', { class: 'list', role: 'group', 'aria-label': tr('Ideas') });
  if (!cur) return pageHome();
  const btns = ROSETTA.map(r => el('button', { type: 'button', onclick: () => { cur = r; draw(); history.replaceState(null, '', '#forms/' + r.id); } }, r.name));
  const draw = () => {
    btns.forEach((b, i) => b.setAttribute('aria-pressed', String(ROSETTA[i] === cur)));
    out.replaceChildren(el('h2', {}, cur.name), el('p', { html: md(cur.idea) }), tb, ...cur.forms.map(f => el('section', { class: 'model', style: '--lane:' + laneOf(f.lesson).color }, el('h3', {}, f.name), hide ? el('button', { class: 'btn sm', type: 'button', onclick: e => e.currentTarget.replaceWith(formEl(f.code, f.name)) }, tr('Compare')) : formEl(f.code, f.name), el('p', {}, el('span', { html: md(f.note) + ' ' }), link('#' + f.lesson + '/s-' + f.sec, tr('Lesson: {0}', lessonById(f.lesson).title))))));
  };
  const tb = el('button', { class: 'btn sm quiet', type: 'button', 'aria-pressed': 'false', onclick: () => { hide = !hide; tb.textContent = hide ? tr('Show everything again') : tr('Hide them'); tb.setAttribute('aria-pressed', String(hide)); draw(); tb.focus({ preventScroll: true }); } }, tr('Hide them'));
  list.append(...btns); draw();
  main.replaceChildren(el('div', { class: 'page' }, el('h1', { class: 'pgt' }, FORMS), el('p', { class: 'pgl' }, tr('The same idea in each of its forms. Hide them, sketch each one on paper, and compare.')), el('div', { class: 'ros' }, list, out)));
}

/* ---------- review ---------- */
const met = l => !!S.learn[l.id] || !!S.done[l.id];
const quizNote = (q, ok, sure, helped) => { if (!q.rid) return ''; if (q.ahead) return tr('You have not had this lesson yet, so the question does not enter the review.'); gradeQuiz(q.rid, ok, sure, helped); return tr('This question comes back {0}.', inDays(dueOf(q.rid) - today())); };
/* After several misses on different days: more of the same does not help */
const restNote = it => el('div', { class: 'trap', role: 'status' }, el('p', {}, el('b', {}, tr('This one keeps slipping away. ')), tr('Asking again will not repair it, so it rests for a while. Read '), visitLink(it, `“${it.secName}”`, 'to'), tr(' once more, slowly, and say the reason in your own words.')));
let reviewedElsewhere = () => {};
function pageReview(arg, id) {
  /* back from a look into a lesson: the card is as you left it, with what you had written */
  const back = parkedReview && parkedReview.day === today() && (!byLink || !arg && parkedReview.mode === 'today' || wayBack && wayBack.hash === location.hash) ? parkedReview : null; parkedReview = null; if (back) return back.open();
  const area = el('div'), pills = el('div', { class: 'filters', role: 'group', 'aria-label': tr('What to review') });
  let mode = '', queue = [], good = 0, again = 0, spared = 0, carry = ''; const tries = new Map();
  const weak = () => studied().filter(i => { const c = S.cards[i.id]; return !resting(c) && (!c.ivl || c.miss > 0 && strength(c) < .97 || strength(c) < .88); }).sort((a, b) => strength(S.cards[a.id]) - strength(S.cards[b.id])).slice(0, 20);
  const pools = { today: () => portion().items, weak: () => mix(weak()), all: () => mix(shuffle(studied())) };
  let offered = null;                                      // the choices do not change under the finger during a sitting
  const start = m => { offered = null; mode = m; good = again = spared = 0; queue = pools[m] ? pools[m]() : mix(shuffle(itemsOf(m).filter(i => !cantDo(i.quiz)))); drawPills(); draw(); };
  const drawPills = () => {
    const sel = el('select', { class: 'inp', 'aria-label': tr('Review one lesson'), onchange: e => { if (e.target.value) start(e.target.value); } }, el('option', { value: '' }, tr('One lesson…')), LESSONS.map(l => el('option', { value: l.id }, l.title)));
    sel.value = lessonById(mode) ? mode : '';
    pills.replaceChildren(...[['today', tr('Today'), portion().items.length], ['weak', tr('Weak spots'), weak().length], ['all', tr('Everything studied'), studied().length]].filter(([k, , n], i, a) => offered ? offered.includes(k) || k === mode : k === mode || !i || n && n !== a[i - 1][2] && n !== a[0][2]).map(([k, t, n], i, a) => { if (!i) offered = a.map(x => x[0]); return [k, `${t} (${n})`]; }).map(([k, n]) => el('button', { class: 'pill', type: 'button', 'aria-pressed': String(k === mode), onclick: () => start(k) }, n)), sel);
  };
  const finished = () => {
    const up = studied().map(i => dueOf(i.id)).filter(d => d > today()).sort((a, b) => a - b), p = portion(), n = good + again, nx = nextStep();
    const first = up.length ? up.filter(d => d === up[0]).length : 0;
    const more = p.waiting && !p.items.length ? el('button', { class: 'btn', type: 'button', onclick: () => { queue = mix(dueItems().slice(0, 10)); draw(); } }, tr('Ten more now')) : null;
    area.replaceChildren(el('div', { class: 'fin' }, n ? el('p', { class: 'big', tabindex: -1 }, mode === 'today' ? tr('Done for today') : tr('Done')) : '',
      el('p', {}, n ? (again ? tr('{0} recalled, {1} missed on the way.', good, again) : tr('{0} recalled.', good)) + (spared ? ' ' + (spared === 1 ? tr('One more on the same ideas can wait: your answers covered them.') : tr('{0} more on the same ideas can wait: your answers covered them.', spared)) : '') : studied().length ? tr('Nothing is due right now.') : tr('Nothing to review yet. Finish the quiz of a lesson, or mark it as done, and its ideas come here from the next day.'), up.length ? ' ' + (first === 1 ? tr('The next one comes back {0}.', inDays(up[0] - today())) : tr('The next {0} come back {1}.', first, inDays(up[0] - today()))) : '', p.waiting && !p.items.length ? ' ' + tr('{0} more can wait until tomorrow.', p.waiting) : ''), behind(p) ? el('p', { class: 'small' }, BEHIND) : null,
      el('div', { class: 'row' }, nx ? link(nx.href, nx.text, 'btn primary') : null, more, aiTools('more'), nx ? null : link('#test', tr('Test yourself'), 'btn'))));
  };
  /* the new card stands at the top if it does not fit below */
  const toCard = () => { const r = area.getBoundingClientRect(); if (r.top < covered() || r.bottom > innerHeight) area.firstChild.scrollIntoView(); };
  const draw = () => {
    AI.cardDone(); if (!queue.length) return finished();
    const it = queue[0], st = stateOf(it.id), bot = el('div', { class: 'bot' }), mid = el('div', { class: 'mid' });
    const source = () => visitLink(it, tr('Explained in {0}, “{1}”', it.lesson.title, it.secName), 'src');   // only after the answer: which idea applies is part of the question
    const card = el('article', { class: 'fc', style: '--lane:' + laneOf(it.lesson.id).color }, el('div', { class: 'top' }, el('span', {}, lessonById(mode) ? it.lesson.title : titleOf(it)), el('span', { class: 'left', style: 'margin-left:auto;flex:none' }, tr('{0} left', queue.length))));
    let told = ''; const foot = el('p', { class: 'small muted', style: 'margin-top:14px', role: 'status' }), next = () => { if (told) carry = told; queue.shift(); drawPills(); draw(); const b = $('.fc .q, .fc .bot .btn, .fin .big, .fin .btn', area); if (b) b.focus({ preventScroll: true }); toCard(); };
    /* What is missed comes back in the same sitting, but not for ever: after a few misses a night's sleep does more */
    const misses = tries.get(it.id) || 0, rest = misses >= (it.kind === 'explain' ? 1 : 2), soon = rest ? tr('tomorrow') : tr('in a few minutes');
    const settle = g => { const c = grade(it.id, g); if (g) good++; else { again++; tries.set(it.id, misses + 1); if (c.rest) return c; if (rest) { c.due = today() + 1; save(); refreshCounts(); } else queue.splice(Math.min(4, queue.length), 0, it); } tell(); return c; };
    /* A right answer can cover other questions on the same idea. They leave at once, and the card says so: three numbers that disagree cost trust */
    let off = 0; const tell = () => {
      if (mode === 'today') { const all = queue.length; queue = queue.filter((i, k) => !k || dueOf(i.id) <= today()); off = all - queue.length; if (off) { spared += off; told = foot.textContent = off === 1 ? tr('One other question on the same idea can wait too: you knew it.') : tr('{0} other questions on the same idea can wait too: you knew it.', off); } }
      drawPills(); $('.left', card).textContent = (queue.length > 1 ? tr('{0} left', queue.length - 1) : tr('The last one')) + (off ? ', ' + tr('{0} more can wait', off) : '');
    };
    let judged;                                             // what the AI said about the first written answer: the grade to start from
    const grades = () => {
      bot.replaceChildren(...[tr('Missed'), tr('Hard'), tr('Good'), tr('Easy')].map((n, g) => el('button', { class: 'btn grade', type: 'button', onclick: () => { const c = settle(g); if (!c.rest) return next(); mid.append(restNote(it)); bot.replaceChildren(el('button', { class: 'btn primary', type: 'button', onclick: next }, tr('Next'))); $('button', bot).focus({ preventScroll: true }); } }, n, el('small', {}, g ? inDays(returns(it.id, plan(st, g).due) - today()) : soon))));
      $$('button', bot)[judged ?? 2].focus({ preventScroll: true });
    };
    const show = () => { mid.append(el('div', { class: 'aa' }, answerEl(it), source(), noteEl(() => ({ id: it.id, q: it.q, l: it.lesson.id, s: it.sec.slice(2) }), tr('Something wrong with this card?')))); grades(); };
    let hint = tr('Say the answer aloud first.') + (matchMedia('(any-hover:hover)').matches ? ' ' + tr('Keys: Space shows the answer, 1 to 4 grade it.') : '');
    if (it.kind === 'quiz') {
      hint = tr('The answer decides when the question comes back.');
      mid.append(el('div', { class: 'in-q' }, questionEl({ ...it.quiz, rid: it.id }, (ok, sure, helped) => { countSure(ok && !helped, sure); const c = settle(gradeOf(ok, sure, helped)); told = ''; bot.replaceChildren(el('button', { class: 'btn primary', type: 'button', onclick: next }, tr('Next')), el('span', { class: 'small muted' }, ok || c.rest ? tr('Comes back {0}.', inDays(dueOf(it.id) - today())) : tr('Comes back {0}.', soon)), source()); if (c.rest) mid.append(restNote(it)); $('button', bot).focus({ preventScroll: true }); }, { sure: S.set.sure })));
    } else {
      card.append(el('div', { class: 'qq', style: it.kind === 'card' ? null : 'flex:none', html: md(it.q) }));
      if (it.kind === 'real') mid.append(el('p', { class: 'cue' }, tr('A situation from real life. Decide what you would do before you look.')));
      if (it.kind === 'code') mid.append(el('p', { class: 'cue' }, tr('Picture the shape of it first. Exact names do not matter.')));
      if (it.kind === 'lab') {
        const holder = el('div', { class: 'lab-in' }), b = el('button', { class: 'btn', type: 'button', onclick: () => { b.parentNode.remove(); holder.append(labEl(it.lab, {}, 'h2')); } }, tr('Open the simulation here'));
        mid.append(el('div', { class: 'pad' }, b), holder); hint = tr('Commit to an answer, try it in the simulation, then compare.');
      }
      if (it.kind === 'explain') {
        hint = tr('Tick only what you really said. The points you cover decide when it comes back.');
        const notes = draftOf(it.id, el('textarea', { class: 'inp', 'aria-label': tr('Your notes'), placeholder: tr('Say it aloud as if you were explaining it to a friend, or write a few lines here.') })), check = aiTools('notes', it.ex, notes); mid.append(el('div', { class: 'pad' }, notes));
        bot.append(el('button', { class: 'btn primary', type: 'button', onclick: () => {
          const x = it.ex, info = el('span', { class: 'small muted', role: 'status' });
          const lvl = () => { const f = $$('input:checked', rub).length / x.points.length; return f > .99 ? 3 : f >= .6 ? 2 : f >= .3 ? 1 : 0; };
          const upd = () => { const g = lvl(); info.textContent = tr('Comes back {0}.', g ? inDays(returns(it.id, plan(st, g).due) - today()) : soon); };
          const rub = el('ul', { class: 'rubric' }, x.points.map(p => el('li', {}, el('label', {}, el('input', { type: 'checkbox', onchange: upd }), el('span', { html: md(p) })))));
          const h = el('h2', { tabindex: -1 }, tr('Tick what you covered')); mid.append(el('div', { class: 'aa' }, h, rub, el('p', {}, info), el('h2', {}, tr('One way to explain it')), el('p', { html: md(x.answer) }), source()));
          bot.replaceChildren(el('button', { class: 'btn primary', type: 'button', onclick: () => { notes.used(); S.explain[x.id] = $$('input:checked', rub).length / x.points.length; settle(lvl()); next(); } }, tr('Next'))); upd(); h.focus({ preventScroll: true });
        } }, tr('Compare'))); if (check) bot.append(check);
      } else bot.append(...[el('button', { class: 'btn primary', type: 'button', onclick: show }, tr('Show answer')), it.kind === 'card' || it.kind === 'real' ? aiTools('card', it, mid, v => { if (v === 'off') judged = undefined; else judged ??= { bad: 0, warn: 1, good: 2 }[v]; }) : null].filter(Boolean));
    }
    card.append(mid, bot);
    foot.textContent = carry || hint; carry = ''; area.replaceChildren(card, foot);
  };
  const key = e => { if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || pal.open || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || e.target.closest('.lab')) return; const gs = $$('.grade', area); if (gs.length && /^[1-4]$/.test(e.key)) { e.preventDefault(); gs[+e.key - 1].click(); } else if (e.key === ' ' && !gs.length && !e.target.closest('button,a,summary,[role=button]')) { const b = $('.fc .bot .btn', area); if (b) { e.preventDefault(); b.click(); } } };
  addEventListener('keydown', key);
  const page = el('div', { class: 'page' }, el('h1', { class: 'pgt' }, tr('Review')), pills, area);
  const leave = () => { removeEventListener('keydown', key); parkedReview = queue.length ? { day: today(), mode, open: () => { main.replaceChildren(page); addEventListener('keydown', key); onLeave(leave); drawPills(); } } : null; };
  onLeave(leave); main.replaceChildren(page);
  /* the same review was done in another tab: what is no longer due leaves this one too */
  reviewedElsewhere = () => { if (!page.isConnected || mode !== 'today' || !queue.length) return; const now = queue[0]; queue = queue.filter(i => S.cards[i.id] && dueOf(i.id) <= today()); if (queue[0] !== now) draw(); drawPills(); };
  if (arg === 'item' && ITEM.has(id)) { queue = [ITEM.get(id)]; mode = 'item'; drawPills(); draw(); }
  else start(lessonById(arg) || pools[arg] ? arg : 'today');
}

/* ---------- test yourself ---------- */
let studiedOnly = true;
const studiedToggle = onchange => {
  const inp = el('input', { type: 'checkbox', checked: studiedOnly, onchange: e => { studiedOnly = e.target.checked; parkedQuiz = null; parkedExplain = null; onchange(); } });
  return { wrap: el('label', { class: 'chk' }, inp, tr('Only lessons I’ve done')), set(v) { studiedOnly = v; inp.checked = v; } };
};
function pageTest(tab, id) {
  const area = el('div'), tabs = [['quiz', tr('Mixed quiz')], EXPLAIN.length && ['explain', tr('Explain it yourself')], CASES.length && ['cases', tr('Cases')], EXAMS.length && ['exam', EXAMS.length > 1 ? tr('Practice exams') : tr('Practice exam')]].filter(Boolean); const views = { quiz: mixedQuiz, explain: explainIt, cases: caseStudies, exam: practiceExam }; if (!tabs.some(t => t[0] === tab)) tab = 'quiz';
  const show = t => { if (parkQuiz) parkQuiz(); history.replaceState(null, '', '#test/' + t); area.replaceChildren(); views[t](area); };
  main.replaceChildren(el('div', { class: 'page' }, el('h1', { class: 'pgt' }, tr('Test yourself')), el('p', { class: 'pgl' }, tr('Find out what you really understand. Recognising which idea applies is part of the exercise.')),
    tabs.length > 1 ? el('div', { style: 'margin-bottom:28px' }, segEl(tabs, tab, show, tr('Kind of practice'))) : '', area));
  views[tab](area, id);
}
/* a case that needs lessons not yet studied says which, until they are done */
const needsFor = c => { const l = [...new Set(c.ideas.map(i => i[0]))].filter(i => !S.done[i]).map(lessonById); return l.length && l.length < LESSONS.length ? el('span', { class: 'small muted' }, tr(' Before it: '), l.flatMap((x, i) => [i ? ', ' : '', link('#' + x.id, x.title)]), '.') : null; };
const CASE_OPEN = new Map();                                // a case that was begun stays as it was, for this visit
/* A situation, then a few decisions that follow from each other. Earlier answers stay on the page. */
function caseStudies(area, id) {
  const c = CASES.find(x => x.id === id);
  if (!c) {
    const listBox = el('div');
    const drawList = () => {
      const shown = CASES.filter(x => !studiedOnly || x.ideas.every(([l]) => met(lessonById(l))));
      if (!shown.length) {
        const nx = nextLesson();
        listBox.replaceChildren(el('div', { class: 'fin' },
          el('p', {}, tr('No case has all of its lessons done yet. Finish its lessons first, or turn off “Only lessons I’ve done” to preview upcoming cases.')),
          el('div', { class: 'row' },
            nx ? link('#' + nx.id, tr('Start: {0}', nx.title), 'btn primary') : null,
            el('button', { class: 'btn', type: 'button', onclick: () => { only.set(false); drawList(); } }, tr('Show all cases')))));
        return;
      }
      listBox.replaceChildren(el('dl', { class: 'gl' }, shown.map(x => el('div', {}, el('dt', {}, link('#test/cases/' + x.id, x.title)), el('dd', {}, el('span', { html: md(x.short) }), needsFor(x), CASE_OPEN.has(x.id) || begun('case:' + x.id).get() ? el('b', {}, tr(' Begun: go on.')) : null, S.cases[x.id] != null ? el('b', {}, ' ' + tr('Best result: {0}%.', S.cases[x.id])) : null)))));
    };
    const only = studiedToggle(drawList);
    area.replaceChildren(el('div', { class: 'row', style: 'margin-bottom:16px' }, only.wrap), listBox);
    return drawList();
  }
  const kept = CASE_OPEN.get(id); if (kept) return area.replaceChildren(kept);
  const mem = begun('case:' + id), was = mem.get(); let right = was ? was.right : 0; const box = el('div', { class: 'lesson case' }, el('p', { class: 'small' }, link('#test/cases', tr('All cases'))), el('h2', { html: md(c.title) }), c.story.map(renderBlock));
  const step = k => {
    if (k >= c.steps.length) {
      mem.set(null);
      const pct = Math.round(right / c.steps.length * 100), counts = caseCounts(c) || passed(c); if (counts) { S.cases[c.id] = Math.max(pct, S.cases[c.id] || 0); S.tried[c.id] = today(); save(); }
      box.append(el('p', { class: 'q', tabindex: -1 }, el('b', {}, tr('{0} of {1} right.', right, c.steps.length)), passed(c) ? ' ' + tr('Solved.') : ''), el('div', { class: 'key', html: `<p>${md(c.wrap)}</p>` }), el('p', { class: 'small' }, tr('The ideas behind it: '), c.ideas.flatMap(([l, s], i) => [i ? ', ' : '', el('a', { class: 'to', href: `#${l}/s-${s}` }, secName(lessonById(l), s))]), '.'),
        passed(c) ? '' : el('p', {}, counts ? tr('Not solved yet: that takes 60%. Reread the sections of the steps you missed. ') : tr('You have just seen the answers, so this time does not count. '), tr('The case is worth another try {0}.', inDays(S.tried[c.id] + AGAIN - today()))),
        el('div', { class: 'row' }, ...(s => s ? [link(s.href, s.text, 'btn primary')] : [link('#home', passed(c) ? tr('Finish') : tr('Home'), 'btn primary')])(nextStep()), el('button', { class: 'btn quiet', type: 'button', onclick: () => { CASE_OPEN.delete(id); mem.set(null); caseStudies(area, id); scrollTo(0, 0); } }, tr('Answer it again'))));
      return;
    }
    const foot = el('div', { class: 'row', style: 'margin-top:16px' });
    box.append(el('div', { class: 'ask' }, el('div', { class: 'tag' }, tr('Step {0} of {1}', k + 1, c.steps.length)), questionEl(c.steps[k].make != null ? { ...c.steps[k], mid: `c:${c.id}:${k}` } : c.steps[k], ok => { const at = c.steps[k].at; if (ok) right++; else if (at && lessonById(at[0])) flag(lessonById(at[0]), at[1]); countDay(); save(); mem.set({ k: k + 1, right }); const b = el('button', { class: 'btn primary', type: 'button', onclick: () => { b.remove(); step(k + 1); const x = [...$$('.q', box)].pop(); x.tabIndex = -1; x.focus({ preventScroll: true }); x.scrollIntoView({ block: 'nearest' }); } }, k + 1 < c.steps.length ? tr('Go on') : tr('What to take from it')); foot.append(b); b.focus({ preventScroll: true }); }), foot));
  };
  if (was) box.append(el('p', { class: 'muted' }, tr('You had answered {0} of {1} steps, {2} right.', was.k, c.steps.length, was.right))); CASE_OPEN.set(id, box); area.replaceChildren(box); step(was ? was.k : 0);
}
/* An exam as it will be: all tasks at once, a clock, no help and no answers until it is handed in. Then the learner gives the points, one by one, with the solution beside
   their own text. What lost more than half of its points comes back in the review tomorrow */
function practiceExam(area, id) {
  const x = EXAMS.find(e => e.id === id) || (EXAMS.length === 1 ? EXAMS[0] : null), tidy = n => +n.toFixed(6), sumOf = e => tidy(e.tasks.reduce((a, t) => a + t.pts, 0)), best = e => S.exams[e.id] != null ? el('b', {}, ' ' + tr('Best result: {0}%.', S.exams[e.id])) : null;
  if (!x) return area.replaceChildren(el('dl', { class: 'gl' }, EXAMS.map(e => el('div', {}, el('dt', {}, link('#test/exam/' + e.id, e.title)), el('dd', {}, tr('{0}, {1}, {2}.', plural(e.tasks.length, 'task'), plural(sumOf(e), 'point'), plural(e.mins, 'minute')), best(e))))));
  const mem = begun('exam:' + x.id), box = el('div', { class: 'lesson paper-ex' }), top = sumOf(x), head = t => el('h2', { tabindex: -1 }, t), show = (...k) => { box.replaceChildren(...k); const h = $('h2', box); if (h && box.isConnected) { h.focus({ preventScroll: true }); if (box.getBoundingClientRect().top < covered()) box.scrollIntoView(); } };
  const missing = [...new Set(x.tasks.flatMap(t => t.at.map(a => a[0])))].filter(l => !S.done[l]).map(lessonById);
  const intro = () => show(head(x.title), el('p', {}, tr('{0}, {1}, {2}.', plural(x.tasks.length, 'task'), plural(top, 'point'), plural(x.mins, 'minute')), best(x)), x.note ? el('p', { html: md(x.note) }) : '', el('p', {}, tr('Work as on the day: in one sitting, without the lessons. You see the solutions after you hand in, and give yourself the points.')),
    missing.length ? el('p', { class: 'small muted' }, tr('It also asks about lessons you have not finished: '), missing.flatMap((l, i) => [i ? ', ' : '', link('#' + l.id, l.title)]), tr('. It tells you more once they are done.')) : '', el('div', { class: 'row' }, el('button', { class: 'btn primary', type: 'button', onclick: () => { const at = Date.now(); mem.set({ at }); sit(at); } }, tr('Start the exam'))));
  const task = (t, i, ...more) => el('section', { class: 'task' }, el('h3', {}, tr('Task {0}', i + 1), el('span', { class: 'mins' }, plural(t.pts, 'point'))), (t.story || []).map(renderBlock), el('div', { class: 'q', html: md(t.q) }), t.code ? codeEl(t.code, '', t.prose) : '', ...more);
  const field = (t, i) => draftOf(`x:${x.id}:${i}`, el('textarea', { class: 'inp', rows: t.rows || 6, maxlength: 8000, 'aria-label': tr('Your answer to task {0}', i + 1), placeholder: tr('Write here, or on paper.') }));
  const sit = at => {      // the browser may keep nothing: what a step needs comes with the call
    const end = at + x.mins * 6e4, clock = el('b', {}), tick = () => { const m = Math.ceil((end - Date.now()) / 6e4); clock.textContent = m > 0 ? tr('{0} left', plural(m, 'minute')) : tr('The time is up. Hand in what you have.'); };
    tick(); const every = setInterval(tick, 5000), stop = () => clearInterval(every); onLeave(stop); const fields = x.tasks.map(field);
    show(head(x.title), el('p', { class: 'clock' }, clock), ...x.tasks.map((t, i) => task(t, i, fields[i])), el('div', { class: 'row' }, el('button', { class: 'btn primary', type: 'button', onclick: () => { stop(); const over = Math.max(0, Math.round((Date.now() - end) / 6e4)); mem.set({ at, over, done: true }); mark(fields, over); } }, tr('Hand in')), el('button', { class: 'btn quiet', type: 'button', onclick: () => { stop(); mem.set(null); intro(); } }, tr('Stop without a result'))));
  };
  const mark = (fields, over) => {
    const sum = el('b', { role: 'status' }), got = x.tasks.map(() => 0), all = () => tidy(got.reduce((a, b) => a + b, 0)), draw = () => { sum.textContent = tr('{0} of {1} points', all(), top); };
    const parts = x.tasks.map((t, i) => { const f = fields[i]; f.readOnly = true; f.hidden = !f.value.trim(); const card = task(t, i, f, el('div', { class: 'written' }, el('b', { class: 'h' }, tr('One good solution')), typeof t.solution === 'string' ? el('p', { html: mdLines(t.solution) }) : el('div', {}, t.solution.map(renderBlock)), el('p', { class: 'small muted' }, tr('Give yourself the points that somebody strict would give.')),
      el('ul', { class: 'rubric' }, t.points.map(([say, n]) => el('li', {}, el('label', {}, el('input', { type: 'checkbox', onchange: e => { got[i] = tidy(got[i] + (e.target.checked ? n : -n)); draw(); } }), el('span', { html: md(say) + ` <b>${n}</b>` })))))), noteEl(() => ({ id: `x:${x.id}:${i}`, q: t.q, a: f.value, l: t.at[0][0], s: t.at[0][1] }), tr('Something wrong with this task?'))); const ai = f.value.trim() && typeof t.solution === 'string' && aiTools('write', card, { q: t.q, solution: t.solution, points: t.points.map(p => p[0]) }, f); if (ai) f.after(ai); return card; });
    const finish = el('button', { class: 'btn primary', type: 'button', onclick: () => {
      const pct = Math.round(all() / top * 100), low = x.tasks.filter((t, i) => got[i] < t.pts / 2), secs = [...new Map(low.flatMap(t => t.at).map(a => [a.join('/'), a])).values()];
      S.exams[x.id] = Math.max(pct, S.exams[x.id] || 0); countDay(); secs.forEach(([l, s]) => flag(lessonById(l), s)); save(); mem.set(null); fields.forEach(f => f.used());
      show(head(`${pct}%`), el('p', {}, over ? tr('{0} of {1} points, with {2} more than allowed.', all(), top, plural(over, 'minute')) : tr('{0} of {1} points, in time.', all(), top)), secs.length ? el('p', {}, tr('Read these again. Their questions come back tomorrow: '), secs.flatMap(([l, s], i) => [i ? ', ' : '', el('a', { class: 'to', href: `#${l}/s-${s}` }, plain(secName(lessonById(l), s)))]), '.') : el('p', {}, tr('No task lost more than half of its points.')),
        el('div', { class: 'row' }, link('#home', tr('Home'), 'btn primary'), el('button', { class: 'btn quiet', type: 'button', onclick: intro }, tr('Take it again'))));
    } }, tr('Finish'));
    draw(); show(head(tr('Your points')), el('p', {}, tr('Compare each answer with the solution, and tick only what yours has.')), ...parts, el('p', { class: 'clock' }, sum), el('div', { class: 'row' }, finish));
  };
  area.replaceChildren(box); const m = mem.get(); if (!m) intro(); else if (m.done) mark(x.tasks.map(field), m.over || 0); else sit(m.at);
}
function lanePills(set, onchange) {
  if (LANE_IDS.length < 2) return '';                        // one topic is no choice
  return el('div', { class: 'filters', role: 'group', 'aria-label': tr('Topics') }, LANE_IDS.map(k => el('button', { class: 'pill', type: 'button', 'aria-pressed': String(set.has(k)), onclick: e => { set.has(k) ? set.size > 1 && set.delete(k) : set.add(k); e.currentTarget.setAttribute('aria-pressed', String(set.has(k))); onchange && onchange(); } }, LANES[k].name)));
}
let parkedQuiz = null, parkQuiz = null;                     // a quiz stays as it was while you look at something else
function mixedQuiz(area) {
  const set = new Set(LANE_IDS); let n = 15, take = 15; const many = el('div', { style: 'display:contents' }), box = parkedQuiz || el('div'); parkQuiz = () => { parkedQuiz = box; }; parkQuiz();
  const lessonsIn = () => LESSONS.filter(l => set.has(l.lane) && (!studiedOnly || met(l)));
  const only = studiedToggle(() => { sizes(); if (box.childNodes.length) go(); });
  /* only the numbers that there are questions for, and all of them while they are few */
  const sizes = () => {
    const have = lessonsIn().reduce((a, l) => a + l.quiz.length, 0), list = [10, 15, 25].filter(x => x < have).map((x, i) => [x, i ? String(x) : tr('10 questions')]); if (have <= 25) list.push([have, tr('All {0}', have)]);
    take = list.some(([x]) => x === Math.min(n, have)) ? Math.min(n, have) : list.at(-1)[0];                        // n: what was asked for. Infinity: all of them, also when there are more
    many.replaceChildren(list.length > 1 ? segEl(list, take, v => { take = +v; n = take === have ? Infinity : take; }, tr('How many')) : have ? el('span', { class: 'muted' }, plural(have, 'question')) : '');
  };
  const go = () => {
    const lessons = lessonsIn();
    if (!lessons.length) {
      const nx = nextLesson();
      box.replaceChildren(el('div', { class: 'fin' },
        el('p', {}, tr('You have not finished any lesson in these topics yet. Finish a lesson (or mark it as done), or turn off “Only lessons I’ve done” to try questions ahead of time.')),
        el('div', { class: 'row' },
          nx ? link('#' + nx.id, tr('Start: {0}', nx.title), 'btn primary') : null,
          el('button', { class: 'btn', type: 'button', onclick: () => { only.set(false); sizes(); go(); } }, tr('Include unstudied lessons')))));
      return;
    }
    const pool = lessons.flatMap(l => l.quiz.map(q => ({ ...q, ahead: !met(l), from: l.title, lid: l.id, rid: `q:${l.id}:${q.id}` })));
    const items = shuffle(pool).slice(0, take), few = isFinite(n) && items.length < n && el('p', { class: 'small muted' }, tr('{0} so far: every lesson you study adds its own.', plural(items.length, 'question')));
    const sum = log => { const by = new Map(); log.forEach(({ q, ok }) => { const e = by.get(q.lid) || [0, 0]; e[1]++; if (ok) e[0]++; by.set(q.lid, e); }); return el('div', { class: 'tbl', html: `<table><thead><tr><th>${esc(tr('Lesson'))}</th><th>${esc(tr('Right'))}</th></tr></thead><tbody>` + [...by].sort((a, b) => a[1][0] / a[1][1] - b[1][0] / b[1][1]).map(([id, e]) => `<tr><td><a href="#${id}">${esc(lessonById(id).title)}</a>${[...new Set(log.filter(x => !x.ok && x.q.lid === id).map(x => x.q.rid))].map(r => ITEM.get(r)).filter((i, k, a) => i && a.findIndex(j => j.sec === i.sec) === k).map(i => `<br><a class="to small" style="font-weight:400" href="${hrefOf(i)}">${esc(tr('Reread “{0}”', i.secName))}</a>`).join('')}</td><td>${esc(tr('{0} of {1}', e[0], e[1]))}</td></tr>`).join('') + '</tbody></table>' }); };
    box.replaceChildren(few || '', quizEl(items, { onAnswer: quizNote, summary: sum, doneLabel: tr('Same questions again') }), el('p', { style: 'margin-top:16px' }, el('button', { class: 'btn quiet', type: 'button', onclick: go }, tr('New set of questions'))));
    box.scrollIntoView({ block: 'nearest' }); $('.q', box)?.focus({ preventScroll: true });
  };
  sizes(); area.append(lanePills(set, sizes), el('div', { class: 'row', style: 'margin-bottom:24px;align-items:center' }, many, only.wrap, el('button', { class: 'btn primary', type: 'button', onclick: go }, tr('Start'))), box);
}
let parkedExplain = null;                                   // the card stays as it was while you read in the lesson
function explainIt(area) {
  if (parkedExplain && parkedExplain.only === studiedOnly) return area.append(...parkedExplain.nodes);
  const set = new Set(LANE_IDS); const box = el('div'); let last = null;
  const eligible = () => EXPLAIN.filter(o => { const l = lessonById(o.lesson); return set.has(l.lane) && (!studiedOnly || met(l)); });
  const nextQ = () => { const all = eligible(); if (!all.length) return null; const pool = all.length > 1 ? all.filter(o => o !== last) : all; const lo = Math.min(...pool.map(o => S.explain[o.id] ?? -1)); return pick(pool.filter(o => (S.explain[o.id] ?? -1) <= lo + .01)); };
  const draw = () => {
    const o = last = nextQ();
    if (!o) {
      const nx = nextLesson();
      box.replaceChildren(el('div', { class: 'fin' },
        el('p', {}, tr('You have not finished any lesson with explanation prompts in these topics yet. Finish a lesson first, or turn off “Only lessons I’ve done” to try them ahead of time.')),
        el('div', { class: 'row' },
          nx ? link('#' + nx.id, tr('Start: {0}', nx.title), 'btn primary') : null,
          el('button', { class: 'btn', type: 'button', onclick: () => { only.set(false); draw(); } }, tr('Include unstudied lessons')))));
      return;
    }
    const L = laneOf(o.lesson), les = lessonById(o.lesson), n = EXPLAIN.filter(x => S.explain[x.id] != null).length;
    const bot = el('div', { class: 'bot' }), notes = draftOf('e:' + o.id, el('textarea', { class: 'inp', 'aria-label': tr('Your notes'), placeholder: tr('Say it aloud as if you were explaining it to a friend, or write a few lines here.') }));
    const mid = el('div', { class: 'pad' }, notes);
    const card = el('article', { class: 'fc', style: '--lane:' + L.color }, el('div', { class: 'top' }, el('span', {}, les.title), el('span', { style: 'margin-left:auto' }, tr('{0} of {1} tried', n, EXPLAIN.length))), el('div', { class: 'qq', style: 'flex:none', tabindex: -1, html: md(o.q) }), mid, bot);
    const reveal = () => {
      const iid = 'e:' + o.id, before = stateOf(iid); let counted = false;
      const sc = el('span', { role: 'status', style: 'font-weight:600' }), rub = el('ul', { class: 'rubric' }, o.points.map(p => el('li', {}, el('label', {}, el('input', { type: 'checkbox', onchange: upd }), el('span', { html: md(p) })))));
      function upd() { const k = $$('input:checked', rub).length; const f = S.explain[o.id] = k / o.points.length; if (k || counted) { if (!counted) { counted = true; countDay(iid); } S.cards[iid] = plan(before, f > .99 ? 3 : f >= .6 ? 2 : f >= .3 ? 1 : 0); } save(); sc.textContent = tr('{0} of {1} points covered', k, o.points.length) + (k ? ', ' + tr('comes back {0}', inDays(S.cards[iid].due - today())) : ''); }
      const h = el('h2', { tabindex: -1 }, tr('Tick what your explanation covered')); mid.append(h, rub, el('p', {}, sc), el('h2', {}, tr('One way to explain it')), el('p', { style: 'margin:0;max-width:68ch', html: md(o.answer) }));
      h.focus({ preventScroll: true }); upd(); bot.replaceChildren(el('button', { class: 'btn primary', type: 'button', onclick: () => { notes.used(); if (!counted) { countDay(iid); S.cards[iid] = plan(before, 0); save(); refreshCounts(); } draw(); $('.fc', box)?.scrollIntoView({ block: 'nearest' }); $('.qq', box)?.focus({ preventScroll: true }); } }, tr('Next question')), el('a', { class: 'btn quiet', href: '#' + les.id, onclick: leaveFor }, tr('Open the lesson')));
    };
    bot.append(...[el('button', { class: 'btn primary', type: 'button', onclick: reveal }, tr('Compare')), aiTools('notes', o, notes), el('button', { class: 'btn quiet', type: 'button', onclick: draw }, tr('Another question'))].filter(Boolean));
    box.replaceChildren(card);
  };
  const only = studiedToggle(() => { parkedExplain = { only: studiedOnly, nodes }; draw(); });
  const nodes = [lanePills(set, draw), el('div', { class: 'row', style: 'margin-bottom:16px' }, only.wrap), box];
  parkedExplain = { only: studiedOnly, nodes }; area.append(...nodes); draw();
}
/* ---------- glossary ---------- */
const GL = new Map(); GLOSSARY.forEach(g => [g.term, ...(g.aliases ||= [])].forEach(t => GL.set(t.toLowerCase(), g)));
function pageGlossary(term = '') {
  const sorted = [...GLOSSARY].sort((a, b) => a.term.localeCompare(b.term, UI_LOCALE, { sensitivity: 'base' }));
  const count = el('p', { class: 'small muted', role: 'status', style: 'margin:-.5rem 0 1rem' });
  const dl = el('dl', { class: 'gl' }), none = el('p', { class: 'muted', hidden: true }, tr('No term matches.'));
  const draw = q => {
    const r = sorted.filter(g => (g.term + ' ' + g.aliases.join(' ') + ' ' + g.def).toLowerCase().includes(q));
    count.textContent = q ? tr('{0} of {1}', r.length, plural(sorted.length, 'term')) : plural(sorted.length, 'term');
    none.hidden = r.length > 0;
    dl.replaceChildren(...r.map(g => el('div', {}, el('dt', {}, g.term), el('dd', {}, el('span', { html: md(g.def) + ' ' }), link('#' + g.lesson, lessonById(g.lesson).title)))));
  };
  main.replaceChildren(el('div', { class: 'page' }, el('h1', { class: 'pgt' }, tr('Glossary')), el('p', { class: 'pgl' }, tr('Terms with a dotted underline in the lessons open the same definitions.')), el('input', { class: 'inp search', type: 'search', value: term, placeholder: tr('Filter terms'), 'aria-label': tr('Filter terms'), oninput: e => draw(e.target.value.trim().toLowerCase()) }), count, none, dl));
  draw(term.toLowerCase());
}
let popFrom = null;
function hidePop() { if (pop.hidden) return; const t = popFrom, had = pop.contains(document.activeElement); pop.hidden = true; popFrom = null; if (t) { t.setAttribute('aria-expanded', 'false'); if (had) t.focus({ preventScroll: true }); } }
document.addEventListener('click', e => {
  const t = e.target.closest('.term');
  if (!t) { if (!e.target.closest('#pop')) hidePop(); return; }
  if (popFrom === t) return hidePop();
  hidePop();
  const g = GL.get(t.dataset.g); if (!g) return;
  pop.replaceChildren(el('b', {}, g.term), el('span', { html: md(g.def) }), ...(g.lesson === S.last && location.hash.startsWith('#' + S.last) ? [] : [el('br'), link('#' + g.lesson, tr('Lesson: {0}', lessonById(g.lesson).title))]));
  pop.hidden = false; popFrom = t; t.setAttribute('aria-expanded', 'true'); pop.setAttribute('aria-label', g.term);
  const r = t.getBoundingClientRect(), w = pop.offsetWidth, h = pop.offsetHeight;
  pop.style.left = clamp(r.left, 16, document.documentElement.clientWidth - w - 16) + scrollX + 'px';
  pop.style.top = (r.bottom + h + 14 > innerHeight && r.top - h - 8 > 60 ? r.top - h - 8 : r.bottom + 8) + scrollY + 'px';
  pop.focus({ preventScroll: true });                       // it is read at once, and Escape goes back to the word
});
/* Tab goes on from the word, not from the end of the page, where the pop-up stands */
pop.addEventListener('keydown', e => { if (e.key !== 'Tab') return; const a = $('a', pop), at = document.activeElement; if (a && (e.shiftKey ? at === a : at !== a)) return; if (e.shiftKey) e.preventDefault(); hidePop(); });
/* A button that removes itself would drop the focus to the top of the page: what stood around it takes over */
document.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const up = []; for (let x = b.parentElement; x && x !== main; x = x.parentElement) up.push(x);
  setTimeout(() => { if (b.isConnected || document.activeElement !== document.body) return; const x = up.find(y => y.isConnected && y.textContent && y.getClientRects().length && !y.closest('[inert]')); if (x && x !== document.body) { if (!x.hasAttribute('tabindex')) x.tabIndex = -1; x.focus({ preventScroll: true }); } }); }, true);
document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.classList.contains('term')) { e.preventDefault(); e.target.click(); } if (e.key === 'Escape') { hidePop(); if (document.body.classList.contains('nav-open')) { closeNav(); $('#menu-btn').focus(); } } });

/* ---------- search ---------- */
let INDEX = null;
/* The sentences of a lesson, section by section, for words that stand in no title. Nothing that a question asks for */
function passages(l) {
  const out = []; let sec = ''; const put = (...x) => { const t = plain(x.flat(3).filter(Boolean).join(' ')).trim(); if (t && sec) out.push({ t: sec.t, x: t, s: 'In ' + l.title, h: `#${l.id}/s-${sec.id}` }); };
  for (const b of l.blocks) {
    if (b.t === 'h') sec = { id: b.id, t: plain(b.text) }; else if (b.t === 'p' || b.t === 'key') put(b.s); else if (b.t === 'trap') put(b.title + '.', b.s); else if (b.t === 'ul' || b.t === 'ol') put(b.items); else if (b.t === 'table') b.rows.forEach(r => put(r.join(', ')));
    else if (b.t === 'tabs') b.tabs.forEach(t => put(t.name + '.', t.s)); else if (b.t === 'real') { b.items.forEach(i => put(i[0] + '.', i[1])); put(b.habit); } else if (['time', 'flow', 'tree', 'bars', 'lines'].includes(b.t)) put(madeText(b)); else if (b.t === 'fig') put(b.cap); else if (b.t === 'walk') b.steps.forEach(s => put(s.h + '.', s.d));
  }
  return out;
}
let TEXT = null;
function buildIndex() {
  TEXT = LESSONS.flatMap(passages);
  INDEX = [...NAV.slice(1).map(([id, n]) => ({ t: n, s: tr('Page'), h: '#' + id })),
    ...LESSONS.map(l => ({ t: l.title, s: tr('Lesson. ') + l.short, h: '#' + l.id, isLesson: true })),
    ...LESSONS.flatMap(l => l.blocks.filter(b => b.t === 'h').map(b => ({ t: plain(b.text), s: tr('In {0}', l.title), h: `#${l.id}/s-${b.id}` }))),
    ...LESSONS.flatMap(l => { let sec = ''; return l.blocks.flatMap(b => { if (b.t === 'h') sec = 's-' + b.id; return b.t === 'ex' ? [{ t: plain(b.title), s: tr('Worked example in {0}', plain(l.title)), h: `#${l.id}/${sec}` }] : []; }); }),
    ...programs().map(p => ({ t: p.title, s: tr('To do yourself, in {0}', p.lesson.title), h: p.h, k: (p.files || []).join(' ') })),
    ...CASES.map(c => ({ t: c.title, s: tr('Case. ') + plain(c.short), h: '#test/cases/' + c.id })),
    ...EXAMS.map(e => ({ t: e.title, s: tr('Practice exam'), h: '#test/exam/' + e.id })),
    ...Object.entries(LABS).map(([id, v]) => ({ t: v.title, s: tr('Simulation'), h: '#lab/' + id })),
    ...ROSETTA.map(r => ({ t: r.name, s: FORMS, h: '#forms/' + r.id })),
    ...GLOSSARY.map(g => ({ t: g.term, s: plain(g.def), h: '#glossary/' + encodeURIComponent(g.term), k: g.aliases.join(' ') }))];
}
function openPalette() {
  if (!INDEX) buildIndex(); if (pal.open) return; closeNav(); hidePop();
  let res = [], on = 0; const ul = el('ul', { id: 'pal-list', role: 'listbox', 'aria-label': tr('Results') }), none = el('div', { class: 'none', hidden: true, role: 'status' }, tr('Nothing found. Try a shorter word.'));
  const inp = el('input', { type: 'text', placeholder: tr('Search the lessons…'), 'aria-label': tr('Search'), autocomplete: 'off', spellcheck: 'false', role: 'combobox', 'aria-expanded': 'true', 'aria-controls': 'pal-list', 'aria-autocomplete': 'list' });
  const go = r => { byLink = true; pal.close(); if (stayHere && r.h.slice(1).split('/')[0] !== S.last) leaveFor(); if (location.hash === r.h) route(); else location.hash = r.h; };
  const draw = () => {
    const w = inp.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const sc = r => { const t = r.t.toLowerCase(), all = t + ' ' + r.s.toLowerCase() + ' ' + (r.k || '').toLowerCase(); if (!w.every(x => all.includes(x))) return -1; return w.reduce((a, x) => a + (t.startsWith(x) ? 4 : t.includes(x) ? 3 : 1), 0) + (r.isLesson ? .5 : 0); };
    res = w.length ? INDEX.map(r => [sc(r), r]).filter(x => x[0] > 0).sort((a, b) => b[0] - a[0]).slice(0, 12).map(x => x[1]) : INDEX.filter(r => r.isLesson); on = 0;
    /* then the text itself, with the words around the first one that was found */
    if (w.length && w.join('').length > 2) res.push(...TEXT.filter(r => w.every(x => r.x.toLowerCase().includes(x)) && !res.some(o => o.h === r.h)).slice(0, 14 - res.length).map(r => { const at = Math.max(0, r.x.toLowerCase().indexOf(w[0]) - 36), from = at ? r.x.indexOf(' ', at) + 1 : 0; return { ...r, s: `${r.s}: ${from ? '…' : ''}${r.x.slice(from, from + 84)}…` }; }));
    none.hidden = res.length > 0; ul.replaceChildren(...res.map((r, i) => el('li', { role: 'presentation' }, el('a', { href: r.h, id: 'pal-' + i, role: 'option', tabindex: -1, 'aria-selected': String(i === 0), class: i === 0 ? 'on' : '', onclick: e => { e.preventDefault(); go(r); } }, r.t, el('span', {}, r.s.length > 140 ? r.s.slice(0, 138) + '…' : r.s))))); point();
  };
  const point = () => res.length ? inp.setAttribute('aria-activedescendant', 'pal-' + on) : inp.removeAttribute('aria-activedescendant');
  const mark = () => { point(); $$('a', ul).forEach((a, i) => { a.classList.toggle('on', i === on); a.setAttribute('aria-selected', String(i === on)); if (i === on) a.scrollIntoView({ block: 'nearest' }); }); };
  inp.addEventListener('input', draw);
  inp.addEventListener('keydown', e => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (res.length) { on = (on + (e.key === 'ArrowDown' ? 1 : res.length - 1)) % res.length; mark(); } } else if (e.key === 'Enter' && res[on]) { e.preventDefault(); go(res[on]); } });
  pal.replaceChildren(inp, el('button', { class: 'x', type: 'button', 'aria-label': tr('Close the search'), onclick: () => pal.close() }, '×'), ul, none); draw(); pal.showModal(); inp.focus();
}
pal.addEventListener('click', e => { if (e.target === pal) pal.close(); });
document.addEventListener('keydown', e => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); pal.open ? pal.close() : openPalette(); } });

/* ---------- router ---------- */
let first = true;
function route() {
  const [at, arg, arg2] = hashParts(), name = at || 'home';
  if (name === 'main') return;
  runCleanups(); hidePop(); closeNav(); Remind.close(); AI.leave();
  const back = wayBack && wayBack.hash === (location.hash || '#home') ? wayBack : null;
  const l = lessonById(name), pages = { home: pageHome, lab: () => pageLab(arg), forms: () => pageForms(arg), review: () => pageReview(arg, arg2), progress: () => arg === 'reminders' ? pageSettings(arg) : pageProgress(arg), settings: () => pageSettings(arg), test: () => pageTest(arg, arg2), glossary: () => pageGlossary(arg) };
  const place = !first && !byLink && !l ? PLACE.get(location.hash) : 0; scrollTo(0, 0);
  if (l) pageLesson(l, arg); else (pages[name] || pageHome)();
  const nav = l ? name : name === 'lab' && LABS[arg] ? LABS[arg].lesson : pages[name] ? name : 'home';
  drawSide(nav); const c = $('[aria-current=page]', side); if (c) { const r = c.getBoundingClientRect(); if (r.top < 0 || r.bottom > innerHeight) side.scrollTop += r.top - innerHeight / 2; }
  const t = l ? l.title : name === 'lab' && LABS[arg] ? LABS[arg].title : (NAV.find(n => n[0] === nav) || [])[1];
  pageTitle = nav === 'home' ? NAME : t + ', ' + NAME; setTitle(); drawWayBack();
  const y = back ? back.y : place; shown = location.hash; byLink = false;
  if (y) requestAnimationFrame(() => requestAnimationFrame(() => scrollTo(0, y)));
  if (!l) { const w = setTimeout(() => Remind.nudge(), 15000); onLeave(() => clearTimeout(w)); }
  if (!first) main.focus({ preventScroll: true }); first = false;
}
/* A short cross-fade between pages where the browser has it, none for people who asked for less motion */
const calm = matchMedia('(prefers-reduced-motion: reduce)');
addEventListener('hashchange', () => {
  const [id, sec] = hashParts();
  if (stayHere && id === S.last && (!sec || document.getElementById(sec))) { if (wayBack && wayBack.hash) wayBack = { hash: '', y: wayBack.y, from: main, hops: 0 }; stayHere(sec); drawWayBack(); return; }
  if (!document.startViewTransition || calm.matches || document.hidden) return route(); const v = document.startViewTransition(route); [v.ready, v.finished].forEach(p => p.catch(() => {})); });
/* the last listener of a click: the other ones have had their say about the link */
document.addEventListener('click', e => { if (!linked) return; linked = false; const a = e.target.closest('a[href^="#"]'); if (!layer || !a) return; const c = layer; layer = null; if (e.defaultPrevented) { history.back(); return; } e.preventDefault(); if (a.hash === location.hash) { c(); history.back(); } else location.replace(a.href); });
AI.start(); route(); paintBar(); matchMedia('(prefers-color-scheme: dark)').addEventListener('change', paintBar);
/* On the web the site can be installed and works without a connection. Not from a double click or a local server */
if (location.protocol === 'https:') { document.head.append(el('link', { rel: 'manifest', href: 'manifest.webmanifest' }), el('link', { rel: 'apple-touch-icon', href: 'icon-180.png' })); if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {}); }
onOtherTab = fresh => { parkedReview = null; reviewedElsewhere(); if (fresh) { OPENED.clear(); CASE_OPEN.clear(); parkedQuiz = null; parkedExplain = null; } applyLook(S.look); refreshCounts(); if (navNow === 'settings') route(); };        // the switches on that page belong to the old state
/* the page may stay open for days: when you come back to it, bring it up to date */
let day = today();
document.addEventListener('visibilitychange', () => { if (document.hidden || day === today()) return; day = today(); regroup(); refreshCounts(); if (navNow === 'home') route(); });
if (!saveOK) onSaveProblem();
/* paper shows what the screen shows one at a time */
addEventListener('beforeprint', () => $$('.tabs').forEach(t => t.onPaper && t.append(...t.onPaper()))); addEventListener('afterprint', () => $$('.paper').forEach(x => x.remove()));
