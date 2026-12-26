# Phase 3: checking a lesson, and handing over

After **every** lesson, not only the first.

## 1. The tools

```
node <skill>/scripts/check.mjs <site>                         content, numbers, rules, sources (their pages are opened), contrast, every page in the
                                                              browser at two sizes and in both themes, the review a week later. Pictures: <site>-pictures
node <skill>/scripts/check.mjs <site> --final                 the last step: the same, and the plan: approval, state of the lessons, promised simulations, checks still open
node <skill>/scripts/check_content.mjs <site> --vary --labs   the questions that are made anew, and what each simulation says in each state: read them
node <skill>/scripts/blind_test.mjs <site> --cold 1           every question alone, for a reader who has not seen the lessons: part 1, then 2, 3 …
node <skill>/scripts/blind_test.mjs <site> <lesson> 1         the lesson as a stranger meets it, part 1, then 2, 3 …
node <skill>/scripts/blind_test.mjs <site> <lesson> --refute  every rule and claim, for somebody who tries to break them
```

If a sandbox stops the browser or the network, ask for the permission to run the command outside it. Without a browser of any kind: [engine.md](engine.md), section 4.

`check.mjs` fails on warnings too. Some are only named, because you may not be able to settle them: no second reader, a source that nobody could open, a rule that nobody could try, and, while lessons are missing, a course without its last task or case.

## 2. The passes

The tools cannot judge the teaching. One at a time:

1. **The request.** Read it once more. Does the site answer each part of it, a “how much” with a number? Take three or four situations that this learner will really meet, different from each other, and go through each with the lesson alone: what do they do first, what do they read on the instrument or the page, what do they choose, and what when it goes wrong? Is there a stretch, from the first move to the last, for which the lesson says nothing? A lesson that explains how interest compounds and leaves them helpless in front of their own loan offer has missed the request.
2. **The cold reader.** A question is read without its lesson, and you cannot see what yours leaves out: you know what you meant. Give a fresh agent `--cold`, part by part (`<site> LESSON --cold 1` for one lesson), and nothing else. They know the subject, have not read the lesson, and write `? what is missing` wherever they would have to guess. `--cold --grade answers.txt` lists those places and the answers that differ from the key. Put what is missing into the question, then look for the same habit in the others. It is a reader of its own: after the lesson nobody can read a question cold. `check_content.mjs` finds words that point at the page only in English: in another language only this reader does.
3. **The reader.** Somebody who has not seen the lesson being written: start a fresh agent, this skill asks for it. Fresh means that it begins without this conversation: a copy or fork of you has read the lesson, the key and your reasons, and agrees with you. If your tool passes the conversation to a new agent by default, turn that off. Give them the blind test and nothing else. They answer from the text alone, one line per question (`3: B`, or `3: B ? two answers fit`), and only then open the next part. `--grade answers.txt` compares. A wrong answer in practice or quiz means that the key is wrong, the question can be read in two ways, or the lesson does not teach it: correct the lesson, not the reader.
4. **The opponent.** Another fresh agent, or the same one afterwards, with the output of `--refute`. Their task is to find the case in which a sentence is false. Agreement is no result. Where cases can be computed they write their own test from the sentence, without looking at yours: a test that repeats the mistake of its author proves nothing. For claims they open each source with `source.mjs`, quote its sentence, and check the direction of every comparison. Then they compare the explanation with an overview of the subject: is a main cause, a condition or the usual estimate missing? And the lesson with itself: does a sentence contradict its own table or simulation, do the conditions of an invented case exclude each other? What was BROKEN or UNCLEAR you correct wherever it stands. Write `second`, and for each rule that no program can test `tried`.
5. **The simulations.** Do each task and challenge yourself with the controls. Can the answer be reached, and is it not there already? Read `--labs`: does the sentence fit the numbers beside it? Then recompute what it claims, from the values on the screen and in another way than its code: if it says that something is hidden, larger, safe or impossible, try to show the opposite.
6. **The pictures**, in `<site>-pictures`: every simulation and drawing at both sizes, the rest at the size of a phone. Can you read each label? Does the drawing alone show the idea?
7. **The text.** Revise it as the end of [WRITING.md](WRITING.md) says, if you have not. Which sentence can go? Which quiz question retells an example of the text? Which wrong option would nobody choose?

Without a fresh agent, a person. Without either, do passes 3 and 4 yourself after everything else is finished, sentence by sentence, and say that nobody else has tested it. The cold read nobody can do on their own work: say that it was not done.

### Verification levels (Fast / Balanced / Thorough)

The automated tools (`check.mjs`, `--vary`, `--labs`) and the author's own passes (1, 5, 6, 7) always run after **every** lesson. Only how often the fresh independent reviewers (passes 2 to 4) run changes by level:

- **Thorough** *(default for 1–3 lessons or exams)*: all three fresh-reviewer passes (2, 3, 4) after **every** lesson.
- **Balanced** *(default for 4+ lessons)*: fresh reviewers on lesson 1 (pilot gate), then on the following lessons in groups of three or four (one agent for the cold read, one for the reader and the opponent), with the last group when the course is finished. Do not wait for the group to be full before writing the next lesson. What a reviewer finds, look for in every lesson written so far.
- **Fast** *(when chosen by the user to save time/tokens)*: skip per-lesson fresh reviewers while writing, and run **one single final review by one fresh subagent** once the whole course is complete (using the Final Review template in [subagent-prompts.md](subagent-prompts.md)). Tell the user in the handover that only a single final independent pass was run.

No finished site is handed over without at least one independent review pass (unless no fresh agent or second reader is available here, in which case say so plainly).

## 3. Repair

- Every error, and every warning that is serious or that you can repair, whoever found it. Then run the checks again: a repair can break something else. After a change of facts, rules or questions the same reader looks at the changed places.
- The cause, not the message. A warning is not solved by a reason written only to silence it, by a test made to pass, by a reader who did not exist, or by deleting what the lesson needs.
- A warning stays only if the text is better as it is, or if three attempts have failed.

## 4. Hand over

**A longer site than agreed is said, not left to be found.** If the lessons take longer than the time the user agreed to, say both numbers in the report.

**First the plan.** Put the approved path beside the finished site, lesson by lesson: is each goal taught and asked, each named topic there, each simulation the one that was promised? Does the preview on the home page pass the test of [design.md](design.md), section 3, read by somebody who has seen nothing else? What is missing you add, or you name it to the user as left out, with the reason. Never drop it silently: they approved it. Bring the state of the lessons and the table of checks up to date, and write a check as done only if it was run; if it was not, write why in its cell. **Then run `check.mjs <site> --final`.** While it says “NOT READY” the site is not finished: do what is open, or tell the user in point 2 below.

At most six lines, in this order:

1. what the site is, for whom you made it if nobody answered your questions, and how to open it: a double click on `Open.command` (Mac) or `Open.bat` (Windows), `sh Open.sh` in a terminal of that folder (Linux, where a double click often shows the text of the file), or `index.html` without Node;
2. what not to rely on yet: facts and rules that nobody could confirm or that only you have checked, checks that were not run or, in Balanced/Fast mode, were made in groups or once at the end, what the path promised and the site does not have, errors in their sources, what you could not repair;
3. one thing to do now: “Study the first lesson, then tell me which question you got wrong although you had understood the text.” Usually its basis was missing.

If it fits this user, one more line: an AI can explain and ask questions inside the site, connected under Settings with their own plan or an API key, and it may cost money. It can also become an app on the phone once it is online: publish nothing without a yes.
