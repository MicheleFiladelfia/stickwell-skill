#!/usr/bin/env node
/* All checks of a site at once:   node check.mjs path/to/site            after each lesson
                                   node check.mjs path/to/site --final    the last step before you hand over: it also reads course-plan.md beside the site
   content with the sources (check_content.mjs --strict --links), look (check_theme.mjs) and every page in a browser (browser_check.mjs),
   side by side. The pictures of the pages go into the folder <site>-pictures, beside the site.
   What is left for a reader: blind_test.mjs, the facts, and a look at the pictures. Exit code 0 only if every check passed. */
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import { load, starterOnly } from './load.mjs';
import { planOf, planProblems } from './plan.mjs';

const root = path.resolve(process.argv.slice(2).find(a => !a.startsWith('--')) || '.'); starterOnly(root);
const run = (name, file, ...more) => new Promise(done => { let out = ''; const p = spawn(process.execPath, [fileURLToPath(new URL(file, import.meta.url)), root, ...more]); p.stdout.on('data', d => { out += d; }); p.stderr.on('data', d => { out += d; }); p.on('close', code => done({ name, code, out: out.trim() })); });
const all = await Promise.all([run('CONTENT AND SOURCES', './check_content.mjs', '--strict', '--links'), run('LOOK', './check_theme.mjs'), run('PAGES IN THE BROWSER', './browser_check.mjs', '--shots', root + '-pictures')]);
for (const r of all) console.log(`\n===== ${r.name}: ${r.code === 0 ? 'passed' : r.code === 2 ? 'NOT RUN' : 'NOT PASSED'}\n${r.out}`);
if (process.argv.includes('--final')) {
  const f = planOf(root); let out; if (!f) out = ['there is no course-plan.md beside the site: nobody can compare the site with what the user approved'];
  else { const { D } = load(root, () => {}); out = planProblems(fs.readFileSync(f, 'utf8'), D.LESSONS, D.LABS); }
  all.push({ name: 'THE PLAN', code: out.length ? 1 : 0 }); console.log(`\n===== THE PLAN: ${out.length ? 'NOT PASSED' : 'passed'}\n${out.map(x => 'OPEN     ' + x).join('\n') || 'Nothing is open in it.'}\nThis compares what is written. Whether a reader existed, and whether the user said yes, only you know.`);
}
console.log('\n===== ' + all.map(r => `${r.name.toLowerCase()}: ${r.code === 0 ? 'passed' : r.code === 2 ? 'not run' : 'not passed'}`).join(', ') + `.\nNow look at the pictures in ${root}-pictures, and give the lesson to a reader: blind_test.mjs, then the facts.`);
if (process.argv.includes('--final')) console.log(all.every(r => r.code === 0) ? 'Everything that a script can see is done. Tell the user what it cannot see: who read the lessons, and what nobody could confirm.' : 'NOT READY to hand over. Do what is open, or write the reason (accepted-warnings.txt, or the cell of the plan). What stays open the user hears from you, in plain words.');
else console.log('Before you hand over the site: check.mjs with --final.');
process.exit(all.every(r => r.code === 0) ? 0 : 1);
