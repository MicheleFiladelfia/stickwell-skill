/* Lesson 4. Semitones from EAR.SEMIS; ear questions pick interval, root and direction at random. */
{
const S = EAR.SEMIS, N = EAR.NAME, ALL = EAR.ORDER;
const TIP = { m3: 'A minor third is 3 frets: close, the third of a minor chord.', M3: 'A major third is 4 frets: close, the third of a major chord.', P4: 'A fourth is 5 frets: middle-sized and settled, like “Here Comes the Bride”.', TT: 'A tritone is 6 frets: middle-sized and restless, exactly half an octave.', P5: 'A fifth is 7 frets: middle-sized and settled, like “Twinkle, Twinkle”.', P8: 'An octave is 12 frets: the same note name again.' };
const earPick = (keys, lowFrom, lowTo, how, q) => r => {
  const low = r.int(lowFrom, lowTo), k = r.pick(keys), dir = Array.isArray(how) ? r.pick(how) : how, a = keys.indexOf(k);
  const word = { up: 'going up', down: 'going down', together: 'together' }[dir];
  return { q: q.replace('{dir}', word), opts: keys.map(x => EAR.a(N[x])), a, keep: true, sound: (ctx, t) => EAR.play(ctx, t, low, S[k], dir),
    heard: keys.map(x => (ctx, t) => EAR.play(ctx, t, low, S[x], dir)),
    no: keys.map(x => x === k ? '' : `It was ${EAR.a(N[k])}, ${word}. ${TIP[k]} ${hearBtn(low, S[k], S[x], dir, `Hear it, then ${EAR.a(N[x])}`)}`),
    why: `${S[k]} semitones, ${word}: **${EAR.a(N[k])}**.` };
};

addLesson({
  id: 'tritone-mix', lane: 'ear', title: 'The tritone, and all six mixed', mins: 30,
  short: 'The tritone between the fourth and the fifth, a method for any pair of notes, mixed daily practice, your guitar',
  idea: 'The tritone is 6 semitones, half an octave, and sounds restless between the settled fourth and fifth. To name any pair, decide the direction, then the size, then the colour, and check on a string.',
  needs: ['octave-fifth', 'fourth', 'thirds'],
  goals: [
    ['hear the tritone among the fourth and the fifth, and find it on a string', 'tritone'],
    ['name any of the six intervals going up, going down or together, with a fixed order of questions', 'six'],
    ['plan a few minutes of mixed practice a day, on the site and on the guitar', 'daily']
  ],
  blocks: [
    H('The tritone: halfway', 'tritone'),
    P('A [[tritone]] is 6 semitones: fret 0 to fret 6. It splits the octave exactly in half, and it sits one fret above the fourth and one below the fifth. Its name means “three tones”, because 6 semitones are three steps of 2.'),
    P('Music theory calls it restless and counts it as a [[dissonance]]. That is a description, not a ban: the G7 chord, which you may play from tabs, holds a B and an F, 6 semitones apart. For anchors, “Maria” from *West Side Story* and the theme of *The Simpsons* both open with a tritone going up.'),
    SOUND([['Fourth: open A to fret 5', (ctx, t) => EAR.play(ctx, t, 45, S.P4, 'up')], ['Tritone: open A to fret 6', (ctx, t) => EAR.play(ctx, t, 45, S.TT, 'up')], ['Fifth: open A to fret 7', (ctx, t) => EAR.play(ctx, t, 45, S.P5, 'up')]], 'Three neighbours, one fret apart. The middle one does not settle.'),
    YOU({ hint: 'Settled, like a song you know, or restless?', vary: earPick(['P4', 'TT', 'P5'], 40, 52, 'up', 'Listen. Two notes, {dir}. Which interval is it?') }),
    TRAP('The “devil in music”', 'The tritone is often called the devil’s interval, with a story that the medieval church banned it. Nobody has found that name in medieval writing, and the stories of punishment are probably invented. It sits inside ordinary chords such as G7.'),

    H('All six: direction, size, colour', 'six'),
    P('When two notes arrive and you have no idea, do not guess a name straight away. Answer three questions in order, each easier than the name itself.'),
    TREE(['Two notes', 'first: going up, going down, or together?', [
      ['Close', '3 or 4 frets', [['Fits a minor chord', 'minor third', []], ['Fits a major chord', 'major third', []]]],
      ['Middle', '5, 6 or 7 frets', [['Restless', 'tritone', []], ['Settled, narrower', 'fourth: “Here comes”', []], ['Settled, wider', 'fifth: “Twinkle”', []]]],
      ['Wide', '12 frets', [['The same note again', 'octave', []]]]]], 'Size first, then the colour inside the group. With the right group, a wrong name is never more than two frets off.'),
    EX({
      title: 'Two notes together',
      given: 'You hear two notes at once, a fair distance apart, and the sound is not calm.',
      steps: [
        ['Direction', 'Together: there is no up or down. Pick out the lower note and hum it.'],
        ['Size', 'Not close like a chord’s third, not the same note doubled: the middle group, 5 to 7 frets.'],
        ['Colour', 'Neither settled like a power chord nor like “Here comes”: restless. A tritone.'],
        ['Check on the guitar', 'Find the low note on a string, then play 6 frets higher. If it matches, done; if not, try 5 and 7.']
      ],
      end: 'A wrong name in the right group is at most two frets off, and the guitar settles it in seconds.'
    }),
    ASK({ q: 'Before you open the Ear gym: judging only by their distance in frets, which pair of intervals is most likely to be confused?', opts: ['Neighbours one fret apart (e.g., fourth and tritone, or major and minor third)', 'Octave and minor third', 'Octave and fifth', 'Minor third and fifth'], a: 0,
      no: ['', 'Those are 9 frets apart: very easy to tell apart by size.', 'Those are 5 frets apart, and the octave lands on the same note name.', 'Those are 4 frets apart, in different size groups.'],
      why: 'Pairs **one fret apart** are the likeliest confusions. Test your own ear on twelve pairs below.' }),
    LAB('ear-gym', { task: 'Keep all six intervals and Mixed. Answer twelve pairs, then check the tally to see which two you confused most.' }),
    P('Which pair caught you most? Judged by size alone, the likeliest confusions are neighbours one fret apart: the two thirds, the major third and the fourth, or the fourth, tritone and fifth. That is the point of asking “how big?” first: it narrows six names to two or three.'),
    YOU({ hint: 'Direction, size, colour.', vary: earPick(ALL, 40, 52, ['up', 'down', 'together'], 'Listen. Two notes, {dir}. Which of the six intervals is it?') }),

    H('A few minutes a day', 'daily'),
    P('In a study of adults learning melodic intervals, [[mixed practice|mixing]] the intervals beat practising one at a time when no reference songs or singing were used. With songs and singing the two did about equally well. Most of the learners believed the opposite. Another study found that a mixed order also helped people tell tritones from octaves.'),
    P('So the site mixes. Each day the review brings back questions from every lesson, each with new notes and new directions. Do the review first, then a few minutes in the Ear gym, and finish on the guitar.'),
    ASK({ q: 'You have ten minutes a day for two weeks to learn several intervals by ear. Which plan fits what research on learning intervals has found?', opts: ['Each day, mixed pairs from all the intervals you know', 'One interval a day, until you never miss it', 'One interval a week, starting with the easiest'], a: 0,
      no: ['', 'Practising one interval at a time feels better, but in the study it taught less than mixing when no songs were used.', 'Still one interval at a time: you never have to choose between two of them, which is what mixing trains.'],
      why: 'Mixed, every day: the same as the daily review here.' }),
    TRY({ title: 'On your guitar', intro: 'Ten minutes, with the guitar in your hands.', steps: [
      ['Predict', 'Play the open A string and hum a fourth above it, the opening of “Here Comes the Bride”. Before you touch a fret, say which fret should give the note you hum.', 'Fret 5. If you said 7, you were thinking of the fifth.'],
      ['Do', 'Play that fret and compare with what you hummed. Then do the same for a major third (“When the Saints”), and for a fifth (“Twinkle, Twinkle”).', 'Fret 4 for the major third, fret 7 for the fifth.'],
      ['Investigate', 'Pick any fret on the low E string and play a random second note on the same string without looking. Name the interval by ear, then count the frets.', 'If your name and the count disagree by one fret, you had the right group: check the colour.'],
      ['Modify', 'Do it going down, then with both notes together on two strings.', 'Together is easiest with the power-chord shape for fifths, the same fret on the next string for fourths.'],
      ['Make', 'Work out the first two notes of a song you know by ear and find them on one string.', '“Amazing Grace” starts with a fourth going up: 5 frets.']
    ] })
  ],
  quiz: [
    { id: 'ear-middle', sec: 'tritone', vary: earPick(['P4', 'TT', 'P5'], 40, 55, ['up', 'down'], 'Two notes, {dir}. Fourth, tritone or fifth?') },
    { id: 'ear-six-up', sec: 'six', vary: earPick(ALL, 40, 55, 'up', 'Two notes, {dir}. Which of the six intervals of this course is it: minor third, major third, perfect fourth, tritone, perfect fifth or octave?') },
    { id: 'ear-six-down', sec: 'six', vary: earPick(ALL, 40, 55, 'down', 'Two notes, {dir}. Which of the six intervals of this course is it: minor third, major third, perfect fourth, tritone, perfect fifth or octave?') },
    { id: 'ear-six-together', sec: 'six', vary: earPick(ALL, 40, 55, 'together', 'Two notes, {dir}. Which of the six intervals of this course is it: minor third, major third, perfect fourth, tritone, perfect fifth or octave?') },
    { id: 'tt-fret', sec: 'tritone', vary: r => {
      const s = r.pick([0, 1, 2, 3, 4, 5]), f = r.int(0, 6), m = EAR.noteAt(s, f);
      return { q: `You play ${EAR.a(EAR.letter(m))} at fret ${f} of the ${EAR.STRINGS[s][0]} string. At which fret of the same string is the tritone above it?`, num: f + S.TT,
        no: [[f + S.P4, 'That is a fourth, one fret short.'], [f + S.P5, 'That is a fifth, one fret too far.'], [f + 3, 'Three frets is a minor third. A tritone is three whole tones: three steps of two frets.']],
        why: `Half an octave: ${f} + 6 = fret **${f + 6}**.` };
    } },
    { id: 'g7-gap', sec: 'tritone', q: 'In a G7 chord from a tab, a B sounds at fret 2 of the A string and an F at fret 3 of the D string. The D string is 5 semitones above the A string. How many semitones apart are the B and the F?', num: 6, calc: () => (EAR.noteAt(2, 3) - EAR.noteAt(1, 2)),
      no: [[1, 'Fret 3 minus fret 2 ignores that the D string starts 5 semitones higher.'], [7, 'Count again from the open A: B is 2, F is 5 + 3 = 8. 8 − 2 = 6.'], [5, 'That would be a fourth. From the open A: B is 2, F is 8.']],
      why: 'From the open A: B is 2 semitones up, F is 5 + 3 = 8. 8 − 2 = **6**: a tritone, inside an ordinary chord.' },
    { id: 'size-first', sec: 'six', q: 'You hear two notes going down and cannot place them. Put the steps in a useful order.', order: ['Decide that they go down', 'Decide the size: close (3–4 frets), middle (5–7) or wide (12)', 'Decide the colour inside that group', 'Check by counting frets on one string'], extra: ['Guess one of the six names straight away'],
      no: { 'Guess one of the six names straight away': 'A blind guess among six is right one time in six; deciding the size first narrows it to two or three.' },
      why: 'Direction, size, colour, then the guitar.' },
    { id: 'plan-why', sec: 'daily', q: 'A friend practises intervals by drilling only fourths all week, then only fifths, and feels good about it. In a test with both mixed, the friend keeps confusing them. Explain what went wrong and what to change. Two or three sentences.', write: '',
      solution: 'Drilling one interval at a time never makes you choose between fourths and fifths, so the difference between them is not practised. Mixing them in every session forces the choice. In a study of melodic intervals, mixed practice beat blocked practice when no songs were used, even though learners felt the blocked practice worked better.',
      points: ['blocked practice never asks you to tell the two apart', 'mix the intervals in each session', 'feeling of progress is not the same as learning', 'short daily sessions rather than one long one'],
      why: 'Mixing makes every answer a choice between neighbours.' }
  ],
  cards: [
    { id: 'tritone-what', sec: 'tritone', q: 'How many frets is a tritone, and where does it sit among the intervals?', a: '6 frets, exactly half an octave: one fret above the fourth, one below the fifth.' },
    { id: 'three-steps', sec: 'six', q: 'In the three-step method for naming an unknown musical interval by ear, what do you decide first, second, and third?', a: 'Direction (up, down, together), size (close, middle, wide), colour inside the group (chord colour, settled or restless). Then check on a string.' },
    { id: 'mix-when', sec: 'daily', q: 'In Wong, Chen & Lim (2021) on melodic interval practice, when did mixed practice not beat practising one interval at a time?', a: 'When the learners used reference songs and singing: then both did about equally well.' }
  ],
  challenges: [
    { lab: 'ear-gym', sec: 'six', q: 'Before you play: which pairs of the six intervals are most likely to be confused, judging only by their size in frets?', a: 'Those one fret apart: minor and major third (3, 4), major third and fourth (4, 5), fourth and tritone (5, 6), tritone and fifth (6, 7). Your tally shows which catch you.' }
  ],
  sums: [
    ['semitones in a tritone, as three whole tones', 6, () => 3 * 2],
    ['B to F in G7, in semitones', 6, () => ((EAR.LETTERS.indexOf('F') - EAR.LETTERS.indexOf('B')) % 12 + 12) % 12]
  ],
  rules: [
    { s: 'It splits the octave exactly in half, and it sits one fret above the fourth and one below the fifth.', sec: 'tritone',
      all: () => [S.TT], when: () => true, then: t => 2 * t === S.P8 && t - S.P4 === 1 && S.P5 - t === 1, show: () => 'the tritone' },
    { s: 'With the right group, a wrong name is never more than two frets off.', sec: 'six',
      all: () => { const g = [['m3', 'M3'], ['P4', 'TT', 'P5']], c = []; for (const grp of g) for (const a of grp) for (const b of grp) if (a !== b) c.push([a, b]); return c; },
      when: () => true, then: ([a, b]) => Math.abs(S[a] - S[b]) <= 2, show: ([a, b]) => `${N[a]} guessed as ${N[b]}` }
  ],
  checked: '2026-12-26',
  claims: [
    ['A tritone spans three whole tones, six semitones, and divides the octave exactly in half.', 'tritone', 'Wikipedia, “Tritone”', 'https://en.wikipedia.org/wiki/Tritone', '“a tritone is a musical interval spanning three whole tones”; “the tritone divides the octave (which is 12 semitones or 1200 cents) exactly in half”'],
    ['The tritone is a restless interval, classed as a dissonance in Western music.', 'tritone', 'Wikipedia, “Tritone”', 'https://en.wikipedia.org/wiki/Tritone', '“The tritone is a restless interval, classed as a dissonance in Western music.”'],
    ['The name “diabolus in musica” has no known medieval citation; stories of church punishment are likely fanciful.', 'tritone', 'Wikipedia, “Tritone”', 'https://en.wikipedia.org/wiki/Tritone', 'no known citations of this term from the Middle Ages; stories of punishment “likely fanciful” (as read through a fetch tool)'],
    ['G7 is G–B–D–F, and B to F is a tritone.', 'tritone', 'Wikipedia, “Dominant seventh chord”', 'https://en.wikipedia.org/wiki/Dominant_seventh_chord', '“the interval between B and F is a tritone.”'],
    ['“Maria” from West Side Story opens with a tritone going up.', 'tritone', 'Leprohon, “Interval Cheat Sheet”, Soundfly Flypaper (2015); Wikipedia, “Interval recognition”', 'https://flypaper.soundfly.com/write/interval-cheat-sheet-songs-to-help-you-remember-common-intervals/', 'tritone, ascending: “Maria” (list as read through a fetch tool)'],
    ['The theme of The Simpsons opens with a tritone going up.', 'tritone', 'Musical U, “Interval reference songs that you’ve actually heard of”; Wikipedia, “Interval recognition”', 'https://www.musical-u.com/learn/interval-reference-songs-that-youve-actually-heard-of/', 'Tritone, ascending: The Simpsons theme (list as read through a fetch tool)'],
    ['In a study of melodic interval learning, interleaved practice beat blocked practice without reference songs and singing; with them the two were similar; most learners believed blocking worked better.', 'daily', 'Wong, Chen & Lim (2021), Learning melodic musical intervals: To block or to interleave? Psychology of Music 49(4), 1027–1046, doi:10.1177/0305735620922595', 'https://ink.library.smu.edu.sg/soss_research/4316', '“Musical interval identification is a valuable skill for holistic and sophisticated musicianship.” The rest of the abstract was read only through a fetch tool, which summarised it: with reference songs and singing the two methods were similar; without them interleaving gave better identification; most participants believed blocking worked better'],
    ['A mixed (interleaved) order of practice improved telling tritones from octaves.', 'daily', 'Pavlik, Hua, Williams & Bidelman (2013), Modeling and optimizing forgetting and spacing effects during musical interval training, EDM 2013', 'https://digitalcommons.memphis.edu/facpubs/8219', '“At posttest, participants increased their ability to discern tritones from octaves, and performance was better” “for those who received an interleaving order of the practice trials.”'],
    ['“Amazing Grace” opens with a fourth going up.', 'daily', 'Musical U, “Interval reference songs that you’ve actually heard of”; JustinGuitar, “The Perfect 4th Interval”', 'https://www.musical-u.com/learn/interval-reference-songs-that-youve-actually-heard-of/', 'Perfect 4th, ascending: “Amazing Grace” (list as read through a fetch tool)']
  ],
  more: [['Wong, Chen & Lim (2021)', 'https://doi.org/10.1177/0305735620922595', 'The study on mixed versus one-at-a-time practice of intervals.']]
});
}
