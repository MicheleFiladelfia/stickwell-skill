/* Everything about this site that is not a lesson. index.html loads this file first. */
'use strict';

const SITE = {
  name: 'Site name',                       // the subject, plainly: 'Tides', 'Contract law'. Also in index.html: <title> and .brand
  key: 'site-name',                        // where progress is saved in the browser: never change it after people have started
  title: 'What you learn here, in one line',
  lead: 'What is inside and what you do with it, in one or two sentences.',
  map: 'In which order to go, and where you can begin if you already know something.',
  apply: ['Apply', 'What the learner does outside the site: run a program, measure something, write a page, explain it to a friend.'],
  forms: 'One idea, several forms',        // title of the side-by-side page, for example “Concept to code”

  real: false,                             // real applications (REAL) in every lesson: true only if the user asked for them
  agreed: 0,                               // minutes the user agreed to for the whole site: the checker says when the lessons take longer. 0: none
  ai: true,                                // the AI that explains, asks and judges answers, once the learner connects one. false: a site without it

  // Groups of lessons, in order. The first gets colour --t0, the second --t1, …
  lanes: { basics: 'Basics' },

  // Highlighting for the code in the lessons. Words are separated by spaces.
  code: { comment: '//', keywords: 'if else for while return const let function class new', types: 'int float string bool' }
};
