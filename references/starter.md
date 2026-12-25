# The starter: formats, extension, testing

Read this when you build with `assets/starter`: plain HTML, CSS and JavaScript, no build step, no dependencies, nothing loaded from other servers (only an AI that the learner connects is contacted). It opens with a double click and runs on any static host. Over https it can be installed and works offline.

Contents
1. Start a site
2. Files
3. A lesson
4. Building blocks
5. Questions
6. Markup inside texts
7. Shared material
8. Simulations
9. The review
10. Look
11. Testing
12. After the release

## 1. Start a site

```
cp -R <skill>/assets/starter <new-folder>
```

1. `js/content/site.js`: name, key, title, lead, lanes, `map`, `apply`, code words.
2. `index.html`: `<title>`, description, the name in `.brand`, and one `<script>` line for each lesson, in the order of study, added when its file exists. The same name and description in `manifest.webmanifest`. Then `css/theme.css` and `icon.svg` ([design.md](design.md)), and `node <skill>/scripts/make_icons.mjs <new-folder>`.
3. Read the example for its rhythm and feedback, then delete it: `01-base-rates.js`, the lab in `js/labs.js`, the entries in `shared.js`, `heroLab` in `site.js`.
4. Write one lesson, then run `node <skill>/scripts/check_content.mjs <new-folder> --strict`. Errors are broken references, wrong numbers and missing parts. Warnings are weak feedback, dead or non-visual simulation controls, raw Markdown syntax, more than 200 words without an activity, sentences over 32 words, filler: repair them too, unless the text is better as it is. `--strict` exits non-zero on warnings as well, except those listed with a reason in `accepted-warnings.txt` beside the site.

Interface and lessons are in English.

## 2. Files

| File | What it holds |
|---|---|
| `js/content/site.js` | configuration, loaded first. `ai: false` leaves the AI out |
| `js/content/NN-name.js` | one lesson each, with its quiz and cards |
| `js/content/shared.js` | glossary, cases, practice exams, forms, recurring ideas |
| `js/labs.js` | simulations; split it when it grows |
| `js/core.js` | saved progress, text markup, formulas, code highlighting |
| `js/components.js` | building blocks, questions, charts, sliders |
| `js/memory.js`, `js/remind.js` | when something comes back, and how |
| `js/look.js`, `js/settings.js` | what the learner can change: colours, fonts, size, spacing, theme, exam, reminders |
| `js/ai.js`, `js/ai-prompt.js`, `local/ai.mjs`, `local/code.mjs` | the AI ([ai.md](ai.md)) and the local multi-language snippet runner |
| `js/app.js`, `css/style.css` | pages, structure and components |
| `css/theme.css` | the look: colour, headline face, corners |
| `manifest.webmanifest`, `sw.js`, `icon.svg`, `icon-*.png` | installing, offline use, icon. The pictures come from `make_icons.mjs`: [phone.md](phone.md) |
| `Open.command`, `Open.bat` | open the site by a double click, with the plan of the learner: [ai.md](ai.md) |

The files from `core.js` down to `style.css` are the engine, the same in every site. Do not edit them. Only if the user wants something that content cannot give, change them for this site and write it into the plan: `update_site.mjs` would replace it.

Lessons are data, without logic: a new kind of activity becomes a block that every lesson can use.

## 3. A lesson

```js
addLesson({
  id: 'laws',                              // not the name of a page: home, review, forms, lab, labs, test, progress, settings, glossary, main
  lane: 'basics', title: '…', mins: 40,
  short: 'one line for the map and the top of the lesson: topics, not results', idea: 'the lesson in two sentences, shown after the quiz',
  leads: 'the question this lesson leaves open, for the next one to answer',   // shown at the end, and as the reason to go on. Not in the last lesson
  needs: ['why'],                          // earlier lessons: their items appear in the warm-up
  goals: [['compute …', 'speedup']],       // [can-do, id of the section that teaches it, further ones]
  blocks: [ H('Heading', 'speedup'), P('…'), … ],
  quiz: [ { id: 'baseline', sec: 'speedup', …question } ],
  cards: [ { id: 'limit', sec: 'speedup', q: '…', a: '…' } ],
  challenges: [ { lab: 'curve', sec: 'speedup', q: '…', a: '…' } ],   // at least one per lesson with a LAB: brings the simulation back in review
  sums: [['what it is', 64, () => 80 / 125 * 100]],                    // numbers in the texts, with their unit left out: the checker recomputes them and looks for them there
  checked: 'YYYY-MM-DD',                                               // the day on which you compared the claims with their sources
  second: 'YYYY-MM-DD: who else opened the sources, how many, what was corrected',   // the second reader. Leave it out if there was none: the checker says so, and you tell the user
  claims: [['statement', 'speedup', 'Author (year), title, page', 'https://…', '“the words of the source that carry it”']],   // every statement about the world
  still: { real: 'why this section has nothing to move' },             // only where a simulation or animation is missing: a section, or lesson
  more: [['Title', 'https://…', 'what you find there']]
});
```

