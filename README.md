<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/MicheleFiladelfia/stickwell-skill/media/hero-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/MicheleFiladelfia/stickwell-skill/media/hero.png">
  <img src="https://raw.githubusercontent.com/MicheleFiladelfia/stickwell-skill/media/hero.png" width="100%" alt="Stickwell — Turn a topic, a PDF or a codebase into a learning website that sticks.">
</picture>

Stickwell is a skill for coding agents. Your agent builds a small website. There you answer, calculate and predict. Days later, ideas come back for review.

<img src="https://raw.githubusercontent.com/MicheleFiladelfia/stickwell-skill/media/demo.gif" width="100%" alt="Demo: one command turns a PDF into a course. You guess and get feedback, ask an optional AI tutor about selected text, play with simulations, review two days later and have a written answer checked.">

**Live demos:** [How Bitcoin works](https://michelefiladelfia.github.io/stickwell-skill/bitcoin/) *(from PDF)* · [Musical intervals by ear](https://michelefiladelfia.github.io/stickwell-skill/intervals/) *(interactive audio)*

## Why use it

Your agent can already write a quiz page. With Stickwell, it also plans a course, teaches before it asks, checks its own work and brings ideas back days later ([research behind the design](docs/learning-science.md)).

A Stickwell course includes:

- **Ten question types:** not just multiple choice. Common mistakes get their own feedback.
- **Interactive simulations:** first guess the result, then run it.
- **Spaced review:** key ideas and calculations come back days later, with new numbers or cases.
- **Exam mode:** timed practice exams and a daily study plan until your exam.
- **Optional AI tutor:** grades written answers and explains the text you select. It uses a Claude, Gemini or OpenAI API key, or your Claude Code, Antigravity or Codex plan.
- **Any language:** lessons and menus use the language you ask for.
- **Plain static files:** no build step, account or tracking. Works on phones. Once hosted over `https`, it also works offline. You can sync with a GitHub Gist.

## Quick start

### 1. Install

The easiest way is to ask your agent:

```text
Install the skill from https://github.com/MicheleFiladelfia/stickwell-skill
```

Or clone it yourself (to update, run `git pull` in that folder):

```bash
# Claude Code
git clone --depth 1 https://github.com/MicheleFiladelfia/stickwell-skill.git ~/.claude/skills/stickwell

# Antigravity, Codex, and other agents reading ~/.agents/skills
git clone --depth 1 https://github.com/MicheleFiladelfia/stickwell-skill.git ~/.agents/skills/stickwell
```

### 2. Ask for a course

In Claude Code, Antigravity or Codex, type `/stickwell`:

```text
/stickwell Turn the PDFs in this folder into a course.
```

Or skip `/stickwell` and use your own words:

- `Teach me why tides happen.`
- `My exam is in three weeks. Here are my notes and last year's paper.`
- `Teach me recursion in Python with exercises I can run.`
- `Question 3 is wrong. Fix it and keep my progress.`

Before building, the agent asks up to four short questions and shows the lesson plan. Say *"just decide"* to skip both.

### 3. Open the site

You get a folder that works on its own:

- Open **`index.html`** in any browser.
- Some features need a different file: the AI tutor on your agent plan, and code exercises not in JavaScript. For these, open **`Open.command`** (Mac) or **`Open.bat`** (Windows), or run **`sh Open.sh`** (Linux).

### Requirements

- An agent that supports [Agent Skills](https://agentskills.io). Tested in Claude Code, Antigravity and Codex. **Works best with the most advanced models**.
- [Node.js](https://nodejs.org) 22 or newer, for the check scripts and `Open.*`. No npm packages needed.
- Chrome, Chromium, Edge or Brave for browser checks, and web access to check facts. Without them, the agent tells you what it could not check.

## How the content is checked

The agent is told to open a source for every claim and to calculate every number. It writes and checks one lesson at a time:

1. **Automated scripts** run after each lesson, before the next one is written. They redo the listed calculations, test rules, compare quotes with the sources and open every page in a real browser.
2. **New reviewer agents** (if your agent can start them) read the lessons without knowing how they were written. They answer review questions with no preparation and try to prove claims wrong. There are three check modes, from cheapest to most costly:

| Mode | When a new reviewer runs | Default for |
|---|---|---|
| **Fast** | Once at the end, on the whole course | Only if you ask |
| **Balanced** | After lesson 1, then in groups of 3–4 lessons | 4+ lessons |
| **Thorough** | After every lesson | 1–3 lessons or exam prep |

The skill itself is tested in three ways: automatic engine tests (`node evals/engine_test.mjs`), blind tests where agents judge other agents, and tests by people.

## Before you rely on it

- **AI-written content:** some errors may remain. Every lesson lists its sources. You can flag a question and give your notes to the agent. It fixes them and you keep your progress.
- **No sandbox for code exercises:** exercises not in JavaScript run on your computer with no protection. If you did not create the site, open only `index.html`, never `Open.*`.
- **A site is code:** the check scripts run its JavaScript in Node. They block the common ways out of `node:vm`, but this is not a sandbox. If you do not trust a site, do not run them on it, and do not ask your agent to.
- **Optional AI tutor:** off until you connect it. Once on, it can also ask more questions (you can turn this off). It may use your API credit or plan. The provider gets the current section, your answer and recent mistakes ([details](references/ai.md)).
- **Optional Gist sync:** uses a secret GitHub Gist. Anyone with the link can read it. Your token stays in the browser, in that site's storage, so give it only the `gist` scope.

## License

[MIT](LICENSE). See the [third-party notices](THIRD-PARTY-NOTICES.md).
