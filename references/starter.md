# Phase 2: the formats

`assets/starter` is plain HTML, CSS and JavaScript: no build step, no dependencies, nothing loaded from other servers. It opens with a double click.

Contents: 1. Start a site · 2. A lesson (with rules and claims) · 3. Blocks · 4. Questions · 5. Shared material · 6. Simulations

## 1. Start a site

`cp -R <skill>/assets/starter <new-folder>`, then:

1. `js/content/site.js`: name, key, title, lead, lanes, `map`, `apply`, code words, and `real` (`true` only if the user wants real applications). Name `key` after the site before anybody studies with it, and never change it afterwards: the progress of the learners is stored under it.
2. `index.html`: `<title>`, description, the name in `.brand`, and one `<script>` line for each lesson, added when its file exists. The same name and description in `manifest.webmanifest`.
3. `css/theme.css` and `icon.svg` ([design.md](design.md)), then `node <skill>/scripts/make_icons.mjs <new-folder>`.
4. Read the example lesson as far as its first `LAB`, and its quiz, for its rhythm and feedback, then delete it: `01-base-rates.js`, the lab in `js/labs.js`, the entries in `shared.js`. Replace `SITE.preview` in `js/labs.js` by a cover for your course ([design.md](design.md), section 3).
5. Write one lesson, `js/content/NN-name.js`, and run `node <skill>/scripts/check_content.mjs <new-folder>` as often as you like while you write.
6. **Another language** (only if the user chose one): set `<html lang="…">`, translate the visible strings in `index.html` and `manifest.webmanifest`, and in `js/content/ui.js` set `UI_LANG` (`'it'`) and translate the values on the right of `UI_STRINGS`, keeping `{0}` and `{1}`. `check_content.mjs` names every text that is missing, still in English, or has lost a placeholder. Edit no engine file for it. `update_site.mjs` never overwrites `ui.js`, and lists the new texts that an update brings.

A warning that stays for a good reason goes into `accepted-warnings.txt` beside the site: `part of the warning  # reason`. Begin the line with the lesson and what follows it, as the warning does (`trace, quiz answer-or-not: 63% of its words  # reason`): it then accepts only that lesson's warnings. Digits in the line stand for any digits, so it keeps working when a number in the warning changes. Beside the site folder, never inside it: the folder is published, and the check warns.

## 2. A lesson

```js
addLesson({
  id: 'laws', lane: 'basics', title: '…', mins: 40,
  short: 'one line for the map: topics, not results', idea: 'the lesson in two sentences, shown after the quiz',
  leads: 'the question this lesson leaves open, for the next one to answer',   // not in the last lesson
  needs: ['why'],                          // earlier lessons: their items appear in the warm-up
  goals: [['compute …', 'speedup']],       // [can-do, id of the section that teaches it, further ones]
  blocks: [ H('Heading', 'speedup'), P('…'), … ],
  quiz: [ { id: 'baseline', sec: 'speedup', …question } ],
  cards: [ { id: 'limit', sec: 'speedup', q: '…', a: '…' } ],
  challenges: [ { lab: 'curve', sec: 'speedup', q: '…', a: '…' } ],   // at least one for a lesson with a LAB
  sums: [['what it is', 64, () => 80 / 125 * 100]],                    // numbers in the texts: recomputed, and looked for there
  rules: [ … ],                                                        // sentences that promise something for every case, below
  claims: [['statement', 'speedup', 'Author (year), title, page', 'https://…', '“the words of the source that carry it”']],
  checked: 'YYYY-MM-DD',                                               // when you compared the claims with their sources
  second: 'YYYY-MM-DD: who else opened the sources, how many, what was corrected',   // left out if there was nobody
  still: { 'the-section-id': 'why it has nothing to move' },           // or lesson: 'why', for all of it
  more: [['Title', 'https://…', 'what you find there']]
});
```

A number in `sums` written after “about”, “roughly”, “around”, “nearly”, “≈” or “~” may differ from its computation by the largest of: half a unit of a digit written on purpose (a decimal, or a last digit that is not 0); one unit of its last non-zero digit, up to 5%; and 0.5%. So “about 207,000” allows 205,965 to 208,035. Every other number matches its computation to the last digit written. A sum may stand in a case or an exam task that names its lesson. A short number in an answer, a feedback, a card, a challenge, a case, an exam task, or a simulation's `blurb` or `model`, that lies within 10% of a sum without being it rounded is named: write the sum, or add a sum that computes it. A probability written outside 0 to 1, or a percentage over 100 called a chance, is named too.

