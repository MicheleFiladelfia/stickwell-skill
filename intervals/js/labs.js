/* Simulations. Each one answers a question that the lesson has just asked, and says in words what the learner is seeing.
   The intervals, the strings and the plucked sound come from js/ear.js. */
'use strict';

/* The home page: somebody plucks a string, then presses a fret and plucks it again; two notes rise from the guitar, the second higher. */
SITE.preview = {
  caption: 'Two notes, one after the other. How far apart are they?',
  alt: 'A guitar lies on its back. One string is plucked and shakes, and a note rises from the sound hole. A finger presses the same string further up the neck, the string shakes again, and a second note rises higher than the first.',
  ms: 7000, still: 1,
  mount(host) {
    const sy = [112, 120, 128, 136, 144, 152];
    const strings = sy.map((y, i) => el('path', { d: `M70 ${y}H350`, stroke: 'var(--ink3)', 'stroke-width': 1.6 - i * .15, fill: 'none' }));
    const frets = Array.from({ length: 9 }, (_, i) => el('path', { d: `M${178 + i * 20} 106V158`, stroke: 'var(--ink3)', 'stroke-width': 1.4 }));
    const finger = el('ellipse', { cx: 308, cy: 144, rx: 9, ry: 12, fill: 'oklch(78% .06 60)', stroke: 'oklch(55% .06 60)', 'stroke-width': 1.5, opacity: 0 });
    const note = x => el('g', { opacity: 0 }, el('ellipse', { cx: x, cy: 0, rx: 9, ry: 7, fill: 'var(--ink)', transform: `rotate(-20 ${x} 0)` }), el('path', { d: `M${x + 8} -2V-34`, stroke: 'var(--ink)', 'stroke-width': 2.5 }));
    const n1 = note(98), n2 = note(140);
    host.append(el('svg', { viewBox: '0 0 360 250' },
      el('ellipse', { cx: 180, cy: 222, rx: 165, ry: 12, fill: 'var(--ink)', opacity: .08 }),
      el('path', { d: 'M20 130c0-52 28-78 66-78 22 0 34 16 50 16s26-14 40-14v152c-14 0-24-14-40-14s-28 16-50 16c-38 0-66-26-66-78z', fill: 'var(--wood)' }),
      el('circle', { cx: 100, cy: 130, r: 22, fill: 'var(--ink)', opacity: .85 }),
      el('rect', { x: 170, y: 104, width: 182, height: 56, fill: 'oklch(32% .03 40)' }),
      el('rect', { x: 46, y: 106, width: 8, height: 52, rx: 2, fill: 'oklch(25% .02 40)' }),
      ...frets, ...strings, finger, n1, n2));
    const part = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
    const shake = (path, y, amt, phase) => { let d = `M70 ${y}`; for (let x = 70; x <= 350; x += 10) d += `L${x} ${(y + amt * Math.sin((x - 70) / 280 * Math.PI) * Math.sin(phase + x / 9)).toFixed(1)}`; path.setAttribute('d', d); };
    return t => {
      const a = part(t, .08, .42), b = part(t, .55, .9);
      const amp = t < .08 ? 0 : t < .5 ? 4 * (1 - a) : t < .55 ? 0 : 4 * (1 - b);
      shake(strings[4], sy[4], amp, t * 90);
      finger.setAttribute('opacity', part(t, .46, .54));
      n1.setAttribute('opacity', t < .08 ? 0 : Math.min(1, a * 3)); n1.setAttribute('transform', `translate(0 ${96 - 40 * a})`);
      n2.setAttribute('opacity', t < .55 ? 0 : Math.min(1, b * 3)); n2.setAttribute('transform', `translate(0 ${96 - 66 * b})`);
    };
  }
};

/* Sound from a simulation: stops whatever was playing, and stops when the page is left */
const labPlay = f => { quiet(); onLeave(quiet); const ctx = new AudioContext(); sounding = () => ctx.close().catch(() => {}); f(ctx, ctx.currentTime + .05); };