**Claims.** One line for each statement that could be false, with the section in which it stands. A book needs no address, but its page. A number in a claim also stands in the lesson. What you computed yourself is no claim: it goes into `calc`, `sums` or the `model` of a simulation. A statement that nobody could confirm: `['statement', 'section', '', '', 'where you looked']`, and the text of the section says “not confirmed” beside it, or the checker refuses. A source that you know of but could not open: name it, and begin the fifth place with “Not opened”; the page tells the learner. The fifth place quotes the words that carry the claim, in “…”, copied from the page that you opened (quotation marks inside it as ‘…’): `--links` looks for them there, and without a quote for the numbers. `claims: []` is for a lesson in which everything is defined, derived or computed. The learner can open the list at the end of the lesson, so name no private material in it when the site is public. The checker cannot judge whether a source says what you wrote.

`sec` is the section that explains the answer: a mistake links there. Progress is saved under the ids of sections, questions and cards.

## 4. Building blocks

| Block | Use |
|---|---|
| `H(text, id)`, `H3(text)` | section, smaller heading |
| `P(s)`, `UL(…items)`, `OL(…items)` | text |
| `TABLE(head, rows)` | comparison. Columns of numbers are set right; one that does not fit a phone scrolls, and its first column stays in view. Units in `head` keep it narrow, short words in the cells too: three columns of text fit a phone, five do not |
| `FORM('$…$', note)` | formula in LaTeX, with a note that names the symbols |
| `FIG({ src or svg, alt, cap, credit, w, h })` | picture or drawing. `alt` says what it shows, `cap` what to look at. In an `svg` string use `var(--ink)`, `var(--accent)`, `var(--t0)`; `w` limits its width. Letters of 11 pixels or more on a phone: with a `viewBox` 560 wide that is `font-size="20"` |
| `TIME`, `FLOW`, `TREE`, `BARS`, `LINES` | ready-made pictures, below |
| `SOUND([[name, sound], …], cap)` | things to hear side by side, also in a step of `EX`: a file, or `(ctx, t) => tones(ctx, t, ['C3', 'E3', 'G3'])`, which plucks notes (`{ gap: .4 }` one after the other, numbers are Hz). `cap` says what to listen for |
| `CODE(src)` | code without steps |
| `KEYP(s)` | the sentence to keep |
| `TRAP(title, s)` | the mistake that people really make |
| `EX({ title, given, steps: [[title, text or blocks]], end })` | worked example, one step at a time. A step can be a question, `[title, YOU({ … })]`: the learner does it, then the next one opens. Any kind but `make` |
| `ASK(question)` | “Predict before you read on” |
| `YOU(question)` | “Your turn”, after an example. With `vary`, a button gives another one after the answer. With a `write` question: in the learner’s own words |
| `WALK({ title, intro, code, steps: [{ h, lines: [1, [3, 5]], d }] })` | source and explanation side by side |
| `TABS([{ name, s, code }])` | variants of one thing |
| `LAB(id, { task: '…', … })` | a simulation. `task` stands above it, the other options go to its `mount` |
| `TRY({ title, cmd, files, intro, steps: [[word, text, what you see]] })` (leave the third out where the result is open) | something to do outside the site—can point to ready-to-use files in a `practice/` folder (distinct from in-site `make` snippets). Inside a section that has a question or a card, not under a heading of its own |
| `REAL([[where, what, url, name]], habit)` | real applications, in every lesson: who used the idea and what came of it. Each with a source in `claims` |
| `RAW(html)` | last resort; scripts do not run in it |

