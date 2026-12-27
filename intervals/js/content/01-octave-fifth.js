/* Lesson 1. Every number of semitones comes from EAR.SEMIS (js/ear.js); roots of the ear questions are random. */
{
const S = EAR.SEMIS, N = EAR.NAME;
const nf = (r, s, from, to) => r.pick(Array.from({ length: to - from + 1 }, (_, i) => from + i).filter(f => EAR.natural(EAR.noteAt(s, f))));
const playUp = (low, semis) => (ctx, t) => EAR.play(ctx, t, low, semis, 'up');
/* An ear question with two possible answers: the one played is chosen at random, so both come up as the answer */
const earPair = (keys, lowFrom, lowTo, q, more = {}) => r => {
  const low = r.int(lowFrom, lowTo), k = r.pick(keys), a = keys.indexOf(k);
  return { q, opts: keys.map(x => EAR.a(N[x])), a, sound: playUp(low, S[k]),
    no: keys.map(x => x === k ? '' : `It was ${EAR.a(N[k])}. ${x === 'P8' ? 'An octave lands on the first note again, higher; this landed on a different note.' : 'A fifth lands on a different note; this one sounded like the first note again, higher.'} ${hearBtn(low, S[k], S[x], 'up', `Hear it, then ${EAR.a(N[x])}`)}`),
    why: `${S[k]} semitones up: **${EAR.a(N[k])}**.`, ...more };
};

addLesson({
  id: 'octave-fifth', lane: 'ear', title: 'The octave and the fifth', mins: 25,
  short: 'Frets as semitones, the octave, the fifth in a power chord, telling them apart by ear',
  idea: 'On one string the octave is 12 frets and the fifth 7. The octave vibrates twice as fast and sounds like the same note again; the fifth is a firm jump to a different note.',
  leads: 'The fifth has a narrower neighbour that also sounds settled. Which interval is it, and how do you tell the two apart?',
  needs: [],
  goals: [
    ['count the semitones between two notes on one string', 'frets'],
    ['find the octave of a note on the guitar, and say what stays the same', 'octave', 'blend'],
    ['find the fifth above a note, on the same string and on the next one', 'fifth'],
    ['hear whether two notes going up are an octave or a fifth apart', 'tell']
  ],
  blocks: [
    H('Distance in frets', 'frets'),
    P('An [[interval]] is the distance between two notes. On a guitar the distance has a ruler built in: each fret raises a string by one [[semitone]], the smallest step in the usual Western scale. Two notes on the same string are as many semitones apart as there are frets between them. The open string and fret 7 are 7 semitones apart, and so are fret 3 and fret 10.'),
    P('This course teaches six intervals by their sound. On one string they are 3, 4, 5, 6, 7 and 12 frets wide. This lesson takes the two widest, 12 and 7.'),
    SOUND([['Open A string, then fret 7', playUp(45, S.P5)], ['Open A string, then fret 12', playUp(45, S.P8)]], 'Both start on the same note. Listen to where the second note lands.'),
    YOU({ hint: 'Count the steps from one fret to the other, not the frets you touch.', vary: r => {
      const s = r.pick([0, 1, 2]), a = r.int(1, 5), d = r.pick([5, 7, 8, 9]);
      return { q: `On the ${EAR.STRINGS[s][0]} string you play fret ${a}, then fret ${a + d}. How many semitones apart are the two notes?`, num: d,
        no: [[d + 1, `You counted the frets from ${a} to ${a + d} including both ends: that is ${d + 1} frets, but only ${d} steps between them.`]],
        why: `${a + d} − ${a} = **${d}** frets, so ${d} semitones.` };
    } }),

    H('The octave: the same note, higher', 'octave'),
    P('Play the open A string, then the same string at fret 12. The second note is clearly higher, yet it sounds like the first note again. That distance, 12 semitones, is an [[octave]]. Notes an octave apart get the same name, A and A here. The upper one vibrates exactly twice as fast.'),
    SOUND([['Fret 0, then fret 12', playUp(45, S.P8)], ['Fret 0, then fret 11', playUp(45, 11)]], 'Eleven frets is almost as far, but the second note no longer sounds like the first one again.'),
    YOU({ hint: 'How many frets wide is an octave on one string?', vary: r => {
      const s = r.pick([0, 1, 2, 3]), f = r.int(1, 7), m = EAR.noteAt(s, f);
      return { q: `The ${EAR.STRINGS[s][0]} string, pressed at fret ${f}, gives ${EAR.a(EAR.letter(m))}. At which fret of the same string do you play the ${EAR.letter(m)} one octave higher?`, num: f + 12,
        no: [[f + 7, 'That is a fifth higher: a different note.'], [12, 'Fret 12 is an octave above the open string. Count 12 frets from the fret you started on.']].filter(([v]) => v !== f + 12),
        why: `${f} + 12 = fret **${f + 12}**.` };
    } }),

    H('The fifth: half a power chord', 'fifth'),
    P('A [[power chord]] is a root and the note seven semitones above it, the [[perfect fifth]]; often the root is doubled an octave up. On the low strings it is the familiar shape: one finger on the root, and the next finger two frets higher on the next string. Played one after the other, the fifth is a wide, firm jump, five frets short of the octave.'),
    SOUND([['A5 power chord: open A, fret 2 on the D string', (ctx, t) => EAR.strum(ctx, t, [45, 45 + S.P5])], ['The same two notes, one after the other', playUp(45, S.P5)]], 'The second note is the same E in both: the fret 2 of the D string is fret 7 of the A string.'),
    P('Why is 7 semitones called a “fifth”? Interval names count letter names, and they count both ends: A, B, C, D, E are five letters, so A up to E is a fifth. The names come from letters; every number in this course counts semitones.'),
    EX({
      title: 'The fifth above C',
      given: 'You play a C on the A string at fret 3. Find the fifth above it in two places.',
      steps: [
        ['On the same string', '3 + 7 = fret 10 of the A string.'],
        ['On the next string', 'Two frets higher on the D string: fret 5.'],
        ['Check that they agree', 'The D string is 5 semitones above the A string. Its fret 5 is therefore 5 + 5 = 10 semitones above the open A, the same note as fret 10 of the A string: a G. C, D, E, F, G is five letters.']
      ],
      end: 'Seven frets up on one string, or two frets up on the next: the same note.'
    }),
    YOU({ hint: 'The power-chord shape: the next string, two frets higher.', vary: r => {
      const s = r.pick([0, 1]), f = nf(r, s, 1, 8), m = EAR.noteAt(s, f);
      return { q: `You play ${EAR.a(EAR.letter(m))} on the ${EAR.STRINGS[s][0]} string at fret ${f}. At which fret of the ${EAR.STRINGS[s + 1][0]} string is the fifth above it?`, num: f + 2,
        no: [[f + 7, `Fret ${f + 7} is the fifth on the ${EAR.STRINGS[s][0]} string itself. The next string starts 5 semitones higher, so you need 5 frets less.`], [f, 'The same fret on the next string is 5 semitones up, not 7.']],
        why: `The next string is 5 semitones higher, so 7 semitones up is 2 frets further on it: fret **${f + 2}**, ${EAR.a(EAR.spell(EAR.letter(m), S.P5))}.` };
    } }),
    TRAP('The G and B strings', 'It is tempting to use the power-chord shape everywhere. Every pair of neighbouring strings is 5 semitones apart except the G and the B string, which are 4 apart. From the G to the B string, the fifth is therefore three frets higher, not two. From fret 2 of the G string, an A, the fifth E is at fret 5 of the B string.'),

    H('Why these two sound settled', 'blend'),
    P('A note is a vibration, a wave. The octave vibrates exactly twice as fast as its low note, so the two waves fall back into step after every cycle of the low note, and their sum repeats. Music theory counts the octave and the fifth, with the fourth of the next lesson, as [[perfect interval|perfect intervals]]: the most stable sounds after a note with itself.'),
    ASK({ q: 'Two notes sound together. At an octave, their waves fall back into step after every cycle of the lower note. Of these three distances, which makes the waves fall back into step soonest?', opts: ['7 frets', '1 fret', '2 frets'], a: 0,
      no: ['', 'Notes one fret apart are nearly the same speed, so they slide slowly in and out of step and take a long time to line up again. Move the distance below to 1.', 'Two frets apart, the waves still slide past each other for many cycles. Move the distance below to 2, then to 7.'],
      why: 'At 7 frets the upper note makes 3 cycles while the low one makes 2, so the sum repeats every two cycles. Below, check the other distances.' }),
    LAB('two-waves', { task: 'Before you move it, guess which other distances from 1 to 12 frets make a pattern that repeats within two cycles of the low note. Then go through them one by one.' }),
    P('Did 1 or 2 frets surprise you? Notes 1 or 2 frets apart are close in speed, and in six cycles their waves never get back in step. Besides the octave and a note with itself, only 7 frets repeats within two cycles: 3 cycles of the upper note against 2 of the low one. In the guitar’s tuning that fifth is about 0.1% short of exactly 3 to 2, too little to see. The drawing shows pure waves; a real string also has overtones, which the drawing leaves out.'),
    KEYP('Octave: twice as fast, the same note name, 12 frets. Fifth: 3 against 2, a different note, 7 frets.'),

    H('Octave or fifth?', 'tell'),
    P('After the second note, ask one question: does it sound like the first note again, only higher? Then it is an octave. Is it a wide, firm jump that lands on a different note? Then it is a fifth. Songs can help. “Somewhere Over the Rainbow” opens with an octave going up, on “Some-where”. “Twinkle, Twinkle, Little Star” goes up a fifth from its first “twinkle” to its second.'),
    YOU({ hint: 'Does the second note sound like the first one again, only higher?', vary: earPair(['P5', 'P8'], 40, 52, 'Listen. Two notes go up. Which interval is it?') }),
    TRAP('A higher start is not a bigger interval', 'It is easy to call the same interval two different things when it starts on a higher note. An octave from the low E string and an octave from the high E string are both 12 frets: only the pitch of both notes changes, not the distance. That is why every question here starts on a different note.')
  ],
  quiz: [
    { id: 'ear-low', sec: 'tell', vary: earPair(['P5', 'P8'], 40, 47, 'Two notes go up, starting low on the guitar. Is the interval an octave or a perfect fifth?') },
    { id: 'ear-high', sec: 'tell', vary: earPair(['P5', 'P8'], 50, 57, 'Two notes go up, starting in the middle of the guitar. Is the interval an octave or a perfect fifth?') },
    { id: 'octave-fret', sec: 'octave', vary: r => {
      const s = r.pick([1, 2, 3, 4]), f = r.int(1, 9), m = EAR.noteAt(s, f);
      return { q: `A tab tells you to play fret ${f} on the ${EAR.STRINGS[s][0]} string, ${EAR.a(EAR.letter(m))}. You want the same note one octave higher, on the same string. Which fret?`, num: f + 12,
        no: [[f + 7, 'That is 7 frets up, a fifth: a different note.'], [f + 11, 'That is 11 frets up: one fret short of the octave.'], [12, 'Fret 12 is the octave of the open string. Add 12 to the fret you started on.']].filter(([v]) => v !== f + 12),
        why: `Same string, 12 frets up: fret **${f + 12}**, again ${EAR.a(EAR.letter(m))}.` };
    } },
    { id: 'fifth-next', sec: 'fifth', vary: r => {
      const s = r.pick([0, 1, 2, 3, 3]), f = nf(r, s, 1, 7), m = EAR.noteAt(s, f), up = EAR.noteAt(s + 1, 0), ans = m + S.P5 - up;
      return { q: `You play ${EAR.a(EAR.letter(m))} at fret ${f} of the ${EAR.STRINGS[s][0]} string. At which fret of the next higher string, the ${EAR.STRINGS[s + 1][0]} string, is the fifth above it?`, num: ans,
        no: [[f + 2, 'Two frets higher works between all neighbouring strings except the G and the B string, which are 4 semitones apart, not 5.'], [f + 3, 'Three frets higher is only right from the G to the B string. These two strings are 5 semitones apart.'], [f + 7, 'That fret is the fifth on the same string. The next string already starts higher.']].filter(([v]) => v !== ans),
        why: `The ${EAR.STRINGS[s + 1][0]} string is ${up - EAR.noteAt(s, 0)} semitones above the ${EAR.STRINGS[s][0]} string, so 7 semitones up is fret ${f} + ${7 - (up - EAR.noteAt(s, 0))} = **${ans}**, ${EAR.a(EAR.spell(EAR.letter(m), S.P5))}.` };
    } },
    { id: 'same-name', sec: 'octave', q: 'In which pairs do the two notes have the same name? Standard tuning, low to high: E, A, D, G, B, E.', sort: ['Same name', 'Different names'],
      items: [
        ['The open A string and the A string at fret 12', 0, 'Twelve frets on one string: an octave.'],
        ['The low E string at fret 3 and the low E string at fret 10', 1, 'Seven frets: a fifth, G up to D.'],
        ['The open A string and the D string at fret 7', 0, 'The D string is 5 semitones above the A string, so its fret 7 is 12 semitones above the open A: an octave.'],
        ['The low E string at fret 5 and the A string at fret 7', 1, 'Counted from the open low E, they are 5 and 5 + 7 = 12 semitones up. That makes them 7 apart: A and E, a fifth.'],
        ['The open low E string and the open high E string', 0, 'Two octaves apart: still the same name.']
      ],
      why: 'Two notes have the same name when they are 12, 24, … semitones apart. Count from one open string to the other, then add the frets.' },
    { id: 'tab-gap', sec: 'frets', vary: r => {
      const st = r.pick([['A', 3], ['D', 2], ['E', 5]]), a = r.int(0, 4), d = r.pick([3, 4, 5, 7, 12]), b = a + d;
      const line = n => (n + '-'.repeat(13)).slice(0, 2), rows = ['e', 'B', 'G', 'D', 'A', 'E'].map(x => x === st[0] ? `${x}|--${line(a)}----${line(b)}--|` : `${x}|------------|`);
      return { q: `This tab plays two notes one after the other on the ${st[0] === 'E' ? 'low E' : st[0]} string. How many semitones apart are they?`, code: rows.join('\n'), num: d,
        no: [[d + 1, `Counting fret numbers from ${a} to ${b} gives ${d + 1} numbers, but only ${d} steps between them.`]],
        why: `${b} − ${a} = **${d}** frets, so ${d} semitones.` };
    } },
    { id: 'explain-check', sec: 'tell', q: 'A friend who plays power chords hears two notes on a recording and cannot decide: octave or fifth? Explain how to decide by ear, and how to check it on the guitar. Three or four sentences.', write: '',
      solution: 'Listen to the second note: if it sounds like the first note again, only higher, it is an octave; if it is a firm jump to a different note, it is a fifth. To check, find the first note on a string, then play 12 frets higher on the same string for the octave and 7 frets higher for the fifth, or two frets higher on the next string, as in a power chord. Whichever matches the recording is the answer.',
      points: ['an octave sounds like the same note again, higher', 'a fifth lands on a different note', 'octave = 12 frets up on the same string', 'fifth = 7 frets up on the same string, or two frets up on the next string'],
      why: 'Ear first, then the frets to confirm.' },
    { id: 'why-same', sec: 'blend', q: 'Two guitarists play the same riff together, one of them 12 frets higher on every note. Listeners hear one riff, doubled, not two different riffs. What makes each pair of notes fit so closely?', opts: [
        'Each upper note vibrates exactly twice as fast as its lower note, so their waves line up after every cycle of the lower one',
        'The higher guitar is quieter, so it hides behind the lower one and adds only brightness',
        'Twelve frets is so far that the ear stops comparing the two notes',
        'Their notes are close enough in pitch for the ear to blend them, as with notes one fret apart'], a: 0,
      no: ['', 'Both are heard, at any loudness: play the two parts one after the other and the second still sounds like the first, higher.', 'Seven frets, a fifth, is not much closer, and it does not sound like the same riff: it sounds like a harmony.', 'Notes one fret apart do not blend: their waves slide in and out of step. These notes are 12 frets apart.'],
      why: 'An octave apart, the upper note makes exactly 2 cycles for every 1 of the lower one, and both notes have the same name.' },
    { id: 'start-higher', sec: 'tell', q: 'A friend plays a fifth on a bass guitar, then the same fifth on a ukulele, whose notes are far higher. The friend says the ukulele fifth is a smaller interval. Is that right?', opts: [
        'No: both are 7 semitones; only the pitch of both notes is higher',
        'Yes: higher notes sit closer together, so the same jump is smaller',
        'Yes: a ukulele has shorter strings and closer frets, so its fifth is smaller',
        'No: the ukulele fifth is the wider one, because higher notes are further apart'], a: 0,
      no: ['', 'Each fret is one semitone on any instrument in this tuning: 7 frets up is a fifth on both.', 'The frets are closer together in millimetres, but each one is still one semitone.', 'The distance in semitones is the same: 7 on both.'],
      why: 'An interval is a distance: it is the same from any starting note. On both instruments the upper note vibrates very nearly 3 times for every 2 of the lower one.' }
  ],
  cards: [
    { id: 'octave-what', sec: 'octave', q: 'You play a note and then its octave on the same string. How many frets apart are they, and what stays the same?', a: '12 frets. The note name stays the same; the upper note vibrates twice as fast.' },
    { id: 'gb-why', sec: 'fifth', q: 'Why does the power-chord shape, two frets up on the next string, give no fifth from the G string to the B string?', a: 'Those two strings are 4 semitones apart, not 5, so the fifth is three frets up on the B string.' },
    { id: 'name-count', sec: 'fifth', q: 'Why is an interval of 7 semitones called a “fifth”?', a: 'Interval names count letter names with both ends: A, B, C, D, E is five letters. The number of semitones is a different count.' }
  ],
  challenges: [
    { lab: 'two-waves', sec: 'blend', q: 'Before you move the slider: at which distance does the sum repeat after three cycles of the low note?', a: '5 frets: the upper note makes 4 cycles while the low one makes 3. That interval, the perfect fourth, is the next lesson.' }
  ],
  sums: [
    ['how much the guitar’s fifth is short of 3:2, in percent', .1, () => (1 - EAR.ratio(S.P5) / 1.5) * 100],
    ['semitones between the strings G and B', 4, () => EAR.noteAt(4, 0) - EAR.noteAt(3, 0)],
    ['frets the fifth is short of the octave', 5, () => S.P8 - S.P5]
  ],
  rules: [
    { s: 'Two notes on the same string are as many semitones apart as there are frets between them.', sec: 'frets',
      all: () => { const c = []; for (let s = 0; s < 6; s++) for (let a = 0; a <= 12; a++) for (let b = a; b <= 15; b++) c.push([s, a, b]); return c; },
      when: () => true, then: ([s, a, b]) => Math.abs(12 * Math.log2(EAR.hz(EAR.noteAt(s, b)) / EAR.hz(EAR.noteAt(s, a))) - (b - a)) < 1e-9,
      show: ([s, a, b]) => `${EAR.STRINGS[s][0]} string, frets ${a} and ${b}` },
    { s: 'Notes an octave apart get the same name, A and A here.', sec: 'octave',
      all: () => { const c = []; for (let m = 40; m <= 76; m++) c.push(m); return c; },
      when: () => true, then: m => EAR.letter(m) === EAR.letter(m + S.P8) && Math.abs(EAR.hz(m + S.P8) / EAR.hz(m) - 2) < 1e-12, show: m => `${EAR.letter(m)} (MIDI ${m})` },
    { s: 'The upper one vibrates exactly twice as fast.', sec: 'octave', all: () => Array.from({ length: 37 }, (_, i) => 40 + i), when: () => true, then: m => Math.abs(EAR.hz(m + S.P8) / EAR.hz(m) - 2) < 1e-12, show: m => `MIDI ${m}` },

    { s: 'From the G to the B string, the fifth is therefore three frets higher, not two.', sec: 'fifth',
      all: () => { const c = []; for (let s = 0; s < 5; s++) for (let f = 0; f <= 12; f++) c.push([s, f]); return c; },
      when: () => true, then: ([s, f]) => EAR.noteAt(s + 1, f + (s === 3 ? 3 : 2)) - EAR.noteAt(s, f) === S.P5,
      show: ([s, f]) => `${EAR.STRINGS[s][0]} string, fret ${f}` },
    { s: 'Every pair of neighbouring strings is 5 semitones apart except the G and the B string, which are 4 apart.', sec: 'fifth', all: () => [0, 1, 2, 3, 4], when: () => true, then: s => EAR.noteAt(s + 1, 0) - EAR.noteAt(s, 0) === (EAR.STRINGS[s][0] === 'G' ? 4 : 5), show: s => `${EAR.STRINGS[s][0]} and ${EAR.STRINGS[s + 1][0]}` },
    { s: 'Besides the octave and a note with itself, only 7 frets repeats within two cycles: 3 cycles of the upper note against 2 of the low one.', sec: 'blend',
      all: () => [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], when: () => true,
      then: n => { const r = 2 ** (n / 12); const back = [1, 2].some(q => Math.abs(r * q - Math.round(r * q)) <= .02); return back === (n === 7); }, show: n => `${n} frets` },
    { s: 'Notes 1 or 2 frets apart are close in speed, and in six cycles their waves never get back in step.', sec: 'blend',
      all: () => [1, 2], when: () => true, then: n => { const r = 2 ** (n / 12); return [1, 2, 3, 4, 5, 6].every(q => Math.abs(r * q - Math.round(r * q)) > .02); }, show: n => `${n} frets` }
  ],
  checked: '2026-12-26',
  claims: [
    ['Each fret raises a string by one semitone.', 'frets', 'Wikipedia, “Fret”', 'https://en.wikipedia.org/wiki/Fret', '“each fret represents one semitone in the standard western system”'],
    ['An octave is 12 semitones, and the upper note vibrates twice as fast.', 'octave', 'Wikipedia, “Octave”', 'https://en.wikipedia.org/wiki/Octave', '“an interval between two tones, one having twice the frequency of vibration of the other”; infobox: “12 semitones”'],
    ['Notes an octave apart get the same name.', 'octave', 'Wikipedia, “Octave”', 'https://en.wikipedia.org/wiki/Octave', '“notes an octave apart are given the same note name in the Western system of music notation”'],
    ['A power chord is a root and its fifth, sometimes with octaves; the next note is two frets higher on the next string.', 'fifth', 'Yousician, “Guitar power chords”; Wikipedia, “Power chord”', 'https://yousician.com/blog/power-chords', '“These are the so-called root notes and the perfect fifth of the chord.”; “place your index finger on the root note of the chord and your ring finger two frets higher on the next string.”'],
    ['The perfect fifth spans seven semitones.', 'fifth', 'The Open University, An introduction to music theory, 6.4 Intervals', 'https://www.open.edu/openlearn/history-the-arts/music/an-introduction-music-theory/content-section-6.4', '“the perfect fifth, which consists of seven semitones, e.g. C–G in the C major scale”'],
    ['The fifth has a frequency ratio of 3:2, or very nearly so; in equal temperament it is about two cents narrower.', 'blend', 'Wikipedia, “Perfect fifth”', 'https://en.wikipedia.org/wiki/Perfect_fifth', '“a pair of pitches with a frequency ratio of 3:2, or very nearly so”; “An equally tempered perfect fifth, defined as 700 cents, is about two cents narrower than a just perfect fifth”'],
    ['Interval names count letter names with both ends (one for the note itself).', 'fifth', 'Hamm & Hughes, “Intervals”, Open Music Theory', 'https://viva.pressbooks.pub/openmusictheory/chapter/intervals/', '“Always begin with “one” when counting size.”'],
    ['Standard tuning is E A D G B E; neighbouring strings are fourths apart except a major third between the G and B strings.', 'fifth', 'Fender, “Standard tuning: how EADGBE came to be”', 'https://www.fender.com/articles/tech-talk/standard-tuning-how-eadgbe-came-to-be', '“three intervals of a fourth (low E to A, A to D and D to G)”; “followed by a major third (G to B)”; “followed by one more fourth (B to the high E)”'],
    ['A semitone in equal temperament is a frequency ratio of the twelfth root of 2; the fifth and the major third are close to whole-number ratios.', 'blend', 'Abbott, Understanding Sound, 2.4 Musical intervals and temperament (LibreTexts)', 'https://phys.libretexts.org/Bookshelves/Waves_and_Acoustics/Understanding_Sound_(Abbot)/02%3A_Perception_of_sound/2.04%3A_Musical_intervals_and_temperament', '“many important intervals (like the perfect fifth and the major third) have ratios that are close to whole number ratios”'],
    ['Unisons, fourths, fifths and octaves are the perfect intervals.', 'blend', 'Hamm & Hughes, “Intervals”, Open Music Theory', 'https://viva.pressbooks.pub/openmusictheory/chapter/intervals/', '“Unisons, fourths, fifths, and octaves form perfect intervals”'],
    ['The fifth is more stable than any other interval except the unison and the octave.', 'blend', 'Wikipedia, “Perfect fifth”', 'https://en.wikipedia.org/wiki/Perfect_fifth', '“The perfect fifth is more consonant, or stable, than any other interval except the unison and the octave.”'],
    ['“Somewhere Over the Rainbow” opens with an octave going up.', 'tell', 'Leprohon, “Interval Cheat Sheet: Songs to Help You Remember Common Intervals”, Soundfly Flypaper (2015); also Wikipedia, “Interval recognition”', 'https://flypaper.soundfly.com/write/interval-cheat-sheet-songs-to-help-you-remember-common-intervals/', 'octave, ascending: “Somewhere Over the Rainbow” (list as read through a fetch tool)'],
    ['“Twinkle, Twinkle, Little Star” goes up a fifth from the first to the second “twinkle”.', 'tell', 'Musical U, “Interval reference songs that you’ve actually heard of”; Leprohon (Soundfly, 2015)', 'https://www.musical-u.com/learn/interval-reference-songs-that-youve-actually-heard-of/', 'perfect 5th, ascending: “Twinkle Twinkle Little Star” (list as read through a fetch tool)']
  ],
  more: [
    ['Open Music Theory: Intervals', 'https://viva.pressbooks.pub/openmusictheory/chapter/intervals/', 'How intervals are named and written in notation, if you want to go further than the ear.'],
    ['JustinGuitar: ear training with intervals', 'https://justinguitar.com/guitar-lessons/the-perfect-4th-interval-et-102', 'A guitar teacher’s routine: play an interval, sing it, find it from any note.']
  ]
});
}