/* Lesson 1: two notes as two waves, and what they make together */
LABS['two-waves'] = {
  title: 'Two notes, one wave', lesson: 'octave-fifth',
  blurb: 'Choose how many frets apart the two notes are. Below: the wave of each note and the wave they make together, over six cycles of the low note.',
  model: 'Each note is drawn as a pure wave; the upper one vibrates 2^(frets/12) times as fast as the lower one, the equal-tempered tuning of a guitar. A real string adds overtones, which the drawing leaves out. “Repeats” means that within six cycles of the low note the upper one gets back in step to within 2% of a cycle. “Nearly” means within about 5.6%, after two to six cycles. The sum is computed, not drawn by hand. The sound is a synthetic pluck from the open A string (A2, 110 Hz), not a recording.',
  mount(host) {
    let n = 2;
    const W = 340, X0 = 10, CYC = 6, mid = 80;
    const low = el('path', { fill: 'none', stroke: 'var(--t0)', 'stroke-width': 1.4 });
    const up = el('path', { fill: 'none', stroke: 'var(--t1)', 'stroke-width': 1.4 });
    const sum = el('path', { fill: 'none', stroke: 'var(--t2)', 'stroke-width': 2.6 });
    const marks = el('g'), board = el('g');
    const svg = el('svg', { viewBox: '0 0 360 290', role: 'img', style: 'max-width:520px;width:100%' },
      board, el('g', { transform: 'translate(0 60)' }, marks, low, up, sum,
        el('text', { x: X0, y: 16, 'font-size': 13, fill: 'var(--ink2)' }, 'low note'),
        el('text', { x: X0, y: 208, 'font-size': 13, fill: 'var(--ink2)' }, 'upper note'),
        el('text', { x: 230, y: 118, 'font-size': 13, fill: 'var(--ink2)' }, 'both together'),
        el('text', { x: X0, y: 228, 'font-size': 13, fill: 'var(--ink2)' }, 'time, in cycles of the low note →')));
    const out = el('div', { role: 'status' });
    const path = (f, y0) => { let d = ''; for (let i = 0; i <= 600; i++) { const x = i / 600 * CYC; d += (i ? 'L' : 'M') + (X0 + x / CYC * W).toFixed(1) + ' ' + (y0 - f(x)).toFixed(1); } return d; };
    const fx = f => 22 + f * 26;
    const draw = () => {
      const r = EAR.ratio(n), rep = EAR.repeat(n), near = EAR.repeat(n, .056, 2), fr = n === 1 ? '1 fret' : n + ' frets';
      low.setAttribute('d', path(x => 12 * Math.sin(2 * Math.PI * x), 36));
      up.setAttribute('d', path(x => 12 * Math.sin(2 * Math.PI * r * x), 184));
      sum.setAttribute('d', path(x => 20 * (Math.sin(2 * Math.PI * x) + Math.sin(2 * Math.PI * r * x)), 110));
      marks.replaceChildren(...Array.from({ length: CYC + 1 }, (_, k) => { const on = rep && k % rep.q === 0; return el('path', { d: `M${X0 + k / CYC * W} 22V196`, stroke: on ? 'var(--ink2)' : 'var(--rule)', 'stroke-width': on ? 2 : 1, 'stroke-dasharray': on ? 'none' : '3 4' }); }));
      board.replaceChildren(
        el('text', { x: 22, y: 14, 'font-size': 13, fill: 'var(--ink2)' }, `A string: open, and fret ${n}`),
        el('path', { d: 'M14 34H340', stroke: 'var(--ink2)', 'stroke-width': 2 }),
        ...Array.from({ length: 13 }, (_, f) => el('path', { d: `M${fx(f) + 13} 22V46`, stroke: 'var(--rule)', 'stroke-width': f === 0 ? 3.5 : 1.2 })),
        ...[3, 5, 7, 9].map(f => el('circle', { cx: fx(f), cy: 54, r: 2.5, fill: 'var(--ink3)' })),
        el('circle', { cx: fx(12) - 5, cy: 54, r: 2.5, fill: 'var(--ink3)' }), el('circle', { cx: fx(12) + 5, cy: 54, r: 2.5, fill: 'var(--ink3)' }),
        el('circle', { cx: fx(0), cy: 34, r: 8, fill: 'var(--t0)' }),
        el('circle', { cx: fx(n), cy: 34, r: 8, fill: 'var(--t1)', stroke: 'var(--bg)', 'stroke-width': 2 }));
      svg.setAttribute('aria-label', `The A string, open and at fret ${n}. Below, the wave of each note and their sum over six cycles of the low note.`);
      const say = n === 0 ? '**The same note twice.** The sum is the same wave, only taller: it repeats after every cycle.'
        : rep ? `**${fr}: the sum repeats after every ${rep.q === 1 ? 'cycle' : rep.q + ' cycles'} of the low note** (the solid lines). In that time the upper note makes ${rep.p} cycles. The pattern is short and steady.`
        : near ? `**${fr}: nearly a pattern.** After ${near.q} cycles of the low note the upper one is almost, but not quite, back in step, so the shape slowly shifts.`
        : `**${fr}: no short pattern.** In these six cycles of the low note the two waves never get back in step: the shape keeps changing.`;
      out.replaceChildren(el('div', { class: 'verdict ' + (rep ? 'good' : near ? 'warn' : ''), html: md(say) }));
    };
    host.append(el('div', { class: 'ctl' },
      sliderEl('Distance', { min: 0, max: 12, step: 1, value: n, show: v => v + (v === 1 ? ' fret' : ' frets'), set: v => { n = v; draw(); } }),
      el('button', { class: 'btn sm', type: 'button', onclick: () => labPlay((ctx, t) => EAR.play(ctx, t, 45, n, 'up')) }, '▶ One after the other'),
      el('button', { class: 'btn sm', type: 'button', onclick: () => labPlay((ctx, t) => EAR.play(ctx, t, 45, n, 'together')) }, '▶ Together')),
      svg, out);
    draw();
  }
};

