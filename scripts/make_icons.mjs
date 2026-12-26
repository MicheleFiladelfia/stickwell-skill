#!/usr/bin/env node
/* Makes the pictures that a phone needs to install a site as an app, from its icon.svg:   node make_icons.mjs path/to/site
   icon-192.png and icon-512.png, icon-mask.png (Android cuts it into its own shape) and icon-180.png (iPhone). It writes them into manifest.webmanifest too.
   A browser of this computer draws them, without a window: Chrome, Chromium, Edge or Brave. CHROME=/path/to/it names another one.
   Where none can, it draws plain icons itself, in the colours of css/theme.css, and says so: run it again where a browser works. */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { browsers } from './load.mjs';

export const SIZES = [['icon-192.png', 192, 0], ['icon-512.png', 512, 0], ['icon-mask.png', 512, 1], ['icon-180.png', 180, 1]];
/* The mark in the manifest says from which icon.svg the pictures were made: check_content.mjs compares it */
export const markOf = root => crypto.createHash('sha256').update(fs.readFileSync(path.join(root, 'icon.svg'), 'utf8').replace(/\r\n/g, '\n')).digest('hex').slice(0, 8);
export const iconsOf = root => { try { return JSON.parse(fs.readFileSync(path.join(root, 'manifest.webmanifest'), 'utf8')).icons || []; } catch (e) { return []; } };
export const iconsFit = root => { const m = markOf(root), all = iconsOf(root); return SIZES.every(([f]) => fs.existsSync(path.join(root, f))) && ['icon-192.png', 'icon-512.png', 'icon-mask.png'].every(f => all.some(i => i.src === `${f}?${m}`)); };

/* Draws them in a browser: true when it did */
function drawn(root, chrome) {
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
  if (SIZES.some(([f]) => !(found.get(f)?.length > 200))) return false;
  for (const [f, b] of found) fs.writeFileSync(path.join(root, f), b); return true;
}

/* ---------- without a browser: plain icons, drawn here ----------
   A rounded square in the accent of css/theme.css (made from --hue and --vivid, as css/style.css makes it) with the mark of the starter:
   a line with two stops and two strokes, in white, the upper stop in the lane colour that differs most from the accent */
