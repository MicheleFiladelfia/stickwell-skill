/* EXAMPLE LESSON: read it for its rhythm and tone, then delete it with the lab in js/labs.js and the entries in shared.js.
   Section: concrete case → worked example → rule → “Your turn” with other numbers → simulation with a task. The second method already leaves a step of
   its example to the learner. In the quiz: one answer in your own words, and ideas that return with another situation (vary). */
addLesson({
  id: 'base-rates', lane: 'basics', title: 'What a positive test means', mins: 35,
  short: 'Sensitivity, false positive rate, prevalence, predictive value',
  // shown at the end, after the quiz: it may say what the questions ask. short and goals stand at the top: they may not
  idea: 'The predictive value of a test depends on prevalence. When the condition is rare, even an accurate test can produce mostly false positives.',
  // leads: 'the question that the next lesson answers'    // shown at the end and on the home page. The last lesson has none
  needs: [],                                              // ids of earlier lessons: used for the warm-up and the reminders
  goals: [                                                // [something you can do, the section that teaches it]
    ['compute the positive predictive value from prevalence, sensitivity and false positive rate', 'count'],
    ['decide, without calculating, whether false positives will dominate', 'rare'],
    ['update the probability after a second test, and say when that is not allowed', 'again']
  ],
  blocks: [
    H('From test accuracy to predictive value', 'count'),
    P('Your test comes back positive. The leaflet says that the test finds 80 of every 100 people who have the disease, and wrongly flags 5 of every 100 who do not. How likely is it that you have the disease? The leaflet does not say. Its first number is the [[sensitivity]], $P(\\text{positive} \\mid \\text{disease})$: the probability of a positive result, counted only among people with the disease. The bar means “given”. Its second is the [[false positive rate]], $P(\\text{positive} \\mid \\text{no disease})$. Your question is the other way round, $P(\\text{disease} \\mid \\text{positive})$: the [[positive predictive value]], PPV. For that you also need the [[prevalence]], $P(\\text{disease})$: how common the disease is among the people tested.'),
    EX({
      title: 'PPV from natural frequencies',
      given: 'Prevalence 10%, sensitivity 80%, false positive rate 5%. Take 1000 people.',
      steps: [
        ['Split by condition', '**100** with the disease, **900** without.'],
        ['Count true positives', '80% of 100 = {#1|**80** true positives}.'],
        ['Count false positives', '5% of 900 = {#0|**45** false positives}.'],
        ['Divide by all positives', '$\\frac{\\hue{1}{80}}{\\hue{1}{80} + \\hue{0}{45}}$ = **64%**.']
      ],
      end: 'The denominator holds only positives. The 875 negatives play no part.'
    }),
    P('The same steps with probabilities give [[Bayes’ theorem]]:'),
    FORM('$\\text{PPV} = \\frac{\\hue{1}{\\pi s}}{\\hue{1}{\\pi s} + \\hue{0}{(1 - \\pi)\\,\\alpha}}$', '{#1|True positives} and {#0|false positives}, as shares of everybody. $\\pi$: prevalence. $s$: sensitivity. $\\alpha$: false positive rate.'),
    YOU({ tol: 1, unit: '%', hint: 'Take 1000 people and split them by condition first.', vary: r => {      // other numbers each time: whoever misses it tries again
      const p = r.pick([20, 30, 40]), s = r.pick([70, 90]), a = r.pick([5, 10, 15]), hit = p * s / 10, miss = (100 - p) * a / 10, ppv = hit / (hit + miss) * 100;
      return { q: `Prevalence ${p}%, sensitivity ${s}%, false positive rate ${a}%. What is the PPV, in percent?`, num: ppv, calc: () => p * s / (p * s + (100 - p) * a) * 100,
        no: [[s, 'That is the sensitivity, P(positive | disease). The PPV is the reverse, P(disease | positive).'], [p, 'That is the prevalence, the probability before the test.'], [hit / 10, 'That is P(positive and disease). Divide it by P(positive).']].filter(([v]) => Math.abs(v - ppv) > 1),
        why: `Of 1000 people, ${fmt(hit, 0)} are true and ${fmt(miss, 0)} false positives: ${fmt(hit, 0)} / ${fmt(hit + miss, 0)} ≈ **${fmt(ppv, 0)}%**.` };
    } }),

    H('Low prevalence', 'rare'),
    ASK({ q: 'Prevalence 1%, sensitivity 90%, false positive rate 5%. What is the PPV?', opts: ['About 15%', 'About 90%', 'About 95%'], a: 0,
      no: ['', 'That is the sensitivity. Count the false positives among the 990 people without the disease.', '95% is the specificity, P(negative | no disease). It says nothing about the positives.'],
      why: 'Of 1000 people, 9 are true positives and about 50 are false ones: 9 / 59 ≈ **15%**. The group without the disease is 99 times as large, so its 5% outweighs the 90% of the other.' }),
    LAB('screening', { task: 'Set the prevalence to 1%. Check your answer above, then find which of the other two controls can lift the PPV above 50%: try each alone.' }),
    KEYP('False positives dominate as soon as $(1 - \\pi)\\,\\alpha > \\pi s$. Halving $\\alpha$ halves them. Raising $s$ from 90% to 100% adds only a ninth to the true ones.'),

    H('A second test', 'again'),
    P('For the second test, the first PPV is the [[prior]]: the probability you start from. At a prevalence of 1%, the first positive result raised the probability to 15%.'),
    EX({
      title: 'A second positive result',
      given: 'The prior is 15%. The second test finds 80% of the ill and is positive for 10% of the healthy. Its errors have nothing to do with those of the first.',
      steps: [
        ['Weigh each group by the prior', 'Ill: $0.15 \\cdot 0.80 = 0.12$. Healthy: $0.85 \\cdot 0.10 = 0.085$.'],
        ['Divide by all positives', YOU({ q: 'Among people who tested positive on a first test, 12% are ill and test positive on a second test, and 8.5% are healthy and test positive on it. What is the probability of disease after the second positive result, in percent?', num: 58.5, calc: () => .12 / (.12 + .085) * 100, tol: 1, unit: '%',      // the help fades: a step of the example is solved, not read
          no: [[12, 'That is the share of ill people with two positives. Divide it by everybody with two positives, 0.205.'], [80, 'That is the sensitivity of the second test.'], [23, 'You added the 8.5% to the prior. The two shares form a fraction: 0.12 of 0.205.']],
          why: '$0.12 / (0.12 + 0.085) ≈$ **59%**. The structure is that of the first test, with the prior in the place of the prevalence.' })]
      ],
      end: 'The prevalence no longer appears: it is already contained in the prior.'
    }),
    YOU({ q: 'The prior is now 15%. A second, independent test with the same parameters (sensitivity 90%, false positive rate 5%) is positive too. What is the probability of disease, in percent?', num: 76, calc: () => .15 * .9 / (.15 * .9 + .85 * .05) * 100, tol: 1.5, unit: '%',
      no: [[30, 'Probabilities do not add up here. Apply the formula again with $\\pi = 0.15$.'], [15, 'That is the prior of the second test.'], [90, 'That is the sensitivity.']],
      why: '$0.15 \\cdot 0.9 = 0.135$ and $0.85 \\cdot 0.05 = 0.0425$, so 0.135 / 0.1775 ≈ **76%**.' }),
    TRAP('Correlated errors', 'The update assumes that the two results are [[conditionally independent]], given the condition. If an antibody causes the first false positive, it causes the second as well, and repeating the test adds nothing. Confirm with a different assay.'),

    H('In real life', 'real'),
    REAL([
      ['The FDA warns laboratories, November 2020', 'Rapid COVID-19 antigen tests were giving false positives. The US drug agency FDA worked out, for a test with a false positive rate of 2%, that the PPV is about 80% at a prevalence of 10%, and 4% at 0.1%. It told health workers to take the local prevalence into account.'],
      ['The WHO changes how HIV is diagnosed, 2019', 'As treatment spreads, fewer of the people who come for a test have HIV without knowing it, so the PPV falls. The WHO therefore advised countries to move from two to three positive tests in a row once prevalence falls below 5%, to keep the PPV at 99% or more.']
    ], 'When somebody quotes the accuracy of a test, ask for the prevalence.'),
    TRY({ title: 'A test from your own life', intro: 'Ten minutes, with paper.', steps: [
      ['Predict', 'Choose something that raises alarms: a home test, a smoke detector, a spam filter. Guess how many of its alarms are real.'],
      ['Investigate', 'Look for its two error rates in the leaflet or on the web, and estimate how common the real event is.'],
      ['Make', 'Work out the PPV for 1000 cases, and compare it with your guess.', 'Whether the event is rare decides most of it. If you find no error rate, write down which one is missing: the PPV cannot be known without it.']
    ] })
  ],
  quiz: [                                                 // id: never reuse an old one    sec: the section that explains the answer
    { id: 'direction', sec: 'count', a: 0, vary: r => {     // an idea returns with another situation: whoever remembers the coins still has to think about the exam
      const [thing, ask, bad, good, share] = r.pick([
        ['A machine finds 99% of all counterfeit coins. It has rejected your coin.', 'counterfeit', 'counterfeits', 'genuine coins', 'P(rejected | counterfeit), not P(counterfeit | rejected)'],
        ['A program flags 99% of all copied essays. It has flagged this essay.', 'copied', 'copied essays', 'honest essays', 'P(flagged | copied), not P(copied | flagged)'],
        ['A dog barks at 99% of all burglars. Tonight it barks.', 'a burglar', 'burglars', 'harmless visitors', 'P(bark | burglar), not P(burglar | bark)'],
        ['A gate stops 99% of all stolen cards. It has stopped this card.', 'stolen', 'stolen cards', 'valid cards', 'P(stopped | stolen), not P(stolen | stopped)']]);
      return { q: `${thing} What must you still know to say how likely it is ${ask}?`,
        opts: [`How common ${bad} are, and how often it reacts to ${good}`, `How common ${bad} are, and how often it misses them`, `How often it misses ${bad}, and how often it reacts to ${good}`, 'The 99% is enough: it is the probability asked for'],
        no: ['', `It misses 1%, that is known already. How often do ${good} set it off? Something that always reacts also finds 99%.`, `It misses 1%, that is known already. If ${bad} are very rare, even a few wrong alarms outnumber the right ones.`, `99% is ${share}.`],
        why: '99% is the sensitivity. The PPV also needs the prevalence and the false positive rate.' };
    } },
    { id: 'flu', sec: 'count', tol: 1, unit: '%', vary: r => {      // other numbers each time it comes back: the method is what stays
      const p = r.pick([10, 20, 30, 40, 60]), s = r.pick([70, 80, 90]), a = r.pick([10, 20, 30]), hit = p * s / 100, miss = (100 - p) * a / 100, ppv = hit / (hit + miss) * 100;
      const q = r.pick([                                  // and another situation: finding the three numbers in it is half of the method
        `A filter marks ${s}% of all spam and ${a}% of all other mail. ${p}% of your mail is spam. How likely is a marked message to be spam, in percent?`,
        `In a warehouse ${p}% of the parts are defective. The camera rejects ${s}% of the defective parts and ${a}% of the good ones. What share of the rejected parts is defective, in percent?`,
        `${p}% of the birds in a wood are finches. An app says “finch” for ${s}% of the finches and for ${a}% of the other birds. It says “finch”. How likely is it right, in percent?`]);
      return { q, num: ppv,
        no: [[p, 'That is the prevalence, the probability before the test.'], [s, 'That is the sensitivity: it starts from the real cases, not from the positive results.'], [hit, `That share of everything is a true positive. Divide it by all positives, ${fmt(hit + miss, 0)}%.`]].filter(([v]) => Math.abs(v - ppv) > 1),
        why: `Of 100 cases, ${fmt(hit, 0)} are true positives and ${fmt(miss, 0)} false ones: ${fmt(hit, 0)} / ${fmt(hit + miss, 0)} ≈ **${fmt(ppv, 0)}%**.` };
    } },
    { id: 'dominate', sec: 'rare', q: 'Which positives will be mostly false? Decide without calculating. Every test here finds 90% of the real cases.', sort: ['Mostly false', 'Mostly true'],
      items: [
        ['1 part in 500 is cracked. The scanner flags 2% of the good parts.', 0, 'Good parts are 499 times as many, so 2% of them exceeds all cracked parts.'],
        ['1 patient in 3 has the infection. The test is positive for 2% of the healthy.', 1, 'Healthy patients are only twice as many, and few of them test positive.'],
        ['1 login in 1000 is an attack. The alarm goes off for 1% of the normal ones.', 0, 'The alarm seldom goes off for a normal login, but normal logins are 999 times as many.'],
        ['Half of the paintings are forged. The expert doubts 20% of the genuine ones.', 1, 'The error rate is high, but the two groups are equal: 90 against 20.']
      ],
      why: 'Compare two shares of everybody: the healthy times their error rate, and the real cases found. The larger one wins. For a rare condition that is soon the first.' },
    { id: 'lever', sec: 'rare', q: 'Of 1000 people, 10 have the disease. The test finds 8 of them and gives 100 false positives. You can improve one thing. Which improvement gives the highest PPV?', opts: ['50 false positives instead of 100', 'All 10 of the ill are found', '2000 people are tested instead of 1000'], a: 0,
      no: ['', '10 / 110 ≈ 9%, hardly more than 8 / 108 ≈ 7%.', 'Both kinds of positives double: 16 / 216 is the same 7%.'],
      why: '8 / 58 ≈ **14%**, almost twice as much as before. The false positives make up most of the denominator.' },
    { id: 'repeat', sec: 'again', vary: r => {      // not the same answer each time: whoever remembers “hardly” from last week still has to look for the shared cause
      const [q, cause] = r.pick([
        ['A sensor reports a leak whenever humidity is above 90%. It does so twice in the same humid room. How much does the second report change the probability of a leak?', 'the humidity'],
        ['A scale shows too much whenever it stands on carpet. You weigh the parcel twice on the same carpet, and both times it is too heavy. How much does the second result change the probability that the parcel is too heavy?', 'the carpet'],
        ['Two newspapers report a resignation. Both copied it from the same agency. How much does the second article change the probability that it is true?', 'the agency'],
        ['A gas sensor reports a leak. A technician then brushes soapy water on the pipe, and it bubbles. How much does the second result change the probability of a leak?', ''],
        ['Two newspapers report a resignation. Each sent its own reporter, and they spoke to different people. How much does the second article change the probability that it is true?', '']]);
      return { q, a: cause ? 0 : 1, opts: ['Hardly at all', 'Clearly: it is new evidence', 'It makes it certain'], no: [cause ? '' : 'Only if one cause of error stood behind both. Here the two can go wrong for different reasons.', cause ? `Only if the errors were conditionally independent. Here ${cause} stands behind both.` : '', 'Two results can both be wrong, so some doubt stays.'],
        why: cause ? `Both results share a cause of error, ${cause}, so they are not conditionally independent.` : 'The two have no obvious common cause of error, so the second one counts almost like an independent test.' };
    } },
    { id: 'letter', sec: 'rare', q: 'A screening test calls people back, and most of them turn out to be healthy. A friend asks: “So the test is bad?” Answer in three or four sentences.', write: '',   // in the learner's own words: they compare, and tick the points
      solution: 'No. Few people in a screened population have the disease, so even a small false positive rate gives more positives than there are real cases. The sensitivity can be high and the predictive value low at the same time. Being called back still raises the probability, and that justifies a second examination of another kind.',
      points: ['says that few people in a screened population have the disease', 'says why a small share of a large group outnumbers the real cases', 'separates “finds the ill” from “a positive is ill”', 'says what the result is still good for, not only what it cannot do'],
      why: 'The judgement depends on what the test is for: it selects the people for a better examination.' },
    { id: 'update', sec: 'again', tol: 1.5, unit: '%', vary: r => {
      const p = r.pick([10, 15, 20, 30]), s = r.pick([80, 90]), a = r.pick([5, 10, 20]), hit = p * s / 100, miss = (100 - p) * a / 100, post = hit / (hit + miss) * 100;
      const q = r.pick([
        `After a first alarm, the probability of a burglary is ${p}%. A second sensor of another kind reacts to ${s}% of burglaries and to ${a}% of quiet nights. It reacts too. How likely is a burglary now, in percent?`,
        `A first check leaves a probability of ${p}% that a banknote is forged. An independent check flags ${s}% of forged notes and ${a}% of genuine ones. It flags this note. How likely is it forged now, in percent?`]);
      return { q, num: post,
        no: [[p, 'That is the probability before the second result.'], [s, 'That is the sensitivity of the second test.'], [hit, `Divide it by the probability of the second result, ${fmt(hit + miss, 1)}%.`]].filter(([v]) => Math.abs(v - post) > 1.5),
        why: `The first result left a prior of ${p}%. ${fmt(hit, 1)} / (${fmt(hit, 1)} + ${fmt(miss, 1)}) ≈ **${fmt(post, 0)}%**.` };
    } },
    { id: 'evidence', sec: 'again', q: 'The first result is positive. For which second results may you update again, with the PPV as the new prior?', sort: ['Update again', 'Do not'],
      items: [
        ['An antibody test, then a test for the virus itself', 0, 'They measure different things, so an error of one says little about the other.'],
        ['The same blood sample, once more on the same machine', 1, 'A substance in the sample that disturbs the first run disturbs the second.'],
        ['A smoke detector, then a person who goes and looks', 0, 'Steam deceives the detector, but not the eye.'],
        ['A second radiologist looks at the same image, on which a scar looks like a tumour', 1, 'The scar misleads both. Another kind of image would be new evidence.']
      ],
      why: 'Ask what could make both results wrong at once. If you find something, the second result is worth less than it seems.' }
  ],
  cards: [
    { id: 'how', sec: 'count', q: 'How do you compute a PPV without the formula?', a: 'Natural frequencies: take 1000 people, count true and false positives, divide the true ones by the sum.' },
    { id: 'why-rare', sec: 'rare', q: 'Why is the PPV low at low prevalence?', a: 'The group without the condition is much larger, so a small share of it exceeds the true positives.' },
    { id: 'second', sec: 'again', q: 'When may you use the PPV of one test as the prior of the next?', a: 'When their errors are conditionally independent, given the condition.' }
  ],
  challenges: [
    { lab: 'screening', sec: 'rare', q: 'At a prevalence of 1% and a sensitivity of 90%: how low must the false positive rate be for a PPV above 50%?', a: 'Below about 0.9%: $\\pi s = 0.009$ has to exceed $0.99\\,\\alpha$. For a rare condition, $\\alpha$ must be smaller than the prevalence.' }
  ],
  sums: [                                                 // numbers in the text, recomputed by the checker: [what, as written, how]
    ['PPV of the worked example', 64, () => 80 / (80 + 45) * 100],
    ['negatives in the worked example', 875, () => 1000 - 80 - 45],
    ['PPV at a prevalence of 1%', 15, () => .009 / (.009 + .99 * .05) * 100],
    ['PPV with 50 false positives instead of 100', 14, () => 8 / 58 * 100],
    ['PPV with every ill person found', 9, () => 10 / 110 * 100],
    ['ill people with two positives', .12, () => .15 * .8], ['healthy people with two positives', .085, () => .85 * .1],
    ['false positive rate for a PPV of 50%, in percent', .9, () => .009 / .99 * 100]
  ],
  checked: '2026-12-24',                                  // the day on which the claims were compared with their sources
  second: '2026-12-25: two fresh agents opened the sources and recomputed the numbers; two false rules and several sentences corrected',   // who else checked the facts
  claims: [                                               // every statement about the world: [statement, section, source, address, what the source says]
    ['In November 2020 the FDA warned of false positives of COVID-19 antigen tests: with a false positive rate of 2%, the PPV is about 80% at a prevalence of 10% and 4% at 0.1%.', 'real', 'Clinical Lab Products, report on the FDA letter', 'https://clpmag.com/disease-states/infectious-diseases/covid-19/fda-warns-of-false-positives-for-covid-19-antigen-tests/', '“a test with 98% specificity would have a PPV of just over 80% in a population with 10% prevalence”; “At 0.1% prevalence, the PPV would only be 4%”. It does not name the sensitivity'],
    ['In 2019 the WHO advised countries to move to three consecutive reactive HIV tests once prevalence and test positivity fall below 5%, to keep the PPV at 99% or more.', 'real', 'WHO, policy brief on HIV testing strategies (2019)', 'https://aidsdatahub.org/sites/default/files/resource/who-encourages-countries-adapt-hiv-testing-strategies-2019.pdf', 'move toward three consecutive reactive tests; at least 99% PPV as prevalence falls']
  ],
  more: [['Gigerenzer and Hoffrage (1995)', 'https://doi.org/10.1037/0033-295X.102.4.684', 'Why Bayesian problems become easier with natural frequencies than with percentages.']]
});