/* Lesson 2: one string from a note to its octave, split at one fret into two intervals */
LABS['split-octave'] = {
  title: 'Splitting the octave', lesson: 'fourth',
  blurb: 'One string, from the open note to its octave at fret 12. Choose a fret: the octave splits into the part below it and the part above it.',
  model: 'Frets counted as semitones, 12 to the octave; the two parts always add up to 12. Only the fourth and the fifth are named here. The sound is a synthetic pluck from the open A string (A2), not a recording.',
  mount(host) {
    let k = 3;
    const fx = f => 22 + f * 26, out = el('div', { role: 'status' }), g = el('g');
    const svg = el('svg', { viewBox: '0 0 360 150', role: 'img', style: 'max-width:520px;width:100%' }, g);
    const nm = n => ({ 5: 'fourth', 7: 'fifth' })[n] || '';
    const draw = () => {
      const lo = k, hi = 12 - k, txt = (x, y, s, c = 'var(--ink)', a = 'middle') => el('text', { x, y, 'font-size': 14, fill: c, 'text-anchor': a }, s);
      const brace = (a, b, y, col, label) => el('g', {}, el('path', { d: `M${fx(a)} ${y + 8}V${y}H${fx(b)}V${y + 8}`, fill: 'none', stroke: col, 'stroke-width': 3 }),
        txt((fx(a) + fx(b)) / 2, y - 8, label));
      g.replaceChildren(
        el('path', { d: 'M14 78H340', stroke: 'var(--ink2)', 'stroke-width': 2 }),
        ...Array.from({ length: 13 }, (_, f) => el('path', { d: `M${fx(f) + 13} 66V90`, stroke: 'var(--rule)', 'stroke-width': f === 0 ? 3.5 : 1.2 })),
        ...Array.from({ length: 13 }, (_, f) => txt(fx(f), 108, String(f), 'var(--ink2)')),
        brace(0, k, 40, 'var(--t0)', `${lo} ${lo === 1 ? 'fret' : 'frets'}${nm(lo) ? ': ' + nm(lo) : ''}`),
        txt((fx(k) + fx(12)) / 2, 134, `${hi} ${hi === 1 ? 'fret' : 'frets'}${nm(hi) ? ': ' + nm(hi) : ''}`),
        el('path', { d: `M${fx(k)} 120V126H${fx(12)}V120`, fill: 'none', stroke: 'var(--t1)', 'stroke-width': 3 }),
        el('circle', { cx: fx(0), cy: 78, r: 8, fill: 'var(--t0)' }), el('circle', { cx: fx(k), cy: 78, r: 8, fill: 'var(--t2)' }), el('circle', { cx: fx(12), cy: 78, r: 8, fill: 'var(--t1)' }),
        txt(14, 18, 'A string: open, fret ' + k + ', fret 12', 'var(--ink2)', 'start'));
      svg.setAttribute('aria-label', `The A string from the open note to fret 12. Fret ${k} splits it into ${lo} frets below and ${hi} above.`);
      const say = (lo === 5 && hi === 7) || (lo === 7 && hi === 5) ? `**${lo} + ${hi} = 12.** A ${nm(lo)} below and a ${nm(hi)} above: together, one octave.`
        : lo === hi ? '**6 + 6 = 12.** Both halves are the same size: the only fret that splits the octave evenly.'
        : `**${lo} + ${hi} = 12.** ${nm(lo) && nm(hi) ? `A ${nm(lo)} below, a ${nm(hi)} above.` : 'The two parts always fill the octave.'}`;
      out.replaceChildren(el('div', { class: 'verdict', html: md(say) }));
    };
    host.append(el('div', { class: 'ctl' },
      sliderEl('Fret', { min: 1, max: 11, step: 1, value: k, set: v => { k = v; draw(); } }),
      el('button', { class: 'btn sm', type: 'button', onclick: () => labPlay((ctx, t) => EAR.play(ctx, t, 45, k, 'up')) }, '▶ Lower part'),
      el('button', { class: 'btn sm', type: 'button', onclick: () => labPlay((ctx, t) => EAR.play(ctx, t, 45 + k, 12 - k, 'up')) }, '▶ Upper part')),
      svg, out);
    draw();
  }
};

