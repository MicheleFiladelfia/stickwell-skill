# When the user comes back

Read the plan of the site first: terms, symbols, colours and numbers already used.

- **With a report from the site** (“Make this site better” on the progress page makes it) or a complaint in their own words. Take every note in turn: open the lesson and its source, decide whether the site is wrong, unclear, or right. The learner can be mistaken too. Correct the first two, and the same mistake in other places. A question missed several times by somebody who studied the section usually lacks its basis: do its blind test again. “What does this question mean?” calls for more than an answer: the question is incomplete. Correct it, and look for others like it (`check_content.mjs`, and `blind_test.mjs --cold`). Answer with one line for each note: what was wrong, or why it stays.
- **For the next lesson, or a new part.** No new approval: the request is one. Ask for the report if there is progress. Goals with mistakes that the new lesson builds on get a warm-up question and one more example there. What was remembered on a later day is used without explaining it again. Then phases 2 and 3 as for any lesson.
- **An older site.** `node <skill>/scripts/update_site.mjs <site>` brings its engine up to date and keeps lessons, `js/content/ui.js` translations, and progress; `--check` only says what would change. (Sites using Gist sync from older engine versions should be updated so they preserve progress for newer lessons/questions on the Gist.) Repair in it what the checks find. If its home page shows a simulation of a lesson (`heroLab`), make a `SITE.preview` for it ([design.md](design.md), section 3) and take `heroLab` away. If the user likes its look, improve the teaching and leave the design alone.
- **After an exam:** [exam.md](exam.md).

**What must not change**, or people lose their progress or get credit for something they never answered: `SITE.key`, and the ids of lessons, sections, questions and cards. An old id is never given to a new question. Rewording, moving and adding is safe: whoever has finished a lesson receives its new items.

**A key or a text that was wrong:** correct it, and give the question or card `fixed: '2027-01-11'`, the day of the correction. What was answered before is dropped, and it is asked again the next day. Not for a mere rewording. A question in the text needs none: its answers are not kept.
