# Domain Guide: History, Law, Economics & Social Sciences

Load this file only for history, law, civics, policy, economics, philosophy, or social-science courses.

## Principles for humanities & social sciences

- **Disciplinary thinking over memorizing dates:** Eight historians and eight high school seniors who thought aloud over the same documents about one battle went about it differently (Wineburg 1991). Teach how the subject reads its evidence: **sourcing** (who wrote this, when, for what audience?), **contextualization** (what was known/possible then?), and **corroboration** (comparing rival accounts). Ask learners to make decisions *with what actors knew at the time*, evaluate primary excerpts, or weigh two rival causal explanations—never quiz bare dates unless chronology drives causality.
- **Decision procedures & case-based reasoning (`EX`, `TABLE`, `CASES`):** In law, policy, and economics, worked examples (`EX`) model *structured legal/analytical reasoning* (e.g., IRAC: Issue → Rule → Application → Conclusion, or identifying incentives/externalities), with step titles stating the reusable questions. Use a `TABLE` to contrast borderline cases that look similar on the surface but flip the legal/economic outcome.
- **Handling scholarly disagreement honestly:** Where historians, economists, or courts disagree, never make one school of thought the single "right" answer of a question (`references/plan.md` §2). Instead, test whether the learner can identify *which evidence supports which interpretation* or *which assumption separates two models*.
- **Close reading of primary texts (`WALK` with `prose: true`):** Put a real statute clause, treaty excerpt, speech, or contract side by side with step-by-step commentary (one clause per line) to walk through operative words, exceptions, and ambiguities.

## Mapping to Stickwell blocks

| Humanities / Law idea | Best block(s) |
|---|---|
| Chronology & causal spacing | `TIME` (proportional timeline when dates are parseable) |
| Multi-cause chains, institutional processes, feedback loops | `FLOW` (with `loop` for cycles) or `TREE` (decision branches: e.g. "Signed? → Consideration?") |
| Primary source / contract / statute analysis | `WALK` (`prose: true`) + `lines` (`prose: true`, "click the clause that creates liability / reveals bias") |
| Rule application & boundary cases | Custom `mount` `LAB` with fact-switches (`segEl`/toggles) showing *which legal/causal rule flips the outcome* and highlighting the exact trigger |
| Counterfactual / causal weight | Custom `LAB` (explicitly labelled as a *model*, not settled history) or `sort` ("structural cause vs immediate trigger") |
| Argumentation & synthesis | `write` ("argue X using two pieces of evidence from the text") + multi-step `CASES` with progressive evidence |

## What good `REAL` cases look like

- Named court rulings, statutes (with article/section and jurisdiction/year), historical episodes, policy reforms, or economic natural experiments, verified against primary texts, court opinions, official archives, or peer-reviewed studies—always stating jurisdiction and date of validity.

## Sources

Their abstracts were read on 26 December 2026. `[n]` stands for entry n in the skill’s research notes, `docs/learning-science.md` in the repository. What has no source here is teaching practice or a choice of this skill, not a finding: do not present it as research.

- Wineburg (1991). Historical problem solving. *Journal of Educational Psychology* 83(1). doi:10.1037/0022-0663.83.1.73 (16 people: a description, not a test of a teaching method)