/* Lesson 3: four open chords, two pairs; one finger turns major into minor */
LABS['chord-flip'] = {
  title: 'Major or minor: one finger', lesson: 'thirds',
  blurb: 'Four open chords in a chord chart: E and E minor, A and A minor. Switch between them, see which note moves, and hear the root with that note.',
  model: 'The four shapes as guitar lessons teach them (frets per string, low E to high E, x = not played). Note names and distances are computed from standard tuning, a semitone per fret. The sound is a synthetic pluck, not a recording.',
  mount(host) {
    const SH = { E: [0, 2, 2, 1, 0, 0], Em: [0, 2, 2, 0, 0, 0], A: [null, 0, 2, 2, 2, 0], Am: [null, 0, 2, 2, 1, 0] };
    const ROOT = { E: 40, Em: 40, A: 45, Am: 45 };
    let c = 'E';
    const g = el('g'), out = el('div', { role: 'status' });
    const svg = el('svg', { viewBox: '0 0 360 250', role: 'img', style: 'max-width:420px;width:100%' }, g);
    const sx = i => 70 + i * 44, fy = f => 40 + f * 40;
    const notes = ch => SH[ch].map((f, i) => f == null ? null : EAR.noteAt(i, f));
    const role = (ch, m) => { const d = ((m - ROOT[ch]) % 12 + 12) % 12; return d === 0 ? 'root' : d === 3 || d === 4 ? 'third' : d === 7 ? 'fifth' : ''; };
    const COL = { root: 'var(--t0)', third: 'var(--t1)', fifth: 'var(--t2)' };
    const third = ch => notes(ch).filter(m => m != null && role(ch, m) === 'third')[0];
    const draw = () => {
      const ns = notes(c), t3 = third(c), low = t3 - (((t3 - ROOT[c]) % 12 + 12) % 12), d = t3 - low;
      g.replaceChildren(
        el('text', { x: 180, y: 20, 'font-size': 16, 'font-weight': 600, fill: 'var(--ink)', 'text-anchor': 'middle' }, c === 'E' ? 'E major' : c === 'Em' ? 'E minor' : c === 'A' ? 'A major' : 'A minor'),
        el('rect', { x: sx(0), y: fy(0) - 4, width: sx(5) - sx(0), height: 6, fill: 'var(--ink2)' }),
        ...[1, 2, 3].map(f => el('path', { d: `M${sx(0)} ${fy(f)}H${sx(5)}`, stroke: 'var(--rule)', 'stroke-width': 1.5 })),
        ...[0, 1, 2, 3, 4, 5].map(i => el('path', { d: `M${sx(i)} ${fy(0)}V${fy(3)}`, stroke: 'var(--ink3)', 'stroke-width': 1.2 + (5 - i) * .25 })),
        ...SH[c].flatMap((f, i) => {
          const m = ns[i], r = m == null ? '' : role(c, m), col = COL[r] || 'var(--ink3)';
          const mark = f == null ? el('text', { x: sx(i), y: fy(0) - 12, 'font-size': 15, fill: 'var(--ink2)', 'text-anchor': 'middle' }, '×')
            : f === 0 ? el('circle', { cx: sx(i), cy: fy(0) - 16, r: 7, fill: 'none', stroke: col, 'stroke-width': 3 })
            : el('circle', { cx: sx(i), cy: fy(f) - 20, r: 12, fill: col });
          return [mark, el('text', { x: sx(i), y: fy(3) + 26, 'font-size': 15, fill: 'var(--ink)', 'text-anchor': 'middle', 'font-weight': r === 'third' ? 700 : 400 }, m == null ? '' : EAR.letter(m)),
            el('text', { x: sx(i), y: fy(3) + 44, 'font-size': 12, fill: 'var(--ink2)', 'text-anchor': 'middle' }, r)];
        }),
        el('text', { x: 18, y: fy(3) + 26, 'font-size': 12, fill: 'var(--ink2)' }, 'note'));
      svg.setAttribute('aria-label', `Chord chart of ${c}: ${ns.map((m, i) => m == null ? EAR.STRINGS[i][0] + ' string not played' : EAR.STRINGS[i][0] + ' string ' + EAR.letter(m) + (role(c, m) ? ' (' + role(c, m) + ')' : '')).join(', ')}.`);
      out.replaceChildren(el('div', { class: 'verdict', html: md(`**${c.endsWith('m') ? 'Minor' : 'Major'}.** From the root ${EAR.letter(ROOT[c])} up to ${EAR.letter(t3)} is ${d} semitones: ${EAR.a(EAR.nameOf(d))}. The fifth, ${EAR.letter(ROOT[c] + 7)}, is the same in both chords of the pair.`) }));
      return { low, t3 };
    };
    let now = { low: 0, t3: 0 };
    const redraw = () => { now = draw(); };
    host.append(el('div', { class: 'ctl' },
      segEl([['E', 'E'], ['Em', 'Em'], ['A', 'A'], ['Am', 'Am']], c, v => { c = v; redraw(); }, 'Chord'),
      el('button', { class: 'btn sm', type: 'button', onclick: () => labPlay((ctx, t) => EAR.strum(ctx, t, notes(c).filter(m => m != null))) }, '▶ Strum'),
      el('button', { class: 'btn sm', type: 'button', onclick: () => labPlay((ctx, t) => EAR.play(ctx, t, now.low, now.t3 - now.low, 'up')) }, '▶ Root, then third'),
      el('button', { class: 'btn sm', type: 'button', onclick: () => labPlay((ctx, t) => EAR.play(ctx, t, now.low, now.t3 - now.low, 'together')) }, '▶ Root and third together')),
      svg, out);
    redraw();
  }
};

