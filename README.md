<img src="docs/images/demo.webp" width="100%" alt="Stickwell turns a whitepaper PDF into a course. In live simulations a network splits over a coin spent twice, savings grow, two notes fall into step and two Paxos proposers block each other. A wrong quiz answer is explained, an AI tutor judges a written answer as partly right and explains a selected sentence, and the install command closes the loop.">

<sub>Real pages built with Stickwell, recoloured to match, with the AI's waiting time cut.</sub>

# Stickwell

**An agent skill that turns a topic, a PDF, your notes or a codebase into an interactive site you learn from, not just read.**

You get a folder that opens with a double click. No account, no server, no tracking.

[Install](#install) · [Use it](#use-it) · [Why it is different](#why-it-is-different) · [How it works](#how-it-works) · [Limits](#limits)

## Install

Claude Code:

```bash
git clone https://github.com/MicheleFiladelfia/stickwell-skill.git ~/.claude/skills/stickwell
```

Antigravity, Codex and other agents that read `~/.agents/skills`:

```bash
git clone https://github.com/MicheleFiladelfia/stickwell-skill.git ~/.agents/skills/stickwell
```

It follows the open [Agent Skills](https://agentskills.io) format, is tested in Claude Code and Antigravity, and updates with `git pull`. The checks need [Node.js](https://nodejs.org) 22+ (no npm packages); checking pages in a browser also needs Chrome, Chromium, Edge or Brave.

## Use it

Ask in any language, or type `/stickwell` in Claude Code.

| You want to | Say something like |
|---|---|
| Learn a topic | `Make me an interactive lesson on why tides happen.` |
| Study your material | `Turn the PDFs in this folder into a course.` |
| Prepare for an exam | `My exam is in three weeks. Here are my notes and last year's paper.` |
| Practise code | `Teach me recursion in Python with exercises I can run.` |
| Change a site | `Add a lesson on transactions and keep my progress.` |

It asks up to four short questions, shows the lessons it plans and waits for your yes. Say *"just decide"* to skip both. Then open `index.html`. For the AI tutor on your own plan, or code exercises beyond JavaScript, use `Open.command` (Mac), `Open.bat` (Windows) or `sh Open.sh` (Linux).

## Why it is different

**It makes you do the work.** A summary feels like learning and fades within a week. A Stickwell site has you predict, compute, explain and recall:

- ten kinds of question, with feedback written for the mistake you made
- simulations where you commit to a prediction before you run them
- new numbers or a new case in practice and review, so you cannot memorise the answer
- spaced review, and timed practice exams with a daily plan when there is a date
- an optional AI tutor that judges what you write and explains what you select (Claude Code, Antigravity, Codex or your own API key)

**It checks what it teaches.** The agent is told to open a source for every claim and to compute every number. Scripts then recompute the figures, try the rules on their cases, look for quoted words in the sources and open the pages in a browser. Where the agent can start fresh readers, they answer the questions without having seen the lesson being written and try to prove its claims false. One lesson is checked before the next begins, and at the end you are told what could not be verified.

**The result is yours.** Plain HTML, CSS and JavaScript with no build step, light and dark themes, phone layout, offline use over `https`, and progress saved in your browser.

In one comparison on the Bitcoin whitepaper, an AI judge scored a site built with an earlier version of the skill 8.6 out of 10, and a site built by the same agent without the skill 7.3. Both had the numbers right; without the skill the learner never computed anything and nothing came back for review. It is a single run, so read it as a direction ([all results](evals/RESULTS.md)).

## How it works

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/how-it-works-dark.png">
  <img src="docs/images/how-it-works.png" width="100%" alt="Five steps: plan the path, write one lesson, check it, write the next lesson, hand over. A loop repeats one lesson at a time.">
</picture>

The research behind these choices, including where the evidence disagrees, is in [docs/learning-science.md](docs/learning-science.md).

## Limits

- An AI writes the lessons, so errors can still get through. Every lesson lists its sources and every question has a link to report a problem.
- Exercises in languages other than JavaScript run on your computer with your permissions, without a sandbox. Open a site you did not make with `index.html` only, never with `Open.*`.
- A connected AI tutor may cost money and receives the section you are reading ([details](references/ai.md)).
- Optional sync through a GitHub Gist keeps its token in the browser, where other pages on the same origin can read it. Use a fine-grained token limited to Gists.

## Credits and license

The writing guide draws on [humanizer](https://github.com/blader/humanizer) by Siqi Chen, [stop-slop](https://github.com/hardikpandya/stop-slop) by Hardik Pandya (both MIT) and *The Elements of Style* by William Strunk Jr. The diagram above is set in Atkinson Hyperlegible by the Braille Institute (SIL OFL).

[MIT](LICENSE). [Third-party notices](THIRD-PARTY-NOTICES.md).
