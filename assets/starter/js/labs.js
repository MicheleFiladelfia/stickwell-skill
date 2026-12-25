/* Simulations. Each one answers a question that the lesson has just asked, and says in words what the learner is seeing.
   LABS.id = { title, lesson, blurb, model, mount(host, opts) }      model: what it computes and from which source, what it leaves out, which numbers are invented
   Helpers: el, sliderEl, selectEl, segEl, kpis, lineChart, ganttEl, traceEl, playEl for animations (js/components.js). TC(i) is the colour of thing number i.
   playEl has play, pause and steps. Timers of your own: stop them with onLeave(f), respect prefers-reduced-motion. */
'use strict';

/* The home page: what this course is about, seen in a few seconds by somebody who knows none of its words. It plays by itself and has no controls.
   It ends on the question that the course answers, and does not answer it. mount draws once and returns t => { the moment t, from 0 to 1 }. */
SITE.preview = {
  caption: 'A test has picked out some of these people. How many of them are really ill?',
  alt: 'A crowd of sixty people. A line passes over them, a few are marked, and a question mark appears on each of those.',
  mount(host) {
    const picked = [7, 18, 24, 41, 45, 52];
    const people = Array.from({ length: 60 }, (_, i) => { const x = 27 + i % 10 * 34, y = 24 + Math.floor(i / 10) * 40; return { x, hit: picked.includes(i), g: el('g', { transform: `translate(${x} ${y})` }, el('circle', { cy: -8, r: 6 }), el('path', { d: 'M-10 16v-6a10 10 0 0 1 20 0v6z' })), q: el('text', { x, y: y + 14, 'text-anchor': 'middle', 'font-size': 15, 'font-weight': 700, fill: 'var(--on3)' }, '?') }; });
    const line = el('path', { d: 'M0 4V246', stroke: 'var(--ink)', 'stroke-width': 2 });
    host.append(el('svg', { viewBox: '0 0 360 250' }, people.map(p => p.g), people.filter(p => p.hit).map(p => p.q), line));
    return t => {
      const x = t / .6 * 360, late = clamp((t - .65) / .2, 0, 1);      // first the line passes, then the others step back
      line.setAttribute('transform', `translate(${x} 0)`); line.setAttribute('opacity', x < 360 ? 1 : 0);
      people.forEach(p => { const on = p.hit && x > p.x; p.g.setAttribute('fill', on ? 'var(--t3)' : 'var(--ink3)'); p.g.setAttribute('opacity', p.hit ? 1 : 1 - .7 * late); if (p.hit) p.q.setAttribute('opacity', late); });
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
