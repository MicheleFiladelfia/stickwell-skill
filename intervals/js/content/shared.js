/* What belongs to more than one lesson. Leave a list empty and its page disappears. */
'use strict';

const IDEAS = [];

GLOSSARY.push(
  { term: 'Interval', lesson: 'octave-fifth', def: 'The distance between two notes. Here it is counted in semitones: frets between the two notes on one string.', aliases: ['intervals'] },
  { term: 'Semitone', lesson: 'octave-fifth', def: 'The smallest step of the usual Western scale: one fret on a guitar. Also called a half step.', aliases: ['semitones', 'half step', 'half steps'] },
  { term: 'Octave', lesson: 'octave-fifth', def: '12 semitones. The upper note vibrates twice as fast as the lower one and has the same name.', aliases: ['octaves'] },
  { term: 'Perfect fifth', lesson: 'octave-fifth', def: '7 semitones; the upper note vibrates very nearly 3 times for every 2 of the lower one. Often just “fifth”.', aliases: ['fifth', 'fifths', 'perfect fifths'] },
  { term: 'Power chord', lesson: 'octave-fifth', def: 'A root and the perfect fifth above it, often with the root doubled an octave up. Neither major nor minor, because it has no third.', aliases: ['power chords'] },
  { term: 'Perfect fourth', lesson: 'fourth', def: '5 semitones; the upper note vibrates very nearly 4 times for every 3 of the lower one. The gap between most neighbouring guitar strings. Often just “fourth”.', aliases: ['fourth', 'fourths', 'perfect fourths'] },
  { term: 'Inversion', lesson: 'fourth', def: 'An interval turned round, with its lower note moved up an octave (or its upper note down). The two together make an octave: a fourth and a fifth are inversions of each other.', aliases: ['inversions', 'inverted'] },
  { term: 'Going up', lesson: 'fourth', def: 'Two notes one after the other, the lower one first. Also called an ascending melodic interval.', aliases: ['ascending', 'melodic interval'] },
  { term: 'Going down', lesson: 'fourth', def: 'Two notes one after the other, the higher one first. Also called a descending melodic interval.', aliases: ['descending'] },
  { term: 'Major third', lesson: 'thirds', def: '4 semitones. The third of a major chord.', aliases: ['major thirds'] },
  { term: 'Minor third', lesson: 'thirds', def: '3 semitones. The third of a minor chord.', aliases: ['minor thirds'] },
  { term: 'Third (chord)', lesson: 'thirds', def: 'The note a third above the root of a chord. It decides whether the chord is major (4 semitones) or minor (3).', aliases: ['third', 'thirds'] },
  { term: 'Major chord', lesson: 'thirds', def: 'A root, a major third and a perfect fifth above it, such as E, G#, B.', aliases: ['major chords', 'major triad'] },
  { term: 'Minor chord', lesson: 'thirds', def: 'A root, a minor third and a perfect fifth above it, such as E, G, B.', aliases: ['minor chords', 'minor triad'] },
  { term: 'Tritone', lesson: 'tritone-mix', def: '6 semitones, three whole tones: exactly half an octave, between the fourth and the fifth. Restless; counted as a dissonance.', aliases: ['tritones', 'augmented fourth', 'diminished fifth'] },
  { term: 'Together', lesson: 'thirds', def: 'Two notes sounding at the same time. Also called a harmonic interval.', aliases: ['harmonic interval'] },
  { term: 'Dissonance', lesson: 'tritone-mix', def: 'An interval or chord that Western music theory counts as unstable or tense, as opposed to a consonance. The tritone is one; the octave and the fifth are the most stable consonances.', aliases: ['dissonant', 'dissonances'] },
  { term: 'Mixed practice', lesson: 'tritone-mix', def: 'Practice in which different kinds of item take turns, so that each answer is a choice between them. Also called interleaved practice; the opposite is blocked practice, one kind at a time.', aliases: ['interleaving', 'interleaved practice', 'mixing'] },
  { term: 'Perfect interval', lesson: 'octave-fifth', def: 'The unison, the fourth, the fifth and the octave: the intervals that music theory calls perfect, and treats as the most stable.', aliases: ['perfect intervals'] }
);

