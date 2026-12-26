/* The settings page: look, AI, exam, reminders. What it changes: S.look and S.theme (js/look.js), S.set (js/remind.js), the settings of js/ai.js. */
'use strict';

const setRow = (t, ...d) => el('div', {}, el('dt', {}, t), el('dd', {}, ...d));
function lookSettings() {
  const box = el('section', { class: 'section', id: 'look' }), HUES = [[255, tr('Blue')], [285, tr('Indigo')], [320, tr('Violet')], [350, tr('Pink')], [60, tr('Orange')], [90, tr('Yellow')], [145, tr('Green')], [195, tr('Teal')]];
  const now = k => S.look[k] ?? parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--' + k)), solo = LANE_IDS.length < 2, change = o => { const e = document.activeElement, y = e.getBoundingClientRect().top; if (solo && 'hue' in o) o.lanes = 'one'; S.look = cleanLook({ ...S.look, ...o }); applyLook(S.look); if ('size' in o || 'space' in o) scrollBy(0, e.getBoundingClientRect().top - y); paintBar(); save(); };
  const red = el('p', { class: 'small muted', role: 'status' }), warn = () => { const h = now('hue'); $$('.swatches button', box).forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.h === Math.round(h)))); red.textContent = h >= 5 && h <= 42 ? tr('Reds look like the marks of a wrong answer.') : ''; };
  const draw = () => {
    /* the background follows the main colour until it gets one of its own */
    const main1 = sliderEl(tr('Main colour'), { min: 0, max: 360, value: now('hue'), show: v => v + '°', set: v => { change({ hue: v }); warn(); } }), tint = sliderEl(tr('Tint of the background'), { min: 0, max: 2, step: .1, value: now('tint'), show: v => Math.round(v * 100) + '%', set: v => change({ tint: v }) }),
      back = sliderEl(tr('Background colour'), { min: 0, max: 360, value: S.look.paper ?? now('hue'), show: v => v + '°', set: v => { const grey = !now('tint'); change({ paper: v, ...(grey ? { tint: 1 } : {}) }); if (grey) tint.setValue(1); } });      // on neutral greys a colour would not show
    main1.classList.add('hue'); back.classList.add('hue'); const faces = o => [['', tr('As designed')], ...Object.entries(o).map(([k, v]) => [k, v[0]])];
    const words = sel => selectEl(sel[0], faces(sel[2]), S.look[sel[1]] || '', v => change({ [sel[1]]: v }));
    box.replaceChildren(el('h2', {}, tr('Look')), el('p', { class: 'lead' }, tr('Changes show at once, on every page.')),
      el('dl', { class: 'opts2' }, Object.assign(setRow(tr('Theme'), segEl([['', tr('Auto')], ['light', tr('Light')], ['dark', tr('Dark')]], S.theme || '', v => { setTheme(v); drawSide(navNow); }, tr('Theme of the page'))), { className: 'in-menu' }),                 // a wide screen shows it at the bottom of the menu, all the time
        setRow(tr('Colours'), el('div', { class: 'swatches', role: 'group', 'aria-label': tr('Main colour') }, HUES.map(([h, n]) => el('button', { type: 'button', style: `--hue:${h}`, 'aria-label': n, title: n, 'data-h': h, 'aria-pressed': 'false', onclick: () => { change({ hue: h }); main1.setValue(h); if (S.look.paper == null) back.setValue(h); warn(); } }))), red, el('details', {}, el('summary', {}, tr('Fine-tune the colours')), el('div', { class: 'ctl' }, main1, sliderEl(tr('Strength'), { min: .3, max: 1.2, step: .1, value: now('vivid'), show: v => Math.round(v * 100) + '%', set: v => change({ vivid: v }) })),
          el('div', { class: 'ctl' }, back, tint),
          solo ? null : segEl([['', tr('One colour for each topic')], ['one', tr('All in the main colour')]], S.look.lanes || '', v => change({ lanes: v || undefined }), tr('Colours of the lessons')))),
        setRow(tr('Text'), segEl(Object.entries(SIZES).map(([k, v]) => [k, v[0]]), S.look.size || 'm', v => change({ size: v === 'm' ? undefined : v }), tr('Size of the text')), el('details', {}, el('summary', {}, tr('Font and spacing')), el('div', { class: 'ctl' }, words([tr('Headlines'), 'head', FACES]), words([tr('Text'), 'text', TEXTS])), el('p', { class: 'small muted' }, tr('Fonts come from your device: a missing one is replaced by the closest it has.')), segEl([['', tr('Normal spacing')], ['wide', tr('Wide')]], S.look.space || '', v => change({ space: v || undefined }), tr('Space between letters, words and lines')), el('p', { class: 'small muted' }, tr('Wide moves letters, words and lines apart. It helps some people with dyslexia.')))),
        setRow(tr('Start again'), el('button', { class: 'btn sm', type: 'button', onclick: () => { S.look = {}; applyLook({}); setTheme(''); drawSide(navNow); draw(); $('button.btn', box).focus({ preventScroll: true }); } }, tr('Back to the look of this site')))));
    warn();
  };
  draw(); return box;
}
/* Optional. The date changes the end of the review (lastRound in js/memory.js) and gives a plan by day: from the page (ownPlan), or from the AI on request */
function examSettings() {
  const T = S.set, box = el('section', { class: 'section', id: 'exam' }); let ctl = null, note = '';
  const own = () => { S.plan = ownPlan(); save(); };
  const make = async () => {
    ctl = new AbortController(); note = ''; draw(); $('#exam-go', box).focus({ preventScroll: true });
    try { const p = readPlan(await AI.plan(ctl.signal)); if (p.days) { S.plan = p; save(); note = tr('Your plan is ready.'); } else note = planState() ? tr('The answer held no usable plan, so the old one stays. Try again.') : tr('The answer held no usable plan. Try again.'); }
    catch (e) { note = e.name === 'AbortError' ? tr('Stopped.') : e.message; }
    ctl = null; if (box.isConnected) { draw(); $('#exam-go', box)?.focus({ preventScroll: true }); }
  };
  /* the field stays where it is while somebody types a date: only what stands around it is drawn again */
  const date = el('input', { class: 'inp', type: 'date', min: dateOf(today()), value: T.exam, 'aria-label': tr('Date of the exam'), onchange: () => { const v = date.value; if (v && dayOf(v) < today()) return; set(v); } }), info = el('p', { class: 'small muted', role: 'status' });
  const set = v => { if (ctl) ctl.abort(); if (v !== T.exam) { note = ''; T.examAt = Date.now(); } T.exam = v; if (!v) S.plan = {}; else if (!planState() || S.plan.own) S.plan = ownPlan(); save(); refreshCounts(); draw(); };
  const none = el('button', { class: 'btn sm quiet', type: 'button', onclick: () => { date.value = ''; set(''); date.focus({ preventScroll: true }); } }, tr('No exam')), by = setRow(tr('Plan by day')), into = by.lastChild;
  const draw = () => {
    const x = examDay(), r = lastRound(), p = planState(), gaps = p ? planGaps(S.plan) : []; none.hidden = !T.exam; by.hidden = x <= today();
    info.textContent = !T.exam ? tr('Without a date the review goes on at its own pace.') : !x ? tr('This day has passed. The review goes on as usual.') : x === today() ? tr('That is today.') : `${tr('{0} left.', plural(x - today(), 'day'))} ${!studied().length ? tr('What you study until then comes once more in the last days.') : r.from <= today() ? tr('The last round is on: everything comes once more before the exam.') : tr('From {0} everything you have studied comes once more.', planDay(r.from))}`;
    into.replaceChildren(segEl([[20, tr('20 min a day')], [45, '45'], [90, '90'], [150, '150']], T.mins, v => { T.mins = +v; if (!p || S.plan.own) own(); else save(); note = ''; draw(); $('.seg [aria-pressed=true]', into).focus({ preventScroll: true }); }, tr('Time for studying each day')),
      el('button', { class: 'btn', id: 'exam-own', type: 'button', disabled: !!ctl, onclick: () => { own(); note = S.plan.days ? tr('Your plan is ready.') : tr('There is nothing left to plan.'); draw(); $('#exam-own', box).focus({ preventScroll: true }); } }, p ? tr('Make the plan again') : tr('Make my plan')),
      ...(AI.on ? [
        el('textarea', { class: 'inp', maxlength: 400, rows: 2, 'aria-label': tr('Wishes for the AI'), placeholder: tr('Wishes, for example: not on Sundays, more time for lesson 3.'), onchange: e => { T.wish = e.target.value.trim(); save(); } }, T.wish),
        el('button', { class: 'btn', id: 'exam-go', type: 'button', onclick: () => ctl ? ctl.abort() : make() }, ctl ? tr('Stop') : tr('Let the AI plan it')),
        el('p', { class: 'small muted' }, tr('One request to {0}, with the titles of the lessons, how far you are, and your wishes.', AI.by()))]
        : AI.off ? [] : [el('p', { class: 'small muted' }, tr('With an AI connected, the plan can follow wishes, for example no work on Sundays. '), link('#settings/ai', tr('Connect one')), '.')]),
      el('p', { class: 'small', role: 'status' }, ctl ? tr('Making the plan…') : note),
      p ? el('div', { style: 'width:100%' }, el('ol', { class: 'plan' }, p.rows.map(planRow)), S.plan.note ? el('p', { class: 'small' }, S.plan.note) : null, gaps.map(g => el('p', { class: 'small' }, g)), el('p', { class: 'small muted' }, `${S.plan.own ? tr('Worked out from how long each section takes, which is an estimate.') : tr('An AI made this plan.')} ${tr('The daily review comes on top and is not listed.')}`)) : '');
  };
  box.append(el('h2', {}, tr('Exam')), el('p', { class: 'lead' }, tr('Optional. With a date, the review makes sure that everything comes back shortly before that day.')), el('dl', { class: 'opts2' }, setRow(tr('Date'), el('div', { class: 'row' }, date, none), info), by));
  const again = () => { if (box.isConnected && !ctl && !into.contains(document.activeElement)) draw(); };
  draw(); addEventListener('ai-change', again); onLeave(() => { removeEventListener('ai-change', again); if (ctl) ctl.abort(); }); return box;
}
function reminderSettings() {
  const T = S.set, time = el('input', { class: 'inp', type: 'time', value: T.time, 'aria-label': tr('Time of the reminder'), onchange: e => { if (e.target.value) { T.time = e.target.value; save(); } } });
  return el('section', { class: 'section', id: 'reminders' }, el('h2', {}, tr('Reminders')), el('p', { class: 'lead' }, tr('While you read, a small card sometimes asks about an earlier lesson. It waits for a pause between two sections.')),
    el('dl', { class: 'opts2' },
      setRow(tr('Reminders'), segEl([['off', tr('Never')], ['rare', tr('Every 30 min')], ['normal', tr('Every 12 min')], ['often', tr('Every 5 min')]], T.nudge, v => { T.nudge = v; S.rem.pause = 0; save(); }, tr('How often reminders appear')), el('button', { class: 'link-btn', type: 'button', onclick: () => { if (!Remind.nudge(true)) Remind.message(tr('Nothing to ask yet'), studied().length ? tr('What you have just studied is still too fresh. Come back later, or tomorrow.') : tr('Reminders use lessons you have already studied. Come back after your first one.')); } }, tr('Show me one now')), AI.on ? el('p', { class: 'small muted' }, tr('The questions that the AI writes have their own switch, under AI.')) : ''),
      setRow(tr('Daily review'), segEl([[10, tr('10 questions')], [20, '20'], [40, '40']], T.daily, v => { T.daily = +v; save(); refreshCounts(); }, tr('Size of the daily review')), el('p', { class: 'small muted' }, tr('If more are due, the weakest come first and the rest wait. New lessons do not count.'))),
      setRow(tr('In quizzes'), segEl([['y', tr('Ask how sure I am')], ['n', tr('Only check the answer')]], T.sure ? 'y' : 'n', v => { T.sure = v === 'y'; save(); }, tr('What a quiz asks')), el('p', { class: 'small muted' }, tr('A right guess comes back sooner than something you knew.'))),
      setRow(tr('When the site is closed'), el('details', { id: 'calendar' }, el('summary', {}, tr('A reminder in my calendar')), el('div', { class: 'row' }, time, segEl([['daily', tr('Every day')], ['week', tr('Monday to Friday')]], T.cal, v => { T.cal = v; save(); }, tr('Days')), el('button', { class: 'btn', type: 'button', onclick: () => { download(KEY + '-review.ics', 'text/calendar', calendarFile(T.time, T.cal)); T.calHas = true; save(); } }, tr('Add to my calendar'))), el('p', { class: 'small muted' }, tr('A closed page cannot notify you, but your calendar can. This downloads a repeating event with an alert: open the file to add it.'))))));
}
/* ---------- installing it as an app ----------
   Chrome offers it by an event, some time after the first tap. Without the event the menu of the browser has it. Only over https */
