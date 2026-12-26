/* Simulations. Each one answers a question that the lesson has just asked, and says in words what the learner is seeing.
   LABS.id = { title, lesson, blurb, model, mount(host, opts) }      model: what it computes and from which source, what it leaves out, which numbers are invented
   Helpers: el, sliderEl, selectEl, segEl, kpis, lineChart, ganttEl, traceEl, playEl for animations (js/components.js). TC(i) is the colour of thing number i.
   playEl has play, pause and steps. Timers of your own: stop them with onLeave(f), respect prefers-reduced-motion. */
'use strict';

/* The home page: a cover for somebody who knows nothing yet. One scene that everybody recognises, one simple movement with an end, no terms, nothing explained.
   It plays by itself and has no controls. mount draws once and returns t => { the moment t, from 0 to 1 }. Here: a drop falls on a home test, and a second line appears. */
SITE.preview = {
  caption: 'The test is positive. How sure can you be that you are ill?',
  alt: 'A home test lies on a table. A drop falls on it. One red line appears in its window, then a second one.',
  mount(host) {
    const red = 'oklch(58% .2 20)', drop = el('path', { d: 'M0 -13C6 -4 9 0 9 5a9 9 0 0 1-18 0c0-5 3-9 9-18z', fill: 'var(--t0)' }), wet = el('ellipse', { cx: 254, cy: 164, rx: 15, ry: 11, fill: 'var(--t0)' });
    const line = x => el('rect', { x, y: 146, width: 7, height: 36, rx: 2, fill: red }), first = line(122), second = line(152);
    host.append(el('svg', { viewBox: '0 0 360 250' },
      el('ellipse', { cx: 180, cy: 206, rx: 150, ry: 16, fill: 'var(--ink)', opacity: .1 }),
      el('rect', { x: 46, y: 126, width: 268, height: 76, rx: 22, fill: '#fff', stroke: 'var(--ink3)', 'stroke-width': 2 }),
      el('rect', { x: 92, y: 142, width: 98, height: 44, rx: 8, fill: '#e9ecef', stroke: '#b9c0c6', 'stroke-width': 1.5 }), first, second,
      el('ellipse', { cx: 254, cy: 164, rx: 24, ry: 18, fill: '#e9ecef', stroke: '#b9c0c6', 'stroke-width': 1.5 }), wet,
      el('path', { d: 'M240 0h28v34l-9 16h-10l-9-16z', fill: 'var(--bg3)', stroke: 'var(--ink3)', 'stroke-width': 2 }), drop));
    const part = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
    return t => {
      const fall = part(t, .12, .3); drop.setAttribute('transform', `translate(254 ${62 + 98 * fall * fall})`); drop.setAttribute('opacity', t < .04 || fall === 1 ? 0 : 1);
      wet.setAttribute('opacity', .75 * part(t, .3, .36) * (1 - .6 * part(t, .4, .7))); first.setAttribute('opacity', part(t, .42, .56)); second.setAttribute('opacity', part(t, .68, .88));
    };
  }
};

LABS.screening = {
  title: 'Predictive value of a screening test', lesson: 'base-rates',
  blurb: '1000 people. How do prevalence and error rates split the positives?',
  model: 'Bayes’ theorem with whole people. The numbers are invented. A real test has error rates that also depend on whom it tests.',
  mount(host) {
    const N = 1000, v = { base: 10, sens: 80, fa: 5 };      // the numbers of the worked example, never those of an open question
    const pic = el('div', { role: 'img', style: 'display:grid;grid-template-columns:repeat(50,minmax(0,1fr));gap:2px;margin:6px 0 14px' });
    const leg = el('div', { class: 'legend' }), out = el('div', { role: 'status' });
    const COL = ['var(--t1)', 'var(--t0)', 'var(--ink3)', 'var(--bg3)'];
    const draw = () => {
      const ill = Math.round(N * v.base / 100), hit = Math.round(ill * v.sens / 100), fa = Math.round((N - ill) * v.fa / 100), n = [hit, fa, ill - hit, N - ill - fa];
      pic.innerHTML = n.map((c, i) => `<i style="aspect-ratio:1;border-radius:2px;background:${COL[i]}"></i>`.repeat(c)).join('');
      pic.setAttribute('aria-label', `${hit} true positives, ${fa} false positives, ${ill - hit} false negatives, ${N - ill - fa} true negatives`);
      leg.innerHTML = ['true positives', 'false positives', 'false negatives', 'true negatives'].map((t, i) => `<span><i class="sq" style="background:${COL[i]}"></i>${t}: <b>${n[i]}</b></span>`).join('');
      const pos = hit + fa, p = pos ? hit / pos : 0;
      out.innerHTML = `<div class="verdict ${!pos ? '' : p >= .5 ? 'good' : 'bad'}">${!pos ? 'No positives.' : `<b>PPV = ${hit} / ${pos} = ${fmt(p * 100, 0)}%.</b> ${p >= .5 ? 'True positives dominate.' : 'False positives dominate: the group without the disease is ' + fmt((N - ill) / Math.max(1, ill), 0) + ' times as large.'}`}</div>`;
    };
    const s = (label, k, min, max, step) => sliderEl(label, { min, max, step, value: v[k], show: x => x + '%', set: x => { v[k] = x; draw(); } });
    host.append(el('div', { class: 'ctl' }, s('Prevalence', 'base', 1, 60, 1), s('Sensitivity', 'sens', 50, 100, 1), s('False positive rate', 'fa', 0, 20, .5)), leg, pic, out);
    draw();
  }
};
