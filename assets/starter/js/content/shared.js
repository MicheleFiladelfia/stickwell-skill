/* What belongs to more than one lesson. Leave a list empty and its page disappears. */
'use strict';

/* The few ideas that return in many lessons, for the home page. Write them last.
   { name, s: 'one or two sentences', at: [[lesson, section, 'what it looks like there']] } */
const IDEAS = [];

/* Glossary: include EVERY technical term, keyword, acronym, law, or named method used in the course
   (not only the few most important ones), with aliases for plurals, abbreviations, and synonyms.
   In a text, [[prevalence]] or [[prevalence|the shown words]] opens the definition at first use. */
GLOSSARY.push(
  { term: 'Prevalence', lesson: 'base-rates', def: 'The share of people with the condition in the population you test, before any result. Also called base rate or prior.', aliases: ['base rate'] },
  { term: 'Sensitivity', lesson: 'base-rates', def: 'P(positive | condition). In machine learning: recall.', aliases: ['recall'] },
  { term: 'False positive rate', lesson: 'base-rates', def: 'P(positive | no condition), which is 1 − specificity.', aliases: [] },
  { term: 'Bayes’ theorem', lesson: 'base-rates', def: 'The rule that turns P(positive | condition) into P(condition | positive), with the help of the prevalence.', aliases: ['Bayes\' theorem'] },
  { term: 'Prior', lesson: 'base-rates', def: 'The probability before a new result is taken into account.', aliases: [] },
  { term: 'Conditionally independent', lesson: 'base-rates', def: 'Among people with the condition, one result says nothing about the other, and the same holds among people without it.', aliases: ['conditional independence'] },
  { term: 'Positive predictive value', lesson: 'base-rates', def: 'P(condition | positive). In machine learning: precision.', aliases: ['ppv', 'precision'] }
);

/* Cases: a situation, then decisions that build on each other. They should need ideas from several lessons.
   { id, title, short, story: [blocks], steps: [questions, as in a quiz, each with at: [lesson, section], what it needs], wrap, ideas: [[lesson, section]] }
   When the lessons in ideas are done, the case is the next step on the home page. */
CASES.push();

/* Practice exams, only for somebody who has an exam: the same kind of tasks, points and time, with new tasks. All of it at once, no answers until it is handed in.
   { id, title, mins, note, tasks: [{ q, pts, story: [blocks], code, points: [['what earns them', 3], …], solution: 'text' or [blocks], at: [[lesson, section]] }] } */
EXAMS.push();

/* One idea in several forms, side by side (languages, notations, schools of thought).
   { id, name, idea, forms: [{ name, code: 'source text' or [blocks], note, lesson, sec }] } */
ROSETTA.push();
