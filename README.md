<img src="docs/images/tour.webp" width="100%" alt="A tour of four sites in five stops along one line. A cannon fires a satellite into orbit, a question is answered wrong and explained, a king moves to a winning square on a chess board, chords are tested against a key, and a missed question comes back and is answered.">

# Stickwell

An agent skill that turns any topic, PDF, lecture notes, or codebase into an interactive learning site — built so what you study actually sticks.

It plans a course, writes lessons with worked examples, questions, and simulations, verifies them in a real browser, and hands you a self-contained folder that opens with a double click.

[Showcase](#showcase) · [Install](#install) · [Usage](#usage) · [How it works](#how-it-works) · [What you get](#what-you-get) · [Limits](#limits) · [Credits](#credits) · [License](#license)

## Showcase

The tour above and the pictures below show real sites built with Stickwell:

<img src="docs/images/sims.webp" width="100%" alt="Move a slider and see what changes. Two simulations: twenty runs of one health study with a single false alarm, and a camera with shutter speed, aperture and ISO.">

*Every simulation has a task, interprets its current state in plain English, and names what the model leaves out.*

<img src="docs/images/course.webp" width="100%" alt="One lesson or a course of sixteen. The home page of a course on parallel programming in C++, with a simulation and a map of the lessons.">

*Scales from a single lesson (satellite orbits) to a 16-lesson course across five tracks (parallel programming in C++).*

<img src="docs/images/phones.webp" width="100%" alt="The same lesson fits your phone. Three phones in the dark theme show the satellite site and the chess board.">

*Light and dark themes out of the box, responsive down to 375 px, and installable offline as a phone app.*

## Install

Stickwell follows the open [Agent Skills](https://agentskills.io) format. Clone it into your agent's skills directory (update anytime with `git pull`):

```bash
# Claude Code
git clone https://github.com/MicheleFiladelfia/stickwell-skill.git ~/.claude/skills/stickwell

# Antigravity, Codex, Gemini CLI, Cursor, GitHub Copilot (~/.agents/skills)
git clone https://github.com/MicheleFiladelfia/stickwell-skill.git ~/.agents/skills/stickwell
```

> Tested in Claude Code and Antigravity (not yet tried in Gemini CLI, Cursor, or GitHub Copilot). For project-only installs, clone into `.claude/skills/stickwell` or `.agents/skills/stickwell`. Checks require [Node.js](https://nodejs.org) 22+ and Chrome/Chromium/Edge/Brave (zero npm dependencies), plus web access for fact verification.

## Usage

Ask in any language (sites default to English unless you ask otherwise). In Claude Code you can also invoke `/stickwell`.

| Goal | Example prompt |
|---|---|
| Learn a topic | `Make me an interactive lesson on why tides happen.` |
| Study your material | `Turn the PDFs in this folder into a course.` |
| Prep for an exam | `I have an exam in three weeks. Here are my notes and last year's paper.` |
| Practise code | `Teach me recursion in Python with exercises I can run.` |
| Extend a site | `Add a lesson on transactions to this site.` |
| Fix a site | `The answer to question 3 is wrong. Correct it and keep my progress.` |

Before building a new site, Stickwell asks a few brief questions and proposes the lesson path for your approval (tell it *"just decide"* to skip). When ready, open `index.html`, or double-click `Open.command` (Mac) / `Open.bat` (Windows), or run `sh Open.sh` in a terminal (Linux), to enable the local AI bridge and non-JS code runners.

## How it works

1. **Plan** — reads your sources, defines checkable goals, and proposes the learning path.
2. **Write one lesson** — opens primary sources for every factual claim and recomputes numbers by script.
3. **Verify** — runs content, contrast, and browser checks (desktop + mobile, light + dark), plus independent review by fresh subagents where supported.
4. **Repeat & hand over** — builds remaining lessons one at a time and tells you clearly what was verified and what still needs review.

For multi-lesson courses, Stickwell offers three verification levels in the brief so you can balance quality against time and token cost: **Fast** (automated checks per lesson + one final subagent review), **Balanced** *(default for 4+ lessons: fresh review on lesson 1, then in groups of 3–4)*, and **Thorough** *(default for 1–3 lessons or exams: full independent review after every lesson)*.

Research and citations behind the design live in [learning-science.md](docs/learning-science.md).

## What you get

- **10 question types** — multiple choice, numeric, short text, sorting, ordering, gap-fill, line-picking, diagram hotspots, writing in your own words, and runnable code snippets (JS in-browser; Python, SQL, C++, Rust, Go, and more locally), each with diagnostic feedback for wrong answers.
- **Interactive simulations & visuals** — step-by-step animations, custom diagrams, and Web Audio/sound exercises.
- **Spaced repetition & exam mode** — adaptive intervals, mixed quizzes, and (when there is an exam) timed practice exams and daily study plans, with progress saved in your browser.
- **Optional GitHub Gist sync** — sync progress across computer and phone using a single secret Gist (zero backend; note that secret Gists are unlisted rather than private and include your written answers and notes).
- **Optional AI tutor** — explain passages or check written answers via your own API key (BYOK) or local Claude Code / Antigravity / Codex.
- **Static & private** — plain HTML, CSS, and JS; no build step, no account, no tracking; offline PWA over `https`.

## Limits

- Lessons are AI-authored, so errors can still slip through — every lesson lists its sources and every question includes a report link.
- Non-JavaScript coding exercises run locally with your user permissions (unsandboxed): only open untrusted sites via `index.html`, never `Open.command` / `Open.bat` / `Open.sh`.
- A connected AI tutor may incur API costs and receives the section you are reading (see [ai.md](references/ai.md)).
- A GitHub Gist sync token (if you enable sync) is stored in `localStorage` and can be read by any other page hosted on the same origin (for example other repos under `user.github.io`): use a fine-grained token scoped only to Gists.

## Inside the repo

```text
SKILL.md        agent entry point and phase workflow
references/     on-demand guides (lesson design, domains, motion, checks, AI, PWA)
assets/starter/ zero-dependency site engine copied into each generated site
scripts/        content, theme, blind-test, browser, and upgrade scripts
evals/          engine tests and behavioral evaluation suites
docs/images/    showcase media on this page
```

## Credits

The writing guide ([references/WRITING.md](references/WRITING.md)) draws on [humanizer](https://github.com/blader/humanizer) by Siqi Chen (MIT), [stop-slop](https://github.com/hardikpandya/stop-slop) by Hardik Pandya (MIT), and *The Elements of Style* by William Strunk Jr. (1918, public domain, via [obra/the-elements-of-style](https://github.com/obra/the-elements-of-style)).

## License

[MIT](LICENSE). Third-party notices are in [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).