const rgb = h => [0, 2, 4].map(i => parseInt(h.slice(i + 1, i + 3), 16));
const oklch = (L, C, H) => { const a = C * Math.cos(H * Math.PI / 180), b = C * Math.sin(H * Math.PI / 180), l = (L + .3963377774 * a + .2158037573 * b) ** 3, m = (L - .1055613458 * a - .0638541728 * b) ** 3, s = (L - .0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s].map(x => Math.round(255 * Math.min(1, Math.max(0, x <= .0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - .055)))); };
function colours(root) {
  let css = ''; try { css = fs.readFileSync(path.join(root, 'css/theme.css'), 'utf8').replace(/\/\*[^]*?\*\//g, ''); } catch (e) {}
  const num = (k, d) => { const m = css.match(new RegExp(`--${k}\\s*:\\s*(-?[\\d.]+)\\s*[;}]`)); return m ? +m[1] : d; };
  const back = oklch(.47, .125 * num('vivid', .95), num('hue', 205)), far = c => c.reduce((a, x, i) => a + (x - back[i]) ** 2, 0);
  const lanes = [...css.matchAll(/--t\d\s*:\s*(?:var\(--L,\s*)?(#[\da-f]{6})/gi)].map(m => rgb(m[1])).sort((a, b) => far(b) - far(a));
  return { back, dot: lanes[0] || [255, 255, 255] };
}
/* the distance to the edge of each shape, in the units of a 64 × 64 icon: below 0 inside */
const box = (x, y, r) => { const qx = Math.abs(x - 32) - 32 + r, qy = Math.abs(y - 32) - 32 + r; return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r; };
const disc = (x, y, cx, cy, r) => Math.hypot(x - cx, y - cy) - r;
const stroke = (x, y, ax, ay, bx, by, r) => { const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy))); return Math.hypot(x - ax - t * dx, y - ay - t * dy) - r; };
function picture(size, full, { back, dot }) {
  const out = Buffer.alloc(size * size * 4), k = full ? .8 : 1, unit = size / 64 * k, white = [255, 255, 255];
  for (let py = 0; py < size; py++) for (let px = 0; px < size; px++) {
    const x = ((px + .5) / size * 64 - 32) / k + 32, y = ((py + .5) / size * 64 - 32) / k + 32, cover = d => Math.max(0, Math.min(1, .5 - d * unit));
    let c = back, a = full ? 1 : Math.max(0, Math.min(1, .5 - box(x, y, 14) * size / 64)); const lay = (d, col) => { const w = cover(d); c = c.map((v, i) => v + (col[i] - v) * w); };
    lay(Math.min(stroke(x, y, 20, 18, 20, 50, 3.5), stroke(x, y, 35, 18, 49, 18, 3), stroke(x, y, 35, 46, 49, 46, 3), disc(x, y, 20, 46, 11)), white);
    lay(disc(x, y, 20, 46, 6), back); lay(disc(x, y, 20, 18, 7), dot);
    out.set([...c.map(Math.round), Math.round(a * 255)], (py * size + px) * 4);
  }
  return png(size, out);
}
const CRC = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ n >>> 1 : n >>> 1; return n >>> 0; });
const chunk = (type, data) => { const t = Buffer.concat([Buffer.from(type), data]), n = Buffer.alloc(4), c = Buffer.alloc(4); let x = ~0; for (const b of t) x = CRC[(x ^ b) & 255] ^ x >>> 8; n.writeUInt32BE(data.length); c.writeUInt32BE(~x >>> 0); return Buffer.concat([n, t, c]); };
function png(size, rgba) {
  const head = Buffer.alloc(13), rows = Buffer.alloc(size * (size * 4 + 1)); head.writeUInt32BE(size, 0); head.writeUInt32BE(size, 4); head.set([8, 6, 0, 0, 0], 8);
  for (let y = 0; y < size; y++) rgba.copy(rows, y * (size * 4 + 1) + 1, y * size * 4, (y + 1) * size * 4);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(rows, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

/* { made, said }: made is false when nothing was written. said is what the user should know: that the icons are the plain ones */
export function makeIcons(root) {
  const list = browsers(), chrome = list.find(b => drawn(root, b)); let said = '';
  if (!chrome) { const c = colours(root); for (const [f, size, full] of SIZES) fs.writeFileSync(path.join(root, f), picture(size, full, c)); said = `These are plain icons, drawn without a browser in the colours of css/theme.css: ${list.length ? `${list[0]} did not draw icon.svg (a sandbox may forbid it, or icon.svg does not open)` : 'no Chrome, Chromium, Edge or Brave was found here'}. Run this again where a browser works (CHROME=/path/to/it names one): it draws icon.svg itself.`; }
  const file = path.join(root, 'manifest.webmanifest'), m = JSON.parse(fs.readFileSync(file, 'utf8')), v = markOf(root);
  m.icons = [{ src: `icon-192.png?${v}`, sizes: '192x192', type: 'image/png', purpose: 'any' }, { src: `icon-512.png?${v}`, sizes: '512x512', type: 'image/png', purpose: 'any' }, { src: `icon-mask.png?${v}`, sizes: '512x512', type: 'image/png', purpose: 'maskable' }];
  fs.writeFileSync(file, JSON.stringify(m, null, 2) + '\n'); return { made: true, said };
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))) {
  const root = path.resolve(process.argv[2] || '.');
  if (!['icon.svg', 'manifest.webmanifest'].every(f => fs.existsSync(path.join(root, f)))) { console.error(`${root} has no icon.svg and manifest.webmanifest. Give the folder of the site as the first argument.`); process.exit(1); }
  const { made, said } = makeIcons(root); console.log('Made: ' + SIZES.map(s => s[0]).join(', ') + '. The manifest names them.' + (said ? '\n' + said : '')); process.exit(made ? 0 : 1);
}
