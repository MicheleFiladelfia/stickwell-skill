# Phase 3: checking a lesson, and handing over

After **every** lesson, not only the first: the tools and your own passes (3a) before the next lesson is begun; the fresh reviewers (3b) as often as the verification level says.

Contents: 1. The tools · 2. The passes (verification levels, without a fresh agent) · 3. Repair · 4. Hand over

## 1. The tools

```
node <skill>/scripts/check.mjs <site>                         content, numbers, rules, sources (their pages are opened), contrast, every page in the
                                                              browser at two sizes and in both themes, the review a week later. Pictures: <site>-pictures
node <skill>/scripts/check.mjs <site> --final                 the last step: the same, and the plan: approval, state of the lessons, promised simulations, checks still open, check_content counts that differ from this run, then READY or NOT READY
node <skill>/scripts/check_content.mjs <site> --vary --labs   the questions that are made anew, and what each simulation says in each state and after each button: read them
node <skill>/scripts/calc.mjs <site> '<expression>'          a number computed with the site's own functions; --file test.mjs tests the model
node <skill>/scripts/blind_test.mjs <site> --cold 1           every question alone, for a reader who has not seen the lessons: part 1, then 2, 3 …
node <skill>/scripts/blind_test.mjs <site> <lesson> 1         the lesson as a stranger meets it, part 1, then 2, 3 …; --grade answers.txt compares
node <skill>/scripts/blind_test.mjs <site> <lesson> --refute  every rule and claim, for somebody who tries to break them
```

Without `--links`, `check_content.mjs` opens no address. With it (and `check.mjs` uses it) it opens only the site's own addresses, and OpenAlex or PubMed for the abstract behind a DOI, and prints the hosts it asked. If a sandbox stops the browser or the network, ask for the permission to run the command outside it. Behind a proxy the scripts use HTTPS_PROXY themselves (Node 22.21 or newer). A page that Node cannot reach: `source.mjs --file` ([plan.md](plan.md), section 2). Without a browser of any kind: [engine.md](engine.md), section 4.

`check.mjs` fails on warnings too. Some are only named, because you may not be able to settle them: no second reader, a source that nobody could open, sources that Node could not reach from this computer, a rule that nobody could try, and, while lessons are missing, a course without its last task or case. With `--final` it ends with “NOT READY: work left in …”, or with “READY TO HAND OVER, but tell the user: …” and the list of what this computer could not check: one line for each kind (no second reader, no web, no browser, a claim read through a tool), naming the lessons it concerns. Where `course-plan.md` says Author only, the missing second reader is one line for the whole site.

## 2. The passes

The tools cannot judge the teaching. One at a time. Passes 1, 5, 6 and 7 are yours (3a); passes 2, 3 and 4 need somebody who has not seen the lesson being written (3b):

