# Stickwell

A Claude skill that builds interactive websites that teach a topic so that people remember it and can use it.

Give it a subject, or your own notes, slides, papers or code. It plans a course, writes the lessons with questions and simulations, checks them in a browser, and leaves you a folder that opens with a double click.

<p align="center">
  <img src="docs/images/satellite.gif" width="560" alt="A simulation in which a cannon 400 km above the Earth fires at rising speeds. The first two balls hit the ground, the third goes round in a circle, the fourth in a long ellipse.">
</p>
<p align="center"><em>From a one-lesson site on why a satellite does not fall to Earth. The path is computed as you fire.</em></p>

[Showcase](#showcase) · [Installation](#installation) · [Usage](#usage) · [How it works](#how-it-works) · [What a site contains](#what-a-site-contains) · [Limits](#limits) · [Credits](#credits)

## Showcase

Every picture below is a screenshot of a site built with the skill.

### Simulations with a question to answer

<table>
<tr>
<td width="50%" valign="top"><img src="docs/images/chess-board.webp" alt="A chess board with a white king, a white pawn and a black king. Blue dots mark the squares from which the white king would win."><br><b>King and pawn endings.</b> Move a piece and the board says whether the position is won or drawn. The browser works out every position with best play.</td>
<td width="50%" valign="top"><img src="docs/images/chords.webp" alt="Twelve notes in a circle. The chord D is drawn as a triangle, and its note F sharp is marked as outside the key of C."><br><b>Finding chords by ear.</b> Pick a home note and a chord, hear them, and see which note falls outside the key.</td>
</tr>
<tr>
<td width="50%" valign="top"><img src="docs/images/health-studies.webp" alt="Twenty horizontal intervals around the true ratio of 1. One of them, in orange, misses it."><br><b>Judging health studies.</b> Run the same study 20 times when there is no effect, and watch for false alarms.</td>
<td width="50%" valign="top"><img src="docs/images/exposure.webp" alt="A camera simulator with sliders for shutter speed, aperture and ISO, a drawn cyclist and a light meter at zero."><br><b>Manual exposure.</b> Balance shutter speed, aperture and ISO for a moving cyclist in open shade.</td>
</tr>
</table>

### Questions that explain the mistake

A lesson asks before it explains. Each wrong answer gets a reply about the thought behind it.

<p align="center"><img src="docs/images/feedback.webp" width="620" alt="A multiple-choice question about relative risk, answered wrong. The page marks the right option and explains why the same percentage prevents far more cases in one group."></p>

### Worked examples, one step at a time

You open each step after you have tried it yourself.

<p align="center"><img src="docs/images/worked-example.webp" width="680" alt="A worked example from a database course with two of its four steps open."></p>

### Review that brings back what you missed

Questions return after a day, then after longer pauses. A mistake or an unsure answer comes back sooner.

<p align="center"><img src="docs/images/review.webp" width="680" alt="The review page of the health studies site, with ten questions due and the label “You missed this one”."></p>

### From one lesson to a whole course

This course on parallel programming in C++ has 16 lessons in five groups.

<p align="center"><img src="docs/images/course-map.webp" width="760" alt="The home page of a course on parallel programming, with a simulation of processor cores and a map of the lessons."></p>

### Light and dark, on a computer or a phone

<p align="center">
  <img src="docs/images/phone-home.webp" width="24%" alt="Home page of the satellite site on a phone, dark theme.">
  <img src="docs/images/phone-simulation.webp" width="24%" alt="The satellite simulation on a phone.">
  <img src="docs/images/phone-board.webp" width="24%" alt="The chess board on a phone.">
  <img src="docs/images/phone-question.webp" width="24%" alt="A question with its feedback on a phone.">
</p>
<p align="center"><img src="docs/images/parallel-dark.webp" width="620" alt="A simulation in the dark theme that shares 64 work items among four workers."></p>

## Installation

Clone the repository into the skills folder of Claude Code:

```bash
git clone https://github.com/MicheleFiladelfia/stickwell-skill.git ~/.claude/skills/stickwell
```

To install it for one project only, clone it into `.claude/skills/stickwell` inside that project. To update:

```bash
git -C ~/.claude/skills/stickwell pull
```

The checks need [Node.js](https://nodejs.org), version 22 or newer for those in the browser, and Chrome, Chromium, Edge or Brave. There are no packages to install. The agent also needs web access to verify facts.

## Usage

Ask in your own words, in any language. The site comes out in English unless you ask for another one.

| What you want | What to say |
|---|---|
| Learn a topic | `Make me an interactive lesson on why tides happen.` |
| Study from your own material | `Turn the PDFs in this folder into a course.` |
| Prepare for an exam | `I have an exam in three weeks. Here are my notes and last year's paper.` |
| Practise programming | `Teach me recursion in Python with exercises I can run.` |
| Extend a site | `Add a lesson on transactions to this site.` |
| Fix a site | `The answer to question 3 is wrong. Correct it and keep my progress.` |

You can also call it by name with `/stickwell`.

Before a new site it asks a few questions, such as what you know already and how much time you have, and shows you the path of lessons. It starts building when you approve. If you would rather not be asked, say so in the request.

When the site is ready, open `index.html`. On a Mac, `Open.command` starts it through a small local server, which the AI helper and most coding exercises need. `Open.bat` does the same on Windows.

## How it works

1. **Plan.** It reads your sources, settles what you should be able to do at the end, and proposes the path.
2. **Write one lesson.** Statements about the world need a source that the agent has opened. Numbers in the text are recomputed by a script.
3. **Check it.** Scripts look for broken questions and false rules, then open every page at two sizes in both themes. Where the tool allows it, a fresh agent that has not seen the lesson answers its questions.
4. **Repeat** for the next lesson.
5. **Hand over.** It tells you what you have and what you should not rely on.

The reasons behind the design, with their references, are in [learning-science.md](references/learning-science.md).

## What a site contains

- Ten kinds of question, among them multiple choice, numbers, sorting, ordering, pointing at a drawing and writing your own answer
- Simulations, step-by-step animations, diagrams and sounds
- Coding exercises with tests. JavaScript runs in the page, and other languages such as Python, SQL and C++ run on your computer
- Spaced review, a mixed quiz and progress saved in your browser
- A timed practice exam and a plan by day, when there is an exam
- Search, a glossary and settings for colours, fonts and text size
- An optional AI helper that explains a selected passage or checks an answer in your own words. You connect it with an API key, or with Claude Code, Antigravity or Codex on your own computer

A site is plain HTML, CSS and JavaScript, with no build step, no account and no tracking. Put it online at an `https` address and you can install it on a phone and use it offline.

## Limits

- The sites were tested by scripts and by AI readers. No study with real students has been done.
- An AI writes the lessons, so mistakes can remain. Each lesson lists its sources, and every question has a link to report a problem.
- Coding exercises in languages other than JavaScript run as real programs with your rights, without a sandbox. Do not start a site from somebody you do not trust with `Open.command` or `Open.bat`.
- A connected AI helper may cost money, and it receives the text of the section you are reading. [ai.md](references/ai.md) lists what is sent.

## Repository layout

```text
SKILL.md        where the agent starts
references/     one guide for each phase, read when it is needed
assets/starter/ the engine that is copied into every site
scripts/        checks for content, colours and pages
evals/          test requests with their graders
docs/images/    the pictures on this page
```

## Credits

The writing guide, [references/WRITING.md](references/WRITING.md), draws on:

- [humanizer](https://github.com/blader/humanizer) by Siqi Chen (MIT License). Four of the five before-and-after examples are quoted from it. Humanizer in turn draws on Wikipedia's [Signs of AI writing](https://en.wikipedia.org/wiki/Wikipedia:Signs_of_AI_writing).
- [stop-slop](https://github.com/hardikpandya/stop-slop) by Hardik Pandya (MIT License).
- *The Elements of Style* by William Strunk Jr. (1918, public domain), in the edition of [obra/the-elements-of-style](https://github.com/obra/the-elements-of-style). The example about the weather is quoted from it.
