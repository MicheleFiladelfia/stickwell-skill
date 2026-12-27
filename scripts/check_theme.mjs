#!/usr/bin/env node
/* Measures the contrast of the colours of a site built on assets/starter:   node check_theme.mjs path/to/site [--all-hues]
   Reads css/theme.css and css/style.css, resolves the pairs of colours, oklch(), calc() and var(), and compares the pairs that are used.
   --all-hues repeats it for the 360 hues, and for every other hue of the background that a learner can choose: run it after changing the formulas in style.css. */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { starterOnly } from './load.mjs';

const args = process.argv.slice(2), root = path.resolve(args.find(a => !a.startsWith('--')) || '.'); starterOnly(root);
const css = ['css/theme.css', 'css/style.css'].map(f => fs.readFileSync(path.join(root, f), 'utf8')).join('\n').replace(/\/\*[^]*?\*\//g, '');
{ let d = 0; for (const c of css.replace(/"[^"\n]*"/g, '')) { if (c === '{') d++; if (c === '}' && --d < 0) break; } if (d) { console.log(`ERROR    the brackets { } do not match in css/: the browser drops every rule after that place`); process.exit(1); } }
const vars = {};
for (const m of css.matchAll(/(?:^|[};])\s*:root\s*\{([^}]*)\}/g)) for (const d of m[1].matchAll(/(--[\w-]+)\s*:\s*([^;]+)/g)) vars[d[1]] = d[2].trim();

const split = s => { const out = ['']; let d = 0; for (const c of s) { if (c === '(') d++; if (c === ')') d--; if (c === ',' && !d) out.push(''); else out[out.length - 1] += c; } return out.map(x => x.trim()); };
/* var(--name, instead): the brackets can be nested, and an empty value counts as a value */
const vars1 = (v, env) => {
  for (let k = 0, i; k < 200 && (i = v.lastIndexOf('var(')) >= 0; k++) {
    let d = 0, j = i + 3; for (; j < v.length; j++) { if (v[j] === '(') d++; if (v[j] === ')' && !--d) break; }
    const s = v.slice(i + 4, j), c = s.indexOf(','), n = (c < 0 ? s : s.slice(0, c)).trim(); v = v.slice(0, i) + (env[n] ?? (c < 0 ? '' : s.slice(c + 1))) + v.slice(j + 1);
  }
  return v;
};
function expand(v, env0, dark) {
  const { '--L': _, '--D': __, ...env } = env0; env[dark ? '--L' : '--D'] = '';           // the switch between the two halves of a pair
  for (let k = 0; k < 40 && /var\(|light-dark\(/.test(v); k++) {
    v = vars1(v, env);
    const i = v.indexOf('light-dark('); if (i >= 0 && !/var\(/.test(v)) { let d = 0, j = i + 10; for (; j < v.length; j++) { if (v[j] === '(') d++; if (v[j] === ')' && !--d) break; } v = v.slice(0, i) + split(v.slice(i + 11, j))[dark ? 1 : 0] + v.slice(j + 1); }
  }
  return v.trim();
}
const sums = vm.createContext({});
const calc = s => { if (!/^[\d\s.+*/()-]+$/.test(s)) throw new Error('cannot compute ' + s); return vm.runInContext(s, sums); };
const lin = x => x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4, clip = x => Math.min(1, Math.max(0, x));
/* linear RGB, cut to what a normal screen can show */
function colour(v) {
  let m = v.match(/^#([\da-f]{3,8})$/i);
  if (m) { const h = m[1].length < 6 ? [...m[1]].map(c => c + c).join('') : m[1]; return [0, 2, 4].map(i => lin(parseInt(h.slice(i, i + 2), 16) / 255)); }
  m = v.match(/^oklch\((.*)\)$/); if (!m) throw new Error('cannot read the colour ' + v);
  const [L, C, H] = m[1].replace(/calc(?=\()/g, '').match(/\((?:[^()]|\([^()]*\))*\)|[^\s]+/g).map(x => calc(x.replace('%', '/100')));
  const a = C * Math.cos(H * Math.PI / 180), b = C * Math.sin(H * Math.PI / 180);
  const l = (L + .3963377774 * a + .2158037573 * b) ** 3, n = (L - .1055613458 * a - .0638541728 * b) ** 3, s = (L - .0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * n + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * n - .3413193965 * s, -.0041960863 * l - .7034186147 * n + 1.707614701 * s].map(clip);
}
const lum = c => .2126 * c[0] + .7152 * c[1] + .0722 * c[2];
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };

const TEXT = [['ink', 'bg'], ['ink', 'bg2'], ['ink', 'bg3'], ['ink', 'wash'], ['ink', 'panel'], ['ink2', 'bg'], ['ink2', 'bg2'], ['ink2', 'wash'], ['ink2', 'panel'], ['accent', 'bg'], ['accent', 'bg2'], ['accent', 'wash'], ['accent', 'panel'], ['accent2', 'wash'],
  ['on-accent', 'accent'], ['on-accent', 'accent2'], ['good', 'good-bg'], ['bad', 'bad-bg'], ['bad', 'bg'], ['bad', 'bg2'], ['good', 'bg'], ['good', 'bg2'], ['ink', 'good-bg'], ['ink', 'bad-bg'], ['ink', 'warn-bg'], ['warn', 'warn-bg'], ['bad', 'panel'], ['panel', 'good'], ['panel', 'bad'], ...[0, 1, 2, 3, 4, 5, 6, 7].map(i => ['on' + i, 't' + i])];
const SHAPE = [['ink3', 'panel'], ['ink3', 'bg'], ['ink3', 'bg2'], ['accent', 'bg3']];
function measure(env) {
  const bad = []; let low = 99;
  for (const dark of [false, true]) for (const [list, min] of [[TEXT, 4.5], [SHAPE, 3]]) for (const [f, b] of list) {
    const r = ratio(colour(expand(`var(--${f})`, env, dark)), colour(expand(`var(--${b})`, env, dark))); if (min === 4.5) low = Math.min(low, r);
    if (r < min) bad.push(`${dark ? 'dark' : 'light'}: --${f} on --${b} is ${r.toFixed(2)}, it needs ${min}`);
  }
  return { bad, low };
}
if (args.includes('--all-hues')) {
  let low = 99; const bad = new Map();
  const papers = h => ['var(--hue)', ...(h % 5 ? [] : Array.from({ length: 24 }, (_, i) => String(i * 15)))];
  for (let h = 0; h < 360; h++) for (const paper of papers(h)) for (const tint of [0, 1, 2]) for (const vivid of [.3, 1, 1.2]) { const r = measure({ ...vars, '--hue': String(h), '--paper': paper, '--tint': String(tint), '--vivid': String(vivid) }); low = Math.min(low, r.low); r.bad.forEach(t => { const k = t.replace(/ is [\d.]+/, ''); bad.set(k, [...(bad.get(k) || []), h]); }); }
  for (const [k, hs] of bad) console.log(`ERROR    ${k} (hues ${Math.min(...hs)} to ${Math.max(...hs)}, ${hs.length} cases)`);
  console.log(`360 hues, 24 hues of the background, 3 tints, 3 strengths, 2 themes: lowest text contrast ${low.toFixed(2)}, ${bad.size} pairs too low.`); process.exit(bad.size ? 1 : 0);
}
if (/light-dark\(/.test(css)) console.log('WARNING  light-dark() leaves browsers from before mid 2024 without the colour. Write var(--L,light) var(--D,dark): scripts/update_site.mjs does it in css/theme.css');
const { bad, low } = measure(vars);
bad.forEach(t => console.log('ERROR    ' + t));
console.log(`Lowest text contrast ${low.toFixed(2)}. ${bad.length} pairs too low.`);
process.exit(bad.length ? 1 : 0);
