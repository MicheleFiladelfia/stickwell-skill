/* The look that the learner chose, applied before the first paint. index.html loads this file in the head, after site.js.
   Only things that cannot make a text unreadable can be chosen: the lightness of every colour stays fixed in style.css,
   whatever the hue (scripts/check_theme.mjs --all-hues measures it), and the fonts are installed ones. */
'use strict';

const _tr = s => typeof tr === 'function' ? tr(s) : s;
const FACES = {                                              // name, stack, weight and letter spacing of the headlines
  open: [_tr('Open'), '"Avenir Next",Avenir,Montserrat,Corbel,"URW Gothic",system-ui,sans-serif', 700, '-.022em'],
  system: [_tr('Plain'), 'system-ui,-apple-system,"Segoe UI",Roboto,"Noto Sans",sans-serif', 700, '-.02em'],
  narrow: [_tr('Technical'), 'Bahnschrift,"DIN Alternate","Franklin Gothic Medium","Nimbus Sans Narrow",sans-serif', 700, '-.005em'],
  book: [_tr('Bookish'), '"Iowan Old Style","Palatino Linotype","URW Palladio L",P052,Georgia,serif', 600, '-.01em'],
  slab: [_tr('Slab'), 'Rockwell,"Rockwell Nova","Roboto Slab","DejaVu Serif","Sitka Small",serif', 600, '-.01em'],
  round: [_tr('Round'), 'ui-rounded,"Hiragino Maru Gothic ProN",Quicksand,Comfortaa,"Arial Rounded MT Bold",sans-serif', 700, '-.01em']
};
const TEXTS = {
  system: [_tr('Plain'), 'system-ui,-apple-system,"Segoe UI Variable Text","Segoe UI",Roboto,"Noto Sans",sans-serif'],
  book: [_tr('Bookish'), '"Iowan Old Style","Palatino Linotype","URW Palladio L",P052,Georgia,serif'],
  wide: [_tr('Wide letters'), 'Verdana,"DejaVu Sans",Geneva,sans-serif'],
  easy: [_tr('Distinct letters'), 'OpenDyslexic,"Atkinson Hyperlegible","Comic Sans MS","Comic Neue",Verdana,sans-serif']
};
const SIZES = { s: [_tr('Small'), '87.5%'], m: [_tr('Normal'), ''], l: [_tr('Large'), '112.5%'], xl: [_tr('Largest'), '125%'] };      // Normal: the 93.75% of style.css
/* What can stand in a saved look. Anything else is dropped: a copy of the progress can come from anywhere */
function cleanLook(o) {
  const r = {}, num = (k, a, b) => { if (o && typeof o[k] === 'number' && o[k] >= a && o[k] <= b) r[k] = o[k]; }, one = (k, of) => { if (o && typeof o[k] === 'string' && Object.hasOwn(of, o[k])) r[k] = o[k]; };
  num('hue', 0, 360); num('paper', 0, 360); num('tint', 0, 2); num('vivid', .3, 1.2); one('head', FACES); one('text', TEXTS); one('size', SIZES); one('lanes', { one: 1 }); one('space', { wide: 1 });
  return r;
}
function applyLook(o) {
  const L = cleanLook(o), h = document.documentElement, put = (k, v) => v == null || v === '' ? h.style.removeProperty(k) : h.style.setProperty(k, v), f = FACES[L.head];
  put('--hue', L.hue); put('--paper', L.paper); put('--tint', L.tint); put('--vivid', L.vivid);
  put('--display', f && f[1]); put('--display-weight', f && f[2]); put('--display-track', f && f[3]);
  put('--text', L.text && TEXTS[L.text][1]); put('font-size', L.size && SIZES[L.size][1]);
  for (const k of ['lanes', 'space']) if (L[k]) h.dataset[k] = L[k]; else delete h.dataset[k];
}
try { const s = JSON.parse(localStorage.getItem(SITE.key) || '{}'); if (s.theme) document.documentElement.dataset.theme = s.theme; applyLook(s.look); } catch (e) {}