### Which form for which idea

Write only the content; the page draws it for every screen, for a screen reader, for paper and for the search. Look at the first column, take the form beside it, and do not design one. A drawing of your own (`FIG`) is for what has a shape or a place: an organ, a map, a circuit.

| The idea is | Form |
|---|---|
| two or more things, compared by the same features | `TABLE`, the features as columns |
| moments, phases, a history | `TIME([[when, what, sentence], …], cap)`. If every date can be read (`1789`, `14 July 1789`, `509–27 BC`, `3 h`), a line above it shows the distances to scale |
| a process, a chain of causes, a method | `FLOW([step or [step, sentence, word on the arrow], …], { cap })`: `'so'`, `'after a year'`, `'if it holds'` |
| a cycle, a feedback | the same with `loop: 'why it begins again'` |
| parts of a whole, kinds, a decision with branches | `TREE([name, note, [parts of the same form]], cap)`. In a decision the name of a branch is the answer: `'Yes, signed'` |
| sizes to compare | `BARS([[name, number], …], { unit, mark, cap })`. `mark`: the row that matters, from 0. `cap` or the sentence above says what is measured, and of what |
| shares of one thing | the same with `whole: true` |
| a course, a trend, two laws side by side | `LINES({ x, y, series: [[name, [[x, y], …] or x => y], …], from, to, cap })`; a third element `true` draws a dashed line, for a limit |
| a process that the learner steps through, or amounts that change with each step | `LAB` with `STEPS` (section 8) |
| a result that depends on one to three quantities | `LAB` with `SLIDERS` (section 8) |

One picture for one idea, at most seven elements, and beside it a sentence or a question that uses it. `{#1|words}` (section 6) works inside them.

A new block needs a constructor, a case in `renderBlock`, its style, and, if the learner does something in it, its name in `ACTIVE` in the checker.

## 5. Questions

```js
{ q, opts: ['right', 'wrong', 'wrong'], a: 0, no: ['', 'about 1', 'about 2'], why }    // shuffled; keep: true leaves the order
{ q, num: 69.2, calc: () => 18 / 26 * 100, tol: 1, unit: '%', no: [[90, 'how people get 90']], why }   // reads 0,5  0.5  30,000  5/16  3 × 10^8. Ask for the quantity itself: “Which shutter speed?” with num: 1 / 250, not for “N in 1/N”
{ q, text: 'A', also: ['A major'], no: [['Am', 'why not minor']], why }                   // type a word, a name, a symbol; exact: true if capitals count
{ q, code, lines: [3], no: { 2: 'about line 2' }, why }                                 // click the line
{ q, code, lines: [2, 5], all: true, no: { 4: 'why 4 is fine' }, missed: { 5: 'what 5 does' }, why }   // mark every line that is wrong, risky, …
{ q, order: ['first', 'second', 'third'], extra: ['does not belong'], no: { 'does not belong': 'why' }, prose: true, why }   // two attempts
{ q, code: 'x = ①', fill: [['right', 'wrong']], no: { wrong: 'why not' }, why }         // gaps ① to ⑥, the right one first
{ q, sort: ['Group A', 'Group B'], items: [['a case', 0, 'why it is an A'], …], why }   // four or more cases that look alike
{ q, fig: { svg or src, alt }, spots: [[24, 50, 'Valve'], …], a: 0, no: ['', 'about 1'], why }   // places in percent of width and height; a fourth element says where it is, for people who cannot see: 'left of the pump'
{ q, make: 'function sum(xs) {\n}', lang: 'js', setup: '', tests: [['sum([1, 2])', 3], …], solution: '…', why }   // small snippet, desktop-only. lang: js (default, in-browser), ts, py, sql, cpp, c, java, go, rust, ruby, bash, or custom via SITE.runners + harness
{ q, write: 'SELECT ', solution: 'SELECT …', points: ['joins on the customer id', …], why }   // anything the page cannot run: a query, a clause, a formula, a paragraph
```

