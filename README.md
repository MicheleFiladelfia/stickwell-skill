<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/hero-dark.png">
  <img src="docs/images/hero.png" width="100%" alt="The word Stickwell beside the sentence: Turn a topic, a PDF or a codebase into a learning site that sticks. On the right, a blue memory curve drops steeply, jumps back to the top at each of four orange review points and falls more slowly each time, ending high, while a dashed grey curve without review falls to near zero.">
</picture>

Stickwell is an agent skill. Give it a subject, a PDF, your lecture notes or a codebase, and it builds a small website that teaches it: worked examples, questions that explain your mistakes, simulations you predict before you run, and a review that brings each idea back just before you would forget it.

You get a folder that opens with a double click. No account, no server, no tracking.

[See it](#four-sites-from-one-request-each) · [Install](#install) · [Use it](#use-it) · [How it works](#how-it-works) · [What a site has](#what-a-site-has) · [How it was tested](#how-it-was-tested) · [Limits](#limits) · [Credits](#credits)

## Four sites from one request each

These came from the training runs described [below](#how-it-was-tested). Each request was a single message, and the agent was told not to ask anything back. Two started from a PDF, two from nothing but web research.

<img src="docs/images/test-sites.png" width="100%" alt="The home-page covers of four sites built by the skill during testing: two shops receiving the same gold coin (How Bitcoin works, from the Bitcoin whitepaper PDF), three phones with one gone dark and a message in flight (Paxos, from Paxos Made Simple for an exam), a guitar with two notes rising (Intervals by ear, from web research, with sound), and a hand lifting coins out of a savings jar (Saving for 30 years, from web research with Italian figures). Each cover has its title, source, lesson count and the question it asks.">

| The request | What came back |
|---|---|
| *"Here's the Bitcoin whitepaper. I want to really get how it stops double spending, and follow the attacker math in section 11. High-school maths, not a programmer."* | 3 lessons. You compute the paper's section 11 probabilities yourself, with new numbers each time, and every value in the paper's tables is recomputed. Simulations: a real SHA-256 hasher, a chain you can tamper with and mine again, a race between an attacker and the honest chain. |
| *"Paxos Made Simple is on my exam on 20 January. We have to trace runs with failures and explain why it never chooses two values."* | 3 lessons and a timed practice exam. Most questions are traces of a new random run, answered by a model of the protocol that was checked on 300,000 runs. One simulation lets you break one rule at a time and watch two values get chosen. |
| *"I play guitar from tabs. Teach me to hear thirds, fourths, fifths, the octave and the tritone. Find your own sources."* | 4 lessons with a plucked-string sound made in the browser, in tune to a fraction of a cent. Every ear question plays a new interval from a new note, and a miss plays what you heard beside what you chose. |
| *"I'm 28 in Italy, saving €300 a month. My bank pushes its funds. Teach me compound growth, inflation and fund costs, with real current figures."* | 3 lessons with calculators, Istat and Eurostat inflation figures with their dates, ESMA data on fund costs, and a final case that reads a bank's fund document and works out what to ask. |

### Earlier sites

From a single lesson on satellite orbits to a 16-lesson course on parallel programming in C++:

<img src="docs/images/tour.webp" width="100%" alt="A tour of four sites in five stops along one line. A cannon fires a satellite into orbit, a question is answered wrong and explained, a king moves to a winning square on a chess board, chords are tested against a key, and a missed question comes back and is answered.">

<img src="docs/images/sims.webp" width="100%" alt="Move a slider and see what changes. Two simulations: twenty runs of one health study with a single false alarm, and a camera with shutter speed, aperture and ISO.">

<img src="docs/images/course.webp" width="100%" alt="One lesson or a course of sixteen. The home page of a course on parallel programming in C++, with a simulation and a map of the lessons.">

<img src="docs/images/phones.webp" width="100%" alt="The same lesson fits your phone. Three phones in the dark theme show the satellite site and the chess board.">

## Install

Stickwell follows the open [Agent Skills](https://agentskills.io) format. Clone it into your agent's skills folder, and update it later with `git pull`.

Claude Code:

```bash
git clone https://github.com/MicheleFiladelfia/stickwell-skill.git ~/.claude/skills/stickwell
```

Agents that read `~/.agents/skills` (Antigravity, Codex and others):

```bash
git clone https://github.com/MicheleFiladelfia/stickwell-skill.git ~/.agents/skills/stickwell
```

For one project only, clone into `.claude/skills/stickwell` or `.agents/skills/stickwell` inside it. Tested in Claude Code and Antigravity.

**What the checks need:** [Node.js](https://nodejs.org) 22 or newer, and no npm packages. The check of every page in a browser also needs Chrome, Chromium, Edge or Brave. Without a browser, or without web access to open sources, the checks still run, and the final step lists in plain words what could not be checked, so you know what to look at yourself.

## Use it

Ask in any language. In Claude Code you can also type `/stickwell`.

| You want to | Say something like |
|---|---|
| Learn a topic | `Make me an interactive lesson on why tides happen.` |
| Study your own material | `Turn the PDFs in this folder into a course.` |
| Prepare for an exam | `I have an exam in three weeks. Here are my notes and last year's paper.` |
| Practise code | `Teach me recursion in Python with exercises I can run.` |
| Add to a site | `Add a lesson on transactions to this site.` |
| Fix a site | `The answer to question 3 is wrong. Correct it and keep my progress.` |

Before it builds a new site, it asks up to four short questions, each with the answer it would assume, so "ok" is a full reply. Then it shows the lessons it plans and waits for your yes. Say *"just decide"* and it skips both.

The site is in English unless you ask otherwise, or your request is plainly about your own country in your own language. Then the lessons and the whole interface are in that language.

**Open the finished site** by double-clicking `index.html`. To connect the optional AI tutor to Claude Code on your computer, or to run exercises in languages other than JavaScript, open it with `Open.command` (Mac), `Open.bat` (Windows) or `sh Open.sh` in a terminal (Linux) instead.

## How it works

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/how-it-works-dark.png">
  <img src="docs/images/how-it-works.png" width="100%" alt="Five steps joined by a line: 1 Plan the path, 2 Write one lesson, 3 Check it, 4 Next lesson, 5 Hand over, each with a small icon and a one-line description. A curved arrow labelled one lesson at a time loops from step 4 back to step 2.">
</picture>

The skill never writes a whole course and checks it at the end. Each lesson is checked before the next one starts, so a mistake found in lesson 1 is not repeated in lesson 2.

**The check has two halves.** Scripts read every lesson: they recompute each number the text states, try every rule on all its cases, open each source to find the quoted words, and test contrast, the phone layout and every page in a headless browser. Then fresh agents that have not seen the lesson being written read it the way a learner would. One answers each review question cold, with no lesson in front of it. One answers part by part from the text alone. One tries to prove each claim false.

**How often the fresh readers come** depends on the size of the site: after every lesson for one to three lessons or an exam, and after lesson 1 and then in groups for four or more. You can ask for a single review at the end to save time.

The research behind these choices, with its sources and where the evidence disagrees, is in [docs/learning-science.md](docs/learning-science.md).

## What a site has

- **Ten kinds of question**, each with feedback written for the mistake you made: multiple choice, numbers, short text, sorting into groups, putting steps in order, filling gaps, clicking the line where something fails, pointing at a place in a drawing, writing in your own words, and runnable code.
- **Simulations and animations** with a task, a prediction you commit to first, and a sentence that says what the current state means and what the model leaves out.
- **Questions that change.** Practice and review draw new numbers or a new case each time, so you learn the idea and not the answer.
- **Spaced review.** Every question you answered comes back after a growing gap, and the progress page shows which goals you remembered on a later day.
- **Exam mode**, when there is an exam: a timed practice paper with points, and a plan for each day until the date.
- **Code exercises.** JavaScript runs in the page. Python, SQL, C++, Rust, Go and others run on your computer through `Open.*`.
- **An optional AI tutor** that explains a passage or checks a written answer, with your own API key or a local Claude Code, Antigravity or Codex.
- **Optional sync** of your progress between computer and phone through one secret GitHub Gist. It needs a GitHub account and token. Nothing else does.
- **Static files only**: HTML, CSS and JavaScript with no build step, both themes, readable down to 375 pixels, and usable offline once it is online over `https`.

## How it was tested

The skill was improved on four training requests and then judged on four topics it had never seen, so that the result says how it does on new work, not on the cases it was tuned for.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/results-dark.png">
  <img src="docs/images/results.png" width="100%" alt="Dumbbell chart of blind scores out of 10, original skill against the improved one, on four new topics: PageRank from a PDF 8.7 to 9.0, search ad auctions from a PDF 8.3 to 9.0, sourdough from web research down from 8.5 to 7.8, SQL for analysts from web research 7.8 to 8.2. Below, automatic checks passed went from 22 to 34 out of 36, and the judges' yes/no checks from 27 to 30 out of 32.">
</picture>

- **A list of checks written first.** Seventeen yes/no checks were fixed before any run: nine that scripts test (questions that stand alone, right answers that are not the longest, predictions that are collected, a short hand-over) and eight that a judge answers (the request is covered, five key claims are right, the learner practises with new cases).
- **Training, part by part.** Each round tested only the part a change touched, such as the closing message or one simulation, on the training requests, until every check passed on them.
- **The verdict, blind.** The original skill and the improved one each built a site for four new requests: PageRank and search ad auctions from their papers, sourdough and SQL from web research. Judges saw the two sites of each topic under neutral names, in random order, and never the key. The improved skill won three of four. On sourdough the original was judged better: it built six simulations against three and taught the water temperature that gives a target dough temperature.

These are single runs graded by AI judges, and the sites are not in this repository, so read them as a direction, not a measurement. Every score, what failed and what changed are in [evals/RESULTS.md](evals/RESULTS.md). `node evals/engine_test.mjs` runs the 83 tests of the engine and the checks.

## Limits

- An AI writes the lessons. The checks catch a lot, but errors can still get through: every lesson lists its sources, and every question has a link to report a problem.
- Exercises in languages other than JavaScript run on your computer with your permissions, outside any sandbox. Open a site you did not make with `index.html` only, never with `Open.command`, `Open.bat` or `Open.sh`.
- A connected AI tutor may cost money, and it receives the section you are reading ([references/ai.md](references/ai.md)).
- The sync token is kept in the browser's `localStorage`, where any other page on the same origin can read it, for example other repositories under `you.github.io`. Use a fine-grained token that can only touch Gists.

## Inside the repo

```text
SKILL.md                what the agent reads first: the phases and the rules
references/             guides it reads when a phase needs them
assets/starter/         the site engine, copied into every new site
assets/course-plan.md   the plan that sits beside each site
scripts/                the checks, the blind reader, icons, engine updates
evals/                  engine tests, behaviour cases, trigger queries, results
docs/                   the research notes and the images on this page
```

## Credits

The writing guide ([references/WRITING.md](references/WRITING.md)) draws on [humanizer](https://github.com/blader/humanizer) by Siqi Chen (MIT), [stop-slop](https://github.com/hardikpandya/stop-slop) by Hardik Pandya (MIT), and *The Elements of Style* by William Strunk Jr. (1918, public domain, via [obra/the-elements-of-style](https://github.com/obra/the-elements-of-style)). The images on this page are set in Atkinson Hyperlegible, by the Braille Institute (SIL Open Font License).

## License

[MIT](LICENSE). Third-party notices are in [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).
