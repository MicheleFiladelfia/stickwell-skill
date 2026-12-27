/* Lesson 3. Semitones from EAR.SEMIS; chord shapes as in the simulation chord-flip. */
{
const S = EAR.SEMIS, N = EAR.NAME;
const TIP = { m3: 'A minor third is 3 frets, the third of a minor chord.', M3: 'A major third is 4 frets, the third of a major chord.', P4: 'A fourth is 5 frets: one fret wider than a major third.', P5: 'A fifth is 7 frets.' };
const earPick = (keys, lowFrom, lowTo, how, q) => r => {
  const low = r.int(lowFrom, lowTo), k = r.pick(keys), dir = Array.isArray(how) ? r.pick(how) : how, a = keys.indexOf(k);
  const word = { up: 'going up', down: 'going down', together: 'together' }[dir];
  return { q: q.replace('{dir}', word), opts: keys.map(x => EAR.a(N[x])), a, sound: (ctx, t) => EAR.play(ctx, t, low, S[k], dir),
    heard: keys.map(x => (ctx, t) => EAR.play(ctx, t, low, S[x], dir)),
    no: keys.map(x => x === k ? '' : `It was ${EAR.a(N[k])}, ${word}. ${TIP[k]} ${hearBtn(low, S[k], S[x], dir, `Hear it, then ${EAR.a(N[x])}`)}`),
    why: `${S[k]} semitones, ${word}: **${EAR.a(N[k])}**.` };
};
/* Shapes of the open chords, low E to high E; null = not played */
const SHAPES = { E: [0, 2, 2, 1, 0, 0], Em: [0, 2, 2, 0, 0, 0], A: [null, 0, 2, 2, 2, 0], Am: [null, 0, 2, 2, 1, 0] }, ROOTS = { E: 40, Em: 40, A: 45, Am: 45 };
const chordNotes = ch => SHAPES[ch].map((f, i) => f == null ? null : EAR.noteAt(i, f)).filter(m => m != null);
const triad = (root, third) => [root, root + third, root + S.P5, root + S.P8];

addLesson({
  id: 'thirds', lane: 'ear', title: 'Major and minor thirds', mins: 25,
  short: 'Thirds of 3 and 4 frets, the note that makes a chord major or minor, thirds together, third or fourth',
  idea: 'A major third is 4 semitones and a minor third 3. The third above the root decides whether a chord is major or minor; the root and the fifth stay.',
  leads: 'The fourth is 5 frets and the fifth 7. What lies between them, and how do you tell all six intervals apart?',
  needs: ['octave-fifth', 'fourth'],
  goals: [
    ['hear whether two notes are a major or a minor third apart, one after the other and together', 'two-thirds', 'hear'],
    ['name the note that makes a chord major or minor, and find it in E, Em, A and Am', 'chords'],
    ['hear whether a chord is major or minor', 'hear'],
    ['tell a major third from a fourth by ear and on the strings', 'third-fourth']
  ],
  blocks: [
    H('Two thirds: four frets and three', 'two-thirds'),
    P('A [[major third]] is 4 semitones, a [[minor third]] 3: they are one fret apart. Both are called thirds because they span three letter names, as C, D, E does. The names say which of the two is larger.'),
    P('Two songs make good anchors. “When the Saints Go Marching In” opens with a major third going up, and “Greensleeves” opens with a minor third going up.'),
    SOUND([['Fret 0, then fret 4: a major third', (ctx, t) => EAR.play(ctx, t, 45, S.M3, 'up')], ['Fret 0, then fret 3: a minor third', (ctx, t) => EAR.play(ctx, t, 45, S.m3, 'up')]], 'Both from the open A string. Only the second note differs, by one fret.'),
    YOU({ hint: 'Does it fit the opening of “When the Saints” or of “Greensleeves”?', vary: earPick(['m3', 'M3'], 40, 52, 'up', 'Listen. Two notes, {dir}. Which interval is it?') }),

    H('What makes E minor minor', 'chords'),
    P('Play an E chord, then an E minor chord. Your hand changes by one finger: the one on fret 1 of the G string comes off. The other five strings stay as they were, so one note of six makes the difference.'),
    ASK({ q: 'An E major chord contains only three different notes: E, G# and B, with E as its root. Lifting one finger turns it into E minor. Which of the three notes changes?', opts: ['G#', 'E', 'B'], a: 0,
      no: ['', 'The E is the root: it names the chord in both. E minor still has E on the low string.', 'The B is the fifth, 7 semitones above E. A power chord has it too, and a power chord is neither major nor minor.'],
      why: 'G# drops one fret to G. Below, check it on the chord chart, and try A and A minor.' }),
    LAB('chord-flip', { task: 'Switch from E to Em, then from A to Am. In each pair, find the string whose note changes, and play the root with that note.' }),
    P('Which string did you expect to change? In both pairs the note that moves is the [[third (chord)|third]] of the chord. A [[major chord]] has a major third above its root and a perfect fifth; a [[minor chord]] has a minor third and the same perfect fifth. A power chord leaves the third out, which is why it is neither.'),
    KEYP('Major or minor is decided by one note: the third above the root, 4 semitones in a major chord, 3 in a minor one.'),
    EX({
      title: 'Is this chord major or minor?',
      given: 'A chart shows: low E string not played, open A, fret 2 on the D, G and B strings, open high E.',
      steps: [
        ['Name each note', 'Open A is A. The D string at fret 2 is E, the G string at fret 2 is A, the B string at fret 2 is C#, the open high E is E.'],
        ['Find the root', 'Three different notes: A, C# and E. The lowest, A, is the root.'],
        ['Find the fifth', 'A up to E is 7 semitones: the fifth. It does not decide anything.'],
        ['Measure the third', 'A up to C# is 4 semitones: a major third. The chord is A major.']
      ],
      end: 'Lower the C# on the B string by one fret, to C, and the third becomes 3 semitones: A minor.'
    }),
    YOU({ hint: 'Count 4 and 3 semitones up from the root.', vary: r => {
      const R = r.pick(['G', 'D', 'C', 'F', 'B']), maj = EAR.spell(R, S.M3), min = EAR.spell(R, S.m3), five = EAR.spell(R, S.P5), same = EAR.letter(EAR.LETTERS.indexOf(min[0]) + (min[1] === 'b' ? 11 : 0));
      return { q: `The ${R} major chord is made of ${R}, ${maj} and ${five}. Which note do you lower to play ${R} minor, and what does it become? Write the new note, with # or b if it has one.`, text: min, exact: true, also: min.length > 1 && same !== min ? [same] : [],
        no: [[maj, `${maj} is the major third. In ${R} minor the third is one semitone lower.`], [five.endsWith('#') ? five.slice(0, -1) : five + 'b', 'That lowers the fifth. The fifth stays in a minor chord.']].filter(([v]) => v && v !== min),
        why: `The third ${maj} drops one semitone to **${min}**, 3 semitones above ${R}.${min.length > 1 ? ` On the guitar it is the same fret as ${same}; it is written ${min} because a third counts three letters from ${R}.` : ''}` };
    } }),

    H('Hearing thirds, apart and together', 'hear'),
    P('Played [[together]], a major third is the sound of a major chord without its fifth, and a minor third the sound of a minor chord. So when two notes sound at once, ask yourself which chord they could belong to: E or E minor? A whole chord carries the same answer, louder: listen for whether it fits the E or the Em that you play.'),
    SOUND([['A major third together', (ctx, t) => EAR.play(ctx, t, 52, S.M3, 'together')], ['A minor third together', (ctx, t) => EAR.play(ctx, t, 52, S.m3, 'together')], ['E major', (ctx, t) => EAR.strum(ctx, t, chordNotes('E'))], ['E minor', (ctx, t) => EAR.strum(ctx, t, chordNotes('Em'))]], 'The two thirds start on the E of the D string, fret 2.'),
    YOU({ hint: 'Could the two notes belong to E, or to E minor?', vary: earPick(['m3', 'M3'], 45, 55, 'together', 'Listen. Two notes, {dir}. Which interval is it?') }),
    YOU({ hint: 'Does it fit the E or the E minor that you play?', vary: r => {
      const root = r.int(40, 50), maj = r.pick([true, false]), ns = triad(root, maj ? S.M3 : S.m3);
      return { q: 'Listen to the chord. Is it major or minor?', opts: ['Major', 'Minor'], a: maj ? 0 : 1, keep: true, sound: (ctx, t) => EAR.strum(ctx, t, ns, .05),
        no: maj ? ['', `It was major: its third is 4 semitones above the root. ${hearBtn(root, S.M3, S.m3, 'together', 'Hear its third, then a minor third')}`] : [`It was minor: its third is 3 semitones above the root. ${hearBtn(root, S.m3, S.M3, 'together', 'Hear its third, then a major third')}`, ''],
        why: `**${maj ? 'Major' : 'Minor'}**: ${EAR.letter(root)}, ${EAR.letter(root + (maj ? S.M3 : S.m3))}, ${EAR.letter(root + S.P5)}.` };
    } }),

    H('A major third or a fourth?', 'third-fourth'),
    P('A major third and a fourth are only one fret apart, and both sound calm, so they are easy to mix up. Your guitar holds one of each: the open G and B strings are a major third apart, while every other pair of neighbours is a fourth. You hear the difference each time you tune.'),
    SOUND([['Open G, then open B: a major third', (ctx, t) => EAR.play(ctx, t, 55, S.M3, 'up')], ['Open D, then open G: a fourth', (ctx, t) => EAR.play(ctx, t, 50, S.P4, 'up')]], 'Two pairs of neighbouring strings.'),
    YOU({ hint: '“When the Saints” or “Here Comes the Bride”?', vary: earPick(['M3', 'P4'], 40, 52, 'up', 'Listen. Two notes, {dir}. Which interval is it?') }),
    TRAP('“Minor” does not mean small and quiet', 'It is tempting to call any soft, short jump a minor third. Minor and major name the size, 3 or 4 semitones, not the mood of the playing. A loud minor third is still 3 frets, and a gentle fourth is still 5.')
  ],
  quiz: [
    { id: 'ear-thirds-up', sec: 'two-thirds', vary: earPick(['m3', 'M3'], 40, 55, 'up', 'Two notes, {dir}. Is the interval a minor third or a major third?') },
    { id: 'ear-thirds-down', sec: 'two-thirds', vary: earPick(['m3', 'M3'], 40, 55, 'down', 'Two notes, {dir}. Is the interval a minor third or a major third? Turn it round in your head if that helps.') },
    { id: 'ear-thirds-together', sec: 'hear', vary: earPick(['m3', 'M3'], 45, 57, 'together', 'Two notes, {dir}. Is the interval a minor third or a major third?') },
    { id: 'ear-chord', sec: 'hear', vary: r => {
      const root = r.int(41, 52), maj = r.pick([true, false]), ns = triad(root, maj ? S.M3 : S.m3);
      return { q: 'A chord of root, third, fifth and octave is strummed. Is it a major or a minor chord?', opts: ['Major', 'Minor'], a: maj ? 0 : 1, keep: true, sound: (ctx, t) => EAR.strum(ctx, t, ns, .05),
        no: maj ? ['', `It was major: a third of 4 semitones. ${hearBtn(root, S.M3, S.m3, 'together', 'Hear its third, then a minor third')}`] : [`It was minor: a third of 3 semitones. ${hearBtn(root, S.m3, S.M3, 'together', 'Hear its third, then a major third')}`, ''],
        why: `**${maj ? 'Major' : 'Minor'}**: the third is ${maj ? 4 : 3} semitones above the root.` };
    } },
    { id: 'ear-mix-3to5', sec: 'third-fourth', vary: earPick(['m3', 'M3', 'P4', 'P5'], 40, 52, ['up', 'down'], 'Two notes, {dir}. Which interval is it?') },
    { id: 'string-pairs-3', sec: 'third-fourth', q: 'Standard tuning, low to high: E, A, D, G, B, E. Sort the pairs of notes.', sort: ['Minor third', 'Major third', 'Fourth'],
      items: [
        ['The open G string and the open B string', 1, '4 semitones: the one pair of neighbours tuned a major third apart.'],
        ['The A string at fret 2 and the D string at fret 1', 1, 'Counted from the open A, they are 2 and 5 + 1 = 6 semitones up: 4 apart.'],
        ['The A string at fret 2 and the open D string', 0, 'Counted from the open A, 2 and 5: 3 semitones apart.'],
        ['The open low E string and the open A string', 2, 'Neighbouring strings other than G and B: 5 semitones.'],
        ['The high E string at fret 5 and at fret 8', 0, 'Three frets on one string.']
      ],
      why: 'Count both notes from the lower open string, then subtract: 3 is a minor third, 4 a major third, 5 a fourth.' },
    { id: 'minor-from-major', sec: 'chords', vary: r => {
      const R = r.pick(['E', 'A', 'D', 'G', 'C']), maj = EAR.spell(R, S.M3), min = EAR.spell(R, S.m3), five = EAR.spell(R, S.P5), same = EAR.letter(EAR.LETTERS.indexOf(min[0]) + (min[1] === 'b' ? 11 : 0));
      return { q: `A tab shows ${EAR.a(R)} major chord. Its notes are ${R}, ${maj} and ${five}. You want ${R} minor instead. Which note do you play in place of ${maj}? Write the letter, with # or b if it has one.`, text: min, exact: true, also: min.length > 1 && same !== min ? [same] : [],
        no: [[five, `${five} is the fifth: it stays in the minor chord.`]].filter(([v]) => v !== min),
        why: `One semitone below ${maj}: **${min}**, a minor third above ${R}.${min.length > 1 ? ` The same fret as ${same}; written ${min} because a third counts three letters from ${R}.` : ''}` };
    } },
    { id: 'power-to-minor', sec: 'chords', q: 'A friend plays E5, a power chord of E and B, and asks why it sounds neither happy nor sad, and how to turn it into E minor with one more note. Explain in two or three sentences.', write: '',
      solution: 'A power chord has only a root and a fifth. Whether a chord is major or minor is decided by its third, so without a third it is neither. Add a G, a minor third above E, and the chord becomes E minor; a G# would make it E major.',
      points: ['a power chord has no third', 'the third decides major or minor', 'add G for E minor (3 semitones above E)', 'G# would make it major instead'],
      why: 'Root and fifth are the same in E, E minor and E5; only the third differs.' }
  ],
  cards: [
    { id: 'third-sizes', sec: 'two-thirds', q: 'How many frets are a minor third and a major third, and which songs open with them going up?', a: 'Minor third: 3 frets (“Greensleeves”). Major third: 4 frets (“When the Saints Go Marching In”).' },
    { id: 'chord-quality', sec: 'chords', q: 'Which note decides whether a chord is major or minor, and how?', a: 'The third above the root: 4 semitones makes it major, 3 makes it minor. Root and fifth stay.' },
    { id: 'gb-third', sec: 'third-fourth', q: 'Where on an open guitar can you hear a major third right next to a fourth?', a: 'Open G then open B is a major third; any other pair of neighbouring open strings is a fourth.' }
  ],
  challenges: [
    { lab: 'chord-flip', sec: 'chords', q: 'Before you look at the chart: in the open A major chord, which string carries the third, and where does that finger go in A minor?', a: 'The B string: C# at fret 2 becomes C at fret 1, 3 semitones above A instead of 4.' }
  ],
  sums: [],
  rules: [
    { s: 'A [[major chord]] has a major third above its root and a perfect fifth; a [[minor chord]] has a minor third and the same perfect fifth.', sec: 'chords',
      all: () => Object.keys(SHAPES), when: () => true,
      then: ch => { const d = [...new Set(chordNotes(ch).map(m => ((m - ROOTS[ch]) % 12 + 12) % 12))].sort((a, b) => a - b).join(); return d === (ch.endsWith('m') ? '0,3,7' : '0,4,7'); }, show: ch => ch },
    { s: 'The other five strings stay as they were, so one note of six makes the difference.', sec: 'chords',
      all: () => [['E', 'Em'], ['A', 'Am']], when: () => true, then: ([a, b]) => SHAPES[a].filter((f, i) => f !== SHAPES[b][i]).length === 1, show: ([a, b]) => `${a} and ${b}` },
    { s: 'The open G and B strings are a major third apart, while every other pair of neighbours is a fourth.', sec: 'third-fourth',
      all: () => [0, 1, 2, 3, 4], when: () => true, then: s => EAR.noteAt(s + 1, 0) - EAR.noteAt(s, 0) === (s === 3 ? S.M3 : S.P4), show: s => `${EAR.STRINGS[s][0]} and ${EAR.STRINGS[s + 1][0]}` }
  ],
  checked: '2026-12-26',
  claims: [
    ['A minor third is three semitones.', 'two-thirds', 'The Open University, An introduction to music theory, 6.4 Intervals', 'https://www.open.edu/openlearn/history-the-arts/music/an-introduction-music-theory/content-section-6.4', '“the minor third, which consists of three semitones, e.g. A–C in the A minor scale”'],
    ['A major third is four semitones, a minor third three.', 'two-thirds', 'Wikipedia, “Major third”', 'https://en.wikipedia.org/wiki/Major_third', '“The major third spans four semitones, whereas the minor third only spans three.”'],
    ['“When the Saints Go Marching In” opens with a major third going up.', 'two-thirds', 'Leprohon, “Interval Cheat Sheet”, Soundfly Flypaper (2015); Wikipedia, “Interval recognition”', 'https://flypaper.soundfly.com/write/interval-cheat-sheet-songs-to-help-you-remember-common-intervals/', 'major third, ascending: “When the Saints Go Marching In” (list as read through a fetch tool)'],
    ['“Greensleeves” opens with a minor third going up.', 'two-thirds', 'Leprohon, “Interval Cheat Sheet”, Soundfly Flypaper (2015); Wikipedia, “Interval recognition”', 'https://flypaper.soundfly.com/write/interval-cheat-sheet-songs-to-help-you-remember-common-intervals/', 'minor third, ascending: “Greensleeves” (list as read through a fetch tool)'],
    ['The open E chord: index finger on fret 1 of the G string, middle on fret 2 of the A string, ring on fret 2 of the D string; its notes are E, G# and B.', 'chords', 'Yousician, “How to play the E chord on guitar”', 'https://yousician.com/blog/e-chord-guitar', '“Position your index finger on the first fret of the third string.”; “The E major chord is made up of E, G#, and B.”'],
    ['The open E minor chord: fret 2 of the A string and fret 2 of the D string, all six strings strummed.', 'chords', 'Fender, “Learn how to play the E minor chord”', 'https://fender.com/articles/chords/learn-how-to-play-e-minor-chord', '“Middle finger: 2nd fret of the A (5th) string”; “Ring finger: 2nd fret of the D (4th) string”; “what makes a chord minor is the flat 3rd interval”'],
    ['The open A chord: fret 2 of the D, G and B strings, low E not played.', 'chords', 'Fender, “Learn to play the A chord on guitar”', 'https://fender.com/articles/chords/learn-to-play-the-a-chord-on-guitar', '“Index finger on the 2nd fret of the D (4th) string”; “Middle finger on the 2nd fret of the G (3rd) string”; “Ring finger on the 2nd fret of the B (2nd) string”'],
    ['The open A minor chord: index finger on fret 1 of the B string, fret 2 of the D and G strings, low E not played.', 'chords', 'D’Addario, “The A minor and E major chords”', 'https://www.daddario.com/en-eu/blogs/guitar/the-a-minor-and-e-major-chords', '“place your index finger on the 1st fret of the B string.”'],
    ['A major triad has a major third and a perfect fifth above the root; a minor triad a minor third and a perfect fifth.', 'chords', 'Hamm, “Triads”, Open Music Theory', 'https://viva.pressbooks.pub/openmusictheory/chapter/triads/', '“A triad whose third is major and fifth is perfect.”; “A triad whose third is minor and fifth is perfect.”'],
    ['A power chord has no third, which normally gives a chord its major or minor quality.', 'chords', 'Yousician, “Guitar power chords”', 'https://yousician.com/blog/power-chords', '“the power chord is missing the third interval that normally gives a chord its major or minor quality.”'],
    ['The G and B strings are a major third apart; the other neighbouring strings a fourth.', 'third-fourth', 'Fender, “Standard tuning: how EADGBE came to be”', 'https://www.fender.com/articles/tech-talk/standard-tuning-how-eadgbe-came-to-be', '“followed by a major third (G to B)”']
  ],
  more: [['Open Music Theory: Triads', 'https://viva.pressbooks.pub/openmusictheory/chapter/triads/', 'Major, minor and other three-note chords, with notation.']]
});
}
