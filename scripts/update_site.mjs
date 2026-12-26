#!/usr/bin/env node
/* Gives an existing site the engine of this skill: pages, review, settings, AI.   node update_site.mjs path/to/site [--check] [--with-local]
   It replaces the files in ENGINE_FILES (load.mjs) and adds their lines to index.html. It keeps the lessons, js/labs.js, the look in css/theme.css,
   the names and SITE.key, so the learners keep their progress. The replaced files stay in a folder beside the site.
   --check only says what would change. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { outdated, uiProblems } from './load.mjs';
import { makeIcons, iconsFit } from './make_icons.mjs';

const args = process.argv.slice(2), dry = args.includes('--check'), withLocal = args.includes('--with-local'), given = args.find(a => !a.startsWith('--')), root = path.resolve(given || '.');
const starter = fileURLToPath(new URL('../assets/starter/', import.meta.url)), stop = t => { console.error(t); process.exit(1); };
if (!given) stop('Say which site: node update_site.mjs path/to/site [--check] [--with-local]');
if (!['index.html', 'js/core.js', 'js/app.js', 'js/content/site.js', 'css/theme.css'].every(f => fs.existsSync(path.join(root, f)))) stop('This is not a site made with the starter: js/core.js, js/content/site.js or css/theme.css is missing.');

const was = fs.readFileSync(path.join(root, 'index.html'), 'utf8'); let html = was;
/* the theme used to be applied by a few lines in the page: js/look.js does it now */
html = html.replace(/<script>\s*\/\/ Apply the saved theme[^]*?<\/script>\s*/, '');
if (!html.includes('"js/content/ui.js"')) html = html.replace('<script src="js/content/site.js"></script>', '$&\n<script src="js/content/ui.js"></script>');
if (!html.includes('"js/look.js"')) html = html.replace('<script src="js/content/ui.js"></script>', '$&\n<script src="js/look.js"></script>');
if (!html.includes('"js/sync.js"')) html = html.replace('<script src="js/memory.js"></script>', '$&\n<script src="js/sync.js"></script>');
for (const f of ['ai-prompt', 'ai', 'settings']) if (!html.includes(`"js/${f}.js"`)) html = html.replace('<script src="js/app.js"></script>', `<script src="js/${f}.js"></script>\n$&`);
for (const f of ['look', 'sync', 'ai-prompt', 'ai', 'settings']) if (!html.includes(`"js/${f}.js"`)) stop(`index.html has an unusual form: add <script src="js/${f}.js"></script> by hand, in the order of assets/starter/index.html. Nothing was changed.`);

/* css/theme.css stays as it is, but for the way in which a pair of colours is written: older browsers drop light-dark() */
const themeFile = path.join(root, 'css/theme.css'), themeWas = fs.readFileSync(themeFile, 'utf8'), theme = themeWas.replace(/light-dark\(((?:[^(),]|\([^()]*\))+),((?:[^(),]|\([^()]*\))+)\)/g, (_, a, b) => `var(--L,${a.trim()}) var(--D,${b.trim()})`);
const change = outdated(root, { includeLocal: withLocal || fs.existsSync(path.join(root, 'local')) }); if (!fs.existsSync(path.join(root, 'js/content/ui.js'))) change.unshift('js/content/ui.js'); if (theme !== themeWas) change.unshift('css/theme.css'); if (html !== was) change.unshift('index.html');
const icons = fs.existsSync(path.join(root, 'icon.svg')) && fs.existsSync(path.join(root, 'manifest.webmanifest')) && !iconsFit(root); if (icons) change.push('manifest.webmanifest and the icons');
const texts = () => uiProblems(root).forEach(([, t]) => console.log('js/content/ui.js: ' + t));
if (!change.length) { texts(); console.log('Nothing to do: the engine is the one of this skill.'); process.exit(0); }
if (dry) { console.log('Would change: ' + change.join(', ')); process.exit(0); }
let keep = root + '-before-update'; for (let k = 2; fs.existsSync(keep); k++) keep = `${root}-before-update-${k}`;
if (icons) { change.pop(); fs.mkdirSync(keep, { recursive: true }); fs.copyFileSync(path.join(root, 'manifest.webmanifest'), path.join(keep, 'manifest.webmanifest')); const { made, said } = makeIcons(root); console.log(made ? 'Made the pictures for the phone.' + (said ? ' ' + said : '') : 'The pictures for the phone were not made: ' + said); }
for (const f of change) {
  const to = path.join(root, f), old = path.join(keep, f);
  if (fs.existsSync(to)) { fs.mkdirSync(path.dirname(old), { recursive: true }); fs.copyFileSync(to, old); }
  fs.mkdirSync(path.dirname(to), { recursive: true }); if (f === 'index.html') fs.writeFileSync(to, html); else if (f === 'css/theme.css') fs.writeFileSync(to, theme); else fs.copyFileSync(path.join(starter, f), to);
}
console.log(`Changed: ${change.join(', ')}.\nThe old files are in ${keep}. If somebody had changed the engine of this site, compare them, and move what is still needed.\nNow run check_content.mjs, check_theme.mjs and browser_check.mjs.`);
texts();
