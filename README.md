<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/MicheleFiladelfia/stickwell-skill/media/hero-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/MicheleFiladelfia/stickwell-skill/media/hero.png">
  <img src="https://raw.githubusercontent.com/MicheleFiladelfia/stickwell-skill/media/hero.png" width="100%" alt="Stickwell — Turn a topic, a PDF or a codebase into a learning site that sticks, with spaced review.">
</picture>

Stickwell is a skill for coding agents. Your agent builds a small website where you answer, calculate and predict, and ideas come back for review days later.

<img src="https://raw.githubusercontent.com/MicheleFiladelfia/stickwell-skill/media/demo.gif" width="100%" alt="Demo: a command turns a Bitcoin PDF into a course. Then, from several sites built with Stickwell: simulations of a double spend, compound interest, musical intervals and Paxos, feedback on a wrong quiz answer, and an AI tutor judging a written answer and explaining a selected sentence.">

## Why use it

Your agent can already write a quiz page. Stickwell has it plan a course, teach before it asks, check what it wrote and bring the ideas back later ([research behind the design](docs/learning-science.md)).

A Stickwell course has:

- **Ten kinds of question**, with feedback written for the usual mistakes.
- **Simulations** where you predict the result, then run them.
- **Spaced review.** Key questions come back with new numbers or cases.
- **Exam mode:** a timed practice exam and a day-by-day plan up to the date.
- **Plain files** with no build step, account or tracking. It works on phones, and offline once published over `https`.

An optional AI tutor judges written answers and explains selected text. Use a Claude, Gemini or OpenAI API key, or your Claude Code, Antigravity or Codex plan.

## Quick start

The easiest way is to ask your agent directly:

```text
Install the skill from https://github.com/MicheleFiladelfia/stickwell-skill
```

Or clone it manually:

```bash
# Claude Code
git clone --depth 1 https://github.com/MicheleFiladelfia/stickwell-skill.git ~/.claude/skills/stickwell

# Antigravity, Codex, and other agents reading ~/.agents/skills
git clone --depth 1 https://github.com/MicheleFiladelfia/stickwell-skill.git ~/.agents/skills/stickwell
```

Update later with `git pull` in that folder.

Then ask. In Claude Code, Antigravity or Codex, you can invoke it directly:

```text
/stickwell Turn the PDFs in this folder into a course.
```

Or leave out `/stickwell` and just use your own words:

- `Teach me why tides happen.`
- `My exam is in three weeks. Here are my notes and last year's paper.`
- `Teach me recursion in Python with exercises I can run.`
- `Question 3 is wrong. Fix it and keep my progress.`

The agent asks up to four short questions and shows the lesson plan before building; say *"just decide"* to skip both.

You get a folder. Open `index.html`. To use the tutor with your plan, or to run exercises in languages other than JavaScript, open `Open.command` (Mac), `Open.bat` (Windows) or `sh Open.sh` (Linux) instead.

**You need:**

- An agent that supports [Agent Skills](https://agentskills.io). Tested in Claude Code, Antigravity and Codex; **works best with frontier models**.
- [Node.js](https://nodejs.org) 22 or newer for the checks and for `Open.*`. No npm packages.
- Chrome, Chromium, Edge or Brave to check the pages, and web access to verify facts. Without them, you are told what could not be checked.

## How the content is checked

The agent is told to open a source for every claim and to compute every number. Lessons are written one at a time.

1. **Scripts check each lesson before the next is written.** They recompute declared calculations, test declared rules, look for quoted words in the sources and, with a browser, open every page.
2. **Fresh agents read the lessons**, where your agent can start them. They did not write them, so they answer the questions cold and try to disprove the claims. You can choose from three verification modes, from least to most expensive:
   - **Fast:** one fresh reviewer checks the whole course once at the end.
   - **Balanced** *(default for 4+ lessons)*: fresh reviewers after lesson 1, then in groups of three or four.
   - **Thorough** *(default for 1–3 lessons or exam prep)*: fresh reviewers after every lesson.

The skill itself is tested with automated engine checks (`node evals/engine_test.mjs`), blind agent-critiquing-agent evals, and hands-on human testing.

## Before you rely on it

- An AI writes the lessons, so errors can get through. Lessons list their sources, and you can flag a question and hand your notes back to the agent.
- Code exercises in languages other than JavaScript run on your computer **without a sandbox**. For a site you did not make, open only `index.html`, never `Open.*`.
- The AI tutor is off until you connect it. It then also asks questions on its own, which you can turn off, and may cost money. The provider receives the current section, what you write and your recent mistakes ([details](references/ai.md)).
- Optional sync uses a secret GitHub Gist, which anyone with its link can read. The token stays in your browser, where other pages on the same origin can read it, so give it Gist access only.

## License

[MIT](LICENSE). See the [third-party notices](THIRD-PARTY-NOTICES.md).
