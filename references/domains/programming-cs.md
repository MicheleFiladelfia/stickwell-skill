# Domain Guide: Programming & Computer Science

Load this file only for programming, algorithms, systems, databases, or computer science courses.

## Evidence-based principles for CS

- **Notional machine first (Sorva):** Beginners fail because they lack a mental model of how the runtime executes code (call stack, memory references, event loop, query planner, cache lines). Show the state step by step (`WALK`, `traceEl`, or a custom `mount` visualizer) *before* asking them to write code.
- **PRIMM progression (Sentance et al.):** Move learners through **Predict** (`ASK` on a short snippet) → **Run** (`LAB` or `TRY`) → **Investigate** (`WALK`, `lines`, `fill`) → **Modify** (`make` or `TRY`) → **Make** (`make` from scratch or `TRY` in `practice/`). Do not jump straight from prose to writing a function from a blank box.
- **Tracing & Parsons problems before blank-slate coding (Ericson et al.):** Having learners order scrambled lines with 1–2 plausible distractor lines (`order` with `extra`) or fill targeted syntax/logic gaps (`fill`) builds structural schemas with lower extraneous load than full-program writing.
- **Contrastive debugging (`lines`, `TABS`):** Show 3–4 plausible-looking implementations side by side in `TABS` where each fails a different edge case (off-by-one, mutation aliasing, race condition, SQL injection), and use `lines` (`all: true` when multiple lines are risky) to train bug localization.

## Mapping to Stickwell blocks

| CS idea | Best block(s) |
|---|---|
| Execution model (stack, heap, pointers, event loop, B-tree) | Custom `mount(host, opts)` simulation with step controls (`playEl`) or `traceEl` |
| Reading & explaining a non-trivial function/query | `WALK` ordered by *concept* (invariant → base case → step), not top-to-bottom |
| Syntax / invariant recall without full boilerplate | `fill` or `order` (with `extra` distractors) |
| Short algorithmic/API implementation (5–25 lines) | `make` (unless opted out during brief; always pair with conceptual questions since `make` is desktop-only) |
| Real projects, profiling, CLI, compilers, concurrency | `TRY` backed by a `practice/` folder of runnable files/scripts |
| Trade-offs (time vs space, load factor, throughput vs latency) | Custom visual `LAB` (or `SLIDERS` if purely a curve) crossing a qualitative turning point |

## Common CS misconceptions to mine for `TRAP` and `no`

- Confusing assignment/reference aliasing with deep copying; off-by-one loop bounds (`<` vs `<=`); assuming `O(n)` is always faster than `O(n log n)` for small `n` or cache-unfriendly layouts; confusing concurrency with parallelism; assuming `NULL = NULL` is true in SQL; treating floats as exact decimals.

## What good `REAL` cases look like

- Named production incidents, RFCs/standards, benchmarks, or open-source systems with real numbers/dates (e.g., Cloudflare/AWS postmortems, PostgreSQL/SQLite query planner behavior, Linux kernel/Chrome V8 design decisions), verified from primary engineering posts or docs.
