# When there is an exam

Ask for its date, form, minutes and points, what is allowed, past papers, and what the teacher said counts. Leave out what the sources already answer. In the brief this is one line, with what you assume for the rest. For a certification or professional exam, look for the official content outline of the certifying body instead of past papers and what the teacher said, and say at the hand-over which part of the exam the site covers. When nobody can say and the sources do not, assume a written paper with tasks like what the request names, write that into the plan, and tell the user at the hand-over.

- **Past papers and the words of the teacher decide what gets more room** and which kinds of question the quizzes ask. They do not decide what is true. What the paper never asked still gets a short section if a later idea needs it.
- **Each kind of task is done in writing at least twice**, as hard as in the paper, before the practice exam. Tasks that combine lessons are combined here too.
- **Do not solve the old paper in the lessons**: the learner may want to try it cold. Write new tasks of the same kind, never the old ones with other names.
- **Check:** solve each task of the old paper using only the steps that the lessons state. Where you need one that is not there, the lesson is incomplete. Solve each task of your own practice exam again from nothing, to the end, before you read your solution. A long task states every fact its answer depends on, what happened to each of its parts included: replay it under each other reading, and keep it only if one answer survives.

**One practice exam** (`EXAMS` in `js/content/shared.js`) with the same length, points and rules: all tasks at once, a clock, no answers until it is handed in. Its points follow what the user said the exam asks: the kind of task it is mostly made of gets most of the points, at its real length. Then the learner gives the points with the solution beside their own text, and the sections of the tasks that lost more than half of them come back the next day. `points` say what earns them, as the teacher grades: only what the task asks for, so that a perfect answer gets all of them.

```js
EXAMS.push({ id: 'mock', title: 'Practice exam', mins: 90, note: 'No books. A calculator is allowed.', tasks: [
  { q: 'Price 80, cost 50 a unit, fixed costs 6000: find the break-even quantity and show each step.', pts: 6, points: [['computes the margin per unit', 3], ['divides the fixed costs by it', 3]], solution: '…', at: [['breakeven', 'margin']] } ] });   // also story: [blocks], code. at: what to read again
```

The learner enters the date in the settings. Then everything comes once more in the last days, and the page makes a plan by day.

**Afterwards** ask what came up and what did not, and note it in the plan for whoever studies this next.
