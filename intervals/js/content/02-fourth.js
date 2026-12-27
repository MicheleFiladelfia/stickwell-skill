/* Lesson 2. Semitones from EAR.SEMIS; ear questions pick the interval and the root at random. */
{
const S = EAR.SEMIS, N = EAR.NAME;
const nf = (r, s, from, to) => r.pick(Array.from({ length: to - from + 1 }, (_, i) => from + i).filter(f => EAR.natural(EAR.noteAt(s, f))));
/* An ear question: one of keys is played, how = 'up', 'down' or a list to pick from */
const earPick = (keys, lowFrom, lowTo, how, q) => r => {
  const low = r.int(lowFrom, lowTo), k = r.pick(keys), dir = Array.isArray(how) ? r.pick(how) : how, a = keys.indexOf(k);
  const word = dir === 'down' ? 'going down' : 'going up';
  const tip = { P4: 'A fourth is 5 frets: two frets narrower than a fifth.', P5: 'A fifth is 7 frets: two frets wider than a fourth.', P8: 'An octave lands on the same note name again.' };
  return { q: q.replace('{dir}', word), opts: keys.map(x => EAR.a(N[x])), a, sound: (ctx, t) => EAR.play(ctx, t, low, S[k], dir),
    heard: keys.map(x => (ctx, t) => EAR.play(ctx, t, low, S[x], dir)),
    no: keys.map(x => x === k ? '' : `It was ${EAR.a(N[k])}, ${word}. ${tip[k]} ${hearBtn(low, S[k], S[x], dir, `Hear it, then ${EAR.a(N[x])}`)}`),
    why: `${S[k]} semitones ${dir === 'down' ? 'down' : 'up'}: **${EAR.a(N[k])}**.` };
};

addLesson({
  id: 'fourth', lane: 'ear', title: 'The fourth, and telling it from the fifth', mins: 25,
  short: 'The fourth on the guitar, fourth or fifth by ear, intervals going down, fourth and fifth inside the octave',
  idea: 'A fourth is 5 frets, the gap between most neighbouring strings. A fourth and a fifth together make an octave, so a fifth down lands on the note a fourth up would name.',
  leads: 'A power chord has a root and a fifth and is neither major nor minor. Which note makes a chord major or minor?',
  needs: ['octave-fifth'],
  goals: [
    ['find the fourth above a note, on the same string and on the next one', 'fourth'],
    ['hear whether two notes going up are a fourth or a fifth apart', 'compare'],
    ['hear whether two notes go up or down, and name a fourth or fifth going down', 'down'],
    ['say which note a fifth below lands on, from the fourth above', 'flip']
  ],
  blocks: [
    H('The fourth: five frets', 'fourth'),
    P('A [[perfect fourth]] is 5 semitones: fret 0 to fret 5 on one string. You already play it all the time without naming it. Neighbouring strings are tuned a fourth apart, so the open A string is a fourth above the open low E. The one exception is the pair G and B, which is 4 semitones apart.'),
    P('So the same fret on the next string is a fourth higher: fret 3 on the A string (a C) and fret 3 on the D string (an F). From the G string to the B string you need one fret more. The same fact gives a way to tune. Fret 5 of one string sounds the same note as the next open string, and fret 4 of the G string matches the open B.'),
    SOUND([['Open A, then fret 5: a fourth', (ctx, t) => EAR.play(ctx, t, 45, S.P4, 'up')], ['Open A, then fret 7: a fifth', (ctx, t) => EAR.play(ctx, t, 45, S.P5, 'up')]], 'Both start on A. The fourth stops two frets short of the fifth.'),
    YOU({ hint: 'Neighbouring strings are a fourth apart, except one pair.', vary: r => {
      const s = r.pick([0, 1, 2, 3, 4]), f = nf(r, s, 1, 7), m = EAR.noteAt(s, f), ans = m + S.P4 - EAR.noteAt(s + 1, 0);
      return { q: `You play ${EAR.a(EAR.letter(m))} at fret ${f} of the ${EAR.STRINGS[s][0]} string. At which fret of the next higher string, the ${EAR.STRINGS[s + 1][0]} string, is the fourth above it?`, num: ans,
        no: [[f + 2, 'Two frets up on the next string is the fifth, the power-chord shape.'], [f, 'The same fret works between every pair except the G and the B string, which are only 4 semitones apart.'], [f + 1, 'One fret more is only needed from the G to the B string.'], [f + 5, 'That is the fourth on the same string.']].filter(([v]) => v !== ans),
        why: `${ans === f ? 'Same fret' : 'One fret higher, because G to B is only 4 semitones'}: fret **${ans}**, ${EAR.a(EAR.spell(EAR.letter(m), S.P4))}.` };
    } }),

    H('Fourth or fifth going up?', 'compare'),
    P('Both sound settled; both are perfect intervals. The difference is size: the fourth is two frets narrower. Songs help most here. “Here Comes the Bride” and “Amazing Grace” both open with a fourth going up, on “Here comes” and on “A-ma”. Compare them with the fifth of “Twinkle, Twinkle”.'),
    P('When you are unsure, sing or hum the opening of one of those songs from the first note you heard, and check which one the second note matches.'),
    YOU({ hint: 'Does it fit “Here comes” or “Twinkle, twinkle”?', vary: earPick(['P4', 'P5'], 40, 52, 'up', 'Listen. Two notes, {dir}. Which interval is it?') }),
    TRAP('Near the octave is not the same as wide', 'After lesson 1 a fifth can sound “small” beside the octave, and then every settled jump gets called a fifth. Hold a reference instead of a feeling: a fourth is the opening of “Here Comes the Bride”, and a fifth is the jump of “Twinkle, Twinkle”.'),

    H('Going down', 'down'),
    P('So far the notes went [[going up|up]]: the low note came first. [[Going down]], the higher note comes first and the lower one second. The distance is the same, but it sounds different.'),
    SOUND([['A fifth going down', (ctx, t) => EAR.play(ctx, t, 45, S.P5, 'down')], ['A fourth going down', (ctx, t) => EAR.play(ctx, t, 45, S.P4, 'down')]], 'Both end on the same low A.'),
    P('Two habits help. First, decide the direction before the size: did the second note fall or rise? Second, turn it round in your head: hum the second note, then the first. Now it goes up, and you can compare it with your songs.'),
    EX({
      title: 'A D, then a lower A',
      given: 'You hear a D, then an A below it. Name the interval and check it on the guitar.',
      steps: [
        ['Decide the direction', 'The second note is lower: the interval goes down.'],
        ['Turn it round', 'Hum the A, then the D. Now it goes up.'],
        ['Compare with a song', 'A up to D fits the opening of “Here Comes the Bride”, not the jump of “Twinkle, Twinkle”: a fourth.'],
        ['Check on the guitar', 'The open A string and fret 5 of the same string, a D: 5 frets, a fourth.']
      ],
      end: 'D down to A is a fourth going down.'
    }),
    YOU({ hint: 'Hum the second note, then the first: it goes up now. Which song fits?', vary: earPick(['P4', 'P5'], 40, 52, 'down', 'Listen. Two notes, {dir}. Which interval is it?') }),

    H('A fourth and a fifth make an octave', 'flip'),
    ASK({ q: 'From the open A string you go up a fourth, to D. From that D you go up a fifth. How far are you from the A you started on?', opts: ['An octave: the same note, A, higher', 'Two fifths: the note E, higher', 'A fourth and a fifth are the same distance, so a fifth'], a: 0,
      no: ['', 'A fourth is 5 frets and a fifth 7, so the trip is 12 frets, not 14.', 'A fourth is 5 frets and a fifth 7: two different distances.'],
      why: '5 + 7 = 12 frets: an octave, a higher A. Below, try every split of the octave.' }),
    LAB('split-octave', { task: 'Find the two frets at which the octave splits into a fourth and a fifth. Play the lower and the upper part at each.' }),
    P('Was the trip longer or shorter than you expected? 5 + 7 = 12, so a fourth and a fifth fill an octave, in either order. Turned round, going down a fifth from A lands on D, the same note name that a fourth up reaches, only an octave lower. Music theory calls this pair [[inversion|inversions]] of each other.'),
    KEYP('A fourth up and a fifth down from the same note land on the same note name. The interval is told by distance and direction, not by the letters.'),
    TRAP('Same letters, different interval', 'A up to D is a fourth; A down to D is a fifth. Somebody who names intervals from the letters alone will call both the same thing. Listen to the distance, or count the frets on one string.')
  ],
  quiz: [
    { id: 'ear-up-45', sec: 'compare', vary: earPick(['P4', 'P5'], 40, 55, 'up', 'Two notes, {dir}. Is the interval a perfect fourth or a perfect fifth?') },
    { id: 'ear-down-45', sec: 'down', vary: earPick(['P4', 'P5'], 40, 55, 'down', 'Two notes, {dir}. Is the interval a perfect fourth or a perfect fifth?') },
    { id: 'ear-mix-458', sec: 'compare', vary: earPick(['P4', 'P5', 'P8'], 40, 52, ['up', 'down'], 'Two notes, {dir}. Is the interval a perfect fourth, a perfect fifth or an octave?') },
    { id: 'direction', sec: 'down', vary: r => {
      const low = r.int(42, 55), k = r.pick(['P4', 'P5', 'P8']), dir = r.pick(['up', 'down']);
      return { q: 'Listen to the two notes. Does the second note go up or down?', opts: ['Up', 'Down'], a: dir === 'up' ? 0 : 1, keep: true, sound: (ctx, t) => EAR.play(ctx, t, low, S[k], dir),
        no: dir === 'up' ? ['', 'The second note was the higher one: it went up.'] : ['The second note was the lower one: it went down.', ''],
        why: `It went **${dir}**, ${EAR.a(N[k])}.` };
    } },
    { id: 'string-fourth', sec: 'fourth', vary: r => {
      const s = r.pick([1, 2, 3, 3]), f = r.int(0, 8), m = EAR.noteAt(s, f), ans = m + S.P4 - EAR.noteAt(s + 1, 0);
      return { q: `A tab shows fret ${f} on the ${EAR.STRINGS[s][0]} string. You want the note a fourth higher, on the ${EAR.STRINGS[s + 1][0]} string. Which fret?`, num: ans,
        no: [[f + 2, 'Two frets up on the next string is a fifth.'], [f, 'The same fret is right everywhere except from the G to the B string, which are 4 semitones apart.'], [f + 1, 'Only from the G to the B string do you need one fret more.']].filter(([v]) => v !== ans),
        why: `Fret **${ans}**${ans === f ? ': the strings are a fourth apart' : ': the G and B strings are a fret closer than the others'}.` };
    } },
    { id: 'down-name', sec: 'flip', vary: r => {
      const from = r.pick(['C', 'D', 'E', 'G', 'A', 'B']), up = EAR.spell(from, S.P4);
      return { q: `Going up a fourth from ${from} lands on ${up}. Which note do you land on going down a fifth from ${from}? Write the letter, with # if it has one.`, text: up, exact: true,
        no: [[EAR.spell(from, S.P5), `That is a fifth up from ${from} (and a fourth down). Going down a fifth, count 7 frets down, or use the fourth up.`], [EAR.spell(from, S.P4, true), `That is a fourth down from ${from}.`]].filter(([v], i, l) => v !== up && l.findIndex(([w]) => w === v) === i),
        why: `A fourth and a fifth make an octave, so a fifth down lands on the same name as a fourth up: **${up}**.` };
    } },
    { id: 'string-pairs', sec: 'fourth', q: 'Standard tuning, low to high: E, A, D, G, B, E. Sort the pairs of notes.', sort: ['A fourth apart', 'A fifth apart', 'Neither'],
      items: [
        ['The open low E string and the open A string', 0, 'Neighbouring strings: 5 semitones.'],
        ['The A string at fret 0 and the A string at fret 7', 1, 'Seven frets on one string.'],
        ['The open G string and the open B string', 2, 'The one pair of neighbours that is only 4 semitones apart.'],
        ['The D string at fret 2 and the G string at fret 2', 0, 'Same fret, neighbouring strings other than G and B: 5 semitones.'],
        ['The low E string at fret 3 and the A string at fret 5', 1, 'The A string at fret 5 is 5 + 5 = 10 semitones above the open low E, fret 3 is 3: 7 apart.']
      ],
      why: 'Count both notes from the lower open string, then subtract.' },
    { id: 'letters-trap', sec: 'flip', q: 'A friend hears an A, then a higher D. The friend says: “A and D are a fifth apart: I counted A, G, F, E, D.” Explain what went wrong, and what the interval is. Two or three sentences.', write: '',
      solution: 'The friend counted down from A, but the D came after the A and higher, so the notes went up. A up to D is A, B, C, D: four letters, a fourth, 5 semitones. A down to D would be a fifth: the same letters give a fourth or a fifth depending on direction.',
      points: ['the second note is higher, so the interval goes up', 'A up to D is a fourth (5 semitones)', 'the fifth is A down to D', 'the letters alone do not decide; direction and distance do'],
      why: 'A fourth up and a fifth down share their note names.' }
  ],
  cards: [
    { id: 'fourth-where', sec: 'fourth', q: 'Where is the fourth above a note, using the next string?', a: 'At the same fret, on every pair of strings except G to B, where it is one fret higher.' },
    { id: 'fourth-plus-fifth', sec: 'flip', q: 'What do a fourth and a fifth make together, and what follows for going down?', a: 'An octave (5 + 7 = 12 frets). So a fifth down lands on the note name that a fourth up reaches.' },
    { id: 'down-habit', sec: 'down', q: 'Two notes go down and you cannot name the interval. What can you do?', a: 'Hum the second note, then the first: now it goes up, and you can compare it with your reference songs.' }
  ],
  challenges: [
    { lab: 'split-octave', sec: 'flip', q: 'Before you move the slider: which fret splits the octave into two equal parts, and how many frets is each part?', a: 'Fret 6: 6 frets from the open string up to it, and 6 more up to the octave. An interval of 6 semitones is called a tritone.' }
  ],
  sums: [
    ['a fourth and a fifth', 12, () => S.P4 + S.P5],
    ['A string fret 5 above the open low E', 10, () => EAR.noteAt(1, 5) - EAR.noteAt(0, 0)]
  ],
  rules: [
    { s: 'So the same fret on the next string is a fourth higher: fret 3 on the A string (a C) and fret 3 on the D string (an F).', sec: 'fourth',
      all: () => { const c = []; for (let s = 0; s < 5; s++) for (let f = 0; f <= 12; f++) c.push([s, f]); return c; },
      when: ([s]) => EAR.STRINGS[s][0] !== 'G', then: ([s, f]) => EAR.noteAt(s + 1, f) - EAR.noteAt(s, f) === S.P4, show: ([s, f]) => `${EAR.STRINGS[s][0]} string, fret ${f}` },
    { s: 'From the G string to the B string you need one fret more.', sec: 'fourth',
      all: () => Array.from({ length: 13 }, (_, f) => f), when: () => true, then: f => EAR.noteAt(4, f + 1) - EAR.noteAt(3, f) === S.P4, show: f => `G string, fret ${f}` },
    { s: 'The same fact gives a way to tune. Fret 5 of one string sounds the same note as the next open string, and fret 4 of the G string matches the open B.', sec: 'fourth',
      all: () => [0, 1, 2, 3, 4], when: () => true, then: s => EAR.noteAt(s, EAR.STRINGS[s][0] === 'G' ? 4 : 5) === EAR.noteAt(s + 1, 0), show: s => `${EAR.STRINGS[s][0]} string` },
    { s: 'Turned round, going down a fifth from A lands on D, the same note name that a fourth up reaches, only an octave lower.', sec: 'flip',
      all: () => Array.from({ length: 36 }, (_, i) => 40 + i), when: () => true,
      then: m => EAR.letter(m - S.P5) === EAR.letter(m + S.P4) && (m + S.P4) - (m - S.P5) === S.P8, show: m => `from ${EAR.letter(m)} (MIDI ${m})` },
    { s: 'A fourth up and a fifth down from the same note land on the same note name.', sec: 'flip',
      all: () => Array.from({ length: 36 }, (_, i) => 40 + i), when: () => true,
      then: m => Math.abs(Math.log2(EAR.hz(m + S.P4) / EAR.hz(m - S.P5)) - 1) < 1e-12, show: m => `MIDI ${m}` }
  ],
  checked: '2026-12-26',
  claims: [
    ['A perfect fourth spans five semitones.', 'fourth', 'Wikipedia, “Perfect fourth”; Hamm & Hughes, “Intervals”, Open Music Theory (table of intervals)', 'https://en.wikipedia.org/wiki/Perfect_fourth', '“a perfect fourth is the fourth spanning five semitones (half steps, or half tones)”'],
    ['Neighbouring guitar strings are a fourth apart, except G to B, a major third.', 'fourth', 'Fender, “Standard tuning: how EADGBE came to be”', 'https://www.fender.com/articles/tech-talk/standard-tuning-how-eadgbe-came-to-be', '“three intervals of a fourth (low E to A, A to D and D to G)”; “followed by a major third (G to B)”; “followed by one more fourth (B to the high E)”'],
    ['On the guitar a fourth is the same fret on the next string; crossing onto the B string the upper note moves up a fret.', 'fourth', 'JustinGuitar, “The Perfect 4th Interval”', 'https://justinguitar.com/guitar-lessons/the-perfect-4th-interval-et-102', '“play a note on one of the thickest 3 strings, and then play a note on the next thinnest string in the same fret.” (the B-string rule as read through a fetch tool)'],
    ['“Here Comes the Bride” opens with a fourth going up.', 'compare', 'Musical U, “Interval reference songs that you’ve actually heard of”; Leprohon (Soundfly, 2015); JustinGuitar', 'https://www.musical-u.com/learn/interval-reference-songs-that-youve-actually-heard-of/', 'Perfect 4th, ascending: Bridal March (list as read through a fetch tool); Soundfly and JustinGuitar list “Here Comes the Bride”'],
    ['“Amazing Grace” opens with a fourth going up.', 'compare', 'Musical U, “Interval reference songs that you’ve actually heard of”; JustinGuitar, “The Perfect 4th Interval”', 'https://www.musical-u.com/learn/interval-reference-songs-that-youve-actually-heard-of/', 'Perfect 4th, ascending: “Amazing Grace” (list as read through a fetch tool)'],
    ['An interval and its inversion add up to nine in number; a fourth inverts to a fifth.', 'flip', 'Wikipedia, “Interval (music)”', 'https://en.wikipedia.org/wiki/Interval_(music)', '“The interval number and the number of its inversion always add up to nine.”']
  ],
  more: [['JustinGuitar: the perfect 4th', 'https://justinguitar.com/guitar-lessons/the-perfect-4th-interval-et-102', 'Play the fourth from different notes and sing along, five minutes a day.']]
});
}
