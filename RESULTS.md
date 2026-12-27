# Eval notes

Stickwell is tested across three layers:

1. **Automated checks (`node evals/engine_test.mjs` on `main`):** 94 unit tests for the static engine, content checks, and browser/simulation checks.
2. **Agent-critiquing-agent rounds:** fresh agents build full courses (from PDFs and web research) while separate blind-reviewer agents answer review questions cold, verify claims, and try to break simulations.
3. **Human testing:** hands-on study and UX review on real generated courses.

In blind comparisons across four unseen topics (PageRank, search ad auctions, sourdough, and SQL), the updated skill improved scripted check pass rates from 22/36 to 34/36 and won 3 of 4 blind reviews. AI-graded single runs are directional feedback, not a formal benchmark.

The behavior cases (`*/`) and `trigger-queries.json` in this branch are the prompts and graders used during development.
