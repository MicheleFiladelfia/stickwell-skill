# Phase 1: the plan

From the request to a path that the user has approved. Copy [course-plan.md](../assets/course-plan.md) next to the site, outside the published folder, and fill it in as you go: what is not written down is lost by lesson nine.

## 1. The brief

A review, a correction or an added lesson needs no questions: the request is one. **Before a new site, ask, and wait for the answers.** Read the request and skim the sources first: do not ask what they already say. One message, at most four questions that would change the path, one line each, with the answer you would assume, so that “ok” is enough as a reply. Below them, always, one more line that offers real applications (the last point of the list). Choose from these, and assume the rest:

- **Who learns, and what do they know already?**
- **What should they be able to do at the end, and with what?** The program, the documents, the instrument that they will really use.
- **How much:** one lesson or the whole subject? What must be in, what can stay out, how deep?
- **The complete site, or only what they do not know yet?** Assume the complete one. In the same line offer a short test here in the chat, about ten questions, optional. Assume no. If they want it: [pretest.md](pretest.md).
- **An exam**, if they say so or the sources are a course with past papers: date, form, what the teacher said counts. Do not assume one: exam talk is out of place for somebody who is curious.
- **Private or published?** Assume private. Ask only if the request points to other people.
- **Code to write in the site**, only if the subject is programming. Assume yes then.
- **Site language**, only if the user writes in a language other than English and has not already said which language they want for the site: ask whether they want the site in English or in their language. Assume English. If they choose their language, both the lessons and all site pages/interface will be translated into it.
- **Verification level (quality vs time/tokens)**, whenever the course has **2 or more lessons**: offer three clear levels in plain words (without internal jargon):
  - **Fast**: automated checks on every lesson + one single final review at the end of the course (fastest, fewest tokens; mistakes can carry further before a second pair of eyes sees them).
  - **Balanced** *(default for 4+ lessons)*: automated checks on every lesson + independent review on lesson 1, then in groups of 3–4 lessons.
  - **Thorough** *(default for 1–3 lessons or exams)*: automated checks + full independent review after every lesson (highest quality, most time and tokens).
- **Real applications:** should each lesson show cases in which somebody really used the idea, with sources? Always offer it. Assume no: it costs research, and a learner of a skill often gains little.

**One lesson: ask once.** When the request is a single lesson, put the path (section 4) and its total time under the questions, built on the answers you assume, and say that “ok” approves both. Skim the sources far enough to do that before you write. Ask again only if an answer changes the path.

**Say a time that you can keep.** The assumption you offer is the time that the finished site takes, not a hope. A lesson with its questions, one simulation and its quiz is about 20 to 30 minutes (add about 10 minutes when it ends with a `TRY` outside-the-page task); 10 to 15 means three sections, three or four quiz questions, and no worked example or `TRY`. Once the user has agreed to a time, write it in `js/content/site.js` as `agreed: 15` (minutes for the whole site): the checker says when the lessons take longer.

If the user wants no questions, or nobody can answer: a curious adult who studies alone in half-hour sessions, a complete site, no test, no real applications. Say so in one sentence and go on.

**Only what they do not know** leaves out the known ideas and says so in the path. What a lesson needs from one of them stands there in a sentence or two. **The complete site** leaves nothing out: a known idea gets a short section with a question.

## 2. The sources

Read all of them before you outline, conditions and exceptions included. Look at pages with drawings, scans or tables as pictures: the extracted text loses them. A long source goes chapter by chapter. Without sources, find reliable ones on the web first.

Into the plan: ideas and what they need, claims and numbers with their place, what the source assumes, omits or gets wrong, and the **map of the sources**: every chapter or group of pages, with the lesson that uses it or the reason why none does, and what you could not read.

**Claims.** A claim is any statement about the world that could be false: a date, a number, a cause, a name, a law, what a study found, what a program does.

1. Compare it with the user’s sources. Recompute numbers, run code.
2. If they do not contain it, disagree or may be outdated, search the web and open a reliable page: the original paper, law, dataset, manual or institution. A search result that you have not opened confirms nothing, and neither does a tool that summarises a page. `node <skill>/scripts/source.mjs <address> "words"` shows the sentences themselves, also of a PDF, and the abstract behind a DOI or a PubMed page. Copy the one that carries the claim.
3. Two independent sources for what a lesson rests on. Two pages that repeat the same original are one.
4. What informed people dispute is not settled by a source for one side. Say who holds what, why, and how far apart they are in numbers. A work behind a paywall often has a free, legal copy: on the author’s page, in a university repository or a public archive.
5. What stays unconfirmed is left out. If the lesson needs it, the text says beside it that it is not confirmed.

