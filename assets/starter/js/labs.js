/* Simulations. Each one answers a question that the lesson has just asked, and says in words what the learner is seeing.
   LABS.id = { title, lesson, blurb, model, mount(host, opts) }      model: what it computes and from which source, what it leaves out, which numbers are invented
   Helpers: el, sliderEl, selectEl, segEl, kpis, lineChart, ganttEl, traceEl, playEl for animations (js/components.js). TC(i) is the colour of thing number i.
   playEl has play, pause and steps. Timers of your own: stop them with onLeave(f), respect prefers-reduced-motion. */
'use strict';

/* On the home page (opts.hero) it has no slider for the prevalence: what happens at a low one is a prediction of the lesson. */
LABS.screening = {
  title: 'Predictive value of a screening test', lesson: 'base-rates',
  blurb: '1000 people. How do prevalence and error rates split the positives?',
  model: 'Bayes’ theorem with whole people. The numbers are invented. A real test has error rates that also depend on whom it tests.',
  mount(host, { hero } = {}) {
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
    host.append(el('div', { class: 'ctl' }, hero ? null : s('Prevalence', 'base', 1, 60, 1), s('Sensitivity', 'sens', 50, 100, 1), s('False positive rate', 'fa', 0, 20, .5)), leg, pic, out);
    draw();
  }
};
