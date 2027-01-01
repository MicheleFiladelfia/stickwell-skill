# The AI inside the site

Read this when the user asks about the AI, wants to change it, or wants to publish the site. To build a site you do not need it: the AI is part of the starter and works from the text of the lessons.

Contents
1. It is fixed code
2. What it does
3. Who answers
4. What it costs, and who decides
5. What is sent, and what stays
6. Private, published, for others
7. The rules of the providers
8. Changing it
9. Testing

## 1. It is fixed code

`js/ai.js`, `js/ai-prompt.js`, `js/settings.js`, `js/look.js` and `local/ai.mjs` are the same in every site. **Copy them, never write them again, and never write prompts or AI features into a lesson.** `check_content.mjs` warns when an engine file differs from the skill, and `scripts/update_site.mjs` brings an older site up to date without touching lessons or progress.

The only switch for the author is `ai: false` in `js/content/site.js`: a site without any AI. The answers of the model vary, the behaviour of the site does not.

## 2. What it does

| When | What happens |
|---|---|
| the learner selects a text | “Explain” and “Ask AI” appear. The panel explains with a new case and ends with a question |
| a section has been read | now and then the AI has a question about it, or about something that was missed in an earlier lesson. On a wide screen it opens beside the lesson, on a smaller one it waits behind the button. The learner answers in their own words, and the AI judges: right, partly right, not yet, with a hint instead of the solution. Never just before the quiz |
| the answer was not right | the section is marked: its review questions come tomorrow, or first of all when the lesson enters the review. A link leads there. The learner can take a wrong judgement back, or argue: then the AI withdraws it. The mark goes with a right answer on a later day |
| a card in the review, a question of the kind `write`, the end of the review | the AI checks what was written, and the learner still decides the grade; it asks something new about the weakest section |
| a question of the lesson was answered wrong | “Talk it through with the AI”: it looks for the thought behind the mistake |
| “Let the AI plan it” in the settings, once the learner has entered the date of an exam | a plan by day until the exam that follows the wishes of the learner, in place of the one that the page makes by itself. The page works out the dates, the last round of the review and what is still open; the model only distributes it. Each line is checked: days, lessons and cases that do not exist are dropped, and the page itself says what does not fit |
| the button “Ask AI” | a question on request, another explanation, or a free question |

Without a connected AI, selecting still works: “Copy it for an AI chat” copies the text with its context and the rules, for any chat.

The AI does not give away what the learner has not answered yet: selecting an open question shows “Answer first”, and the open questions are named in each request as things not to answer. That is an instruction to a model, not a guarantee.

## 3. Who answers

- **An API key** of Claude, Gemini or OpenAI. Works everywhere, also in a published site. The page talks to the provider directly.
- **A program that the learner has already signed in to**: Claude Code, Antigravity or Codex, with their own plan. Only on their own computer, with Node (tested with version 22):

```
node local/ai.mjs
```

A double click on `Open.command` (Mac) or `Open.bat` (Windows) in the folder of the site does the same, and so does `sh Open.sh` in a terminal of that folder (Linux). Opened as a file, the page cannot reach these programs: it offers the plan all the same, and explains this step.

It opens the site on an address of its own. The learner signs in inside the program, never in the site: `claude auth login`, `agy`, `codex login`. Neither the site nor `ai.mjs` sees, stores or passes on a password or token.

The settings page asks the provider, or the program, which models there are, and offers those. For Claude Code the list is fixed: its names (`opus`, `sonnet`, …) always mean the latest.

Progress belongs to the address. A learner who moves from the double-clicked file to `ai.mjs`, or to a published site, takes it along with the copy on the progress page.

## 4. What it costs, and who decides

Using the AI may involve costs, also for the questions that nobody clicked. The site says so in one line and names no prices: they change. The learner chooses when connecting: never, now and then (at least 10 minutes apart, 12 a day at most), after each section (30 a day at most). The settings show today's count. Three refusals in a row end the questions until tomorrow. A section is asked about once a week at most, and never while the learner types. A failure of such a question stays silent and is not repeated, except a refused key or an empty credit: then the page says so, and stops asking for the day.

## 5. What is sent, and what stays