- `hint` works everywhere: a question that leads towards the answer. `sound` too, for whatever has to be recognised by ear, a chord, a word, a heart murmur: a file, `'audio/x.mp3'`, or `(ctx, t) => { … }`, which makes it with Web Audio, most easily with `tones`. `code` can accompany every kind that does not use it itself, except `spots`; `fig` goes with options.
- `calc` is the same number as a computation. The checker compares the two, so a typing error cannot survive.
- `vary: r => ({ q, num, no, why, … })` makes the question again each time it is asked, with `r.int(a, b)`, `r.pick([…])` and `r.shuffle([…])`. Use it for every method in quizzes and “your turn”: numbers, but also the scale to build, the sentence to parse. Return everything that contains the numbers. The checker tries 300 versions, also for wrong answers that happen to be right.
- A test of `make` can check the method: `['/power\\(/.test(String(power).split("{").slice(1).join())', true, 'it calls itself']`. The third part is what the learner reads.
- `prose: true` beside `code`, in questions and in `WALK`, shows a contract, a poem or a letter as a text with numbered lines instead of a program. Keep one clause to a line.
- **In the learner’s own words there is one form, `write`**: in the text, in the quiz, wherever somebody explains, justifies or decides.
- `order` and `write` automatically treat text containing LaTeX or markup (`$…$`, `‹…›`, `**…**`) as prose rather than code; set `prose: true` or `false` explicitly whenever a prompt mixes text and code.
- `make` accepts numbers, strings, lists and objects as results, with a tolerance of `1e-9` for numbers (C: no lists; C++: no objects; Bash: text and exit codes). JavaScript runs directly in a browser Web Worker; other languages (`ts`, `py`, `sql`, `cpp`, `c`, `java`, `go`, `rust`, `ruby`, `bash`, or your own in `SITE.runners`: `lua: { ext: 'lua', run: ['lua', '{file}'] }`, with `compile` if needed, and a `harness` on the question that holds `{{CODE}}` and prints `PASS 0` or `FAIL 1 what it gave` for each test) run locally through `local/code.mjs` when the site is opened with `Open.command` / `Open.bat`. That code is a real program with the rights of the user, not in a sandbox: say so when a site has such exercises, and that a site from somebody they do not trust is not opened this way. On phones and touch devices `make` shows the tests, a skip and the solution instead of the editor, and the quiz and the review leave it out there. Without the local program, the learner of another language compares with the solution and says whether theirs does the same. `check_content.mjs` verifies both starter failure and solution pass across all installed runtimes (warning cleanly if a compiler/runtime is missing). For non-executable prompts or conceptual explanations, use `write`: the learner writes, compares with your version and ticks the points; a connected AI can check it. Each point has to be visible in the text, and says what does not count (“a number of rounds, not ‘reasonable’”). What the learner wrote is kept on the progress page, to copy or save. `order`, `fill` and `lines` prepare for it, they do not replace it.
- Put `spots` beside the labels of a drawing, not on them, and leave the answer out of the drawing.

## 6. Markup inside texts

`‹code›` · `$formula$` · `**bold**` · `*italic*` · `[[term]]` or `[[term|shown words]]` for the glossary · `{lesson:section|words}` or `{lesson|words}` for links. After a link the learner gets a button that leads back. `{#1|words}`, and `\\hue{1}{…}` in a formula, underline a part in the colour `TC(1)` of a drawing: [design.md](design.md), section 4. HTML also works in texts, so write `&lt;` for a literal `<` outside `‹…›`. Do **not** use Markdown backticks `` `…` `` (use `‹…›`) or `$$…$$` (use `$…$` inline or `FORM('$…$', note)` for a display formula): `check_content.mjs` warns on both.

**Formulas** are a subset of LaTeX, turned into MathML without a library: Greek letters, `\frac \binom \sqrt`, `^ _ '`, `\sum \prod \int \lim`, `\left( … \right)`, `\vec \hat \bar \dot`, `\mathbf \mathbb \mathcal \text`, arrows and relations, and the environments `matrix pmatrix bmatrix vmatrix cases aligned`. An unknown command is an error in the checker. In a JavaScript string every backslash is written twice: `'$\\frac{1}{n}$'`. Amounts such as $5 and $10 stay as they are.

## 7. Shared material

The comments in `js/content/shared.js` give the formats of `GLOSSARY` (`{ term, lesson, def, aliases: [] }`), `CASES`, `ROSETTA` (one idea in several forms) and `IDEAS`. An empty list removes its page from the menu. An alias that differs from its term only in capitals counts as a duplicate.