Compute every number with `sums` or with the site’s own functions, never by hand: `node <skill>/scripts/calc.mjs <site> 'potValue(300, .05, 30)'` prints the value of any expression, with the site’s `js/` files loaded as the checker loads them. A test of a model that no rule holds goes in a file outside the site: `calc.mjs <site> --file test.mjs`, with `assert`, `await` and every name of the site in scope; it imports nothing.

`sec` is the section that explains the answer: a mistake links there. Progress is saved under the ids of sections, questions and cards: an id is never given to something else.

**Rules.** The checker tries each one on every case and prints the first in which it is false. It also names the sentences that promise something for every case and stand in no rule, but not a belief that the text quotes as mistaken. The sentence `s` of a rule is copied word for word from the lesson.

```js
rules: [
  { s: 'A year that divides by 4 but not by 100 is a leap year.', sec: 'leap',                 // the sentence, copied from the lesson
    all: () => years, when: y => y % 4 === 0 && y % 100 !== 0, then: y => isLeap(y),            // every case; does the sentence speak of it?; does it hold?
    show: y => `the year ${y}` },
  { s: 'A year that divides by 4 is usually a leap year.', sec: 'leap',                         // a habit: the share in which it holds, and a sentence that says so
    all: () => years, when: y => y % 4 === 0, then: y => isLeap(y), show: y => `the year ${y}`, mostly: .9 },
  { s: 'Put what you want in the first line of a complaint.', sec: 'open', tried: 'second reader: looked for advice that says otherwise …; the text now says when' },
  { s: '…', sec: '…', untested: 'why nobody could try' } ]                                      // the page tells the learner
```

Here `years` and `isLeap` are your own (a list of the years, and the calendar’s full rule). `all` returns every case, not the examples of the lesson. `when` may exclude only what the sentence itself excludes: the checker prints how many cases it leaves out, and one of them. `then` works out in another way than `when` whether the promise comes true: a test that repeats the condition proves nothing. If a rule turns out false, look for a mistake in the test first (an edge case, rounding); if the test is right, correct the sentence, never weaken the test until it passes. A habit (`mostly`) with no exception in the cases tried is not proved always true: for a chance, test more or rarer cases before you drop the “usually”. A solver or a table that several rules or a simulation need goes into a file of its own in `js/`, loaded before the lessons.

**Claims.** One line for each statement about the world. A book needs no address, but its page. The fifth place quotes the words that carry the claim, in “…”, copied from the page that you opened: `--links` looks for them there, and for a book in the PDF and text files beside the site (or in a folder `sources` there). Quotation marks are for the source’s words, never your summary. A source that you could not open may be listed only with an address that you found in this session: begin the fifth place with “Not opened”, and the page says so. A page that you saw only through a tool’s summary, with no file of it for `source.mjs --file`: begin with “Via a tool:” and the sentence as the tool relayed it; the user hears once how many claims were read that way. A statement that nobody could confirm: `['statement', 'section', '', '', 'where you looked']`, and the text says “not confirmed” beside it. What you computed yourself is no claim: it goes into `calc`, `sums`, `rules` or `model`. The learner can read the list: no private material in it when the site is public.

## 3. Blocks

| Block | Use |
|---|---|
| `H(text, id)`, `H3(text)`, `P(s)`, `UL(…items)`, `OL(…items)` | sections and text |
| `KEYP(s)`, `TRAP(title, s)` | the sentence to keep, the mistake that people really make |
| `FORM('$…$', note)` | formula in LaTeX; the note names the symbols |
| `TABLE(head, rows)` | comparison. Units in `head`, short words in the cells: three columns of text fit a phone, five do not |
| `EX({ title, given, steps: [[title, text or blocks]], end })` | worked example, one step at a time. A step can be `[title, YOU({ … })]` |
| `ASK(question)`, `YOU(question)` | “Predict before you read on”, “Your turn” |
| `LAB(id, { task: '…', … })` | a simulation. `task` stands above it, other options go to its `mount` |
| `FIG({ svg or src, alt, cap, credit, w, h })` | a drawing of what has a shape or a place. `cap` says what to look at |
| `SOUND([[name, sound], …], cap)` | things to hear side by side. A sound is a file, a function `(ctx, t) => tones(ctx, t, ['C3', 'E3', 'G3'])`, or a list of them played one after the other |
| `CODE(src)`, `WALK({ title, intro, code, steps: [{ h, lines: [1, [3, 5]], d }] })` | a source, alone or with its explanation beside it |
| `TABS([{ name, s, code }])` | variants that are not compared: for a comparison use `TABLE` |
| `TRY({ title, cmd, files, intro, steps: [[word, text, what you see]] })` | something to do outside the site, inside a section that has a question |
| `REAL([[where, what, url, name]], habit)` | real applications, only if the user asked for them; each with a source in `claims` |
| `TIME([[when, what, sentence], …], cap)` | moments, a history. Dates that can be read are also drawn to scale |
| `FLOW([[step, sentence, word on the arrow], …], { cap, loop })` | a process, a chain of causes. `loop: 'why it begins again'` for a cycle |
| `TREE([name, note, [parts of the same form]], cap)` | parts, kinds, a decision: the name of a branch is the answer |
| `BARS([[name, number], …], { unit, mark, whole, cap })` | sizes; `whole: true` for shares of one thing |
| `LINES({ x, y, series: [[name, [[x, y], …] or x => y], …], from, to, cap })` | a trend, two laws side by side |