/* A riff made up for this case (no real song), on the A string: A, D, F, A, D. */
{
const RIFF = [45, 50, 53, 57, 50], S = EAR.SEMIS, N = EAR.NAME;
const pair = i => (ctx, t) => EAR.pluck(ctx, t, RIFF[i]) && EAR.pluck(ctx, t + .8, RIFF[i + 1]);
const opts6 = EAR.ORDER.map(k => EAR.a(N[k]));
CASES.push({
  id: 'riff', title: 'Working out a riff by ear', short: 'Five notes from a recording, one pair at a time, onto one string',
  story: [P('A friend sends you a short riff, five single notes, and asks how to play it. You know the first note is the open A string. You will name each step between two notes, then find all five on the A string.')],
  steps: [
    { q: 'The first two notes of the riff. Which interval is it?', sound: pair(0), opts: opts6, a: EAR.ORDER.indexOf('P4'), keep: true, at: ['fourth', 'compare'],
      no: EAR.ORDER.map(k => k === 'P4' ? '' : `It was a fourth going up, the opening of “Here Comes the Bride”. ${hearBtn(45, S.P4, S[k], 'up', `Hear it, then ${EAR.a(N[k])}`)}`), why: 'A up to D: 5 semitones, **a perfect fourth**. On the A string: fret 0, then fret 5.' },
    { q: 'Notes two and three of the riff. Which interval is it?', sound: pair(1), opts: opts6, a: EAR.ORDER.indexOf('m3'), keep: true, at: ['thirds', 'two-thirds'],
      no: EAR.ORDER.map(k => k === 'm3' ? '' : `It was a minor third going up: close, and the colour of a minor chord. ${hearBtn(50, S.m3, S[k], 'up', `Hear it, then ${EAR.a(N[k])}`)}`), why: 'D up to F: 3 semitones, **a minor third**. On the A string: fret 5, then fret 8.' },
    { q: 'Notes three and four of the riff. Which interval is it?', sound: pair(2), opts: opts6, a: EAR.ORDER.indexOf('M3'), keep: true, at: ['thirds', 'two-thirds'],
      no: EAR.ORDER.map(k => k === 'M3' ? '' : `It was a major third going up: close, the colour of a major chord. ${hearBtn(53, S.M3, S[k], 'up', `Hear it, then ${EAR.a(N[k])}`)}`), why: 'F up to A: 4 semitones, **a major third**. On the A string: fret 8, then fret 12.' },
    { q: 'Notes four and five of the riff. Which interval is it, and in which direction?', sound: pair(3), opts: ['a perfect fifth going down', 'a perfect fourth going up', 'a perfect fourth going down', 'a perfect fifth going up'], a: 0, keep: true, at: ['fourth', 'down'],
      no: ['', 'The last note is lower: it goes down.', 'The distance is 7 frets, not 5. Hum the last note, then the one before, and compare with “Twinkle, Twinkle”.', 'The last note is lower: it goes down.'], why: 'A down to D: 7 semitones, **a perfect fifth going down**. On the A string: fret 12, then fret 5.' },
    { q: 'Starting from the open A string, the riff went up 5, up 3, up 4 and down 7 semitones. On which frets of the A string are its five notes? Give the fret of the third note.', num: 8, calc: () => RIFF[2] - RIFF[0], at: ['octave-fifth', 'frets'],
      no: [[3, 'Add the steps: 0 + 5 + 3, not only the last one.'], [9, 'Count the steps between frets: 5 + 3 = 8.']], why: 'Frets 0, 5, **8**, 12, 5.' },
    { q: 'Three of the riff’s notes, D, F and A, are strummed together. Is that a major or a minor chord?', sound: (ctx, t) => EAR.strum(ctx, t, [50, 53, 57], .05), opts: ['Minor', 'Major'], a: 0, keep: true, at: ['thirds', 'chords'],
      no: ['', 'D up to F is 3 semitones: a minor third. The third decides.'], why: 'D up to F is a minor third, D up to A a fifth: **D minor**.' }
  ],
  wrap: 'Name each step, then add the semitones on one string. The guitar checks what the ear suggested.',
  ideas: [['octave-fifth', 'frets'], ['fourth', 'compare'], ['fourth', 'down'], ['thirds', 'two-thirds'], ['thirds', 'chords']]
});
}
EXAMS.push();
ROSETTA.push();
