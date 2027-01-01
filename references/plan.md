# Phase 1: the plan

From the request to a path that the user has approved. Copy [course-plan.md](../assets/course-plan.md) into the working folder, never into the site folder that is published, and fill it in as you go: what is not written down is lost by lesson nine.

Contents: 1. The brief · 2. The sources · 3. The path · 4. Approval

## 1. The brief

A review, a correction or an added lesson needs no questions: the request itself is the approval. **Before a new site, ask, and wait for the answers.** Read the request and skim the sources first: do not ask what they already say. One message that can be answered on a phone, about 120 words: at most four questions that would change the path, one line and one decision each, with the answer you would assume, so that “ok” is enough as a reply. No list of topics or lessons. Choose them from the list below and assume the rest. Under the questions, always, one short line that offers real applications and names the verification level you assume (neither is among the four or explained unless they ask), and one line that says the list of lessons comes for approval before anything is built. An answer that the request makes obvious (the language of a user who writes about their own country) is said as an assumption, not asked. Whatever you did not ask goes into the plan as assumed.

A brief of the right size, for “I want a site that teaches me how volcanoes erupt”:

> Before I build it, four quick questions. If my guesses are right, just say “ok”.
> 1. Who is it for? I'll assume you, an adult who remembers some school geography.
> 2. What should you be able to do at the end? I'll assume: explain why some volcanoes explode and others pour out lava.
> 3. How much? I'll assume 4 lessons of about 25 minutes.
> 4. Everything, or only what you don't know yet, found with ten questions here first? I'll assume everything.
>
> I can add real eruptions with sources (I'll assume no). A fresh reviewer reads lesson 1, then the others in groups.
> Then I'll show you the list of lessons to approve before I build anything.

Without a fresh agent, the reviewer sentence becomes “Only I will check the lessons.”

- **Who learns, and what do they know already?**
- **What should they be able to do at the end, and with what?** The program, the documents, the instrument that they will really use.
- **How much:** one lesson or the whole subject? What must be in, what can stay out, how deep?
- **The complete site, or only what they do not know yet?** Assume the complete one. The second is found with a short test here in the chat, about ten questions: say so in the same line. If they want it: [pretest.md](pretest.md).
- **An exam**, if they say so or the sources are a course with past papers: read [exam.md](exam.md) now, before you write the brief, and fold its questions into one line. Do not assume one: exam talk is out of place for somebody who is curious.
- **Private or published?** Assume private. Ask only if the request points to other people.
- **Code to write in the site**, only if the subject is programming. Assume yes then, unless what they will really do is not writing code (a written exam, reading a design).
- **Site language**, only if the user writes in a language other than English and has not said which one the site should have. Assume English, unless the subject or the sources belong to their own country or language (its law or money, their own notes): then assume theirs. The lessons and the whole interface are in it. A country that you only infer from the language is an assumption in the brief (“I'll assume you live in Portugal”), so that they can correct it.
- **Which country**, when the rules, figures or law depend on it. Assume the one that the request or its language points to.
- **A money, health or law choice** (which loan, which treatment, whether to sign): half a line in the brief says that the site explains the options and does not recommend one.
- **Verification level**, always, also for one lesson. Not a question: half a line that names the level you assume, in plain words: a fresh reviewer after every lesson (1 to 3 lessons, or an exam), or after lesson 1 and then in groups (4 or more) ([check.md](check.md), section 2). If you cannot start a fresh agent here, say instead “Only I will check the lessons”, and write “author only” as the level in the plan.
- **Real applications:** should each lesson show cases in which somebody really used the idea, with sources? Always offer it. Assume no: it costs research, and a learner of a skill often gains little.

**One lesson: ask once.** When the request is a single lesson, put the path (section 4) and its total time under the questions, built on the answers you assume, and say that “ok” approves both, in place of the line about the list of lessons. Skim the sources far enough to do that before you write. Ask again only if an answer changes the path.

**Say a time that you can keep.** The assumption you offer is the time that the finished site takes, not a hope. These sizes are what a lesson usually takes, not targets: a lesson with less to teach is shorter.

| Lesson | Minutes | Sections | Quiz questions | Notes |
|---|---|---|---|---|
| short | 10 to 15 | about 3 | 3 or 4 | one method at most, with its worked example; no `TRY` |
| typical | 20 to 30 | 4 to 6 | 6 to 8 | a simulation where something moves |
| long | 30 to 45 | up to 8 | up to 11 | |

A `TRY` adds about 10 minutes. A time the user agreed to goes into the brief of the plan, and into `js/content/site.js` as `agreed: 15` (minutes for the whole site): the checker then says when the lessons take longer. A time that you only assumed is not agreed: leave `agreed` out, and say the real total at the hand-over.

If the user wants no questions, or nobody can answer: take what the request says, and for the rest a curious adult who studies alone in half-hour sessions, a complete site, no test, no real applications. Say so in one sentence and go on.

**Only what they do not know** leaves out the known ideas and says so in the path. What a lesson needs from one of them stands there in a sentence or two. **The complete site** leaves nothing out: a known idea gets a short section with a question.

## 2. The sources

Read all of them before you outline, conditions and exceptions included. Look at pages with drawings, scans or tables as pictures: the extracted text loses them. A long source goes chapter by chapter. Without sources, send the brief first, then find reliable ones on the web.

Into the plan: ideas and what they need, claims and numbers with their place, what the source assumes, omits or gets wrong, and the **map of the sources**: every chapter or group of pages, with the lesson that uses it or the reason why none does, and what you could not read.

**Claims.** A claim is any statement about the world that could be false: a date, a number, a cause, a name, a law, what a study found, what a program does.

1. Compare it with the user’s sources. Recompute numbers, run code.
2. If they do not contain it, disagree or may be outdated, search the web and open a reliable page: the original paper, law, dataset, manual or institution. A search result that you have not opened confirms nothing. `node <skill>/scripts/source.mjs <address> "words"` shows the sentences themselves, also of a PDF, and the abstract behind a DOI or a PubMed page. Copy the one that carries the claim. Where Node cannot reach the page, open it with your own tool, keep the page itself or its PDF in a file, and run `source.mjs --file <file> "words"`. A tool’s own summary is not the source’s words: ask it for the exact sentence, and mark the claim “Via a tool:” ([starter.md](starter.md), section 2).
3. Two independent sources for what a lesson rests on. Two pages that repeat the same original are one.
4. What informed people dispute is not settled by a source for one side. Say who holds what, why, and how far apart they are in numbers. A work behind a paywall often has a free, legal copy: on the author’s page, in a university repository or a public archive.
5. What stays unconfirmed is left out. If the lesson needs it, the text says beside it that it is not confirmed.
6. **Figures that change**: inflation, prices, rates, fees, records, versions. Take the latest final release, not a provisional or flash estimate, write its date beside the number, and take related figures from that same release: a headline rate from one publication and its core rate from another do not belong together. A projection over many years uses a long-run average from a long series, and the lesson calls it an assumption. The latest release says where things stand now.
7. **A statistic keeps its scope.** Of what, where and when: “31% of adults in the EU, 2023” does not become “31% of people like you”. Compare the scope with the source, as well as the number. Before you compare figures from two sources, make their definitions match: what is counted, and from where. Never hand the learner a check that you left open: settle it, or leave the comparison out.
8. **The decision has evidence.** When the final task is a choice (which treatment, which method, which product), find out how that choice turns out in practice: studies, official statistics, large surveys. A belief such as “the dearer one works better” is answered with that evidence, not only with arithmetic or an invented case.
9. **Their place, their figure.** When the request names a country or a place, give that place’s figure. If you find only a wider one, such as a national or continental average, say so beside it, and tell the user.

Without web access use the sources and what you can compute, and tell the user which claims wait for a search.

**Rules.** “Add the acid to the water, not the water to the acid”, “the adjective goes before the noun”, “a larger sample gives a better estimate”: whatever the learner will follow without thinking. A general claim about a model or a method (“always underestimates”, “is always safer”) is a rule too. Write each one down as a sentence with its condition, and try to break it before you teach it, across the whole range of its parameters: with a small program over all cases where they can be computed, otherwise by searching for the exception. **A learner needs something to follow at every step**, so a rule that turns out false is corrected, not dropped: give it the condition that makes it true, or teach it as a habit (“usually”) with how often it holds and what to do in the exception. A list of steps has to fit in the head, four or five short ones: a longer list that is never wrong helps nobody in the middle of the task. The tests become `rules` of the lesson. Where following a rule wrongly can hurt somebody or cost them dearly (health, electricity, law, money), it rests on a current authoritative source, says for which country or version it holds, and says when to ask a professional.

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
8. **Cases**: a new situation that needs several lessons, after every three or four of them, and one at the end that needs all. In a site of one or two lessons the last section does this; from three lessons on, the case at the end goes into `CASES`.
9. **Real applications**, only if the user said yes (`real: true` in `js/content/site.js` once the site exists): find for each lesson two or three cases in which somebody really used the idea, with name and source. Search for them now: they are the claims that go wrong most often.

10. **What they asked for most.** If the request names a kind of practice (“lots of worked problems”, “drills every day”, “past-paper questions”), that kind is the bulk of the questions, not one of many. Make it with `vary` and a model that computes the answer, so that each attempt is a new case and every key is right.
11. **One name for one count.** Where the subject has two counts that differ by one or by a step (floors counted from 0 or from 1, bits and hex digits, years and the year in which something ends), choose one, write it under conventions in the plan, and compute every number in text, feedback and simulations with the same function. Then search the lessons for the other wording. The same holds for a notation or a numbering that the lesson states (“the first player is always X”): every example and every generated case follows it, and a rule in `rules` tests a sample of them.

**Titles are plain.** The site is called what it teaches (“Tides”, “Contract law”), never an invented name. A lesson title says its topic.

**What not to build.** If asked for learning-style toggles (“visual or auditory”), points, badges, streaks that punish, long prose with one quiz at the end, or decorative animations, advise against them and offer what works instead: several forms of each idea for everyone, visible mastery, gentle reminders, questions all through the text, and simulations with a prediction.

## 4. Approval

Show the path in the chat as a numbered list, one line for each lesson: its title and what they can do afterwards. Below it, one line each: the total time, what you left out, the result of the test if there was one. Simulations, cases and real applications stay in the plan. Ask what to change, and stop: no site and no lesson until they say yes. A single lesson whose path already stood under the questions (section 1) is approved by the answer to them: do not ask twice. If they told you to go ahead, or nobody can answer, show it and go on; the hand-over then gives the lesson titles and where the path stands ([check.md](check.md), section 4).
