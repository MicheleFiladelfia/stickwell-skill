<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/MicheleFiladelfia/stickwell-skill/media/hero-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/MicheleFiladelfia/stickwell-skill/media/hero.png">
  <img src="https://raw.githubusercontent.com/MicheleFiladelfia/stickwell-skill/media/hero.png" width="100%" alt="Stickwell — Turn a topic, a PDF or a codebase into a learning site that sticks, with spaced review.">
</picture>

Stickwell is a skill for coding agents. Your agent builds a small website where you answer, calculate and predict, and ideas come back for review days later.

<img src="https://raw.githubusercontent.com/MicheleFiladelfia/stickwell-skill/media/demo.gif" width="100%" alt="Demo: a command turns a Bitcoin PDF into a course. Then, from several sites built with Stickwell: simulations of a double spend, compound interest, musical intervals and Paxos, feedback on a wrong quiz answer, and an AI tutor judging a written answer and explaining a selected sentence.">

**Live demos:** [How Bitcoin works](https://michelefiladelfia.github.io/stickwell-skill/bitcoin/) *(from PDF)* · [Musical intervals by ear](https://michelefiladelfia.github.io/stickwell-skill/intervals/) *(interactive audio)*

## Why use it

Your agent can already write a quiz page. Stickwell has it plan a course, teach before it asks, verify what it wrote, and bring ideas back days later ([research behind the design](docs/learning-science.md)).

A Stickwell course includes:

- **Ten question types:** not just multiple choice, with feedback written for common mistakes.
- **Interactive simulations:** predict the outcome first, then run the simulation.
- **Spaced review:** key concepts and calculations come back days later with new numbers or cases.
- **Exam mode:** timed practice exams and a day-by-day study plan up to your exam date.
- **Optional AI tutor:** judges written answers and explains highlighted text using a Claude, Gemini, or OpenAI API key, or your Claude Code, Antigravity, or Codex plan.
- **Any language:** lessons and the entire interface adapt to the language you ask for.
- **Plain static files:** no build step, account, or tracking. Works on phones, offline once hosted over `https`, with optional GitHub Gist sync.

## Quick start

### 1. Install

The easiest way is to ask your agent directly:

```text
Install the skill from https://github.com/MicheleFiladelfia/stickwell-skill
```

Or clone it manually (update later with `git pull` in that folder):

```bash
# Claude Code
git clone --depth 1 https://github.com/MicheleFiladelfia/stickwell-skill.git ~/.claude/skills/stickwell

# Antigravity, Codex, and other agents reading ~/.agents/skills
git clone --depth 1 https://github.com/MicheleFiladelfia/stickwell-skill.git ~/.agents/skills/stickwell
```

### 2. Ask for a course

In Claude Code, Antigravity, or Codex, invoke it directly with `/stickwell`:

```text
/stickwell Turn the PDFs in this folder into a course.
```

Or leave out `/stickwell` and use your own words:

- `Teach me why tides happen.`
- `My exam is in three weeks. Here are my notes and last year's paper.`
- `Teach me recursion in Python with exercises I can run.`
- `Question 3 is wrong. Fix it and keep my progress.`

The agent asks up to four short questions and shows the lesson plan before building. Say *"just decide"* to skip both.

### 3. Open the site

You get a standalone folder:

- Open **`index.html`** directly in any browser.
- To connect the AI tutor through your coding-agent plan, or to run code exercises in languages other than JavaScript, open **`Open.command`** (Mac), **`Open.bat`** (Windows), or run **`sh Open.sh`** (Linux) instead.

### Requirements

- An agent that supports [Agent Skills](https://agentskills.io). Tested in Claude Code, Antigravity, and Codex; **works best with frontier models**.
- [Node.js](https://nodejs.org) 22 or newer for verification scripts and `Open.*` (no npm packages required).
- Chrome, Chromium, Edge, or Brave for browser checks, plus web access to verify facts. Without them, the agent tells you what could not be checked.

## How the content is checked

The agent is instructed to open a source for every claim and compute every number. Lessons are written and checked one at a time:

1. **Automated scripts** run after every lesson before the next is written. They recompute declared calculations, test rules, verify quoted text against sources, and open every page in a real browser.
2. **Fresh reviewer agents** (where your agent can spawn them) read the lessons without the writing context, answer review questions cold, and try to disprove claims. Three verification modes are available, from least to most expensive:

| Mode | Fresh reviewer runs | Default for |
|---|---|---|
| **Fast** | Once at the end, across the whole course | Opt-in |
| **Balanced** | After lesson 1, then in groups of 3–4 lessons | 4+ lessons |
| **Thorough** | After every lesson | 1–3 lessons or exam prep |

The skill itself is tested with automated engine checks (`node evals/engine_test.mjs`), blind agent-critiquing-agent evals, and hands-on human testing.

## Before you rely on it

- **AI-generated content:** errors can still slip through. Every lesson lists its sources, and you can flag a question and hand your notes back to the agent to fix without losing progress.
- **Unsandboxed code exercises:** exercises in languages other than JavaScript run locally on your machine without a sandbox. For a site you did not generate yourself, open only `index.html`, never `Open.*`.
- **A site is code:** the check scripts run its JavaScript in Node. They block the common ways out of `node:vm`, but this is not a sandbox. Do not run them, or ask your agent to run them, on a site you do not trust.
- **Optional AI tutor:** off until you connect it. Once enabled, it can also ask follow-up questions (toggleable) and may incur API/plan usage; the provider receives the current section, your answer, and recent mistakes ([details](references/ai.md)).
- **Optional Gist sync:** uses a secret GitHub Gist (readable by anyone with the link). Your token stays in browser storage on that origin, so grant `gist` scope only.

## License

[MIT](LICENSE). See the [third-party notices](THIRD-PARTY-NOTICES.md).