One picture for one idea, at most seven elements, and beside it a sentence or a question that uses it.

**Markup in texts.** `‹code›` · `$formula$` · `**bold**` · `*italic*` · `[[term]]` or `[[term|shown words]]` for the glossary · `{lesson:section|words}` for links · `{#1|words}` underlines a part in the colour `TC(1)` of a drawing. No Markdown backticks, no `$$`. HTML works, so a literal `<` outside `‹…›` is `&lt;`. Formulas are a subset of LaTeX; in a JavaScript string every backslash is written twice, `'$\\frac{1}{n}$'`: with one, the formula appears as loose letters.

## 4. Questions

```js
{ q, opts: ['right', 'wrong', 'wrong'], a: 0, no: ['', 'about 1', 'about 2'], why }      // shuffled; keep: true leaves the order
{ q, num: 69.2, calc: () => 18 / 26 * 100, tol: 1, unit: '%', no: [[90, 'how people get 90']], why }   // reads 0,5  30,000  5/16  3 × 10^8. Without tol: 2%, a bare whole number exactly
{ q, text: 'A', also: ['A major'], no: [['Am', 'why not minor']], why }                   // a word, a name, a symbol; exact: true if capitals count
{ q, sort: ['Group A', 'Group B'], items: [['a case', 0, 'why it is an A'], …], why }
{ q, order: ['first', 'second', 'third'], extra: ['does not belong'], no: { 'does not belong': 'why' }, prose: true, why }
{ q, code, lines: [3], no: { 2: 'about line 2' }, why }                                   // click the line. Several: lines: [2, 5], all: true, missed: { 5: 'what 5 does' }
{ q, code: 'x = ①', fill: [['right', 'wrong']], no: { wrong: 'why not' }, why }           // gaps ① to ⑥, the right one first
{ q, fig: { svg or src, alt }, spots: [[24, 50, 'Valve'], …], a: 0, no: ['', 'about 1'], why }   // percent of width and height; a fourth element says where it is, for people who cannot see
{ q, write: 'SELECT ', solution: 'SELECT …', points: ['joins on the customer id', …], why }   // the learner writes, compares and ticks the points
```

- `tol` is absolute, in the unit of the answer: with `num: 69.2, tol: 1` every answer from 68.2 to 70.2 is right. Without `tol`, 2% of the answer; a whole number without `unit`, `calc` or `vary` must be exact. One that comes from `calc` or `vary` still accepts 2% (172 for 170), and the check says so: for a count, write `tol: 0`.
- `hint`, `sound` and `fig` work beside every kind, `code` beside every kind but `spots`, whose `fig` is the drawing pointed at.
- `heard: [sound, …]`, one for each option of a `sound` question, lets a miss play the chosen option beside what played. `shown: [fig, …]` does the same with pictures beside `fig`. With `vary`, return them from `vary` too. Each list has one entry per option, in their order.
- **`vary: r => ({ q, num, no, why, … })`** makes the question again each time, with `r.int(a, b)`, `r.pick([…])`, `r.shuffle([…])`. Return everything that contains the numbers. Where nothing is calculated, pick one of three or four situations that need the same idea and do not all have the same answer: with other nouns and one answer, the learner remembers the answer. The checker tries 300 versions; `--vary` prints four of each, to be read.
- `prose: true` shows a contract, a poem or a letter instead of a program, one clause to a line.

## 5. Shared material

The comments in `js/content/shared.js` give the formats of `GLOSSARY` (every technical term of the lessons, with plurals and synonyms in `aliases`), `CASES`, `IDEAS` (what returns in many lessons) and `ROSETTA` (one idea in several forms). An empty list removes its page. Write `CASES` and `IDEAS` last. A case names the lessons it needs and becomes the next step when they are done; its sources stand in `claims` of the last of them.

## 6. Simulations

What to build, and how it teaches: [motion.md](motion.md). Here stands the code.