**Practice exams** (`EXAMS`), only for somebody who has an exam: all tasks at once, a clock, no answers until it is handed in. Then the learner gives the points with the solution beside their own text, and the sections of the tasks that lost more than half of them come back the next day. Take form, time, points and rules from the past paper, and let `points` say what earns them, as the teacher grades: only what the task asks for, so that a perfect answer gets all of them. Every task is new: other numbers, another situation.

```js
EXAMS.push({ id: 'mock', title: 'Practice exam', mins: 90, note: 'No books. A calculator is allowed.', tasks: [
  { q: 'Find all keys of R(A, B, C) with A → B and B → C, and show the closures.', pts: 6, points: [['computes the closure of A', 3], ['says why no other key exists', 3]], solution: '…', at: [['keys', 'closure']] } ] });   // also story: [blocks], code. at: what to read again
```

**Cases** are the milestones of the course: when all lessons named in `ideas` are done, the case becomes the next step on the home page, before the next lesson. `at: ['lesson', 'section']` on a step says what it needs: a mistake there brings that section back tomorrow. The sources of a case stand in `claims` of the last lesson that it needs. A case below 60% is offered once more after three days.

When everything is done, the home page shows every goal with what the answers say about it. Write `CASES` and `IDEAS` last, when you know what really returns.

## 8. Simulations

```js
LABS.curve = { title: '…', lesson: 'laws', blurb: 'the question, in one or two sentences',
  model: 'what it computes and from where, what it leaves out, which numbers are invented',              // stands below it, also with STEPS and SLIDERS
  mount(host, opts) { let p = 4; const out = el('div', { role: 'status' });
    const draw = () => { out.replaceChildren(kpis([[fmt(speedup(p)), 'speedup']])); };
    host.append(el('div', { class: 'ctl' }, sliderEl('Workers', { min: 1, max: 64, value: p, set: v => { p = v; draw(); } })), out); draw(); } };
```

All scripts of a site share one scope: put the helpers of a simulation inside its `mount`, or in a block `{ … }`, or a name such as `line` or `pick` collides with the engine and nothing loads.

**Choose the right tool:** `STEPS` and `SLIDERS` are convenience shortcuts, **not** a ceiling. Writing custom visual `mount(host, opts)` simulations tailored specifically to the subject—using SVG, Canvas, interactive grids, `traceEl`, `ganttEl`, `playEl`, `.split`, `segEl` broken-vs-correct toggles, and reusable `opts` presets—is **strongly recommended** whenever the idea is spatial, geometric, structural, comparative, or has a visible failure mode. Use `STEPS` for simple discrete step sequences, and `SLIDERS` only for pure curve trade-offs where *every* slider moves the plotted curve, marker, or dynamic `limit: [v => …, 'label']`.

```js
LABS.water = STEPS({ title, lesson, blurb, flow: ['Sea', 'Vapour', 'Cloud', 'Rain'], loop: true,      // the place that moves on: number of the step, or several
  frames: [['1', 0, 'what happens here'], ['2', [1, 2], '…']] });                                      // [name of the moment, place, sentence]
LABS.hares = STEPS({ title, lesson, blurb, label: 'Year', unit: 'thousand', bars: ['Hares', 'Foxes'], // or values that change
  frames: [['1900', [30, 4], 'Food for all: the hares multiply.'], …] });
LABS.loan = SLIDERS({ title, lesson, blurb,
  inputs: { rate: ['Interest rate', 0.5, 10, 3, 0.1, '%'], years: ['Term', 5, 40, 20, 1, 'years'] },  // name, least, most, start, step, unit
  results: [['a month', v => pay(v.rate, v.years), '€', 0]],                                          // name, formula, unit, decimals
  plot: 'years',                                                                                      // draws the first result along this input; after a change the first curve stays, dashed
  limit: [900, 'what you can pay'],                                                                   // optional: a constant number or a function v => number drawn as a dashed line
  say: v => v.years > 25 ? '**A long term** …' : '…' });                                              // what this state means
```

