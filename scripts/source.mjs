#!/usr/bin/env node
/* Reads a source, a web page or a PDF, and shows the places where words stand:   node source.mjs ADDRESS "words" "other words"
   For the author, to copy the sentence that a claim quotes, and for the second reader, to see whether it is there. Tools that only summarise a page
   say things that it does not. Without words it shows how the text begins. --save FILE keeps the whole text, to read all of it */
import fs from 'node:fs';
import { source, flat } from './load.mjs';

const args = process.argv.slice(2), at = args.indexOf('--save'), file = at >= 0 ? args.splice(at, 2)[1] : '', [url, ...words] = args; if (!/^https?:/.test(url || '')) { console.log('Give an address: node source.mjs https://… "words"'); process.exit(1); }
const r = await source(url);
if (!r.ok || r.text.length < 200) { console.log(r.ok ? 'The address answers, but no text can be read: a scan, a login, or a page that is built in the browser. Open it with another tool.' : `Could not be opened (${r.status}).`); process.exit(1); }
console.log(`${r.text.length} characters.${r.abstract ? ' Only the title and the abstract: the publisher does not let programs read the rest.' : ''}`); if (file) { fs.writeFileSync(file, r.text); console.log(`All of it is in ${file}.`); } if (!words.length) console.log(r.text.slice(0, 1200) + '…');
const low = [...r.text].length === flat(r.text).length ? flat(r.text) : r.text.toLowerCase();
for (const w of words) {
  const k = low === r.text.toLowerCase() ? w.toLowerCase() : flat(w), at = []; for (let i = low.indexOf(k); i >= 0; i = low.indexOf(k, i + Math.max(k.length, 300))) at.push(i);
  console.log(`\n“${w}”: ${at.length ? '' : 'not found. Try fewer words.'}`); at.slice(0, 6).forEach(i => console.log('  … ' + r.text.slice(Math.max(0, i - 220), i + k.length + 260).trim() + ' …')); if (at.length > 6) console.log(`  and ${at.length - 6} more places`);
}
