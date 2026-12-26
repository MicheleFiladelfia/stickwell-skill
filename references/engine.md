# The engine

For whoever changes the interface or the review, or has to test without a browser that a script can start. To build a site you need none of it.

Contents: 1. Files · 2. The review · 3. When you change or extend the interface · 4. Testing without `check.mjs`

## 1. Files

| File | What it holds |
|---|---|
| `js/content/site.js` | configuration, loaded first. `ai: false` leaves the AI out |
| `js/content/ui.js` | user-facing interface strings (`UI_LANG`, `UI_STRINGS`, `tr()`); edit only to translate the UI |
| `js/content/NN-name.js` | one lesson each, with its quiz and cards |
| `js/content/shared.js` | glossary, cases, practice exams, forms, recurring ideas |
| `js/labs.js` | simulations; split it when it grows |
| `js/core.js` | saved progress, text markup, formulas, code highlighting |
| `js/components.js` | building blocks, questions, charts, sliders |
| `js/memory.js`, `js/sync.js`, `js/remind.js` | when something comes back, optional GitHub Gist sync, and reminders |
| `js/look.js`, `js/settings.js` | what the learner can change: colours, fonts, size, spacing, theme, exam, reminders |
| `js/ai.js`, `js/ai-prompt.js`, `local/ai.mjs`, `local/code.mjs` | the AI ([ai.md](ai.md)) and the local multi-language snippet runner |
| `js/app.js`, `css/style.css` | pages, structure and components |
| `css/theme.css` | the look: colour, headline face, corners |
| `manifest.webmanifest`, `sw.js`, `icon.svg`, `icon-*.png` | installing, offline use, icon. The pictures come from `make_icons.mjs`: [phone.md](phone.md) |
| `Open.command`, `Open.bat`, `Open.sh` | open the site with the plan of the learner: by a double click on Mac and Windows, by `sh Open.sh` in a terminal on Linux: [ai.md](ai.md) |

The files from `core.js` down to `style.css` are the engine, the same in every site. Do not edit them. Only if the user wants something that content cannot give, change them for this site and write it into the plan: `update_site.mjs` would replace it.

Lessons are data, without logic. A new block needs a constructor, a case in `renderBlock`, its style, and, if the learner does something in it, its name in `ACTIVE` in the checker.

Lightness stays fixed when the learner changes colours, so contrast holds for every choice: `check_theme.mjs --all-hues` proves it after a change of `style.css`.

## 2. The review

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
- Progress stays in the browser by default. It can be synced across devices with an optional secret GitHub Gist (**Settings → Sync across devices**), or saved to a file and merged again: the exam and its plan come along, and with two different dates the one that was set or removed last counts. The page asks only when it cannot tell, as with a copy from an older version. “Reset progress” also deletes the settings and a saved AI key. A calendar file reminds the learner when the site is closed.

These are the defaults of the engine, in `memory.js` and `remind.js`.

## 3. When you change or extend the interface

The starter follows the [Web Interface Guidelines](https://github.com/vercel-labs/web-interface-guidelines) and Chrome’s [Modern Web Guidance](https://github.com/GoogleChrome/modern-web-guidance). Keep to this:

**Structure**
- Real elements: `button` acts, `a` goes somewhere, one `h1`, no skipped heading levels, `label` for every field.
- `css/style.css` is in layers (base, shell, blocks, pages, util). New blocks go into `blocks`, so that no selector has to fight.
- Colours only through variables. A pair is `var(--L,light) var(--D,dark)`: unlike `light-dark()` it also works in browsers from before mid 2024. Sizes: `--s1` to `--s6`, `clamp()` for headings.
- A filled surface asks for an answer, an outlined one is there to explore. What is only read stands on the page without a box, at the same left edge. One filled button per screen: the next step.

**Every screen**
- A block keeps its purpose on every screen. What exists to compare, to order, to relate or to show a trend still does it on a phone at a glance: the things to compare stay side by side or under each other on one edge, names and units stay in view and are said once. Breaking such a block into a list of cards loses the one thing it was for.
- In this order: let the words wrap, take less space, set it a little smaller, and at last let it scroll sideways, with its names fixed and a shadow at the edge that shows there is more (`sideways()` does it for tables and formulas).
- A control and what it changes fit on the screen together.
- On desktop, prose stays at `--txt` (around 70 characters) for reading comfort, while simulations, walkthroughs, tables, diagrams, and code expand to `--wide`/`--wide-card`. Fill that width with two parts beside each other (`.split`), not with one wide drawing: a `viewBox` 800 wide leaves letters of 5 pixels on a phone.

**Behaviour**
- Everything works with the keyboard. After an action the focus goes to what appeared. What is hidden is `inert` or `hidden`.
- A visible focus ring, targets of at least 24 pixels, 44 for the main actions, fields with letters of at least 16 pixels.
- A button stays active until it cannot work, says what it does, and an error says how to correct it, next to the field.
- Links keep their address: every page, section and case can be shared and opened in a new tab.
- Empty states say what will appear here, and offer the first step.

**Motion**
- Only as an answer to an action, or started by the learner, only `opacity`, `translate`, `scale`, below 300 milliseconds, inside `@media (prefers-reduced-motion: no-preference)`. Never `transition: all`. This is for the interface: movement that explains something in a lesson follows [motion.md](motion.md).

**Speed and privacy**
- No framework, no fonts or scripts from other servers. Pictures with `w` and `h`, as WebP or AVIF, no wider than 1600 pixels.

Then run `browser_check.mjs` (section 4), and look at the pictures yourself: it measures contrast and size, not beauty.

## 4. Testing without `check.mjs`

`check.mjs` does all of this. Its part for the browser alone: `node <skill>/scripts/browser_check.mjs <site> --shots <folder>`. It needs Node 22 and a Chrome, Chromium, Edge or Brave on this computer, nothing else. It runs `page_check.js` on every page at 1280 and 375 pixels, light and dark, then moves the dates back by a week and says what the review asks, and it saves pictures. Exit code 2 means that no browser started: then do the rest of this section by hand in a browser that you control and that can open the site, or tell the user that the pages were not opened in a browser. `check.mjs --final` then still says READY when nothing else is left, and lists this for the user. Otherwise only “By hand” is left.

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
