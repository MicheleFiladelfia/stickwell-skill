#!/usr/bin/env node
/* Computes with the site's own model, as the checker loads it:   node calc.mjs path/to/site 'potValue(300, .05, 30)'
   Every name of the site's scripts is there (its functions, LESSONS, LABS), and Math.random gives the same numbers on every run.
   A test of a model that no rule holds:   node calc.mjs path/to/site --file test.mjs
   The file runs in the same place, with assert (node:assert/strict) and await; it imports nothing. It stops at the first failed assert.
   Nothing is written, and the site is not changed. */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import { load, starterOnly } from './load.mjs';

const args = process.argv.slice(2), at = args.indexOf('--file'), file = at >= 0 ? args[at + 1] : null, rest = args.filter((a, i) => at < 0 || i !== at && i !== at + 1), [given, expr] = rest;
if (!given || !file && !expr) { console.error("Say the site and what to compute: node calc.mjs path/to/site '80 / (80 + 45) * 100', or node calc.mjs path/to/site --file test.mjs"); process.exit(1); }
const root = path.resolve(given); starterOnly(root);
const { ctx } = load(root, (f, t) => console.error(`${f}: ${t}`));
const show = v => typeof v === 'string' ? v : typeof v === 'function' ? String(v) : (() => { try { return JSON.stringify(v, (k, x) => typeof x === 'number' && !Number.isFinite(x) ? String(x) : x) ?? String(v); } catch (e) { return String(v); } })();
const said = e => `${e.name || 'Error'}: ${e.message}`;
if (file) {
  if (!fs.existsSync(file)) { console.error(`${file} does not exist`); process.exit(1); }
  const code = fs.readFileSync(file, 'utf8');
  if (/^\s*import\b/m.test(code)) { console.error(`${file} imports something: leave it out. assert and every name of the site are already there`); process.exit(1); }
  ctx.assert = assert;
  try { await vm.runInContext(`(async () => {\n${code}\n})()`, ctx, { filename: path.basename(file), lineOffset: -1 }); console.log('passed'); }
  catch (e) { const line = (String(e.stack).match(new RegExp(`${path.basename(file).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}:(\\d+)`)) || [])[1]; console.log(`FAILED${line ? ` at line ${line}` : ''}: ${e.code === 'ERR_ASSERTION' ? e.message.replace(/\s*\n\s*/g, ' ').trim() : said(e)}`); process.exit(1); }
} else {
  try { console.log(show(vm.runInContext(expr, ctx, { filename: 'expression' }))); }
  catch (e) { console.log(said(e)); process.exit(1); }
}
