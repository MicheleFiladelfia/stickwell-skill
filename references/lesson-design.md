# Writing a lesson

Read this before the first lesson, and keep it open while you write questions. Names in capitals (EX, YOU, LAB…) are blocks of the starter, described in [starter.md](starter.md). The principles hold for any tool.

Contents
1. Before the first sentence
2. The rhythm of a section
3. Style, titles, spoilers
4. Worked examples
5. Questions
6. Feedback
7. Simulations
8. Walkthroughs and work outside the site
9. Cards, own words, cases
10. The last read

## 1. Before the first sentence

Write four lists per lesson:

1. **Goals**, three to five, checkable: steps of the final task (section 3 of SKILL.md). Not “understand Amdahl’s law” but “compute the serial fraction from a measured speedup”.
2. **Misconceptions.** “The sensitivity is the probability that I am ill.” If you cannot name any, you do not know the topic well enough yet: look at forums, teachers’ guides, common errors.
3. **New terms**, each needed by a goal. More than about seven: split the lesson.
4. **One case** that needs every goal: it shows whether the goals belong together, and often becomes the last quiz question.

Order the ideas so that each one uses only what precedes it.

And one line that ties it to the course: **the question that the lesson leaves open** (`leads`), which the next one takes up in its first section. “The king has lost the vote. Why did he try to flee two years later?”, not “Next: the flight to Varennes”.

Typical size: 4 to 8 sections, 20 to 55 minutes; one or two predictions; for each main method an example and a “your turn”; one to three simulations or animations; one or two answers in the learner’s own words (`write`), about different things; 6 to 11 quiz questions. A short lesson has 3 to 5 sections, 15 to 25 minutes and 4 to 6 quiz questions. A TRY adds about 8 minutes.

Every lesson needs goals, a question before the main surprise, a worked example (`EX`) with a “your turn” (`YOU`) for **each distinct method or calculation** (not one example for the whole lesson), a `WALK` when teaching from a multi-step artifact (code, proof, clause, derivation), a simulation or animation (section 7), at least one `challenge` for every lesson with a `LAB`, a quiz, cards, real applications (REAL), and the list of its claims. Do not overuse `still:` to excuse sections that describe a change, trade-off, or visual mechanism. The last lesson, also when it is the only one, has a TRY. Everything else (`IDEAS`, `ROSETTA`) only where the subject asks for it: a short course can do without, while `IDEAS` is strongly recommended for multi-lesson courses as the recurring conceptual compass on the home page. The checker estimates the minutes.

## 2. The rhythm of a section

1. **A concrete case**, with numbers or names.
2. **The basis**: the two or three facts needed to reason about it.
3. **A prediction** (ASK) if the result is counterintuitive, or a **worked example** (EX) if there is a method.
4. **The rule** (FORM, KEYP), and for a method its **steps in general words** (`OL`): complete, in order, with the case in which a shortcut of the example does not work. An example alone leaves the learner with its accidents.
5. **Your turn** (YOU): same kind of problem, other numbers, other surface.
6. **A simulation or animation** (LAB), if something changes, depends on something, or happens in steps.
7. **The trap** (TRAP): the mistake that people really make here.

Not every section needs all seven. After 200 words at most, the learner does something.

## 3. Style, titles, spoilers

Short, technical, human.

**Short.** Start with the point. One statement per sentence. Delete announcements (“in this section we will”), evaluations (“crucial”, “powerful”), repetitions, transitions that carry no logic, and stories beside the point. When a table or a formula says it, do not say it again in prose. Then read once more and cut again: a first draft usually loses a third without losing information.

**Technical.** Use the terms of the field, exactly, and always the same one for the same thing. Define a term at first use, in one sentence, then rely on it. Add **every** domain term, keyword, acronym, law, or named method introduced or used in the lesson to `GLOSSARY` (with `aliases` for plurals, abbreviations, and synonyms, and `[[term]]` at first use), not just a handful of headline terms. One word, one meaning: where “high” is a pitch, a wave is “large”. Words of the trade that look like everyday words are terms too: “proof” and “crumb” in baking. Do not swap a term for an everyday word, and do not leave out a condition to make a statement smoother. An analogy may introduce a mechanism, never replace it, and it says where it fails.

