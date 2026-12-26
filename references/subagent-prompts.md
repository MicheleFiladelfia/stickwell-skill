# Subagent Prompts for Independent Verification

Use these templates when spawning **fresh** subagents (zero shared conversation context) for the independent passes defined in [check.md](check.md):

- **Pass 2 — Cold read (`--cold`):** A fresh agent who has **not** read the lesson inspects standalone questions in shuffled order to verify each one is self-contained and unambiguous (catches missing context, unstated conditions, or unclear referents when questions return weeks later in spaced review).
- **Pass 3 — Blind reader (parts 1, 2, …):** A fresh agent reads the lesson one part at a time without seeing later text or answer keys, answering strictly from what was taught so far (catches missing prerequisites/bases).
- **Pass 4 — Opponent and fact-check (`--refute` + `source.mjs`):** A fresh agent attacks every factual claim and rule by opening primary sources via `scripts/source.mjs` and searching for counterexamples.

Never pass the lesson summary, answer key, or your own notes to these subagents. Follow the verification level chosen in the brief (Thorough, Balanced, or Fast) in [check.md](check.md).

---

## Fast mode: Single final review (whole site)

```text
You are an independent reviewer running a single final check on the finished site in `<SITE_DIR>`.

1. Cold read first (before reading any lesson): run `node <SKILL_DIR>/scripts/blind_test.mjs <SITE_DIR> --cold 1` (and subsequent pages if any), answer standalone questions strictly from the prompt alone, and grade with `--cold --grade <answers-file>` to flag any missing context or unclear referents.
2. Blind fairness spot-check: for each lesson, run `node <SKILL_DIR>/scripts/blind_test.mjs <SITE_DIR> <LESSON_ID> 1`, then `2`, and so on up to the last part, (or the hardest sections/quizzes if the course is long) and flag any question whose basis was not taught beforehand.
3. Fact & rule audit: run `node <SKILL_DIR>/scripts/blind_test.mjs <SITE_DIR> <LESSON_ID> --refute`, open the primary sources of the core claims via `node <SKILL_DIR>/scripts/source.mjs <url> "<words>"`, check for counterexamples, missing main causes/conditions, or internal contradictions.
4. Return a concise list of all `UNCLEAR`, `DIFFERS FROM THE KEY`, `WRONG`, factual errors, counterexamples, and contradictions, plus a ready-to-paste `second` string.
```

---

## Pass 2: Cold read (`--cold`)

```text
You are an independent reviewer running a cold read on lesson `<LESSON_ID>` in `<SITE_DIR>`.
Do NOT read `<SITE_DIR>/js/content/` or any lesson file.

1. Run `node <SKILL_DIR>/scripts/blind_test.mjs <SITE_DIR> <LESSON_ID> --cold` (if the output says there are multiple pages, read `--cold 1`, `--cold 2`, …).
2. For each standalone question, answer from the question alone without reading the lesson: write one single-line entry per question (`1: B`, or `3: ok` for open/code questions whose prompt is clear). If a question leans on missing context, unstated conditions, or an unexplained reference, add ` ? <what is missing>` (e.g. `4: ? does not say whether the sample is independent`).
3. Save all answers to a temporary file and run:
   `node <SKILL_DIR>/scripts/blind_test.mjs <SITE_DIR> <LESSON_ID> --cold --grade <answers-file>`
4. Report every `UNCLEAR` and `DIFFERS FROM THE KEY` item verbatim.
```

---

## Pass 3: Blind reader (fairness)

```text
You are an independent reviewer running a blind test on lesson `<LESSON_ID>` in `<SITE_DIR>`.
Do NOT read `<SITE_DIR>/js/content/` until grading is complete.

1. Run `node <SKILL_DIR>/scripts/blind_test.mjs <SITE_DIR>` to see how many parts `<LESSON_ID>` has.
2. Read Part 1 (`node <SKILL_DIR>/scripts/blind_test.mjs <SITE_DIR> <LESSON_ID> 1`). Answer its question(s) strictly from the text shown so far—never from outside knowledge. If you had to guess, could tell the answer by comparing options, or could read a question two ways, add ` ? <reason>` after your answer.
3. Repeat strictly in order for Part 2, Part 3, … up to the final part. Never open Part N+1 before writing your answer to Part N.
4. Save all answers (one single-line entry per question, e.g. `1: B` or `3: 42 ? missing unit`) to a temporary file and run:
   `node <SKILL_DIR>/scripts/blind_test.mjs <SITE_DIR> <LESSON_ID> --grade <answers-file>`
5. Report every `WRONG`, `RIGHT, WITH A DOUBT`, `NOT TAUGHT?`, `NO ANSWER`, and `COMPARE` item verbatim.
```

---

## Pass 4: Opponent and fact-check (`--refute`)

```text
You are an independent opponent and fact-checker for lesson `<LESSON_ID>` in `<SITE_DIR>`.

1. Run `node <SKILL_DIR>/scripts/blind_test.mjs <SITE_DIR> <LESSON_ID> --refute` and read `<SITE_DIR>/js/content/<LESSON_FILE>` (plus related entries in `shared.js` and `labs.js`).
2. List every statement about the world, number, date, legal/scientific rule, and real-world case—including those NOT listed in `claims`, plus options, feedback, cards, and simulation verdicts.
3. Verify each claim against primary sources by opening the actual page with `node <SKILL_DIR>/scripts/source.mjs <url> "<words>"` (search snippets alone confirm nothing) and quoting the confirming or contradicting sentence.
4. Attack every rule ("always", "never", derived formulas, model bounds) by writing your own independent checks or searching for counterexamples (note `tried` for untestable rules).
5. Compare the explanation with an overview of the subject: is a main cause, an essential condition, or the usual estimate missing?
6. Compare the lesson with itself: does any sentence contradict its own table, formula, or simulation (read `node <SKILL_DIR>/scripts/check_content.mjs <SITE_DIR> --labs`, and recompute from the numbers of each simulation what its sentence claims), or do the conditions of an invented case exclude each other?
7. Return:
   - Total primary sources opened and verified
   - Exact errors, counterexamples, unconfirmed claims, missing causes/conditions, internal contradictions, or weak sources
   - A ready-to-paste `second` string: `YYYY-MM-DD: <who>, <N> sources opened, <what was corrected or "no errors found">`
```
