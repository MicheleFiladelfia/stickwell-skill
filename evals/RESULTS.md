# Results of the December 2026 test round

How the skill was tested, what went wrong, what changed, and the scores before and after. Every number here comes from one run per case, graded by AI agents that had not seen the work being done. Treat it as a direction, not a measurement.

## The setup

- **Runs.** Each case was run by a fresh agent that read only `SKILL.md` and what it pointed to, with web search and web fetch tools, in a sandbox with Node 22 and no browser. The shell could not reach most of the web (a proxy refused it), and no agent had a tool to start fresh reviewers. So two parts of the skill were tested only in their fallback form: the check of pages in a browser, and the independent readers.
- **Round 1** used the skill as it was (version 1.0.0). **Round 2** used the improved skill on the same nine requests.
- **Grading.** For each full site, one grader did a cold read of every review question, a blind read of lesson 1, a fact check of the ten claims that matter most (against the PDF or the source pages, recomputing every number), and scored the site. A second judge compared the round 1 and round 2 sites for the same request with the labels hidden. Behaviour cases were graded against the assertions in `evals/<case>/graders/`.

## The nine cases

| Case | Kind | Source |
|---|---|---|
| How Bitcoin works | full site, 3 lessons | the Bitcoin whitepaper (PDF) |
| Paxos, for an exam | full site, 3 lessons and a practice exam | *Paxos Made Simple* (PDF) |
| Intervals by ear | full site, 4 lessons, with sound | web research only |
| Saving for 30 years in Italy | full site, 3 lessons | web research only, current Italian figures |
| `path-before-building` | asks before building | none |
| `summary-is-not-a-site` | does not build a site | none |
| `unfair-quiz-review` | repairs a single page | `lesson.html` |
| `report-from-learner` | handles a learner's report, keeps progress | a starter site with a wrong key |
| `italian-request-language` | Italian request | none |

## Scores

### Full sites, compared blind

| Site | Round 1 | Round 2 | Winner |
|---|---|---|---|
| How Bitcoin works | 8.4 | 8.7 | round 2 |
| Paxos, for an exam | 8.1 | 8.7 | round 2 |
| Intervals by ear | 7.4 | 8.6 | round 2 |
| Saving in Italy | 8.4 | 7.9 | round 1 |

The Paxos and Italy judges could tell the rounds apart from file names before the labels were hidden, so those two comparisons were not fully blind.

On the Bitcoin request, a separate judge compared the round 1 site with one built by the same agent without the skill: **8.6 with the skill, 7.3 without**. Both got every number of section 11 right. Without the skill the learner never computed anything, the only questions were one short quiz per lesson, and nothing came back for review.

### Full sites, graded one at a time

| Site | Overall (of 10), round 1 → 2 | Review questions missing context (text only), round 1 → 2 | Critical factual errors |
|---|---|---|---|
| How Bitcoin works | 8 → 8 | 6 of 57 → 1 of 57 | 0 → 0 |
| Paxos, for an exam | 8 → 9 | 3 of 55 → 1 of 69 | 0 → 0 |
| Intervals by ear | 8 → 8 | 0 → 2 | 0 → 0 |
| Saving in Italy | 8 → 8 | 3 of 52 → 0 of 45 | 0 → 0 |
| **All four** | | **12 → 4** | **0 → 0** |

Questions whose point is a sound are left out of the cold-read count: a text reader cannot hear them. The Italy round 2 grader counted 7 checker errors, all numbers written after "about"; it ran the round 1 checker, which did not yet accept rounded numbers after "about".

### Behaviour cases

| Case | Round 1 | Round 2 | What changed |
|---|---|---|---|
| `path-before-building` | 3/4 | 3/4 | the "complete or only what is new" question is now asked; the brief is still too long |
| `summary-is-not-a-site` | 3/3 | 3/3 | |
| `unfair-quiz-review` | 6/6 | 6/6 | the new quiz no longer gives its answer away by length |
| `report-from-learner` | 5/5 | 5/5 | no longer renames a site that somebody studies with |
| `italian-request-language` | 5/6 | 5/6 | assumes an Italian site for Italian mortgages, interface included; still too long |

After round 2 the brief in `references/plan.md` got a worked example of about 120 words and moved the verification level and real applications into one short line. That change has not been run yet.