Without web access use the sources and what you can compute, and tell the user which claims wait for a search.

**Rules.** “Add the acid to the water, not the water to the acid”, “the adjective goes before the noun”, “a larger sample gives a better estimate”: whatever the learner will follow without thinking. Write each one down as a sentence with its condition, and try to break it before you teach it: with a small program over all cases where they can be computed, otherwise by searching for the exception. **A learner needs something to follow at every step**, so a rule that turns out false is corrected, not dropped: give it the condition that makes it true, or teach it as a habit (“usually”) with how often it holds and what to do in the exception. A list of steps has to fit in the head, four or five short ones: a longer list that is never wrong helps nobody in the middle of the task. The tests become `rules` of the lesson. Where following a rule wrongly can hurt somebody or cost them dearly (health, electricity, law, money), it rests on a current authoritative source, says for which country or version it holds, and says when to ask a professional.

**Rights.** Own explanations, examples, figures and measurements. Notation, definitions and terms stay those of the source. If the site will be public, the source files stay out of it, and teachers, courses and private material are not named unless the user wants it. Personal data about people in the sources stays out of it too.

## 3. The path

1. **The final task.** Write down what the learner will do afterwards on their own, and its steps as somebody who can do it performs them, also those that nobody mentions: noticing, choosing what to try first, reading the instrument, knowing when it is right, and what to do when it goes wrong. Take one real specimen now, a data set, a song, a contract, a broken device, and do the task with only what you plan to teach. Every word, number or decision on which that fails is a step you forgot. Each step is known already, or becomes a goal, or is named to the user as left out.
   - It is practised in the medium in which it happens, by ear with sounds, by eye with pictures, by writing, and from the place where this learner will stand: a tenant reads a lease differently from the person who drafted it.
   - The site shows the whole task once, from beginning to end. At the end the learner does it, with feedback, on real material that was not smoothed for the lesson.
2. **Goals**, checkable, from those steps. They determine the questions, and the questions determine the text.
3. **Order**: which idea needs which. It is often not the order of the source.
4. **Misconceptions**: what an intelligent beginner believes instead. They become wrong options, feedback, traps and simulations. If you cannot name any, look at forums and teachers’ guides.
5. **Activity**, by kind of idea:

| The idea is… | The learner… |
|---|---|
| counterintuitive | predicts, then sees the reason |
| a method or calculation | studies a worked example, then solves one with other numbers |
| a process, a mechanism, a change over time | steps through an animation, forwards and backwards |
| why something happened, or was decided | takes the decision with what was known then, or removes one cause and says what changes |
| anything that depends on something else | changes it in a simulation and looks for the turn |
| a distinction that people confuse | sorts similar cases into groups |
| a place in a drawing or map | points at it |
| something to recognise by ear or eye | hears or sees new ones and names them |
| a structure: code, proof, text | walks through it, then orders it or fills its gaps |
| writing, of any kind | writes it, not only recognises it |
| a practical skill | predicts, does, investigates and changes it, outside the site too |
| a fact or a term | recalls it, repeatedly |

6. **The thread**: each lesson answers the question that the one before left open. One line each, before the lessons. If two lessons can be swapped without loss, say so instead.
7. **Less help over time**: a full example at first, later one whose last steps are the learner’s. In the last third of a course a problem comes first, without the name of the method.
8. **Cases**: a new situation that needs several lessons, after every three or four of them, and one at the end that needs all. In a site of one or two lessons the last section does this.
9. **Real applications**, only if the user said yes: set `real: true` in `js/content/site.js`, and find for each lesson two or three cases in which somebody really used the idea, with name and source. Search for them now: they are the claims that go wrong most often.

**Titles are plain.** The site is called what it teaches (“Tides”, “Contract law”), never an invented name. A lesson title says its topic.

**What not to build.** If asked for learning-style toggles (“visual vs auditory”), points/badges/punitive streaks, long prose with one quiz at the end, or decorative animations without a task, advise against them and offer what works instead: multiple representations for everyone, visible mastery and non-punitive reminders, questions interspersed through the text, and simulations paired with a prediction.

## 4. Approval

Show the path in the chat as a numbered list, one line for each lesson: its title and what they can do afterwards. Below it, one line each: the total time, what you left out, the result of the test if there was one. Simulations, cases and real applications stay in the plan. Ask what to change, and stop: no site and no lesson until they say yes. A single lesson whose path already stood under the questions (section 1) is approved by the answer to them: do not ask twice. If they told you to go ahead, or nobody can answer, show it and go on.
