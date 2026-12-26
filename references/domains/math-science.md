# Domain Guide: Mathematics, Physics & Quantitative Sciences

Load this file only for math, statistics, physics, chemistry, engineering, or quantitative finance courses.

## Evidence-based principles for quantitative subjects

- **Concrete → Representational → Abstract (CRA):** Start with a concrete numerical or physical case, link it to a visual/geometric representation (`FIG`, `LINES`, or custom SVG `LAB`), and only then state the symbolic formula (`FORM`). Never open a section with an unmotivated definition or theorem.
- **Worked-example effect & backward fading (Sweller, Renkl):** Give *every* distinct calculation or derivation method its own `EX` (step titles state the *general plan*, not the arithmetic) immediately followed by a `YOU` with different numbers. Across later lessons, fade support: `EX` → `fill`/`order` partial steps → `YOU` → unlabelled `CASES` where the learner must choose which method applies.
- **Conceptual + procedural bidirectionality (Rittle-Johnson):** Procedural fluency without conceptual understanding collapses on novel transfer. Pair every calculation (`num` with `vary`) with a qualitative prediction (`ASK`), a limiting-case question ("what happens as $x \to 0$ or $n \to \infty$?"), or an assumption-failure check ("when does this formula stop holding?").
- **Color-linked multiple representations:** Use `{#1|term}` in prose, `\\hue{1}{symbol}` in `FORM`, and `TC(1)` in SVG/Canvas labs so learners map symbols directly to geometric or physical quantities without hunting a legend.
- **Refutation of intuitive physics/probability traps (Tippett):** State the intuitive wrong belief explicitly, have the learner predict (`ASK`), then refute it visually in a simulation (e.g., base-rate neglect, Gambler's fallacy, impetus misconception in mechanics).

## Mapping to Stickwell blocks

| Quantitative idea | Best block(s) |
|---|---|
| Formula / procedure / derivation | `EX` (step headings = strategy) → `FORM` → `YOU` (`num` with `calc` + `vary`) |
| Multi-step algebraic/proof derivation | `WALK` (`prose: true` for numbered plain-text steps, with `$LaTeX$` in step commentary) or `order` (`prose: true`, which renders `$LaTeX$` per piece) |
| Parameter sensitivity, phase transition, resonance, convergence | Custom visual `mount` SVG/Canvas `LAB` (or `SLIDERS` for pure curves) crossing a regime flip |
| Model validity & boundary conditions | `TRAP` + `sort` ("which model applies here?") |
| Quantitative mistakes | `num` with at least 2 specific wrong-formula values in `no` (diagnose *which* wrong step produced that number) |

## Verification discipline

- Every formula result in prose goes in `sums`; every numeric question uses `calc` and (in quizzes) `vary` so spaced review tests the *method*, not the memorized answer.
- Always state units, sign conventions, and domain of validity (e.g. small-angle approximation, independence assumption, steady state).

## What good `REAL` cases look like

- Named experiments, measurements, engineering failures, or datasets with real numbers and primary citations (e.g., Tacoma Narrows / Mars Climate Orbiter unit error, clinical screening trial figures, CERN/NOAA/NIST measurements).
