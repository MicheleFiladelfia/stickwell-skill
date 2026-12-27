/* The intervals of this course, the guitar they are found on, and the sound of a plucked string.
   Loaded before the simulations and the lessons. Every number of semitones in the lessons comes from SEMIS. */
'use strict';

const EAR_SHARP = /#/;
const EAR = (() => {
  /* An interval is counted in semitones: frets between the two notes on one string. */
  const SEMIS = { m3: 3, M3: 4, P4: 5, TT: 6, P5: 7, P8: 12 };
  const NAME = { m3: 'minor third', M3: 'major third', P4: 'perfect fourth', TT: 'tritone', P5: 'perfect fifth', P8: 'octave' };
  const ORDER = ['m3', 'M3', 'P4', 'TT', 'P5', 'P8'];
  const LETTERS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  /* Standard tuning, low to high, as MIDI numbers: E2 A2 D3 G3 B3 E4 */
  const STRINGS = [['low E', 40], ['A', 45], ['D', 50], ['G', 55], ['B', 59], ['high E', 64]];

  const hz = m => 440 * 2 ** ((m - 69) / 12);
  const letter = m => LETTERS[((m % 12) + 12) % 12];
  const noteAt = (s, fret) => STRINGS[s][1] + fret;
  const ratio = semis => 2 ** (semis / 12);
  const nameOf = semis => NAME[ORDER.find(k => SEMIS[k] === semis)] || semis + ' semitones';

  /* After how many cycles of the low note does the sum of the two waves come back to its start?
     The smallest q (1 to 6) for which q × ratio is within `tol` of a whole number; that whole number is p. */
  function repeat(semis, tol = .02, from = 1) {
    const r = ratio(semis);
    for (let q = from; q <= 6; q++) { const p = Math.round(r * q); if (Math.abs(r * q - p) <= tol) return { q, p, drift: Math.abs(r * q - p) }; }
    return null;
  }

  /* A plucked string (Karplus–Strong): a burst of noise runs round a loop and is smoothed each time.
     The loop is a whole number of samples long; playbackRate then corrects the pitch exactly. */
  function pluckSamples(rate, f, secs = 2.2, seed = 1) {
    const n = Math.max(2, Math.round(rate / f + .5)), out = new Float32Array(Math.round(rate * secs)), loop = new Float32Array(n);
    let x = seed * 9301 + 49297;
    const rnd = () => { x = (x * 9301 + 49297) % 233280; return x / 233280 * 2 - 1; };
    for (let i = 0; i < n; i++) loop[i] = rnd();
    for (let i = 1; i < n; i++) loop[i] = .5 * (loop[i] + loop[i - 1]);          // a softer pick: fewer harsh overtones
    const keep = f < 150 ? .998 : f < 300 ? .996 : .994;
    for (let i = 0, k = 0; i < out.length; i++) {
      const next = (k + 1) % n, v = loop[k];
      out[i] = v; loop[k] = keep * .5 * (v + loop[next]); k = next;
    }
    const fade = Math.round(rate * .05);
    for (let i = 0; i < fade; i++) out[out.length - 1 - i] *= i / fade;
    return { samples: out, made: rate / (n - .5) };                               // averaging with the next sample shortens the loop by half a sample
  }

  const cache = new WeakMap();
  function pluck(ctx, t, m, { loud = .45, secs = 2.2 } = {}) {
    let rate = +ctx.sampleRate; if (!(rate > 1000)) rate = 44100;
    const f = hz(m);
    let mine = cache.get(ctx); if (!mine) { mine = {}; try { cache.set(ctx, mine); } catch (e) {} }
    let made = mine[m];
    if (!made) {
      const { samples, made: f0 } = pluckSamples(rate, f, secs, m);
      const buf = ctx.createBuffer(1, samples.length, rate);
      if (buf.copyToChannel) buf.copyToChannel(samples, 0);
      made = mine[m] = { buf, f0 };
    }
    const src = ctx.createBufferSource(), g = ctx.createGain();
    src.buffer = made.buf; src.playbackRate.value = f / made.f0;
    g.gain.value = loud;
    src.connect(g); g.connect(ctx.destination); src.start(t);
    return t;
  }

  /* Two notes: the lower one is low, the other semis above it.
     how: 'up' (low first), 'down' (high first) or 'together'. */
  function play(ctx, t, low, semis, how = 'up', { gap = .8 } = {}) {
    const high = low + semis;
    if (how === 'together') { pluck(ctx, t, low, { loud: .35 }); pluck(ctx, t + .015, high, { loud: .35 }); return t + gap; }
    const [a, b] = how === 'down' ? [high, low] : [low, high];
    pluck(ctx, t, a); pluck(ctx, t + gap, b);
    return t + 2 * gap;
  }

  /* What was played, then the answer chosen: for a comparison after a miss */
  function compare(ctx, t, low, semis, other, how = 'up') {
    const next = play(ctx, t, low, semis, how);
    return play(ctx, next + .6, low, other, how);
  }

  /* A chord of MIDI notes, strummed low to high */
  function strum(ctx, t, notes, gap = .03) { notes.forEach((m, i) => pluck(ctx, t + i * gap, m, { loud: .5 / Math.sqrt(notes.length) })); return t + gap * notes.length; }

  /* “a” or “an” before a word or a note name: an A, an E, an F, an octave */
  const a = w => (/^([AEF](#|b)?\b|[AEF]$|[aeiou])/.test(w) ? 'an ' : 'a ') + w;

  /* The name of the note `semis` above a natural note, spelled by letters: a third is two letters up, a fifth four.
     C up a minor third is Eb, not D#: the same fret, but the name counts letters. The tritone is spelled as a fourth plus a semitone. */
  const NAT = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, ABC = 'CDEFGAB';
  const GENERIC = { 3: 3, 4: 3, 5: 4, 6: 4, 7: 5, 12: 8 };
  function spell(root, semis, down = false) {
    const num = GENERIC[semis], i = ABC.indexOf(root[0]), sign = down ? -1 : 1;
    const L = ABC[((i + sign * (num - 1)) % 7 + 7) % 7];
    const rootPc = NAT[root[0]] + (root[1] === '#' ? 1 : root[1] === 'b' ? -1 : 0);
    let acc = ((rootPc + sign * semis - NAT[L]) % 12 + 12) % 12; if (acc > 6) acc -= 12;
    return L + (acc === 1 ? '#' : acc === -1 ? 'b' : acc === 2 ? '##' : acc === -2 ? 'bb' : '');
  }
  const natural = m => !EAR_SHARP.test(letter(m));

  return { a, spell, natural, SEMIS, NAME, ORDER, STRINGS, LETTERS, hz, letter, noteAt, ratio, nameOf, repeat, pluckSamples, pluck, play, compare, strum };
})();

/* A button in a feedback text that plays two intervals one after the other: hear('A2', 7, 12, 'up').
   The text of a question is data: this only builds the markup, and the click is handled below. */
const hearBtn = (low, semis, other, how = 'up', label = 'Hear both') =>
  `<button type="button" class="btn sm listen" data-hear="${low},${semis},${other},${how}">▶ ${label}</button>`;
if (typeof document !== 'undefined' && document.addEventListener) document.addEventListener('click', e => {
  const b = e.target && e.target.closest && e.target.closest('[data-hear]'); if (!b) return;
  const [low, semis, other, how] = b.dataset.hear.split(',');
  if (typeof quiet === 'function') quiet();
  const ctx = new AudioContext(); sounding = () => ctx.close().catch(() => {});
  EAR.compare(ctx, ctx.currentTime + .05, +low, +semis, +other, how);
});
