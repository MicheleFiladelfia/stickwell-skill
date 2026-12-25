#!/usr/bin/env node
/* All checks of a site at once:   node check.mjs path/to/site
   content with the sources (check_content.mjs --strict --links), look (check_theme.mjs) and every page in a browser (browser_check.mjs),
   side by side. The pictures of the pages go into the folder <site>-pictures, beside the site.
   What is left for a reader: blind_test.mjs, the facts, and a look at the pictures. Exit code 0 only if every check passed. */
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { starterOnly } from './load.mjs';

const root = path.resolve(process.argv.slice(2).find(a => !a.startsWith('--')) || '.'); starterOnly(root);
const run = (name, file, ...more) => new Promise(done => { let out = ''; const p = spawn(process.execPath, [fileURLToPath(new URL(file, import.meta.url)), root, ...more]); p.stdout.on('data', d => { out += d; }); p.stderr.on('data', d => { out += d; }); p.on('close', code => done({ name, code, out: out.trim() })); });
const all = await Promise.all([run('CONTENT AND SOURCES', './check_content.mjs', '--strict', '--links'), run('LOOK', './check_theme.mjs'), run('PAGES IN THE BROWSER', './browser_check.mjs', '--shots', root + '-pictures')]);
for (const r of all) console.log(`\n===== ${r.name}: ${r.code === 0 ? 'passed' : r.code === 2 ? 'NOT RUN' : 'NOT PASSED'}\n${r.out}`);
console.log('\n===== ' + all.map(r => `${r.name.toLowerCase()}: ${r.code === 0 ? 'passed' : r.code === 2 ? 'not run' : 'not passed'}`).join(', ') + `.\nNow look at the pictures in ${root}-pictures, and give the lesson to a reader: blind_test.mjs, then the facts.`);
process.exit(all.every(r => r.code === 0) ? 0 : 1);