- Sent, to the chosen provider only: the text of the current section, the open questions, the selection, what the learner writes, up to six things that they missed lately in that lesson, the last questions of the AI about the section, with those marked “More like this” or “Not useful”, and “About me” if they filled it in.
- For the plan: the date of the exam, the minutes a day, the wishes, the titles of the open lessons and cases, how far they are, and the finished lessons with mistakes. The plan is saved with the progress.
- The key is kept in memory and forgotten on reload. “Remember the key in this browser” stores it there: then every page under the same address can read it. On `name.github.io` that means every project of that account. Recommend a key with a spending limit.
- The saved copy of the progress never contains the key or the conversations. Conversations are not stored. Only the last questions of the AI are, in the browser, so that it does not repeat them.
- The answer of the model is shown as text: no links, pictures or HTML from it reach the page.

`local/ai.mjs` listens on 127.0.0.1 only, and answers only the page it opened: it checks host, origin, a header and a cookie that is new at each start. It accepts the fields of `ai-prompt.js`, not free prompts. The programs run without tools in an empty folder. `@` is replaced before a text reaches them, because Claude Code reads the file named after it even when its tools are off. When a site includes non-JavaScript `make` exercises, `local/ai.mjs` also serves `/code/status` and `/code/run` using `local/code.mjs`: the page chooses an exercise that is on disk and sends the learner's code; setup and tests come from disk, never from the browser. That code is a real program: it runs with the rights of the user, **without a sandbox**, in a fresh temporary folder, with a time limit, and without the environment variables whose names look like keys or tokens. Tell the user so when a site has such exercises, and never open with `Open.command`, `Open.bat` or `Open.sh` a site with exercises that comes from somebody they do not trust.

## 6. Private, published, for others

- **Private, or published for the author:** as it is.
- **Published for others, or handed to others:** delete the folder `local/`, `Open.command`, `Open.bat` and `Open.sh`. API keys, copying, and in-browser JavaScript `make` exercises go on working; non-JavaScript `make` exercises fall back to copy + self-check. Everybody uses their own key. **Never put a key into the files of a site**: whoever opens the page can read it.

## 7. The rules of the providers

Checked on 24 December 2026. They change: read them again before you publish, or if the user asks.

- **Claude.** Products for others may not offer a Claude.ai sign-in, or send requests through the plan of their users. Somebody who signs in to the unmodified Claude Code with their own plan is allowed, for ordinary individual use. Own use of `ai.mjs` fits; giving it to others is a grey zone. [Legal and compliance](https://code.claude.com/docs/en/legal-and-compliance)
- **Antigravity.** Forbidden: using its sign-in tokens in other software, or the program as a bare model server. Allowed: running the unmodified program without its window, also behind another interface. [FAQ](https://antigravity.google/docs/faq/)
- **Codex.** OpenAI documents `codex exec` for scripts, with the saved sign-in. Its page about ChatGPT plans in other software covers open-source and locally hosted apps, and names the Codex app server, not `codex exec`. [Non-interactive mode](https://learn.chatgpt.com/docs/non-interactive-mode.md), [plans in open-source apps](https://developers.openai.com/siwc/token-sharing-open-source)

This is a reading of the pages, not legal advice.

## 8. Changing it

This section is for whoever maintains the skill. For one site, see [SKILL.md](../SKILL.md) and [engine.md](engine.md), section 1. To change the skill: edit the file in `assets/starter`, test it, and run `update_site.mjs` on the sites.

- What the AI is told, and how long it answers: `js/ai-prompt.js`. The page and `ai.mjs` share it.
- Another provider with a key: one entry in `WAYS` in `js/ai.js`, with `models` and `say`.
- Another program: one entry in `PROGRAMS` in `local/ai.mjs`, and one line in `js/ai.js`. It must be able to run without tools, and the terms of its provider must allow it.
- Models named as defaults (`first` in `WAYS`): when a provider retires one, the first of its list is used.

## 9. Testing

`page_check.js` covers the settings page and the buttons. For the answers you need a real key or a signed-in program. Try with one: select and explain; “Ask me a question”, a right and a wrong answer; ask for the solution of an open question, which it should refuse; a plan for an exam in three weeks; “Stop”; a wrong key. Tell the user which of the ways you could not try.