Helpers for your own: `el(tag, attributes, …children)`, also for `svg` and what is in it, `sliderEl(label, { min, max, step, value, set, show: x => x + ' %' })`, `selectEl(label, [[value, text], …], value, set)`, `segEl([[value, text], …], value, set, label)` (choice of a few), `kpis([[number, label], …])`, `lineChart(host, () => ({ series, xl, yl, ymax, label, mark }))`, `ganttEl` (bars over time) and `traceEl` (one program or two actors, step by step, with their state, such as a call stack), `playEl(n, i => { draw step i; return 'what happens now'; }, { label, show, ms })` (any animation, with play, pause, steps and slider): formats above their code in `components.js`, `fmt`, `clamp`, `shuffle`, `TC(i)` (colour of thing number i). Class `verdict`, with `good`, `bad` or `warn`, holds the sentence that says what the state means. `onLeave(f)` stops timers when the page changes.

`verdict` and other texts of your own go through `md()`: `el('div', { class: 'verdict', role: 'status', html: md('**Balanced.** …') })`. Set with `textContent`, the asterisks stay visible.

**Letters on a phone.** The drawing shrinks to about 310 pixels, and its letters with it: `font-size="14"` in a `viewBox` 800 wide is 5 pixels there. So draw for the phone, with a `viewBox` about 360 wide and letters of 13 to 15, and put two such drawings, or a drawing and its numbers, into `.split`: beside each other on a computer, under each other on a phone. The checker computes the size. Text in HTML stays at 13 pixels or more.

Add a simulation together with its lesson: one that names a lesson which does not exist yet leaves every page empty. Keep the model separate from the drawing: a pure function from parameters to numbers can be tested with Node. `el('div', { class: 'split' }, visual, panel)` makes the two columns.

## 9. The review

The quiz finishes a lesson, if it went well (60%) or once the missed questions were answered right too, and so does the button “Mark as done”. Then all its items are on the calendar: cards return after one day, the others within the following days. Then:

- A goal is “remembered” on the progress page once every quiz question of its sections was known again on a later day, without doubt. Before that the page says that there is no proof yet, and after a mistake “Read again”. It looks at the sections that the goal names, `[text, section, section]`: name every section that has questions.
- A right answer multiplies the pause by about 2.5, and this factor adapts to each item (1.5 to 3). The longest pause is 180 days.
- A wrong answer in the review returns in the same session, and again the next day. Once it is known then, the pause goes on from a quarter of what it was. In a lesson quiz a wrong answer returns tomorrow.
- Answering again on the same day does not lengthen the pause. An early answer counts only for the days that have passed.
- “Memory” is an estimate: 90% on the due day, then falling along a power curve.
- With “Not sure”, with a hint, or on the second try, a right answer returns tomorrow. So does a `write` answer with 60% of its points or more, but not all; below that it is a miss. If it is right again, the old pause goes on, slowly while the doubt lasts. The progress page compares both feelings with the results, after ten answers. The question can be switched off in the settings.
- What is missed three times in one session rests until tomorrow. What is missed on four days in a row rests for a week, and the site sends the learner back to the section: asking again does not repair an explanation. Missed twice more after that, it rests for three weeks, then for two months.
- The items of a section take turns. A right answer recalls the idea of its section, so the others wait, at most twice their own pause. A card makes only other cards wait: knowing the sentence does not show that a new case is solved. After a break, when more than two days of review are waiting, each section first gets one question. If it is known, the others wait again; if not, they come the next day.
- The daily limit is 20 items (10 or 40 on request), the weakest first, neighbours from different lessons. Only due items count towards it, not the quiz of a new lesson. When more than two days of review are waiting, the site advises to do them before a new lesson.
- A question with `vary` returns with other numbers. No label says which lesson a question comes from until it is answered.
- While reading, a small card sometimes asks about an earlier lesson, at a pause between two sections, at most every 12 minutes. It waits as a button and covers nothing. Three refusals in a row silence it until tomorrow. It shares its clock with the questions of the AI, so that only one of them asks.
- **An exam** is optional: the learner enters its date in the settings. The pauses stay as they are, and in the last 3 to 14 days, depending on how much was studied, everything comes once more, even if its pause is longer. Above what fits into two weeks, one question for each section. After the exam, or without the date, the review is the usual one: no saved date was changed. As soon as there is a date, the page makes a plan by day (`ownPlan` in `memory.js`): the unread sections of each open lesson in parts that fit into the minutes a day, each case after its lessons, a mixed quiz before the exam. It says what does not fit. A connected AI can make another one that follows wishes: [ai.md](ai.md).
- The minutes beside a section are worked out from `mins` of the lesson, by what there is to read and to do (`sectionMins` in `memory.js`): there is nothing to write.
- In **Test yourself**, **Only lessons I’ve done** is checked by default across Mixed quiz, Explain it yourself, and Cases, so learners are not tested on unstudied material unless they turn it off.
- Progress stays in the browser. It can be saved to a file and merged again: the exam and its plan come along, and with two different dates the page asks which one counts. “Reset progress” also deletes the settings and a saved AI key. A calendar file reminds the learner when the site is closed.

