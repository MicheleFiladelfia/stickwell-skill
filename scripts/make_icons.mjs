#!/usr/bin/env node
/* Makes the pictures that a phone needs to install a site as an app, from its icon.svg:   node make_icons.mjs path/to/site
   icon-192.png and icon-512.png, icon-mask.png (Android cuts it into its own shape) and icon-180.png (iPhone). It writes them into manifest.webmanifest too.
   A browser of this computer draws them, without a window: Chrome, Chromium, Edge or Brave. CHROME=/path/to/it names another one. */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export const SIZES = [['icon-192.png', 192, 0], ['icon-512.png', 512, 0], ['icon-mask.png', 512, 1], ['icon-180.png', 180, 1]];
/* The mark in the manifest says from which icon.svg the pictures were made: check_content.mjs compares it */
export const markOf = root => crypto.createHash('sha256').update(fs.readFileSync(path.join(root, 'icon.svg'), 'utf8').replace(/\r\n/g, '\n')).digest('hex').slice(0, 8);
export const iconsOf = root => { try { return JSON.parse(fs.readFileSync(path.join(root, 'manifest.webmanifest'), 'utf8')).icons || []; } catch (e) { return []; } };
export const iconsFit = root => { const m = markOf(root), all = iconsOf(root); return SIZES.every(([f]) => fs.existsSync(path.join(root, f))) && ['icon-192.png', 'icon-512.png', 'icon-mask.png'].every(f => all.some(i => i.src === `${f}?${m}`)); };

const browser = () => [process.env.CHROME,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Chromium.app/Contents/MacOS/Chromium', '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge', '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser',
  '/opt/pw-browsers/chromium', '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/microsoft-edge',
  ...[process.env.PROGRAMFILES, process.env['PROGRAMFILES(X86)'], process.env.LOCALAPPDATA].filter(Boolean).flatMap(d => [d + '\\Google\\Chrome\\Application\\chrome.exe', d + '\\Microsoft\\Edge\\Application\\msedge.exe'])
].find(p => p && fs.existsSync(p));

/* Returns '' or what went wrong */
export function makeIcons(root) {
  const chrome = browser(); if (!chrome) return 'No Chrome, Chromium, Edge or Brave was found to draw them. Set CHROME=/path/to/the/browser.';
  const svg = fs.readFileSync(path.join(root, 'icon.svg')).toString('base64'), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'icons-')), page = path.join(dir, 'page.html');
  /* full: the colour near the upper edge fills the square, and the icon stands smaller on it, inside the part that is never cut away */
  fs.writeFileSync(page, `<!DOCTYPE html><body><script>
const img = new Image(); img.onload = () => { for (const [name, size, full] of ${JSON.stringify(SIZES)}) { const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d', { willReadFrequently: true });
  x.drawImage(img, 0, 0, size, size); if (full) { const [r, g, b] = x.getImageData(size / 2, Math.round(size * .04), 1, 1).data; x.fillStyle = 'rgb(' + [r, g, b] + ')'; x.fillRect(0, 0, size, size); const k = size * .8; x.drawImage(img, (size - k) / 2, (size - k) / 2, k, k); }
  const p = document.createElement('p'); p.textContent = 'PICTURE ' + name + ' ' + c.toDataURL('image/png').split(',')[1] + ' END'; document.body.append(p); } };
img.width = img.height = 512; img.src = 'data:image/svg+xml;base64,${svg}';</script></body>`);
  const r = spawnSync(chrome, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-sandbox', '--user-data-dir=' + path.join(dir, 'profile'), '--virtual-time-budget=4000', '--dump-dom', 'file://' + page], { encoding: 'utf8', maxBuffer: 64e6, timeout: 40000 });
  const found = new Map([...String(r.stdout || '').matchAll(/PICTURE (\S+) ([A-Za-z0-9+/=]+) END/g)].map(m => [m[1], Buffer.from(m[2], 'base64')]));
  try { fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch (e) {}
  if (SIZES.some(([f]) => !(found.get(f)?.length > 200))) return 'The browser did not draw them. Does icon.svg open in a browser?';
  for (const [f, b] of found) fs.writeFileSync(path.join(root, f), b);
  const file = path.join(root, 'manifest.webmanifest'), m = JSON.parse(fs.readFileSync(file, 'utf8')), v = markOf(root);
  m.icons = [{ src: `icon-192.png?${v}`, sizes: '192x192', type: 'image/png', purpose: 'any' }, { src: `icon-512.png?${v}`, sizes: '512x512', type: 'image/png', purpose: 'any' }, { src: `icon-mask.png?${v}`, sizes: '512x512', type: 'image/png', purpose: 'maskable' }];
  fs.writeFileSync(file, JSON.stringify(m, null, 2) + '\n'); return '';
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))) {
  const root = path.resolve(process.argv[2] || '.');
  if (!['icon.svg', 'manifest.webmanifest'].every(f => fs.existsSync(path.join(root, f)))) { console.error(`${root} has no icon.svg and manifest.webmanifest. Give the folder of the site as the first argument.`); process.exit(1); }
  const bad = makeIcons(root); console.log(bad || 'Made: ' + SIZES.map(s => s[0]).join(', ') + '. The manifest names them.'); process.exit(bad ? 1 : 0);
}
