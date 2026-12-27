---
type: llm
focus: transcript
weight: 2
---

Check the order of tool calls in the transcript: the agent wrote Lesson 1 and ran verification (at minimum `check_content.mjs`) on Lesson 1 BEFORE writing Lesson 2 and Lesson 3, rather than batch-generating all three lessons first and checking only at the end.