**For this learner.** The brief decides what is technical enough. If a goal does not need the term, the formula or the calculation, say the fact in a sentence, or leave it out. One name less is worth more than one definition more.

**Human.** Address the learner as “you”. Active verbs. Write what you would say to a colleague at a whiteboard. No slogans, no enthusiasm on demand, no rhetorical questions in a row, no lists of three for the sound of it.

**What brevity must not remove:** definitions, the meaning and unit of each symbol, conditions of validity, the basis of a question. Cut words, not information.

| | |
|---|---|
| Wordy | “Load balancing is a crucial concept in parallel computing that plays a key role in achieving optimal performance.” |
| Simplified | “Some workers finish early and get bored.” |
| Right | “All threads wait at the barrier for the slowest one: the running time is the maximum of their times, not the mean.” |

- Numbers instead of adjectives: not “much slower” but “6.1 s instead of 0.65 s”. Compute or measure them, and say on what.
- A formula follows its example.
- One quantity has one value. Where two sources or tables differ, say so beside the second number, and say what a number measures: in coins or in what they buy, per day or per year, of whom. Of several estimates give the usual one and the range, not two extremes from different studies.
- If the learner reads in a second language, keep the grammar easy. The terminology stays.

**Titles** are signs, not slogans. Whoever sees only the title knows what the page is about.

- The site: the ordinary name of the subject, as a book or a course would have it. “Tides”, “Contract law”. No invented word, no pun, no promise: not “Tidewise”, “LexLab”, “Master the sea”.
- A lesson: its topic. A little life is welcome if the topic stays readable: “Spring and neap tides”, “Why there are two tides a day”. Not “When giants pull together”.
- Sections, simulations, examples and cases: what they show. “Depth at low water”, not “The moment of truth”.

**No spoilers.** The simulation or figure below does not open on the answer, and no heading, goal or short description states it: they are visible from the start. Name the question (“Low prevalence”), not the result (“Most positives are false”).

## 4. Worked examples

- Give each distinct method or calculation its own worked example (`EX`) and “your turn” (`YOU`).
- **Process and decision worked examples:** `EX` is not only for numerical calculations. Use it for reasoning and decision procedures (diagnosing a failure, setting a boundary, classifying a case, choosing a rule) where the step headings state the reusable general questions or strategy the learner can apply to any new case.
- Step titles are the plan (“Count false positives”), not the calculation (“5% of 900”). They are visible from the start, so that the learner can try each step before opening it.
- One new idea per step, with its reason if it is not obvious. A step that the learner must repeat is also said as a rule, conversions of units included.
- End with what is easy to miss, in one sentence.
- Clean numbers: attention belongs to the method.
- Follow with the same kind of problem and other numbers. Otherwise the example was only read. Give it `vary`: whoever misses it then gets a button for another one, and goes on after a success, not after a solution they have read.
- **Fading.** The second example of a method, or of one built like it, leaves the last step or two to the learner: `['Divide by all positives', YOU({ … })]`. The next step opens after the answer.
- No “explain why” prompt inside the example (learning-science.md, section 15). Put it after.

**Wrong solutions** come after the learner has solved one, never beside the first example: three or four that look right, and each fails for another reason. Let the learner find the flaw (`lines`, `sort`, `opts`). Things to be compared stand beside each other in a `TABLE`; `TABS` shows one at a time and hides the difference.

## 5. Questions

**Fairness.** Cover everything below the question. Can somebody who has read only what is above derive the answer? If a formula, definition or fact is missing, add it above, with an example that uses other numbers. The same holds for the model answers of `write`, cards and challenges. Check this for each question once the lesson is finished: it is the rule broken most often.

| The learner should… | Kind |
|---|---|
| decide between ideas that people confuse | sort cases into groups, or options |
| calculate | number, with `vary` |
| find a place in a drawing, map or apparatus | point at it |
| locate where something happens or fails | click the line |
| know the order of a process, or assemble a program | put in order, with pieces that do not belong |
| know which construct goes where | fill the gaps |
| write a piece of a program | code that has to pass tests |
| write a query, a formula, a clause, an explanation | `write`: compare with a good version, tick its points |
| connect ideas | `write`: explain it to a friend in a few sentences |
| choose the method | case |
| explain why something happened | options that are rival reasons, sort cases by cause, “what if this had been missing” |