These are the defaults of the engine, in `memory.js` and `remind.js`.

## 10. Look

`css/theme.css` holds the colour, the headline face and the corners, and is the only file to edit for the look: see [design.md](design.md). The learner can change colours, fonts, size and spacing for themselves in the settings. Light or dark is at the bottom of the menu, on a phone also in the settings. Lightness stays fixed, so contrast holds for every choice: `check_theme.mjs --all-hues` proves it after a change of `style.css`. Your look is what they start from and can return to. A lane can take another colour than its position: `lanes: { waves: ['Waves', 5] }` uses `--t5`.

## 11. Testing

`check.mjs` does this. Its part for the browser alone: `node <skill>/scripts/browser_check.mjs <site> --shots <folder>`. It needs Node 22 and a Chrome, Chromium, Edge or Brave on this computer, nothing else. It runs `page_check.js` on every page at 1280 and 375 pixels, light and dark, then moves the dates back by a week and says what the review asks, and it saves pictures. Exit code 2 means that no browser started: then do the rest of this section by hand. Otherwise only “By hand” is left.

**Without it**, serve the folder and open it in a browser that you can control. Some embedded previews show an empty page for `file://`, because they do not load the other files.

```
python3 -m http.server 8000 --bind 127.0.0.1 --directory <folder>
```

**Every page.** Run the text of `scripts/page_check.js` in the page once (if it is too long for your tool, copy the file beside `index.html`, run `(0, eval)(await (await fetch('page_check.js')).text())`, and take it away afterwards), then `await pageCheck()` at about 1280 and 375 pixels, light and dark. It visits every page, answers every question except written code, and moves every control of every simulation to both ends. It reports: a home page that does not open with the learning path, wider than the screen, a lost focus, headings, elements without a name, targets below 24 pixels, contrast, pictures, errors, and words such as NaN or undefined. Saved progress stays as it was.

**By hand.** One right and one wrong answer for each kind of question, one lesson with the keyboard alone, and a look at the screenshots.

**A week later.** Finish a quiz, then move the saved days back and reload. The review, the warm-up and the badge in the menu should have something to say:

```js
const s = JSON.parse(localStorage.getItem(SITE.key)), D = 7;
for (const c of Object.values(s.cards)) { c.due -= D; c.last -= D; }
for (const o of [s.learn, s.done, s.weak, s.tried]) for (const k in o) if (o[k]) o[k] -= D;
s.days = Object.fromEntries(Object.entries(s.days).map(([d, n]) => [d - D, n])); s.rem = undefined;
localStorage.setItem(SITE.key, JSON.stringify(s)); location.reload();
```

Do this in a test browser: it changes the progress that is stored there.

**Every lesson as a reader.** `blind_test.mjs`, described in [lesson-design.md](lesson-design.md), section 10.

## 12. After the release

Below each explanation, on each card and at the end of each lesson the learner can note a problem. The progress page turns the notes into one report, together with the goals and questions that went wrong, to paste into a chat: section 9 of [SKILL.md](../SKILL.md) says what to do with it.

- Never change `SITE.key`, and never give an old id to a new question: people would lose their progress, or get credit for something they never answered.
- A key or a text that was wrong: correct it, and give the question or card `fixed: '2027-01-11'`, the day of the correction. What people answered before that day is dropped, and it is asked again the next day. A question in the text needs none: its answers are not kept. Not for a mere rewording.
- Rewording, moving and adding is safe. Learners who have already finished a lesson receive its new items automatically.
- Changing the id of a section breaks links to it from outside.