let installer = null; const isApp = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installer = e; dispatchEvent(new Event('can-install')); });
addEventListener('appinstalled', () => { installer = null; dispatchEvent(new Event('can-install')); });
/* The button, or what stands in its place */
function installEl(rest = () => []) {
  const box = el('div', { class: 'install' }), draw = () => box.replaceChildren(...(installer && !isApp() ? [el('button', { class: 'btn', type: 'button', onclick: async () => { const e = installer; installer = null; e.prompt(); await e.userChoice; draw(); } }, tr('Install as an app'))] : rest()));
  draw(); addEventListener('can-install', draw); onLeave(() => removeEventListener('can-install', draw)); return box;
}
const appSettings = () => el('section', { class: 'section', id: 'app' }, el('h2', {}, tr('On your phone')), el('p', { class: 'lead' }, tr('As an app it has its own icon and opens without a connection.')),
  installEl(() => [el('p', {}, isApp() ? tr('You are using it as an app.') : location.protocol === 'https:' ? tr('Open the menu of the browser and choose “Install app” or “Add to Home screen”. On an iPhone: Share, then “Add to Home Screen”.') : tr('This page is on a computer, and a phone can only install a site that is on the web, at an address with https. Once it is there, open it on the phone: the button to install it is here.'))]),
  el('p', { class: 'small muted' }, tr('Each device keeps its own progress. To take yours along: '), link('#progress/data', tr('save a copy')), tr(', or set up '), link('#settings/sync', tr('GitHub Gist sync')), '.'));
