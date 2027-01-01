# Phase 2: writing a lesson

How a lesson explains, asks and shows. Names in capitals (EX, YOU, LAB…) are blocks: [starter.md](starter.md) has their formats. The checker (`check_content.mjs`) knows many more rules than this page and says them when one is broken: here stands what it cannot see.

Contents: 1. First the explanation · 2. A section · 3. The words · 4. Worked examples · 5. Questions · 6. Simulations and animations · 7. Outside the page · 8. What comes back

## 1. First the explanation

Before questions, simulations and claims, write what you would tell this learner at a whiteboard: the idea, why it holds, and each method as steps that work for every case, not only for the one in the example, from the first move to the last. Where no short list covers every case, a habit that usually works, with its exception, beats a gap and beats a list of twelve conditions. Everything else in the lesson serves this explanation.

Then the lists that hold the lesson together:

1. **Goals**, three to five, checkable: not “understand Amdahl’s law” but “compute the serial fraction from a measured speedup”.
2. **Misconceptions**, in the words of somebody who has them.
3. **New terms**, each needed by a goal. More than about seven: split the lesson.
4. **Rules**: the sentences that the learner will follow, each with its condition and the test that tried to break it.
5. **One case** that needs every goal. It often becomes the last question.

Sizes: the table in [plan.md](plan.md), section 1. If the need is small, the lesson is short.

## 2. A section

1. **A concrete case**, with numbers or names.
2. **The basis**: the two or three facts needed to reason about it.
3. **A prediction** (ASK) if the result is counterintuitive, or a **worked example** (EX) if there is a method.
4. **The rule** (FORM, KEYP), and for a method its **steps in general words** (OL): complete, in order, with the case in which a shortcut does not work.
5. **Your turn** (YOU): the same kind of problem, other numbers, another surface.
6. **A simulation or animation** (LAB), if something changes, depends on something or happens in steps. Before the rule, if the learner is to find it there.
7. **The trap** (TRAP): the mistake that people really make here. Write every `TRAP` and wrong-answer explanation as a mini refutation: name the common belief, show where it fails on a concrete case, and state the rule that holds instead. When the belief is about how the world turns out (a remedy works, a habit pays off), the concrete case is real data with its source.

Not every section needs all seven. After 200 words at most, the learner does something.

## 3. The words

[WRITING.md](WRITING.md) says how to write: read it before you write the first lesson.

Whatever the style, a lesson needs:

- **What brevity must not remove:** definitions, the meaning and unit of each symbol, conditions, the basis of a question.
- **Exact.** The terms of the field, always the same one for the same thing, defined at first use in one sentence, and in the glossary. An analogy may introduce a mechanism, never replace it, and it says where it fails.
- **For this learner.** Somebody who bakes at home needs to know that warm dough rises faster, not to count moles. One term fewer is worth more than one more definition.
- **From the case to the rule**, not the reverse. Numbers instead of adjectives: “6.1 s instead of 0.65 s”. An amount in words (“twice”, “a third more”, “most”) is a number too: compute it like the others. A figure called “exact” has the precision the computation gives; otherwise say “about”.
- **A rule says when it holds.** “Take the tax off the total” that can be read in two ways is two rules. The condition stands in the same sentence, not three paragraphs later.
- One quantity has one value. Where sources differ, say so beside the second number, and say what each one measures: gross or net, per day or per year, of whom.
- **Explain, do not recommend**, where the choice is about money, health or law (which loan, which treatment, whether to sign): show what each option does and when it fits, and leave the choice to the learner.
- **No spoilers.** Headings, goals and short descriptions are visible from the start: they name the question (“A promise without payment”), not the result.

## 4. Worked examples

- One for each distinct method, also for decisions: diagnosing a failure, classifying a case, choosing a rule.
- Step titles are the plan (“Add up the loads on the circuit”), not the calculation (“2000 W + 1500 W”). One new idea per step, with its reason. Clean numbers.
- Then the same kind of problem with other numbers, with `vary`: whoever misses it gets another one at once. A `vary` stays inside the range where the lesson's own method or shortcut works, or its tolerance accepts the shortcut's answer.
- **Fading.** The second example of a method leaves its last steps to the learner: `['Compare with the fuse rating', YOU({ … })]`.
- Wrong solutions come after the learner has solved one: three or four that look right, and each fails for another reason. Let them find the flaw.

## 5. Questions

**Fairness.** Cover everything below the question. Can somebody who has read only what is above derive the answer? If a formula, a definition or the point that separates two options is missing, add it above, with an example that uses other numbers. The same holds for cards, challenges and model answers. It is the rule broken most often.

**Complete where it is asked.** The lesson is not always beside the question. A quiz question, a card and a challenge come back weeks later, alone, without even the name of the lesson; a question in the text is read on a phone with the paragraph above it scrolled away. So the question itself says what it is about and what its answer depends on. It never uses a name that only the page gives: the label of a button, a slider or a setting of a simulation (“Run both”, “your guess”), or the title of a step of a worked example. It never begins as if it went on from another question (“Continuing:”, “Then,”, “Now”). A “how much” names its measure and what it is compared with: “how many more litres of paint for a second coat”, not “by how much”. A “the study”, “the method” or “the three questions” says which one.