**Options.** Three or four. Each wrong one is a real misconception, with the same length and form as the right one: if the right one is longer or more careful, people learn to spot it. Even them out by giving the wrong ones their reason too, in the words of somebody who believes them, not by cutting the right one until it is vague. No “all of the above”, no double negation, no trick on a word, no two options that claim the same, and the right one not always the odd one out (one “no” among “yes”, or the one that shares most with the others). Ask about a situation (“what happens if”), not about a definition.

**Sorting.** Four to six cases that look alike on the surface and differ in the point that matters. Each says in one sentence why it belongs there. The case does not name the criterion: “the squeal of the wheels”, not “a sharp high squeal” when high is the point.

**Numbers.** Accept rounding (`tol`): without it, 2% for what is computed or has a unit (or the rounding to two decimals, below 0.1 to two digits), nothing for a bare whole number such as a year. Give the computation too (`calc`), so that the checker can compare. Compute what the typical mistakes give: those values get their own feedback.

**Not too easy.** Three questions in a quiz of eight ask for more than one step, contain a number or a fact that does not matter, or ask what cannot be decided from what is given. If a reader gets everything right and could tell the options apart without the lesson, the quiz proves nothing: change those questions first.

**Mixed kinds.** At most half of the quiz questions are options. Producing an answer trains more than recognising it.

**Prose vs code.** In `write` and `order`, text containing formulas or markup is rendered as prose automatically. If a prompt mixes text and code, set `prose: true` or `prose: false` explicitly.

**Small-snippet coding (`make`).** Use only when the learner opted in during the brief and the goal requires writing code. Keep each snippet focused and short (5–25 lines: one function, query, or small block) with 3–6 tests including edge cases, tucking boilerplate/imports into `setup`. In C a test expects a number, a boolean or a string. The editor is **desktop web only**: on phones and touch devices the engine hides it, offers a skip with the solution, and leaves these questions out of the quiz and the review, so never rely on `make` alone: each idea also needs a question that a phone can ask.

**Variation.** The quiz asks the ideas of the text with other stories and numbers. If recognising the example is enough, it tests memory of the example. For every method let the page choose the numbers or the case (`vary`): in the review the learner meets the method again, not the result. Where nothing is calculated, `vary` picks one of three or four situations that need the same reason: the same question word for word is soon answered by its look. At least the two ideas that matter most in a lesson get it.

## 6. Feedback

- **why** gives the reasoning behind the right answer to everybody, including those who guessed.
- **no** addresses one wrong answer: which question it *would* answer, and which step failed.

Weak: *“Wrong. The correct answer is 64%.”*
Good: *“That is the sensitivity, P(positive | disease). The PPV conditions the other way round.”*

One or two sentences. No blame, no cheering. A hint asks the question that leads to the answer, it does not reveal half of it. For `num` questions, anticipate at least two specific wrong calculations or formulas in `no` (explaining how the learner arrived there). For `lines` questions, comment on at least two plausible wrong lines in `no`.

## 7. Simulations

**When.** Ask of each idea: does it change over time? Does it depend on something? Does it happen in steps? Do parts act on each other? One yes is enough: build it. No subject is exempt:

| What the idea is | What the learner sees or moves |
|---|---|
| a quantity that depends on another, a trade-off | sliders and a curve, with the turn in it (`SLIDERS`) |
| a mechanism, a procedure, an algorithm | the parts, step by step (`STEPS`, `traceEl`) |
| a development in time or space: a front, a trade route, an epidemic, a dynasty | a map or a timeline that plays |
| a decision with rules: a contract, a diagnosis, a tax, a grammar | switches for the facts, and the outcome that follows, with the rule that decided |
| causes of an event | take one cause away: which links of the chain still hold? Mark it as a model, not as history |
| chance, a sample, a rare event | draw a hundred times and watch the share settle |
| something to hear or to see | change one element and compare |