/* Lesson 4: a trainer with all six intervals. A pair is chosen at random; a miss plays the pair, then the answer given. */
LABS['ear-gym'] = {
  title: 'Ear gym', lesson: 'tritone-mix',
  blurb: 'Random pairs of notes from the six intervals of this course. Choose which intervals and which direction, answer, and keep a tally for this visit.',
  model: 'Each pair starts on a random note between the low E (E2) and the E an octave above it, in the guitar’s equal tuning, with a synthetic plucked sound, not a recording. Below the answer, one string shows the distance in frets. Nothing is saved: the tally starts again when you leave the page.',
  mount(host) {
    const ALL = EAR.ORDER;
    let on = new Set(ALL), how = 'mixed', cur = null, answered = true;
    const tally = Object.fromEntries(ALL.map(k => [k, { right: 0, seen: 0, as: {} }]));
    const short = { m3: 'Minor 3rd', M3: 'Major 3rd', P4: 'Fourth', TT: 'Tritone', P5: 'Fifth', P8: 'Octave' };
    const say = el('div', { role: 'status' }), answers = el('div', { class: 'row', role: 'group', 'aria-label': 'Your answer' }), table = el('div');
    /* one string from the first note (fret 0) to its octave: after an answer, where the second note was and where the answer would have put it */
    const strip = el('svg', { viewBox: '0 0 360 74', role: 'img', style: 'max-width:520px;width:100%' }), fx = f => 22 + f * 26;
    const drawStrip = (n, m) => {
      strip.replaceChildren(
        el('path', { d: 'M14 30H340', stroke: 'var(--ink2)', 'stroke-width': 2 }),
        ...Array.from({ length: 13 }, (_, f) => el('path', { d: `M${fx(f) + 13} 18V42`, stroke: 'var(--rule)', 'stroke-width': f === 0 ? 3.5 : 1.2 })),
        ...Array.from({ length: 13 }, (_, f) => el('text', { x: fx(f), y: 62, 'font-size': 13, fill: 'var(--ink2)', 'text-anchor': 'middle' }, String(f))),
        ...(n == null ? [] : [el('circle', { cx: fx(0), cy: 30, r: 8, fill: 'var(--t0)' }), el('circle', { cx: fx(n), cy: 30, r: 9, fill: 'var(--t1)' })]),
        ...(m == null || m === n ? [] : [el('circle', { cx: fx(m), cy: 30, r: 10, fill: 'none', stroke: 'var(--ink)', 'stroke-width': 2.5, 'stroke-dasharray': '4 3' }), el('text', { x: fx(m), y: 12, 'font-size': 13, fill: 'var(--ink)', 'text-anchor': 'middle' }, 'yours')]));
      strip.setAttribute('aria-label', n == null ? 'One string, frets 0 to 12, nothing marked yet.' : `On one string: the lower note at fret 0, the other at fret ${n}${m != null && m !== n ? `; your answer would have been fret ${m}` : ''}.`);
    };
    const pick = a => a[Math.random() * a.length | 0];
    const playCur = () => cur && labPlay((ctx, t) => EAR.play(ctx, t, cur.low, EAR.SEMIS[cur.k], cur.dir));
    const next = () => {
      const keys = ALL.filter(k => on.has(k));
      cur = { k: pick(keys), low: 40 + (Math.random() * 13 | 0), dir: how === 'mixed' ? pick(['up', 'down', 'together']) : how };
      answered = false; drawAnswers(); drawStrip(); say.replaceChildren(el('p', { html: md(`Listen: two notes, **${cur.dir === 'together' ? 'together' : 'one after the other'}**. Which interval?`) })); playCur();
    };
    const choose = k => {
      if (!cur || answered) return; answered = true;
      const t = tally[cur.k]; t.seen++; if (k === cur.k) t.right++; else t.as[k] = (t.as[k] || 0) + 1;
      const right = k === cur.k, word = cur.dir === 'together' ? 'together' : 'going ' + cur.dir;
      say.replaceChildren(el('div', { class: 'verdict ' + (right ? 'good' : 'bad'), html: md(right ? `**Right: ${EAR.a(EAR.NAME[cur.k])}**, ${word}, ${EAR.SEMIS[cur.k]} frets.` : `**Not quite: it was ${EAR.a(EAR.NAME[cur.k])}** (${EAR.SEMIS[cur.k]} frets), ${word}. You chose ${EAR.a(EAR.NAME[k])} (${EAR.SEMIS[k]} frets).`) }),
        right ? '' : el('button', { class: 'btn sm', type: 'button', onclick: () => labPlay((ctx, t0) => EAR.compare(ctx, t0, cur.low, EAR.SEMIS[cur.k], EAR.SEMIS[k], cur.dir)) }, `▶ Hear it, then ${EAR.a(EAR.NAME[k])}`));
      drawAnswers(); drawTable(); drawStrip(EAR.SEMIS[cur.k], EAR.SEMIS[k]);
    };
    const drawAnswers = () => answers.replaceChildren(...ALL.filter(k => on.has(k)).map(k => el('button', { class: 'btn sm', type: 'button', disabled: !cur || answered, onclick: () => choose(k) }, short[k])));
    const drawTable = () => {
      const seen = ALL.filter(k => tally[k].seen);
      if (!seen.length) return table.replaceChildren(el('p', { class: 'muted', html: md('Your tally appears here after the first answer.') }));
      const mix = seen.map(k => { const w = Object.entries(tally[k].as).sort((a, b) => b[1] - a[1])[0]; return [EAR.NAME[k], `${tally[k].right} of ${tally[k].seen}`, w ? `${EAR.NAME[w[0]]} (${w[1]}×)` : '—']; });
      table.replaceChildren(el('table', {}, el('thead', {}, el('tr', {}, ...['Played', 'Right', 'Most often called'].map(h => el('th', { scope: 'col' }, h)))),
        el('tbody', {}, ...mix.map(r => el('tr', {}, ...r.map((c, i) => el(i ? 'td' : 'th', i ? {} : { scope: 'row' }, c)))))));
    };
    const toggles = el('div', { class: 'seg', role: 'group', 'aria-label': 'Intervals in the mix' }, ALL.map(k => el('button', { type: 'button', 'aria-pressed': 'true', onclick: e => {
      if (on.has(k) && on.size > 2) on.delete(k); else on.add(k);
      e.currentTarget.setAttribute('aria-pressed', String(on.has(k))); if (!answered) { answered = true; say.replaceChildren(el('p', { html: md('The mix changed. Press **New pair**.') })); } drawAnswers(); } }, short[k])));
    host.append(el('div', { class: 'ctl' },
      el('div', {}, el('div', { class: 'muted' }, 'Intervals (at least two)'), toggles),
      segEl([['mixed', 'Mixed'], ['up', 'Up'], ['down', 'Down'], ['together', 'Together']], how, v => { how = v; if (answered) say.replaceChildren(el('p', { html: md(`Next pairs: **${v === 'mixed' ? 'up, down and together, mixed' : v === 'together' ? 'both notes together' : 'going ' + v}**. Press **New pair**.`) })); }, 'Direction'),
      el('button', { class: 'btn sm', type: 'button', onclick: next }, '▶ New pair'),
      el('button', { class: 'btn sm', type: 'button', onclick: playCur }, '↻ Again')),
      say, answers, strip, table);
    say.replaceChildren(el('p', { html: md('Press **New pair** to hear the first one.') }));
    drawAnswers(); drawTable(); drawStrip();
  }
};
