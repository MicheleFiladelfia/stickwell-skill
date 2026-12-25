<img src="docs/images/tour.webp" width="100%" alt="A tour of four sites in five stops along one line. A cannon fires a satellite into orbit, a question is answered wrong and explained, a king moves to a winning square on a chess board, chords are tested against a key, and a missed question comes back and is answered.">

# Stickwell

An agent skill that builds interactive websites that teach a topic so that people remember it and can use it.

Give it a subject, or your own notes, slides, papers or code. It plans a course, writes the lessons with questions and simulations, checks them in a browser, and leaves you a folder that opens with a double click.

[Showcase](#showcase) · [Installation](#installation) · [Usage](#usage) · [How it works](#how-it-works) · [What a site contains](#what-a-site-contains) · [Limits](#limits) · [Credits](#credits) · [License](#license)

## Showcase

The recording above and the pictures below show real sites built with the skill.

<img src="docs/images/sims.webp" width="100%" alt="Move a slider and see what changes. Two simulations: twenty runs of one health study with a single false alarm, and a camera with shutter speed, aperture and ISO.">

Each simulation has a task, and says in a sentence what its current state means. It also names what the model leaves out.

<img src="docs/images/course.webp" width="100%" alt="One lesson or a course of sixteen. The home page of a course on parallel programming in C++, with a simulation and a map of the lessons.">

This course on parallel programming in C++ has 16 lessons in five groups. The one on satellite orbits is a single lesson.

<img src="docs/images/phones.webp" width="100%" alt="The same lesson fits your phone. Three phones in the dark theme show the satellite site and the chess board.">

Every site has a light and a dark theme, and works on a screen 375 pixels wide.

## Installation

Stickwell follows the open [Agent Skills](https://agentskills.io) format, so installing it means cloning this repository into the folder where your agent looks for skills.

**Claude Code**

```bash
git clone https://github.com/MicheleFiladelfia/stickwell-skill.git ~/.claude/skills/stickwell
```

**Antigravity, Codex and other agents that read `~/.agents/skills`**

```bash
git clone https://github.com/MicheleFiladelfia/stickwell-skill.git ~/.agents/skills/stickwell
```

The documentation of [Gemini CLI](https://geminicli.com/docs/cli/skills/), [Cursor](https://cursor.com/docs/skills) and [GitHub Copilot](https://docs.github.com/en/copilot/concepts/agents/about-agent-skills) names the same folder. So far Stickwell has built sites in Claude Code and Antigravity. It has not been tried in the others.

To install it for one project only, clone it into `.claude/skills/stickwell` or `.agents/skills/stickwell` inside that project. To update, run `git pull` in the folder you cloned.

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

In Claude Code you can also call it by name with `/stickwell`.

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

- Ten kinds of question, among them multiple choice, numbers, sorting, ordering, pointing at a drawing and writing your own answer. A wrong answer gets an explanation of the mistake
- Simulations, step-by-step animations, diagrams and sounds
- Coding exercises with tests. JavaScript runs in the page, and other languages such as Python, SQL and C++ run on your computer
- Spaced review that brings missed questions back sooner, a mixed quiz and progress saved in your browser
- A timed practice exam and a plan by day, when there is an exam
- Search, a glossary and settings for colours, fonts and text size
- An optional AI helper that explains a selected passage or checks an answer in your own words. You connect it with an API key, or with Claude Code, Antigravity or Codex on your own computer

A site is plain HTML, CSS and JavaScript, with no build step, no account and no tracking. Put it online at an `https` address and you can install it on a phone and use it offline.

## Limits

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

## License

[MIT](LICENSE). The notices for the works quoted in the writing guide are in [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).