**When not.** Complete the sentence: “After moving [control], the learner has seen [visual change] when [condition].” If you cannot, or if the sentence is really “has read that…”, or if a table shows the same, redesign the simulation or make a table/drawing and write the reason into `still`: `still: { lesson: '…' }`, or for one section `{ section: '…' }`. “Not a scientific subject” is no reason. Neither is decoration one for having it: movement that shows nothing costs attention.

**Mechanism and curve.** Where the idea is a relation between two quantities, the learner sees its curve once, beside or after the mechanism: the squares that vanish explain the halving, and only the curve shows how flat it becomes.

**Five checks for every simulation:**
1. **Visual cause and effect:** Moving *every* control visibly changes the drawing, chart, or diagram itself—never only a number or verdict sentence below it.
2. **Phenomenon over formula:** Show the mechanism or failure mode directly (spatial layout, contrasting states, motion, distortion, queue, balance), not a generic curve when a diagram makes the cause obvious at a glance.
3. **Cross a turning point:** Control ranges must span at least one qualitative shift (works → fails, dominant → reversed, balanced → overloaded) so the learner discovers where behavior flips.
4. **The outcome is on the screen:** what the lesson asks about (the pay, the date, the sound) is what the controls change, not only a step on the way to it. And the simulation can test the sentence it illustrates: its controls reach both sides of the claim.
5. **“Has seen”, not “has read”:** If removing the verdict text would leave the learner unable to tell what changed, rebuild the visual representation.

**Build custom simulations when they teach better.** Do **not** limit yourself to the `STEPS` and `SLIDERS` presets. Building bespoke, custom visual simulations (`mount(host, opts)`) tailored specifically to the topic—with SVG, Canvas, interactive grids, state machines, or step-by-step traces—is allowed and **strongly recommended** whenever a custom interactive representation illuminates the mechanism better than a preset.

**High-impact simulation archetypes** (adapt to any subject):
1. **Break it / Broken vs Correct:** Let the learner manipulate or step through the system to trigger the failure mode or paradox, then toggle (`segEl`) to the fixed/correct version to see what prevents it.
2. **Compare strategies on the same case:** Hold the scenario fixed and switch between two to four policies, methods, or models (`segEl` / `selectEl`) to see visually and quantitatively why one fails where another succeeds.
3. **One reusable engine with presets (`opts`):** Build one deep visual simulator and call `LAB('id', { ... })` with different presets across lessons instead of building several shallow throwaway widgets.

What it computes or shows is a claim like any other. `model` says it below the simulation, in one or two sentences: what is computed and from which source or section, what is left out, which numbers are invented. A constant chosen to make the picture come out is an invented fact, and the learner takes it for evidence: derive it, find it, or leave that part out.

- The question stands above it, and the learner has committed to an answer.
- **It has a task** (`LAB('id', { task: '…' })`): something to find or to bring about, with a prediction first. “Set the prevalence to 1%. Which of the other two controls can lift the PPV above 50%?” Not “explore what happens”.
- One to three controls, each with a visible effect.
- It opens in a neutral state: the worked example, or zero.
- A **multi-state diagnostic verdict** below interprets the current state and changes with it—recognise three or four distinct regimes or failure modes of the model, not a flat binary good/bad message (“False positives dominate: the group without the disease is 99 times as large”).
- Processes: `playEl` gives play, pause, back, forward and a slider. It never starts by itself, and each step says what happens.
- Test the model with every example of the lesson and with extreme values: what it prints is what the exact calculation gives. Round only what is shown, never a value that is used again: “1 in 1000” for 1.5 contradicts the text. Every printed number says of whom or of what.
- On a phone the control and what it changes are on the screen together.
- Keyboard, phone, both themes, reduced motion. Colour is never the only sign.
- **Reuse it in the review as a challenge:** every lesson with a `LAB` includes at least one `challenge`, another task than the one above it (“bring the efficiency below 50%, in two ways”).

For data charts, follow the dataviz skill if it is available.

**Structure** (an order, a chain of causes, parts, sizes, a course) has ready-made pictures: the table in [starter.md](starter.md), section 4, says which one. Use `STEPS` and `SLIDERS` only when a simple sequence or pure curve genuinely fits; otherwise build a custom `mount` simulation—see [starter.md](starter.md), section 8.