1. **The request.** Read it once more. Does the site answer each part of it, a “how much” with a number? Take three or four different situations that this learner will really meet, and go through each with the lesson alone: what do they do first, what do they read on the instrument or the page, what do they choose, and what when it goes wrong? Is there a stretch, from the first move to the last, for which the lesson says nothing? A lesson that explains how a thermostat works and leaves them helpless in front of their own heating controls has missed the request. If they asked for a lot of one kind of practice, count those questions. Then put the line “What a beginner believes instead” of the plan beside the lesson: for each mistake in it, name the prediction, trap, wrong option or simulation that answers it. A mistake that has none gets one now, or leaves the plan with its reason.
2. **The cold reader** (fresh). A question is read without its lesson, and you cannot see what yours leaves out: you know what you meant. Give a fresh agent who knows the subject and has not read the lesson only `--cold`, part by part. They write `? what is missing` wherever they would have to guess. Put what is missing into the question, then look for the same habit in the others. It is a reader of its own: after the lesson nobody can read a question cold.
3. **The blind reader** (fresh). A fresh agent, who has not seen the lesson being written. A copy or fork of you is not fresh: it has read the lesson, the key and your reasons, and agrees with you. If your tool passes the conversation to a new agent by default, turn that off. Give them the blind test and nothing else: they answer from the text alone, part by part. A wrong answer in practice or quiz means that the key is wrong, the question can be read in two ways, or the lesson does not teach it: correct the lesson, not the reader.
4. **The opponent** (fresh). Another fresh agent, or the same one afterwards, with the output of `--refute`. Their task is to find the case in which a sentence is false, with a test of their own written from the sentence (one that repeats its author's mistake proves nothing), or by opening each source and checking the direction of every comparison. Then they look for a main cause, condition or usual estimate that is missing, and for a sentence that contradicts its own table or simulation. What was BROKEN or UNCLEAR you correct wherever it stands. Write `second`, and for each rule that no program can test `tried`.
5. **The simulations.** Do each task and challenge yourself with the controls. Can the answer be reached within the ranges of the controls, and is it not there already? `check_content.mjs` compares challenges with the ends of the sliders, names text above that gives the result away, and drives each simulation to find one that breaks. Does the learner commit to a prediction before the result shows, or does the task only say “predict”? `check_content.mjs` finds a task with nothing to collect its prediction; you check that the `ASK` above asks what the task predicts. Where a question is a sound or a picture, read the code that makes it: can every option be the answer, do the notes, ranges and directions stay where the lesson says? Read `--labs`: it shows each state, every step of a short slider, what each button leads to (buttons that appear on the way too), and how many buttons it pressed. Does the sentence fit the numbers beside it? Then recompute what it claims, from the values on the screen and in another way than its code: if it says that something is hidden, larger, safe or impossible, try to show the opposite. A verdict that compares two quantities over time (paid in and worth, before and after costs, real and nominal) is tried at its edges: low returns, short times, zero. It must hold in every state, and so must the key of a `sort` question about the same comparison.
6. **The pictures**, in `<site>-pictures`: every simulation and drawing at both sizes, the rest at the size of a phone. Can you read each label? Does the drawing alone show the idea?
7. **The text.** Revise it as the end of [WRITING.md](WRITING.md) says, if you have not. Which sentence can go? Which quiz question retells an example of the text? Which wrong option would nobody choose, and is the right one the longest or the only one with a reason? Is every amount in words (“twice”, “a third more”, “most”) true of the numbers it speaks of?

### Without a fresh agent

Fresh means started by a tool that does not pass this conversation on (an agent or task tool, a new chat). Without one, ask a person. Without either, do not pretend: write `not run: no fresh agent here` in the cells of the plan, and do this yourself, because it still finds most of what a reader would:

- **Instead of the cold reader:** for every item that goes into the review (quiz, cards, challenges), list each assumption it does not state: counts, units, the measure of a “how much”, a “the …” that the item does not introduce, conventions, what happened to each part of a scenario, which version or country. Write the missing ones into the item. For a long scenario, replay it under every other reading and keep it only if one answer survives.
- **Instead of the blind reader:** cover everything below each question in the text and ask whether the lines above give its basis.
- **Instead of the opponent:** take each rule and claim of `--refute` and try to make it false: compute the cases, or search for the exception. Then write down what an expert would say first about the request: the main evidence, the main cause, the usual estimate. Check that the lesson has each of them.

Do this after every lesson, once your other passes are done, not at the end of the course: what it finds in lesson 1 you then avoid in lesson 2. Then tell the user that nobody but you has read the lessons.

### Verification levels

The tools and your own passes (1, 5, 6, 7) run after every lesson at every level. The level says only how often fresh reviewers do passes 2 to 4:

- **Thorough** (default for 1 to 3 lessons, or an exam): after every lesson.
- **Balanced** (default for 4 lessons or more): lesson 1, then groups of three or four, one agent for the cold read and one for the reader and the opponent, the last group when the course is finished. Write on while a group fills. What a reviewer finds, look for in every lesson written so far.
- **Fast**, only if the user chooses it: one review of the whole course, at the end, by two fresh agents: one for the cold and blind reads, then one for the opponent ([subagent-prompts.md](subagent-prompts.md)). Tell the user that only one review ran.
- **Author only**, when neither a fresh agent nor a person can be had here: the section above, after every lesson.

## 3. Repair

- Every error and every warning, whoever found it. Then run the checks again: a repair can break something else. After a change of facts, rules or questions the same reader looks at the changed places.
- The cause, not the message. A warning is not solved by a reason written only to silence it, by a test made to pass, by a reader who did not exist, or by deleting what the lesson needs.
- **Correct, and still simple.** What an opponent finds usually adds a condition. Once their repairs are in, read each changed sentence, goal, question and card again as this learner. An exception that the learner will not meet does not bring a new term, rule or question into the lesson: narrow the sentence to the case that is taught (“for the whole numbers used here”), say “usually”, or put the exact wording into `claims`. If a sentence has to be read twice, rewrite it, then check that it is still true.
- A warning stays only if you tried and its cause cannot be repaired here, or the warning does not fit this text and you can say why: copy the whole warning into `accepted-warnings.txt`, beside the site, with what you tried after “#”. The user hears each one. Never accept one that says what the learner needs is missing (a model answer that the lesson does not teach, a basis that comes later): add it to the lesson.

## 4. Hand over

**First the plan, then your own words.** Put the approved path beside the finished site, lesson by lesson: is each goal taught and asked, each named topic there, each mistake under “What a beginner believes instead” answered, each simulation the one that was promised? Does the preview on the home page pass the test of [design.md](design.md), section 3, read by somebody who has seen nothing else? Check what you will say about the site against the site itself: “set it to your own numbers” only if every control can be set. What is missing you add, or you name it to the user as left out, with the reason. Never drop it silently: they approved it. Bring the state of the lessons and the table of checks up to date, and write a check as done only if it was run; if it was not, write why in its cell. **Then run `check.mjs <site> --final`.** While it says “NOT READY” the site is not finished: do what is open, or tell the user in point 2 below. When it says “READY TO HAND OVER, but tell the user”, each item of its list goes into point 2.

About 150 words in all, counting the lines that apply, and never more than 160: a message that runs longer has kept what belongs in the plan, so cut it there, not in what they must know. In this order, with one line each where it applies: the lessons take longer than the user agreed to (both numbers: never leave it to be found), code runs on their computer unsandboxed ([code.md](code.md)), they never saw the path because they told you to decide (the lesson titles in one line), there is an exam (set its date in Settings: the plan of the last days depends on it).

1. what the site is, for whom you made it if nobody answered your questions, and how to open it: a double click on `Open.command` (Mac) or `Open.bat` (Windows), `sh Open.sh` in a terminal of that folder (Linux, where a double click often shows the text of the file), or `index.html` without Node;
2. what not to rely on yet: facts and rules that nobody could confirm or that only you have checked, checks that were not run, or that a reader made only once at the end, what the path promised and the site does not have, errors in their sources, a convention the site chose where the source is silent, what you could not repair. Say each kind once, in a few words, as `check.mjs --final` groups them, without lists of sources, figures or numbers: those stay in the plan;
3. one thing to do now: “Study the first lesson, then tell me which question you got wrong although you had understood the text.” Usually its basis was missing.

If it fits this user, one more line: an AI can explain and ask questions inside the site, connected under Settings with their own plan or an API key, and it may cost money. It can also become an app on the phone once it is online: publish nothing without a yes.