```js
LABS.curve = { title: '…', lesson: 'laws', blurb: 'the question, in one or two sentences', model: 'what it computes and from where, what it leaves out, which numbers are invented',
  mount(host, opts) { let p = 4; const out = el('div', { role: 'status' });
    const draw = () => { out.replaceChildren(kpis([[fmt(speedup(p)), 'speedup']])); };
    host.append(el('div', { class: 'ctl' }, sliderEl('Workers', { min: 1, max: 64, value: p, set: v => { p = v; draw(); } })), out); draw(); } };
LABS.water = STEPS({ title, lesson, blurb, model, flow: ['Sea', 'Vapour', 'Cloud', 'Rain'], loop: true,   // the place that moves on
  frames: [['1', 0, 'what happens here'], ['2', [1, 2], '…']] });                                     // or label, unit, bars: ['Hares', 'Foxes'] and frames: [['1900', [30, 4], '…']]
LABS.loan = SLIDERS({ title, lesson, blurb, model,
  inputs: { rate: ['Interest rate', 0.5, 10, 3, 0.1, '%'], years: ['Term', 5, 40, 20, 1, 'years'] },  // name, least, most, start, step, unit
  results: [['a month', v => pay(v.rate, v.years), '€', 0]], plot: 'years',                           // name, formula, unit, decimals; the first result is drawn along plot
  limit: [900, 'what you can pay'], say: v => v.years > 25 ? '**A long term** …' : '…' });
```

- **Helpers:** `el(tag, attributes, …children)`, also for `svg`; `sliderEl(label, { min, max, step, value, set, show })`; `selectEl(label, [[value, text], …], value, set)`; `segEl([[value, text], …], value, set, label)`; `kpis([[number, label], …])`; `lineChart(host, () => ({ series, xl, yl, ymax, label, mark }))`; `playEl(n, i => { draw step i; return 'what happens now'; }, { label, show, ms })`; `ganttEl`, `traceEl` (formats above their code in `components.js`); `fmt(x)` (two decimals, three digits below 0.1, a power of ten for what is tiny or huge) or `fmt(x, decimals)`, `clamp`, `shuffle`, `TC(i)`. `onLeave(f)` stops timers.
- **Sounds:** `tones(ctx, t, notes, { gap, length, type, loud })` plays plain tones, `pluck(ctx, t, notes, { gap, length, bright, loud })` a plucked string. Use them rather than a synthesis of your own. A sound of your own must be measured: each pitch within 2 to 3 cents of its note, and where two notes come one after the other, the first ends before the second starts. A sound function is also called with a stand-in context, to measure how long it lasts: use the numbers it reads from the context only in arithmetic, where they count as 0.
- **Movement between two steps:** set the final position at once and let CSS travel. In `mount`: `let was = 0; const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;` and in the step, for a group `boat` that has no `transform` attribute of its own: ``boat.style.transition = !calm && Math.abs(i - was) === 1 ? 'transform 1.2s linear' : 'none'; boat.style.transform = `translateY(${y[i]}px)`; was = i;``
- The sentence that says what the state means: `el('div', { class: 'verdict', role: 'status', html: md('**Balanced.** …') })`, with `good`, `bad` or `warn`. `--labs` prints what a simulation says in each state and what each button leads to, also buttons that appear on the way, once its timers have run. It ends with how many buttons it pressed.
- **One `LAB` of an id in a lesson.** For a second view of the same model, register a second simulation.
- **One scope.** All scripts share it: helpers go inside `mount` or a block `{ … }`, or a name collides with the engine and nothing loads. Names the engine already uses include `el`, `fmt`, `clamp`, `shuffle`, `line`, `pick`, `quiet`, `sounding`, `pitch`, `tones`, `pluck`: give your own a prefix.
- **For the phone first.** A drawing shrinks to about 310 pixels, and its letters with it: a `viewBox` about 360 wide, letters of 13 to 15. On a computer it grows to the width of the column: give an `svg` or `canvas` a `max-width` (about 520 pixels, or what keeps it under three quarters of the window’s height). Two parts side by side: `el('div', { class: 'split' }, visual, panel)`.
- The model is a pure function, apart from the drawing, so that Node can test it.

**The preview of the home page** is a cover, no simulation: what to show, and the test for it, in [design.md](design.md), section 3.

```js
SITE.preview = { caption: 'one plain sentence in everyday words', alt: 'what is seen and what happens', ms: 7000, still: 1,
  mount(host) { const ball = el('circle', { r: 9, cy: 60, fill: 'var(--t0)' });          // draw the scene once
    host.append(el('svg', { viewBox: '0 0 360 240' }, ball));
    return t => { ball.setAttribute('cx', 20 + 320 * t); }; } };                              // the moment t, from 0 to 1
```
