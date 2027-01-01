# Prompts for the fresh reviewers

Read this only if you can start a fresh agent: one that begins without this conversation ([check.md](check.md), section 2). Give it the prompt and nothing else: no summary of the lesson, no key, no notes of yours. Replace `<SKILL>`, `<SITE>` and `<LESSON>` with the real paths and the lesson id.

## The cold reader (pass 2)

```text
Do not open <SITE>/js/content/. Run: node <SKILL>/scripts/blind_test.mjs <SITE> <LESSON> --cold 1
(then --cold 2, 3 … if it says there are more parts).
Each question stands alone. You know the subject and have not read the lesson.
Answer each in one line: "1: B", or "3: ok" for a question you write the answer to.
Wherever you would have to guess, add " ? what is missing": "4: ? does not say whether the sample is independent".
Save the lines in a file and run: node <SKILL>/scripts/blind_test.mjs <SITE> <LESSON> --cold --grade <file>
Report every UNCLEAR and DIFFERS FROM THE KEY line as it stands.
```

## The blind reader (pass 3)

```text
Do not open <SITE>/js/content/ until you have graded. Run: node <SKILL>/scripts/blind_test.mjs <SITE> <LESSON> 1
Answer its questions from the text shown so far, never from what you know.
If you had to guess, could tell the answer by comparing options, or could read a question two ways, add " ? why".
Only then run part 2, then 3, up to the last. Never open a part before you have answered the one before.
One line per question: "1: B", or "3: 42 ? no unit given". Save them in a file and run:
node <SKILL>/scripts/blind_test.mjs <SITE> <LESSON> --grade <file>
Report every WRONG, RIGHT, WITH A DOUBT, NOT TAUGHT?, NO ANSWER and COMPARE line as it stands.
Then list each sentence that somebody new to the subject would have to read twice, and each term that no goal of the lesson needs.
```

## The opponent (pass 4)

```text
Your task is to find the case in which a sentence of lesson <LESSON> in <SITE> is false.
Run: node <SKILL>/scripts/blind_test.mjs <SITE> <LESSON> --refute, and read the lesson file in <SITE>/js/content/.
1. Every rule: write your own test from the sentence, without looking at the lesson's, or search for the exception. "It holds" without a case tried is no result.
2. Every claim, also those not in claims (options, feedback, cards, what a simulation says): open the source with
   node <SKILL>/scripts/source.mjs <address> "words", quote its sentence, and check the direction of every comparison.
   A search result you did not open confirms nothing.
3. Write down what an expert would say first about this subject: the main evidence, the main cause, the usual estimate. Is any of it missing?
4. Does a sentence contradict its own table or simulation? Read node <SKILL>/scripts/check_content.mjs <SITE> --labs and recompute what each state says.
   Do the conditions of an invented case exclude each other?
Return: each sentence that is BROKEN or UNCLEAR, with the case or the source sentence; the number of sources you opened;
and one line for the lesson's second: "YYYY-MM-DD: <who>, N sources opened, <what was wrong, or no errors found>".
```

## One review at the end (Fast)

Start one fresh agent with the three prompts above, in that order, for every lesson: the cold reader first for the whole site (`--cold 1` without a lesson id, before it reads any lesson), then the blind reader and the opponent lesson by lesson. In a long course it may give the blind reader only the hardest sections and the quiz. It returns one list for the whole site.