Name the idea; never point to where you wrote it. Give the question the program or the drawing (`code`, `fig`), or state the assumption, the convention or the numbers in it. The sharpest test: would another reasonable assumption give another answer? Then the question states which one holds. Where the lesson chose a convention because the source is silent or unclear (which count, which rounding), every review item that depends on it says it again. A challenge says the state the simulation starts from: the learner answers before opening it.

| The learner should… | Kind |
|---|---|
| decide between ideas that people confuse | `sort`, or `opts` |
| calculate | `num`, with `vary` |
| find a place in a drawing | `spots` |
| locate where something happens or fails | `lines` |
| know an order, or assemble something | `order`, with pieces that do not belong |
| know which construct goes where | `fill` |
| write a query, a clause, an explanation, a decision with its reason | `write` |
| write a piece of a program | `make`: [code.md](code.md) |

- **Options.** Each wrong one is what somebody really believes, in their words, as long and as careful as the right one. It survives the crudest shortcut: “the largest”, “the one that repeats a word of the heading”. Words such as “never” or “completely” in the wrong ones give them away, and so does a reason (“because …”) that only the right one gives: give each wrong option the reason that somebody who believes it would give. Across a lesson, the right option is not usually the longest. Ask about a situation, not a definition. Never make a wrong option of something the source allows: if its feedback would begin “It could, but”, ask what the source does or advises.
- **Sorting.** Cases that look alike and differ in the point that matters. The case does not name the criterion.
- **Numbers.** Compute what the typical mistakes give: those values get their own feedback. Ask for the quantity itself (“Which resistor?”). If nobody can work the answer out by hand (a power, a long sum), give the formula or a calculator with free inputs, or say that an estimate is wanted and by which rule.
- **Not too easy.** Three questions in a quiz of eight need more than one step, contain a number that does not matter, or ask what cannot be decided from what is given. If a reader gets everything right and could have done so without the lesson, the quiz proves nothing.
- **Other cases than the text.** The quiz asks its ideas with other stories and numbers. For every method, and for the two ideas that matter most, let `vary` choose the case: in the review the learner then meets the idea again, not the wording. When the checker compares a question with the text, it leaves out the subject's own words, those in 30% or more of the lesson's blocks: what is left is the case.
- **By ear or by eye.** Where the question is a sound or a picture, every option can come up as the answer, and a miss plays or shows what they chose beside what was there (`heard`, `shown`), with feedback about that pair: “That was a cello; a viola is higher and thinner: hear them one after the other.” A question with a `sound` may offer up to seven names of what is heard, and it does not count toward the share of multiple choice. An anchor that the lesson leans on (a tune, a recording, a picture) is in the site, not only named.
- **Show what will be seen.** What the learner will have before their eyes, a board, a screen, a dial, a page, stands in the question as a drawing (`fig`), not as a description in notation.
- **The lesson’s own words.** A question uses no term that the lesson has not taught, and names each thing so that a stranger can read it.

**Feedback.** `why` gives the reasoning to everybody. `no` addresses one wrong answer: what this person computed or assumed, and where it fails.

Weak: *“Wrong. The correct answer is 64%.”*
Good: *“That is the sensitivity, P(positive | disease). The PPV conditions the other way round.”*

One or two sentences, no blame, no cheering. A hint asks the question that leads to the answer.

## 6. Simulations and animations

**When.** Does the idea change over time, depend on a value, happen in steps, or come from parts that act on each other? Then build one, in any subject: a history, a law and a language have them too. If nothing in it does, `still` with the reason ([starter.md](starter.md), section 2) is an equal choice.

**How.** Read [motion.md](motion.md) before you write the text around the first one: which form, the plan in seven lines, the prediction, the controls. Three things matter most: the learner predicts before they see it, the drawing itself shows the change, and what it computes is a claim with a source (`model`).

## 7. Outside the page

**REAL**, only if the user said yes to real applications (`real: true` in `site.js`): then in every lesson, after the learner has used the idea, two or three cases (one, if only one holds) in which a named person, firm, authority or place did something with exactly this idea, and what came of it. From different fields, one of them a failure if there is one. The maker’s own story is not enough, and a failure that names somebody needs a reliable source that states it as fact. The `habit` at the end is asked for in the quiz, in a new case.

**TRY**, in the last lesson (skip in a short 10–15 minute lesson): the learner’s own material, program or instrument. *Predict, Run, Investigate, Modify, Make.* What it asks the learner to name or measure stays within what the course taught: “measure a wall between 2 and 5 m”, not “any amount”. An expected result is a claim too: from a source or from your own run.

**WALK** for code, a proof, a contract or a text: steps by idea, not from top to bottom.

## 8. What comes back

The review is half of the product.

- Every goal has a question or card that returns, two or three per section, which ask its idea in different ways. Each is read there alone (section 5).
- **Cards** hold what is worth knowing by heart: when to use what, why something happens. One idea, one possible answer, one to three sentences. “When does X fail?” beats “What is X?”.
- **Each thing once.** A card, a question in the text and one in the quiz with the same answer are one question asked three times. Another case is not repetition.
- **Own words** (`write`): three to six points that the learner can recognise in their text: “names what the people then could not know”, not “good reasoning”.
- **Cases** arrive as in practice: measurements, a complaint, a wrong suspicion. Three to five decisions that build on each other, each beginning with what the last one brought to light. The lesson that is needed is not named: recognising it is the exercise.
