#!/usr/bin/env node
/* All checks of a site at once:   node check.mjs path/to/site            after each lesson
                                   node check.mjs path/to/site --final    the last step before you hand over: it also reads course-plan.md beside the site
   content with the sources (check_content.mjs --strict --links), look (check_theme.mjs) and every page in a browser (browser_check.mjs),
   side by side. The pictures of the pages go into the folder <site>-pictures, beside the site.
   What is left for a reader: blind_test.mjs, the facts, and a look at the pictures.
   It ends with one of two verdicts. NOT READY: there is work left. READY TO HAND OVER: nothing is left that you can do here, and a list of what
   could not be checked on this computer (no browser, no web, no second reader), which the user hears from you.
   Exit code 0 when it is ready, also with things to tell; 1 when there is work left. */
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import { load, starterOnly } from './load.mjs';
import { planOf, planProblems, planGaps, groupGaps, planCounts, authorOnly, reviewGaps } from './plan.mjs';

const root = path.resolve(process.argv.slice(2).find(a => !a.startsWith('--')) || '.'), final = process.argv.includes('--final'); starterOnly(root);
const run = (name, file, ...more) => new Promise(done => { let out = ''; const p = spawn(process.execPath, [fileURLToPath(new URL(file, import.meta.url)), root, ...more]); p.stdout.on('data', d => { out += d; }); p.stderr.on('data', d => { out += d; }); p.on('close', code => done({ name, code, out: out.trim() })); });
const all = await Promise.all([run('CONTENT AND SOURCES', './check_content.mjs', '--strict', '--links'), run('LOOK', './check_theme.mjs'), run('PAGES IN THE BROWSER', './browser_check.mjs', '--shots', root + '-pictures')]);
const [content, , pages] = all, blind = pages.code === 2;      // 2: no browser could be started here, so the pages were not seen
for (const r of all) console.log(`\n===== ${r.name}: ${r.code === 0 ? 'passed' : r.code === 2 ? 'NOT RUN' : 'NOT PASSED'}\n${r.out}`);
if (blind) console.log('\nThe pages were not seen: no browser could be started here. If you control a browser that can open the site, check each page by hand as references/engine.md, section 4 says, and look at it. Otherwise tell the user that the pages were not opened in a browser.');
/* what the user hears, and is not work for you: the lines “Tell the user: …” of the content, a list under such a heading counted */
const tell = []; { const ls = content.out.split('\n'); ls.forEach((l, i) => { const m = l.match(/^(.*?)\s*Tell the user:\s*(.*)$/); if (!m) return; if (m[2]) return tell.push(m[2].replace(/\.$/, '')); let n = 0; while (/^\s{2}\S/.test(ls[i + 1 + n] || '')) n++; if (n) tell.push(`${m[1].replace(/\.$/, '').toLowerCase()}: ${n} (listed above)`); }); }
if (blind) tell.push('the pages were not opened in a browser here: nobody has seen how they look, on a phone or in the dark theme, or whether they work there');
if (final) {
  const f = planOf(root); let out = [];
  if (!f) out = ['there is no course-plan.md beside the site: nobody can compare the site with what the user approved'];
  else { const { D } = load(root, () => {}), text = fs.readFileSync(f, 'utf8'); const reads = reviewGaps(root, text, D.LESSONS); out = [...planProblems(text, D.LESSONS, D.LABS), ...planCounts(text, D.LESSONS, D.LABS, content.out), ...reads.open]; groupGaps(planGaps(text, D.LESSONS), D.LESSONS.length, tell); if (reads.older.length) console.log(`\nChanged after a reader saw them. If a change is more than the repair of what the reader found, give it to a reader again:\n${reads.older.map(x => '  ' + x).join('\n')}`); }
  all.push({ name: 'THE PLAN', code: out.length ? 1 : 0 }); console.log(`\n===== THE PLAN: ${out.length ? 'NOT PASSED' : 'passed'}\n${out.map(x => 'OPEN     ' + x).join('\n') || 'Nothing is open in it.'}\nThis compares what is written, and the records that blind_test.mjs leaves beside the site. Whether the reader was fresh, and whether the user said yes, only you know.`);
}
/* a check that could not run on this computer is no work left; a check that found something is, warnings included */
const work = all.filter(r => r.code !== 0 && !(r === pages && blind)), list = x => x.map(t => '  - ' + t).join('\n');
console.log('\n===== ' + all.map(r => `${r.name.toLowerCase()}: ${r.code === 0 ? 'passed' : r.code === 2 ? 'not run' : 'not passed'}`).join(', ') + '.');
/* where the plan says that no fresh agent can be started here, nobody can be given the lesson: the author's own passes stand in */
const alone = (() => { try { const f = planOf(root); return !!f && authorOnly(fs.readFileSync(f, 'utf8')); } catch (e) { return false; } })();
console.log(`${blind ? 'There are no pictures of the pages: a reader still has to look at them.' : `Now look at the pictures in ${root}-pictures.`} ${alone ? 'No fresh agent here: do the passes of references/check.md, section 2, “Without a fresh agent”.' : 'Give the lesson to a reader: blind_test.mjs, then the facts.'}`);
if (final) console.log(work.length
  ? `NOT READY: work left in ${work.map(r => r.name.toLowerCase()).join(', ')}. Do what is open. Write a reason only for what cannot be done here: no browser, no fresh agent, a source that cannot be reached. What stays open the user hears from you, in plain words.${tell.length ? `\nWhat could not be checked here, which the user hears from you whatever happens:\n${list(tell)}` : ''}`
  : tell.length ? `READY TO HAND OVER, but tell the user, in plain words:\n${list(tell)}\nNothing here is work for you, unless a line is a choice of yours that you can still undo.` : 'READY TO HAND OVER. Everything that a script can see is done. Tell the user what it cannot see: who read the lessons, and what nobody could confirm.');
else console.log(`${work.length ? 'Work left: ' + work.map(r => r.name.toLowerCase()).join(', ') + '.' : 'Nothing left that a script can find.'}${tell.length ? ` Not checked here, for the user:\n${list(tell)}` : ''}\nBefore you hand over the site: check.mjs with --final.`);
process.exit(work.length ? 1 : 0);