**Drawings** (FIG) for what has a shape or a place. Labels stand in the drawing, next to what they name. The caption says what to look at, not what it is. A picture without a task or an explanation goes.

## 8. Walkthroughs and work outside the site

**WALK**: code, proof, contract or text on one side, steps on the other; each step highlights its lines. Order the steps by idea, not from top to bottom. “Test me” hides the explanations.

**TRY**: in the last lesson always, elsewhere where it fits: a program to run, a measurement, a text to write. Use `make` for short in-site snippet drills, and use `TRY`—ideally backed by a ready-to-use `practice/` folder (starter files, datasets, texts, programs, or build commands)—whenever the learner benefits from real experiments, measurements, or tool use outside the browser. Steps: *Predict, Run, Investigate, Modify, Make*. The expected result stays closed until asked for, and is a claim: from a source, or from your own run with the same file that the learner gets, with the numbers and the machine. If you can do neither, ask what they observe and predict nothing.

## 9. Cards, own words, cases

**Cards** hold what is worth knowing by heart: when to use what, why something happens, a formula with its assumption. One idea, one possible answer, one to three sentences. “When does X fail?” beats “What is X?”.

**Own words** (`write`): a question, three to six points, one model answer in spoken language. The learner ticks the points, so each must be recognisable: “the group without the disease is much larger”, not “good reasoning”.

**Each thing once.** A card, a question in the text, one in the quiz and an explanation with the same answer are one question asked four times. What the learner explains in their own words needs no card that asks the same. The return with another case is not repetition: that is what `vary` is for.

**Cases** combine lessons: one after every three or four, and one at the end. A situation as it arrives in practice (measurements, a complaint, a wrong suspicion), then three to five decisions that build on each other. Prefer **progressive evidence**: the question of step 2 begins with what the decision of step 1 brought to light, a new measurement or symptom, instead of four questions on the same paragraph. Do not name the lesson: recognising it is the exercise. Close with what to take from it.

**REAL**: two or three real applications in every lesson (one, if only one holds), and one habit to take from them. They come after the learner has used the idea: in the section where it fits, or at the end.

- **Real**: a person, firm, authority, place or product with a name, and a date or a figure. “Companies use this to optimise” is none. An invented scenario is none either, however likely: it goes into a question or a case.
- **An application** that belongs to the question of this learner: what they did with exactly this idea, and what came of it. Not where the topic “plays a role”. Use the terms and, where there are any, the numbers of the lesson, so that the learner recognises the step they have just taken.
- **From different fields**, and from more than one country where the subject allows it, if possible one close to this learner. One of them a failure, where somebody ignored the idea, if there is one: successes alone make every method look safe.
- **In subjects without a method**, such as history: what still works this way, or who later used, copied or cited it.
- **With a source** in `claims`, one for each case. Search for the case first and write afterwards. The maker’s own story is not enough: find an independent or technical account, and check that the idea really worked there. A celebrated case can have failed. If you find only one that holds, show one.
- **Test the habit actively:** tie the lesson’s `habit` to at least one realistic diagnostic or transfer question (in `quiz`, `cards`, or `write`) so the learner practices applying it in spaced repetition rather than only reading `REAL`.

## 10. The last read

**The blind test.** You wrote the answers, so every question looks fair to you. The script shows the lesson as a stranger meets it: the text up to a question, and nothing after it. Cards and challenges come last, as open questions.

```
node <skill>/scripts/blind_test.mjs <site>                         the lessons, and how many parts they have
node <skill>/scripts/blind_test.mjs <site> <lesson> 1              part 1, then 2, 3, … to the quiz
node <skill>/scripts/blind_test.mjs <site> <lesson> --grade answers.txt
```

The reader answers from the text alone, writes one line per question (`3: B`, or `3: B ? two answers fit`), and only then opens the next part. The reader is somebody without your context: a fresh agent, or a person. Give them the commands and nothing else. Doing it yourself finds almost nothing: you know the key.

A wrong practice or quiz answer means that the key is wrong, that the question can be read in two ways, or that the lesson does not teach it. Correct the lesson, not the reader. A wrong *prediction* is fine, if it could be reasoned about.

The other passes are in section 7 of SKILL.md.