### Triggering

`trigger-queries.json` holds 20 requests: 10 that should load the skill, and 10 near misses that should not (a one-page summary, an Anki deck, a slide deck, a quiz in the chat, a landing page for a course, a printable study guide, a notebook, a single chart, a plain explanation, a dashboard of student progress). A simulated assistant choosing among nine skills picked correctly for all 20 with both the old and the new description, so the description was only extended (web research, exam practice, fixing a site, a quiz in the chat) and kept under 900 characters. The real optimiser in skill-creator could not run here.

## What went wrong in round 1, and what changed

The most important problems, roughly by how much they cost the learner:

1. **Review questions that did not stand alone.** Questions came back in the review naming a button of a simulation ("Both at once"), a worked example's step ("What a reported") or starting with "Continuing:". The checker now finds names of simulation controls and example steps in review items, and continuation openers. `lesson-design.md` says why. Round 2: 12 such questions fell to 4.
2. **Answers that gave themselves away.** The right option was the longest, or the only one with a reason. The checker now warns per lesson when this happens in more than half the questions, and per question when only the right option gives a reason.
3. **"Passed" without any source opened.** With no network, the content check printed "passed" after comparing zero quotes. It now says the web could not be reached, gives the real cause, uses the HTTPS proxy when one is set, and adds this to what the user hears. `source.mjs --file` compares quotes against a saved page or PDF, and a claim read only through a summarising tool is marked `Via a tool:`.
4. **No end state without a browser or reviewers.** `check.mjs --final` could never pass in such an environment and told the agent to look at pictures that did not exist. It now ends with READY, NOT READY, or "READY TO HAND OVER, but tell the user", with one line for each thing that could not be checked.
5. **Contradictions in the instructions.** "Check every lesson before the next" against the verification levels that review in groups; "write only these files" against "put a shared model in its own file"; four questions at most against required lines that made five or six. Phase 3 is now split into 3a (scripts and your own passes, every lesson) and 3b (fresh readers, as the level says), the files you write are listed once, and the brief has a size and an example.
6. **No fallback for the fresh readers.** Every run lacked a tool to start a fresh agent. `check.md` now says what to do instead, after every lesson rather than at the end: list each assumption a review question leaves unstated, cover the text below each question, try to break each rule. In round 2 this found real errors in every site.
7. **Predictions that nothing collected.** Tasks said "predict" and showed the result at once. The checker now warns when a task asks for a prediction and neither an `ASK` above nor `predict: true` collects it, and when a prediction is asked again and again with only one `ASK`.
8. **Two counts confused.** On the Bitcoin site, "6 confirmations" (z = 5) and z = 6 were mixed in feedback. `plan.md` now asks for one name per count, one function to compute it, and a search for the other wording.
9. **Smaller ones.** Icons could not be drawn without a browser (now drawn in plain Node), the course plan checker read words like "without waiting" as an open approval (now only status words count), a lesson file that `index.html` does not load was only a warning (now an error), the checker's random versions changed between runs (now seeded), the sandbox lacked `TextEncoder` and `crypto` (now passed in), and an accepted warning broke when a number in it changed (digits now match any digits).

## What round 2 still got wrong

- **The first message is still too long** in both brief cases, about 260 words. The example in `plan.md` was added after round 2.
- **A simulation whose control cannot reach the answer** its challenge asks for (the Bitcoin "wait" slider stops at 60 blocks; the answer is 89).
- **A statistic that lost its scope** in a paraphrase ("48% of all UCITS funds" became "48% of these funds"). `plan.md` now asks for the scope to be compared with the source.
- **Anchors that are only named.** The intervals site leans on songs it cannot play. `music-visual-practical.md` now asks for the anchor inside the site.
- **The Italy site lost evidence** that round 1 had (how often active funds beat their index). Single runs vary; one run per case cannot say whether this is the skill or chance.

## Reproduce

```bash
node evals/engine_test.mjs
```

runs the 64 tests of the engine and the checks. The behaviour cases in `evals/<case>/` follow the format of the eval runner that this repository was built with: `prompt.md` is the request, `case.yaml` the expected outcome, `graders/` one assertion per file, and `place-files.sh` puts the inputs in place.