/* Look stands open. The other parts are folded: each is needed once, and together they were a page of five screens. What was opened stays open in this visit */
const unfolded = new Set();
const fold = box => {
  if (!box) return ''; const h = $('h2', box).textContent, d = el('details', { class: 'fold', open: unfolded.has(box.id) }, el('summary', {}, el('h2', {}, h)), box);
  d.addEventListener('toggle', () => unfolded[d.open ? 'add' : 'delete'](box.id)); return d;
};
function pageSettings(part) {
  main.replaceChildren(el('div', { class: 'page progress' }, el('h1', { class: 'pgt' }, tr('Settings')), el('p', { class: 'pgl' }, tr('They are saved in this browser, for this site only.')), lookSettings(), el('div', { class: 'folds' }, [AI.settings(), examSettings(), reminderSettings(), typeof SYNC !== 'undefined' ? SYNC.settings() : null, appSettings()].map(fold))));
  const t = part && document.getElementById(part === 'ai' ? 'ai-settings' : part); if (!t) return;
  for (let d = t.closest('details'); d; d = d.parentElement.closest('details')) d.open = true;
  requestAnimationFrame(() => (t.id === 'calendar' ? t : t.closest('.fold') || t).scrollIntoView(t.id === 'calendar' ? { block: 'center' } : undefined));
}
