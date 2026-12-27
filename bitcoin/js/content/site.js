/* Everything about this site that is not a lesson. index.html loads this file first. */
'use strict';

const SITE = {
  name: 'How Bitcoin works',
  key: 'bitcoin-whitepaper',
  title: 'How Bitcoin stops anyone from spending the same coins twice',
  lead: 'Three lessons built on Satoshi Nakamoto’s 2008 whitepaper: signed payments, proof-of-work, the longest chain, and the attacker maths of section 11, worked out with high-school algebra.',
  map: 'Go in order: each lesson answers the question the one before leaves open. Have the whitepaper beside you if you like; every lesson says which of its sections it covers.',
  apply: ['Apply', 'Open a spreadsheet and rebuild the table of section 11 yourself, then decide how long a seller should wait for a payment of their own.'],
  forms: 'One idea, several forms',

  real: false,
  ai: true,

  lanes: { paper: 'The whitepaper' },

  code: { comment: '//', keywords: 'if else for while return double int', types: 'double int' }
};
