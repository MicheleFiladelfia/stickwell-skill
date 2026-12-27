/* Reusable pieces: content blocks, code walkthroughs, tabs, quizzes, traces, charts. */
'use strict';

/* ---------- content block constructors, used by the lesson files ---------- */
const H    = (text, id) => ({ t: 'h', text, id });                    // id: short and stable, everything points at it
const H3   = t => ({ t: 'h3', text: t });
const P    = s => ({ t: 'p', s });
const UL   = (...items) => ({ t: 'ul', items });
const OL   = (...items) => ({ t: 'ol', items });
const KEYP = s => ({ t: 'key', s });
const TRAP = (title, s) => ({ t: 'trap', title, s });
const FORM = (f, note) => ({ t: 'form', f, note });                  // f: '$…$' in LaTeX, or HTML with frac(a, b)
const FIG  = o => Object.assign({ t: 'fig' }, o);                    // a picture or drawing: { src or svg, alt, cap, credit, w, h }
const TABLE = (head, rows) => ({ t: 'table', head, rows });
const SOUND = (list, cap) => ({ t: 'sound', list, cap });            // things to hear side by side: [[name, 'audio/x.mp3' or (ctx, t) => { … }], …]. Also inside a step of EX
const CODE = src => ({ t: 'code', src });
const WALK = o => Object.assign({ t: 'walk' }, o);
const TABS = tabs => ({ t: 'tabs', tabs });
const LAB  = (id, opts) => ({ t: 'lab', id, opts });
const ASK  = q => ({ t: 'ask', q });
const YOU  = q => ({ t: 'ask', q, tag: 'Your turn' });              // the same kind of problem as the example before it, with other numbers
const EX   = o => Object.assign({ t: 'ex' }, o);                     // worked example: { title, given, steps: [[label, text or blocks]], end }
const SAY  = (q, a) => ({ t: 'say', q, a });                         // older sites only: a question of the kind write replaces it
const TRY  = o => Object.assign({ t: 'try' }, o);                    // something to do outside the site: { title, cmd, files, intro, steps: [[word, text, what you see]] }
const REAL = (items, habit) => ({ t: 'real', items, habit });         // [[where, what happens there, link, name of the link]], and what to take from it
const RAW  = html => ({ t: 'raw', html });
/* ready-made pictures: only the content is written, the page draws them. Which one for which idea: section 3 of starter.md */
const TIME = (items, cap) => ({ t: 'time', items, cap });            // in order of time: [[when, what happened, one sentence]]
const FLOW = (steps, o) => Object.assign({ t: 'flow', steps }, o);   // one leads to the next: ['step' or [step, one sentence, word on the arrow after it]], { loop: 'why it begins again', cap }
const TREE = (root, cap) => ({ t: 'tree', root, cap });              // a whole and its parts, a classification, a decision: [name, note, [parts, each of the same form]]
const BARS = (rows, o) => Object.assign({ t: 'bars', rows }, o);     // sizes to compare: [[name, number]], { unit, whole: true if they are shares of one thing, mark: the row that matters, cap }
const LINES = o => Object.assign({ t: 'lines' }, o);                 // a course: { x, y, series: [[name, [[x, y], …] or x => y]], from, to, cap }

const ICON_WARN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5L2.5 20h19L12 3.5zM12 10v4.5M12 17.4v.2"/></svg>';

function renderBlock(b) {
  switch (b.t) {
    case 'h':    return el('h2', { id: 's-' + b.id, html: md(b.text) });
    case 'h3':   return el('h3', { html: md(b.text) });
    case 'p':    return el('p', { html: md(b.s) });
    case 'ul': case 'ol': return el(b.t, {}, b.items.map(i => el('li', { html: md(i) })));
    case 'key':  return el('div', { class: 'key', html: '<p>' + md(b.s) + '</p>' });
    case 'trap': return el('div', { class: 'trap', html: `<h3>${ICON_WARN}<span>${md(b.title)}</span></h3><p>${md(b.s)}</p>` });
    case 'form': return sideways(el('div', { class: 'formula', html: (/^\s*\$[^$]+\$\s*$/.test(b.f) ? math(b.f.trim().slice(1, -1), true) : md(b.f)) + (b.note ? `<small>${md(b.note)}</small>` : '') }), tr('Formula'));
    case 'fig':  return figEl(b);
    case 'table': return tableEl(b.head, b.rows);
    case 'time': case 'flow': case 'tree': case 'bars': case 'lines': return madeEl(b);
    case 'code': return codeEl(b.src);
    case 'sound': return el('figure', { class: 'fig sounds' }, el('div', { class: 'row' }, b.list.map(([n, s]) => soundEl(s, n))), b.cap ? el('figcaption', { html: md(b.cap) }) : null);
    case 'walk': return walkEl(b);
    case 'tabs': return tabsEl(b.tabs);
    case 'lab':  return labEl(b.id, b.opts);
    case 'ask':  return askEl(b.q, b.tag);
    case 'ex':   return exEl(b);
    case 'say':  return sayEl(b);
    case 'try':  return tryEl(b);
    case 'raw':  return el('div', { html: b.html });
    case 'real': return el('div', { class: 'real' }, el('ul', {}, b.items.map(([n, s, url, name]) => el('li', {}, el('h3', {}, n), el('p', {}, el('span', { html: md(s) + ' ' }), url ? el('a', { href: url, target: '_blank', rel: 'noopener' }, name) : null)))), el('p', { class: 'habit' }, el('b', {}, tr('Take this with you')), el('span', { html: md(b.habit) })));
  }
}
/* svg: a string that uses the variables of the page (var(--ink), var(--t0), …), so that it follows the theme */
/* A drawing is never enlarged: its letters would grow beyond those of the page */
const natural = svg => +(String(svg).match(/viewBox="[-\d.]+[ ,]+[-\d.]+[ ,]+([\d.]+)/) || [])[1] || 0;
const picture = ({ src, svg, alt, w, h }) => svg ? el('div', { class: 'canvas', role: 'img', 'aria-label': alt, style: w || natural(svg) ? `max-width:${w || natural(svg)}px` : null, html: svg }) : el('img', { src, alt, width: w, height: h, loading: 'lazy', decoding: 'async' });
const figEl = b => el('figure', { class: 'fig' }, picture(b), b.cap || b.credit ? el('figcaption', {}, el('span', { html: md(b.cap) }), b.credit ? el('small', { html: md(b.credit) }) : null) : null);
/* What is wider than the screen says so, with a shadow at the edge, and can be reached with the keyboard. A formula first gets a little smaller */
const sideways = (box, name) => {
  let seen = 0; const fit = () => {
    const m = box.matches('.formula') && $('math', box); if (m) { m.style.fontSize = ''; const r = box.clientWidth / box.scrollWidth; if (r < 1 && r > .74) m.style.fontSize = r * 1.06 + 'em'; }
    const wide = box.scrollWidth > box.clientWidth + 1; box.classList.toggle('wide', wide);
    for (const [k, v] of [['tabindex', '0'], ['role', 'group'], ['aria-label', tr('{0}, scrolls sideways', name)]]) wide ? box.setAttribute(k, v) : box.removeAttribute(k);
  };
  new ResizeObserver(() => { if (box.clientWidth !== seen) { seen = box.clientWidth; requestAnimationFrame(fit); } }).observe(box);
  return box;
};
/* A table is there to compare, so it stays a table on every screen: the name of a column stands above it, numbers stand under each other.
   One that does not fit scrolls sideways, and its first column stays in view */
const NUMBER = /^[<>≈~≤≥±+−-]?\s?[\d.,\s]*\d\s?([%‰°×]|[^\s\d]\S{0,5})?$/;
const tableEl = (head, rows) => {
  const cells = i => rows.map(r => plain(r[i]).trim()), kind = head.map((_, i) => { const c = cells(i); return c.some(x => /\d/.test(x)) && c.every(x => !x || /^[–—-]$/.test(x) || NUMBER.test(x)) ? 'tn' : c.some(x => x.length > 24) ? 'tl' : ''; });
  const cls = i => kind[i] ? ` class="${kind[i]}"` : '';
  const box = el('div', { class: 'tbl' + (rows.length > 14 ? ' long' : ''), html: `<table aria-label="${esc(head.map(plain).filter(Boolean).join(', '))}"><thead><tr>${head.map((h, i) => `<th scope="col"${cls(i)}>${md(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map((c, i) => i ? `<td${cls(i)}>${md(c)}</td>` : `<th scope="row"${cls(i)}>${md(c)}</th>`).join('')}</tr>`).join('')}</tbody></table>` });
  return sideways(box, tr('Table'));
};

/* ---------- ready-made pictures: time, flow, tree, bars, lines ----------
   Lists in the page, so that a screen reader, the search and a phone get the same content as the eye */
const amount = (v, unit, d = v && Math.abs(v) < 1e-12 ? 40 : undefined) => /^[€$£¥]$/.test(unit) ? (v < 0 ? '−' : '') + unit + fmt(Math.abs(v), d) : fmt(v, d) + (!unit ? '' : /^[%°]/.test(unit) ? unit : '\u00a0' + unit);
const madeEl = b => el('figure', { class: 'fig made' }, b.t === 'time' ? timeEl(b) : b.t === 'flow' ? flowEl(b) : b.t === 'tree' ? treeEl(b) : b.t === 'bars' ? barsEl(b) : linesEl(b), b.cap ? el('figcaption', { html: md(b.cap) }) : null);
/* What stands in them, as text: for the search, the AI and the checks */
const branch = (n, d = 0) => { const [name, note, kids = []] = [n].flat(1); return ['  '.repeat(d) + '- ' + name + (note ? ': ' + note : ''), ...kids.flatMap(k => branch(k, d + 1))]; };
const pointsOf = (p, b) => typeof p === 'function' ? Array.from({ length: 121 }, (_, i) => b.from + (b.to - b.from) * i / 120).map(x => [x, p(x)]) : p;
const madeText = b => [...(b.t === 'time' ? b.items.map(([w, h, s]) => `${w}: ${h}.${s ? ' ' + s : ''}`) : b.t === 'flow' ? [...b.steps.map((x, i) => { const [h, s, to] = [x].flat(); return `${i + 1}. ${h}.${s ? ' ' + s : ''}${to ? ` (${to})` : ''}`; }), b.loop ? tr('Then it begins again.') + (b.loop === true ? '' : ' ' + b.loop) : ''] : b.t === 'tree' ? branch(b.root)
  : b.t === 'bars' ? b.rows.map(([n, v]) => `${n}: ${amount(v, b.unit)}`) : b.t === 'lines' ? b.series.map(([n, p]) => { const q = pointsOf(p, b), a = q[0], z = q.at(-1); return `${n}: ${b.y} ${fmt(a[1])} at ${b.x} ${fmt(a[0])}, ${fmt(z[1])} at ${fmt(z[0])}`; }) : []), b.cap || ''].filter(Boolean);

/* The moments under each other. When all the dates can be read, a line true to scale above them shows the distances */
function moment(w) {
  const t = plain(w).trim(), y = /(?:^|\s)(\d{4})$/.exec(t); if (y && /[a-z]/i.test(t) && !/^(c\.|about|around|circa)/i.test(t)) { const d = Date.parse(t + ' UTC'); return { a: d ? +y[1] + (new Date(d).getUTCMonth() + new Date(d).getUTCDate() / 31) / 12 : +y[1], u: '' }; }
  const m = /^(?:c\.|about|around|circa)?\s*(\d[\d,.]*)\s*([a-z]*)(?:\s?[–-]\s?(\d[\d,.]*)\s*([a-z]*))?$/i.exec(t); if (!m) return null;
  const n = (s, u) => +s.replace(/,/g, '') * (/^bce?$/i.test(u) ? -1 : 1), u2 = m[4] || m[2]; return { a: n(m[1], m[2] || u2), z: m[3] ? n(m[3], u2) : null, u: /^(bce?|ad|ce)?$/i.test(u2) ? '' : u2.toLowerCase() };
}
function timeEl({ items }) {
  const at = items.map(i => moment(i[0])), ok = items.length > 2 && at.every(m => m && m.u === at[0]?.u), lo = ok && Math.min(...at.map(m => m.a)), hi = ok && Math.max(...at.map(m => m.z ?? m.a)), X = v => (v - lo) / (hi - lo || 1) * 100;
  const last = items[at.findIndex(m => m && (m.z ?? m.a) === hi)], end = ok && plain(last[0]).split(/\s?[–-]\s?/).pop(), scale = ok && hi > lo ? el('div', { class: 'span', 'aria-hidden': 'true' }, at.filter((m, i) => !i || m.z != null || X(m.a) - X(at[i - 1].a) > 2.5).map(m => el('i', { style: `left:${X(m.a)}%;` + (m.z != null ? `width:${X(m.z) - X(m.a)}%` : ''), class: m.z != null ? 'long' : '' })), el('span', {}, plain(items[0][0]).split(/\s?[–-]\s?/)[0]), el('span', {}, end)) : null;
  const w = Math.max(...items.map(i => plain(i[0]).length));
  return el('div', { class: 'time' + (w > 8 ? ' long-w' : ''), style: `--w:${w}ch` }, scale, el('ol', {}, items.map(([w, h, s]) => el('li', {}, el('span', { class: 'when', html: md(w) }), el('div', {}, el('b', { html: md(h) }), s ? el('p', { html: md(s) }) : null)))));
}
function flowEl({ steps, loop }) {
  const all = steps.map(s => [s].flat()), row = all.length < 5 && all.every(([h, s, to]) => !s && !to && plain(h).length < 19);
  return el('div', { class: 'flow' + (row ? ' row-w' : '') + (loop ? ' loop-w' : '') }, el('ol', {}, all.map(([h, s, to], i) => el('li', {}, el('div', { class: 'step' }, el('b', { html: md(h) }), s ? el('p', { html: md(s) }) : null), i < all.length - 1 ? el('div', { class: 'to' }, to ? el('span', { html: md(to) }) : null) : null))), loop ? el('p', { class: 'again', html: `<b>${esc(tr('Then it begins again.'))}</b> ` + (loop === true ? '' : md(loop)) }) : null);
}
function treeEl({ root }) {
  const node = n => { const [name, note, kids] = [n].flat(1); return [el('div', { class: 'node' }, el('b', { html: md(name) }), note ? el('span', { html: md(note) }) : null), kids && kids.length ? el('ul', {}, kids.map(k => el('li', {}, node(k)))) : null]; };
  return el('div', { class: 'tree' }, node(root));
}
/* bars from one zero line. top: the length of the track, when it has to stay the same from picture to picture */
function barsEl({ rows, unit, whole, mark, colors, top }) {
  const max = top ?? (whole ? rows.reduce((a, r) => a + r[1], 0) : Math.max(...rows.map(r => r[1])));
  return el('ul', { class: 'bars' + (whole ? ' whole' : ''), role: 'list' }, rows.map(([n, v], i) => el('li', { class: mark == null ? '' : i === mark ? 'on' : 'off' }, el('span', { class: 'nm', html: md(n) }), el('i', { 'aria-hidden': 'true' }, el('i', { style: `width:${v / (max || 1) * 100}%` + (colors ? ';background:' + TC(i) : '') })), el('b', {}, amount(v, unit)))));
}
function linesEl(b) {
  const host = el('div'), series = b.series.map(([name, p, ref], i) => ({ name, color: TC(i), pts: pointsOf(p, b), ref })); lineChart(host, () => ({ xl: b.x, yl: b.y, series })); return host;
}

/* ---------- concept → code walkthrough ---------- */
function walkEl({ title, intro, code, steps, prose }) {
  const pre = codeEl(code, title, prose);
  pre.classList.add('dim');
  const lines = $$('.ln', pre);
  const inStep = (s, n) => s.lines.some(r => Array.isArray(r) ? n >= r[0] && n <= r[1] : n === r);
  const where = s => s.lines.map(r => Array.isArray(r) ? r[0] + '–' + r[1] : r).join(', ');
  let test = false, cur = 0;
  const shown = new Set();
  const list = el('ol', { class: 'steps' });
  const items = steps.map((s, i) => {
    const btn = el('button', { type: 'button', 'aria-expanded': 'false', onclick: () => { if (test) shown.add(i); pick(i, true); } });
    const li = el('li', {}, btn, el('div', { class: 'd', html: '<p>' + md(s.d) + '</p>' }));
    list.append(li);
    return li;
  });
  function pick(i, scroll) {
    cur = i;
    lines.forEach((l, k) => l.classList.toggle('hl', inStep(steps[i], k + 1)));
    items.forEach((li, k) => {
      const hidden = test && !shown.has(k);
      $('button', li).innerHTML = hidden ? esc(/^\d+$/.test(where(steps[k])) ? tr('Line {0}: what is this part for?', where(steps[k])) : tr('Lines {0}: what is this part for?', where(steps[k]))) : md(steps[k].h);
      li.classList.toggle('on', k === i && !hidden);
      $('button', li).setAttribute('aria-expanded', k === i && !hidden);
      if (!hidden) $('button', li).append(el('span', { class: 'sr' }, ', ' + (/^\d+$/.test(where(steps[k])) ? tr('line {0}', where(steps[k])) : tr('lines {0}', where(steps[k])))));
    });
    const first = lines.find(l => l.classList.contains('hl'));
    if (scroll && first && pre.scrollHeight > pre.clientHeight + 4) pre.scrollTop = first.offsetTop - 40;
  }
  lines.forEach((l, k) => l.addEventListener('click', () => {
    // the most specific step that owns this line
    const c = steps.map((s, i) => [i, lines.filter((_, n) => inStep(s, n + 1)).length, inStep(s, k + 1)]).filter(x => x[2]).sort((a, b) => a[1] - b[1])[0];
    if (c) pick(c[0]);
  }));
  const tb = el('button', { type: 'button', class: 'btn sm quiet', 'aria-pressed': 'false', onclick: () => {
    test = !test; shown.clear();
    tb.textContent = test ? tr('Show the explanations') : tr('Hide the explanations');
    tb.setAttribute('aria-pressed', test);
    pick(test ? cur : 0);
  } }, tr('Hide the explanations'));
  const w = el('section', { class: 'walk', 'aria-label': title },
    el('header', {}, el('div', { class: 'grow' }, el('h3', { html: md(title) }), intro ? el('p', { html: md(intro) }) : null), tb),
    el('div', { class: 'cols' }, list, pre));
  pick(0);
  return w;
}

/* ---------- tabs ---------- */
function tabsEl(tabs) {
  const id = newId('tab'), panel = el('div', { class: 'panel', role: 'tabpanel', id: id + '-p', tabindex: 0 });
  const btns = tabs.map((t, i) => el('button', { type: 'button', role: 'tab', id: id + '-' + i, 'aria-controls': id + '-p', onclick: () => show(i) }, t.name));
  const keys = e => {                                       // arrows move between tabs, Tab goes on to the content
    const at = btns.indexOf(document.activeElement), to = { ArrowRight: at + 1, ArrowLeft: at - 1, Home: 0, End: btns.length - 1 }[e.key];
    if (to == null) return; e.preventDefault(); const k = (to + btns.length) % btns.length; show(k); btns[k].focus();
  };
  function show(i) {
    btns.forEach((b, k) => { b.setAttribute('aria-selected', k === i); b.tabIndex = k === i ? 0 : -1; });
    panel.setAttribute('aria-labelledby', btns[i].id);
    const t = tabs[i];
    panel.replaceChildren(t.code
      ? el('div', { class: 'two' }, el('div', { html: '<p>' + md(t.s) + '</p>' }), codeEl(t.code, t.name))
      : el('div', { html: '<p>' + md(t.s) + '</p>' }));
  }
  show(0);
  const all = el('div', { class: 'tabs' }, el('div', { class: 'seg', role: 'tablist', onkeydown: keys }, btns), panel);
  all.onPaper = () => tabs.map(t => el('div', { class: 'paper' }, el('h4', {}, t.name), el('p', { html: md(t.s) }), t.code ? codeEl(t.code, t.name) : null)); return all;
}

/* ---------- worked example ----------
   The labels of the steps are the plan, so they are visible from the start. A step opens
   when you ask for it: that leaves a moment to try it before you read it. */
const inside = d => [].concat(d).map(x => typeof x === 'string' ? el('p', { html: md(x) }) : renderBlock(x));
function exEl({ title, given, steps, end }) {
  let k = 1;
  const items = steps.map(([h, d]) => el('li', { tabindex: -1 }, el('h4', { html: md(h) }), el('div', { class: 'd' }, inside(d))));
  const tail = end ? el('p', { class: 'end', html: md(end) }) : null;
  const next = el('button', { class: 'btn sm', type: 'button', onclick: () => open(k + 1) }, tr('Next step'));
  const bar = el('div', { class: 'row' }, next, el('button', { class: 'link-btn', type: 'button', onclick: () => open(steps.length) }, tr('Show all')));
  /* a step that the learner solves: the next one opens after the answer */
  const waits = () => { next.disabled = !!$('.qz:not(.done)', items[k - 1]); }; items.forEach(li => li.addEventListener('answered', waits));
  function open(n) {
    const from = k; k = n;
    items.forEach((li, i) => li.classList.toggle('shut', i >= k));
    if (tail) tail.hidden = k < steps.length;
    if (k >= steps.length) { bar.remove(); if (n > from) items[from].focus({ preventScroll: true }); }
    else { next.textContent = tr('Next step ({0} of {1})', k + 1, steps.length); waits(); if (next.disabled) items[from].focus({ preventScroll: true }); }
  }
  open(1);
  return el('section', { class: 'ex', 'aria-label': tr('Worked example: {0}', plain(title)) },
    el('header', { class: 'ex-head' }, el('div', { class: 'tag' }, tr('Worked example')), el('h3', { html: md(title) })),
    given ? el('div', { class: 'given' }, inside(given)) : null,
    el('ol', { 'aria-live': 'polite' }, items), tail, bar);
}

/* ---------- explain it to yourself ---------- */
/* What was begun survives a reload of the page: a quiz, a case. Until the tab is closed, or the day is over */
const begun = id => { const k = KEY + ':begun:' + id; return { get: () => { try { const v = JSON.parse(sessionStorage.getItem(k)); return v && v.d === today() ? v : null; } catch (e) { return null; } }, set: v => { try { v ? sessionStorage.setItem(k, JSON.stringify({ d: today(), ...v })) : sessionStorage.removeItem(k); } catch (e) {} } }; };
/* What the learner writes in a free field stays for this visit, also when they look something up in between */
const draftOf = (id, t) => { const k = KEY + ':draft:' + id; try { t.value = sessionStorage.getItem(k) || t.value; } catch (e) {} t.addEventListener('input', () => { try { t.value ? sessionStorage.setItem(k, t.value) : sessionStorage.removeItem(k); } catch (e) {} }); t.used = () => { try { sessionStorage.removeItem(k); } catch (e) {} }; return t; };
function sayEl({ q, a }) {
  const out = el('div', { class: 'why', hidden: true, role: 'status' });
  const b = el('button', { class: 'btn sm', type: 'button', onclick: () => { b.remove(); out.hidden = false; out.tabIndex = -1; out.innerHTML = `<b class="h">${esc(tr('One way to say it'))}</b>` + md(a); out.focus({ preventScroll: true }); } }, tr('Compare'));
  return el('div', { class: 'ask say' }, el('div', { class: 'tag' }, tr('Say it in your own words')), el('div', { class: 'qz' }, el('div', { class: 'q', html: md(q) }), el('p', { class: 'small muted' }, tr('Aloud or on paper, before you compare.')), el('div', { class: 'row' }, b, aiTools('say', q, a)), out));
}

/* ---------- something to do outside the site: a program to run, an experiment, a page to fill in ---------- */
function tryEl({ title, cmd: line, files = [], intro, steps }) {
  const cmd = line ? codeEl(line, tr('Command to run')) : null;
  const copy = line && el('button', { class: 'btn sm quiet', type: 'button', onclick: async () => {
    try { await navigator.clipboard.writeText(line); copy.textContent = tr('Copied'); setTimeout(() => { copy.textContent = tr('Copy'); }, 1600); }
    catch (e) { getSelection().selectAllChildren($('.in', cmd)); copy.textContent = tr('Selected'); }
  } }, tr('Copy'));
  return el('section', { class: 'walk try', 'aria-label': title },
    el('header', {}, el('div', { class: 'grow' }, el('h3', { html: md(title) }), el('p', {}, el('span', { html: md(intro) + ' ' }), files.map(f => el('a', { href: f, class: 'file' }, f)))), copy || null),
    cmd || '',
    el('ol', { class: 'do' }, steps.map(([w, t, see]) => el('li', {}, el('p', { html: `<b>${w}.</b> ` + md(t) }), see ? el('details', {}, el('summary', {}, w === 'Make' ? tr('How to check your version') : w === 'Predict' ? tr('What happens') : tr('What you should see')), el('div', {}, inside(see))) : null))));
}

/* ---------- lab housing ---------- */
function labEl(id, opts, h = 'h3') {
  const L = LABS[id];
  if (!L) return el('p', {}, 'Missing lab: ' + id);
  if (L.bare) { const d = el('div', { id: 'lab-' + id }); L.mount(d, opts || {}); return d; }
  const body = el('div', { class: 'body' });
  const w = el('section', { class: 'lab', id: 'lab-' + id, 'aria-label': L.title },
    el('header', {}, el('div', { class: 'tag' }, tr('Simulation')), el(h, {}, L.title), el('p', { html: md(L.blurb) }), opts && opts.task ? el('p', { class: 'lab-task', html: `<b>${esc(tr('Your task.'))}</b> ` + md(opts.task) }) : null), body, L.model && !(opts && opts.hero) ? el('p', { class: 'lab-model', html: `<b>${esc(tr('The model.'))}</b> ` + md(L.model) }) : null);
  const fit = () => $$('.canvas > svg[viewBox]', body).forEach(s => { const n = s.viewBox.baseVal.width; if (n && !s.style.maxWidth) s.style.maxWidth = n + 'px'; });      // the same for drawings of a simulation, each time it draws
  if (window.MutationObserver) new MutationObserver(fit).observe(body, { childList: true, subtree: true });
  L.mount(body, opts || {}); fit(); w.again = () => labEl(id, opts, h);
  return w;
}

/* ---------- the preview on the home page ----------
   SITE.preview = { caption, alt, ms, still, mount(host) }, in js/labs.js: a short film of what the course is about, not a simulation of a lesson.
   mount draws the scene once and returns t => { draw the moment t, from 0 to 1 }. It plays by itself, rests at the end and starts again.
   Whoever asked the system for less motion sees the moment “still” (1, the end, if nothing is said) and can press Play. */
function previewEl({ caption, alt, ms = 7000, still = 1, mount }) {
  const scene = el('div', { class: 'scene', role: 'img', 'aria-label': alt }), at = mount(scene), REST = 2500;
  let id = 0, from = 0, now = 0;                       // now: milliseconds since the beginning
  const show = t => { now = t * ms; at(t); };
  const tick = time => { now = Math.max(0, time - from); if (now > ms + REST) { from = time; now = 0; } at(Math.min(1, now / ms)); id = requestAnimationFrame(tick); };
  const stop = () => { cancelAnimationFrame(id); id = 0; b.textContent = tr('Play'); };
  const play = () => { from = performance.now() - (now >= ms ? 0 : now); b.textContent = tr('Pause'); id = requestAnimationFrame(tick); };
  const b = el('button', { class: 'btn quiet sm', type: 'button', onclick: () => id ? stop() : play() }, tr('Play'));
  const w = el('figure', { class: 'preview' }, scene, el('figcaption', {}, el('p', { html: md(caption) }), b));
  onLeave(() => cancelAnimationFrame(id)); w.show = t => { stop(); show(t ?? still); };       // for the checks: one moment, standing still
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) show(still); else { show(0); play(); }
  return w;
}

/* ---------- questions ----------
   { q, opts: [...], a: index, why }                   multiple choice
   { q, num: value, tol, unit, why }                   type a number
   { q, text: 'word', also: ['same thing'], why }      type a word, a name, a symbol (exact: true: capitals count)
   { q, code, lines: [n, ...], why }                   click the right line
   { q, order: [...], extra: [...], why }              put the lines of a program in order (extra: lines that do not belong; prose: true for sentences)
   { q, code, fill: [[right, wrong, ...]], why }       choose what goes in the gaps ① ② ③ of the code
   { q, sort: [groups], items: [[text, group, why]] }  put each case in its group
   { q, fig: {...}, spots: [[x, y, name]], a, why }    point at the right place of a figure (x and y in percent)
   { q, make: 'code to start from', tests: [['call(2)', 4]], solution, why }   write JavaScript that passes the tests
   { q, write: 'text to start from, or empty', solution: 'one good version', points: ['what it has', ...], why }   write something the page cannot judge
   Optional: sound: 'audio/x.mp3' or (ctx, t) => { … }  something to listen to, from a file or made with Web Audio from the time t on
   Optional: hint, and no = what to say about one particular wrong answer:
     opts, spots  ['', 'about answer 1', ...]     lines  { 3: 'about line 3' }     num, text  [[value, 'how people get it']]
     order, fill  { 'the wrong piece': 'why it does not go there' }
   vary: r => ({ q, num, ... })  makes the question again each time it is asked, with r.int(a, b), r.pick([...]), r.shuffle([...]) */
let ids = 0;
const newId = p => p + '-' + ++ids;
let sounding = null;
const quiet = () => { if (sounding) { sounding(); sounding = null; } };
/* Notes for a sound: tones(ctx, t, ['A2', 'E3', 'C#4'], { gap: .03, length: 2 }) plucks them from the time t on, gap seconds apart, 0 for all at once. Numbers are frequencies in Hz */
const pitch = n => { if (typeof n === 'number') return n; const m = /^([A-G])([#b]?)(-?\d)$/.exec(n); if (!m) throw new Error(`“${n}” is not a note: A4, C#3, Bb2`); return 440 * 2 ** ((({ C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 })[m[1]] + (m[2] === '#' ? 1 : m[2] ? -1 : 0) + 12 * (+m[3] + 1) - 69) / 12); };
function tones(ctx, t, notes, { gap = .03, length = 2, type = 'triangle', loud = .5 } = {}) {
  notes.forEach((n, i) => { const o = ctx.createOscillator(), g = ctx.createGain(), at = t + i * gap; o.type = type; o.frequency.value = pitch(n); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(loud / Math.sqrt(notes.length), at + .012); g.gain.exponentialRampToValueAtTime(.001, at + length); o.connect(g); g.connect(ctx.destination); o.start(at); o.stop(at + length + .05); });
}
/* A plucked string: pluck(ctx, t, ['E2', 'B2'], { gap: .03, length: 2, bright: .6 }). Each note is a stack of harmonics that fade, the high ones first.
   bright from 0 (soft, a thumb) to 1 (hard, a pick): changing it, or tones, varies the timbre while the notes stay the same */
function pluck(ctx, t, notes, { gap = .03, length = 2, bright = .6, loud = .5 } = {}) {
  notes.forEach((n, i) => { const f = pitch(n), at = t + i * gap, out = ctx.createGain(); out.gain.value = loud / Math.sqrt(notes.length) / (1 + bright); out.connect(ctx.destination);
    for (let k = 1; k <= 8 && f * k < 10000 && (k === 1 || bright ** (k - 1) / k > .002); k++) { const o = ctx.createOscillator(), g = ctx.createGain(), end = at + length / k ** .6; o.frequency.value = f * k * (1 + .0003 * k * k); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(bright ** (k - 1) / k, at + .003); g.gain.exponentialRampToValueAtTime(.0005, end); o.connect(g); g.connect(out); o.start(at); o.stop(end + .02); } });
}
/* How long a sound made by a function lasts: the latest time that it gives to the audio, read from a context that only listens */
const lasts = f => { let end = 0; const rec = new Proxy(function () {}, { get: (_, k) => k === 'currentTime' ? 0 : k === Symbol.toPrimitive ? () => 0 : rec, set: () => true, apply: (_, __, a) => { a.forEach(x => { if (typeof x === 'number' && x > end && x < 60) end = x; }); return rec; } }); try { f(rec, 0); } catch (e) {} return end || 2; };
/* s: a file, a function (ctx, t) => …, or a list of them, played one after the other */
function soundEl(s, name = tr('Listen')) {
  return el('button', { class: 'btn sm listen', type: 'button', onclick: () => {
    quiet(); onLeave(quiet);
    const list = [].concat(s); let ctx = null, a = null, wait = 0;
    sounding = () => { clearTimeout(wait); if (a) a.pause(); if (ctx) ctx.close().catch(() => {}); };
    const next = () => { const x = list.shift(); if (x == null) return; if (typeof x === 'string') { a = new Audio(x); a.onended = next; return a.play().catch(() => {}); } ctx ||= new AudioContext(); x(ctx, ctx.currentTime + .05); if (list.length) wait = setTimeout(next, (lasts(x) + .4) * 1000); };
    next();
  } }, '▶ ' + name);
}
/* What appears after an answer must be on the screen: the page moves just as far as it takes, and never past the question */
/* the height that the bars at the top of a small screen take away */
const covered = () => Math.max(0, ...$$('.topbar,.secnav').map(x => { const r = x.getBoundingClientRect(); return r.height && r.width > innerWidth / 2 && r.top < 80 ? r.bottom : 0; }));
function reveal(box) {
  requestAnimationFrame(() => {
    const card = box.closest('.quiz,.fc,.ask,.toast,.warm') || box; if (!box.isConnected || card.matches('.toast')) return;
    const bar = covered();
    const by = Math.min(card.getBoundingClientRect().bottom + 16 - innerHeight, box.getBoundingClientRect().top - bar - 16);
    if (by > 4) scrollBy({ top: by, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
  });
}
/* A mistake of the site that nobody reports is learned by heart. A note stays in S.notes until it is taken away on the progress page, where all of them make one report.
   about(): { id, q, a, l, s } what it is about, asked for when it is saved. secs: the sections to choose from, for a note on a whole lesson */
const NOTE_KINDS = [tr('The answer looks wrong'), tr('More than one answer is right'), tr('The lesson does not explain it'), tr('I do not understand the question'), tr('Something else')], NOTE_TEXT = [tr('A fact looks wrong'), tr('I do not understand it'), tr('An explanation is missing'), tr('Something does not work'), tr('Something else')];
function noteEl(about, text = tr('Something wrong with this question?'), secs) {
  const box = el('div', { class: 'note' }), shut = focus => { box.replaceChildren(ask); if (focus) ask.focus({ preventScroll: true }); };
  const ask = el('button', { class: 'link-btn small', type: 'button', onclick: () => {
    const kinds = secs ? NOTE_TEXT : NOTE_KINDS, kind = selectEl(tr('What is wrong?'), kinds.map(k => [k, k]), kinds[0], () => {}), where = secs && selectEl(tr('Where?'), secs, secs[0][0], () => {}), t = el('textarea', { class: 'inp', rows: 2, maxlength: 1000, 'aria-label': tr('In your words'), placeholder: tr('In your words, if you like.') });
    box.replaceChildren(where || '', kind, t, el('div', { class: 'row' }, el('button', { class: 'btn sm', type: 'button', onclick: () => {
      const o = about(where && $('select', where).value), f = fixedDay(ITEM.get(o.id)); let id = o.id; if (/^[nt]:/.test(id)) for (let k = 2; S.notes[id]; k++) id = `${o.id}:${k}`;      // a section, or two questions that begin alike, can have several
      S.notes[id] = { q: plain(o.q).slice(0, 600), k: $('select', kind).value, t: t.value.trim(), a: plain(o.a || '').slice(0, 400), l: o.l || '', s: o.s || '', d: today(), at: Date.now(), ...(f ? { f } : {}) }; delete S.notesDel[id]; save();
      box.replaceChildren(el('p', { class: 'small', role: 'status', tabindex: -1 }, tr('Noted. '), el('a', { href: '#progress/notes' }, tr('Your notes')), tr(' become one report for whoever makes this site.'))); $('p', box).focus({ preventScroll: true });
    } }, tr('Save the note')), el('button', { class: 'btn sm quiet', type: 'button', onclick: () => shut(true) }, tr('Cancel')))); $('select', box).focus({ preventScroll: true });
  } }, text);
  shut(); return box;
}
/* What somebody answered, read from the page: it often shows what the question did to them */
const answerIn = box => { const c = $('.opt.no,.spot.no', box) || $('.opt.ok,.spot.ok', box); return c ? [...c.childNodes].filter(x => x.nodeType !== 1 || !x.matches('.m,.sr')).map(x => x.textContent).join('').trim() : $$('.nline input,textarea', box).filter(x => !x.closest('.note')).map(x => x.value).join(' '); };
/* Lesson and section around a question that stands in the text */
const placeOf = box => { let x = box.closest('.lesson > *'); while (x && x.tagName !== 'H2') x = x.previousElementSibling; return { l: hashParts()[0], s: x ? x.id.slice(2) : '' }; };
/* The buttons that commit to an answer get the focus, and move onto the screen if they lie below it */
const toCommit = row => { $('button', row).focus({ preventScroll: true }); row.scrollIntoView({ block: 'nearest' }); };                 // at once: an animated scroll would still run when the answer moves the page
function questionEl(q0, done, { sure = false } = {}) {
  const q = q0.vary ? { ...q0, ...q0.vary(RANDOM) } : q0, id = newId('q');
  const box = el('div', { class: 'qz', role: 'group', 'data-rid': q0.rid || null, 'aria-labelledby': id }, el('div', { class: 'q', id, tabindex: -1, html: md(q.q) }), q.sound ? soundEl(q.sound) : '', q.fig && !q.spots ? figEl(q.fig) : '');
  const why = el('div', { class: 'why', id: id + '-w', hidden: true, role: 'status', tabindex: -1 });
  const hint = q.hint ? el('div', { class: 'hint' }, el('button', { class: 'link-btn', type: 'button', onclick: () => hint.replaceChildren(el('p', { role: 'status', html: `<b>${esc(tr('Hint.'))}</b> ` + md(q.hint) })) }, tr('Give me a hint'))) : null;
  let answered = false;
  /* said: what is wrong with this particular answer. conf: true or false if the learner said how sure they were.
     helped: right, but not alone or not all of it: true for a second try, or the words that say so. It returns tomorrow */
  const finish = (ok, said, conf, helped) => {
    if (ok && !helped && hint && !$('button', hint)) helped = tr('Correct, with the hint');
    const at = document.activeElement, mine = at === document.body || box.contains(at);   // the button may be gone already
    answered = true; box.classList.add('done'); if (hint) hint.remove();
    why.hidden = false;
    why.className = 'why ' + (ok ? 'ok' : 'no');
    const head = ok ? helped ? helped === true ? tr('Correct, on the second try') : helped : conf === false ? tr('Correct, though you were not sure') : tr('Correct') : conf ? tr('Not quite, and you were sure') : tr('Not quite');
    why.innerHTML = `<b class="h">${head}</b>` + (said && (!ok || helped) ? `<p>${md(said)}</p>` : '') + md(q.why); const more = ok ? null : aiTools('wrong', box); if (more) why.append(more);
    if (done) done(ok, conf, helped); box.dispatchEvent(new Event('answered', { bubbles: true })); reveal(box); const now = document.activeElement; if (mine && (now === document.body || box.contains(now))) why.focus({ preventScroll: true }); else if (now.tagName === 'BUTTON') now.setAttribute('aria-describedby', why.id);      // “Next” is read together with the explanation
    why.after(noteEl(() => { const it = q0.rid && ITEM.get(q0.rid); return { id: q0.rid || 't:' + plain(q.q).slice(0, 80), q: q.q, a: answerIn(box), ...(it ? { l: it.lesson.id, s: it.sec.slice(2) } : placeOf(box)) }; }));
  };
  /* The button that commits to an answer. In a quiz there are two: they also say how sure you are */
  const commit = (go, ready = true) => {
    const b = (text, conf, cls) => el('button', { class: 'btn ' + cls, type: 'button', disabled: !ready, onclick: () => go(conf) }, text);
    const row = sure ? el('div', { class: 'row commit', role: 'group', 'aria-label': tr('How sure are you?') }, el('span', { class: 'small muted', 'aria-hidden': 'true' }, tr('How sure are you?')), b(tr('I’m sure'), true, ''), b(tr('Not sure'), false, ''))
      : el('div', { class: 'row commit' }, b(tr('Check'), undefined, 'primary'));
    row.ready = (on = true) => $$('button', row).forEach(x => { x.disabled = !on; });
    return row;
  };
  /* A miss plays or shows what they chose beside what was there: heard and shown give one sound or one picture for each option */
  const beside = at => {
    const name = plain(q.opts ? q.opts[at] : q.spots[at][2]), h = (q.heard || [])[at], f = (q.shown || [])[at];
    if (h != null && q.sound != null) why.append(el('div', { class: 'row compare' }, soundEl(q.sound, tr('What played')), soundEl(h, tr('Your answer: {0}', name)), soundEl([q.sound, h], tr('Both, one after the other'))));
    if (f && q.fig) why.append(el('div', { class: 'compare' }, figEl({ ...q.fig, cap: tr('What was shown'), credit: null }), figEl({ ...f, cap: tr('Your answer: {0}', name), credit: null })));
  };
  /* A choice between buttons, which are given in the order of the answers. shown: the order on the page, for the keys 1 to 9 */
  const choose = (btns, shown, mark) => {
    let at = -1; const row = sure ? commit(c => settle(c), false) : null; if (row) row.classList.add('wait');
    const settle = conf => {
      btns.forEach((b, i) => { b.disabled = true; if (i === q.a) mark(b, 'ok', '✓'); else if (i === at) mark(b, 'no', '×'); });
      if (row) row.remove(); finish(at === q.a, (q.no || [])[at], conf); if (at !== q.a) beside(at);
    };
    btns.forEach((b, i) => b.addEventListener('click', () => {
      if (answered) return; at = i; if (!sure) return settle();
      btns.forEach((x, j) => x.setAttribute('aria-pressed', String(j === i))); row.ready(); if (row.classList.contains('wait')) row.classList.replace('wait', 'asks'); toCommit(row);
    }));
    box.addEventListener('keydown', e => { const b = !e.metaKey && !e.ctrlKey && !e.altKey && /^[1-9]$/.test(e.key) && btns[shown[+e.key - 1]]; if (b && !b.disabled) { e.preventDefault(); b.click(); } });
    return row;
  };
  if (q.lines) {
    /* one line, or with all: true every line that the question asks for */
    const pre = codeEl(q.code, q.all ? tr('Mark every line that the question asks for') : tr('Click the line that answers the question'), q.prose), ls = $$('.ln', pre), on = new Set(); pre.classList.add('pick');
    const row = sure || q.all ? commit(c => settle(c), false) : null;
    const settle = conf => {
      if (answered) return; if (row) row.remove();
      const right = i => q.lines.includes(i + 1), wrong = [...on].filter(i => !right(i)).sort((a, b) => a - b), left = q.all ? q.lines.filter(n => !on.has(n - 1)) : [], ok = !wrong.length && !left.length;
      const tell = (l, cls, t) => { l.classList.add(cls); l.append(el('span', { class: 'mk' }, t)); };       // never the colour alone
      wrong.forEach(i => tell(ls[i], 'no', '× ' + tr('your choice'))); q.lines.forEach(n => tell(ls[n - 1], 'ok', on.has(n - 1) ? '✓ ' + tr('right') : '✓ ' + (q.all ? tr('this one too') : tr('this one'))));
      pre.classList.remove('pick');
      ls.forEach(l => { l.removeAttribute('tabindex'); l.removeAttribute('role'); l.removeAttribute('aria-label'); l.removeAttribute('aria-pressed'); l.classList.remove('sel'); });
      finish(ok, [...(q.all ? [wrong.length ? tr('You found {0} of {1} and marked {2} too many.', q.lines.length - left.length, q.lines.length, wrong.length) : tr('You found {0} of {1}.', q.lines.length - left.length, q.lines.length)] : []), ...wrong.map(i => (q.no || {})[i + 1]), ...left.map(n => (q.missed || {})[n])].filter(Boolean).join(' '), conf);
    };
    const choose = i => {
      if (answered) return; if (q.all) on.has(i) ? on.delete(i) : on.add(i); else { on.clear(); on.add(i); } if (!row) return settle();
      ls.forEach((l, j) => { l.classList.toggle('sel', on.has(j)); l.setAttribute('aria-pressed', String(on.has(j))); }); row.ready(on.size > 0); if (!q.all) toCommit(row);
    };
    ls.forEach((l, i) => {
      l.tabIndex = i ? -1 : 0; l.setAttribute('role', 'button'); l.setAttribute('aria-label', tr('Line {0}: {1}', i + 1, l.textContent)); if (q.all) l.setAttribute('aria-pressed', 'false');
      l.addEventListener('click', () => choose(i));
      l.addEventListener('keydown', e => {                  // one stop for Tab, arrows between the lines
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(i); }
        const to = ls[i + ({ ArrowDown: 1, ArrowUp: -1 }[e.key] || 0)]; if (to && to !== l) { e.preventDefault(); l.tabIndex = -1; to.tabIndex = 0; to.focus(); }
      });
    });
    box.append(pre); if (row) box.append(row);
  } else if (q.order) { if (q.code) box.append(codeEl(q.code, '', q.prose)); orderEl(q, box, finish, commit); }
  else if (q.fill) fillEl(q, box, finish, commit);
  else if (q.sort) { if (q.code) box.append(codeEl(q.code, '', q.prose)); sortEl(q, box, finish, commit); }
  else if (q.make != null) makeEl(q, box, finish);
  else if (q.write != null) { if (q.code) box.append(codeEl(q.code, '', q.prose)); writeEl(q, box, finish); }
  else if (q.text != null) {
    const same = s => { const t = String(s).normalize('NFC').trim().replace(/[’‘]/g, "'").replace(/\s+/g, ' ').replace(/[.!]$/, ''); return q.exact ? t : t.toLowerCase(); };
    const inp = el('input', { class: 'inp', type: 'text', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', 'aria-labelledby': id, placeholder: tr('Your answer…') });
    const words = s => same(s).split(' ').length, longest = Math.max(...[q.text, ...(q.also || [])].map(words)), msg = el('p', { class: 'small msg', role: 'status' }); let told = q.exact;
    /* “neap tides” for “neap”: whoever writes more than was asked for hears it once, before it counts */
    const near = (a, b) => { if (a === b || Math.min(a.length, b.length) < 4 || Math.abs(a.length - b.length) > 1) return false; let i = 0, j = 0; while (a[i] && a[i] === b[i]) i++; while (j < Math.min(a.length, b.length) - i && a.at(-1 - j) === b.at(-1 - j)) j++; return Math.max(a.length, b.length) - i - j === 1; };      // one letter apart
    const settle = conf => { if (answered) return; const v = same(inp.value); if (!v) return inp.focus(); if (!told && [q.text, ...(q.also || [])].some(x => near(same(x), v)) && ![q.text, ...(q.also || []), ...(q.no || []).map(x => x[0])].some(x => same(x) === v)) { told = true; msg.textContent = tr('Check the spelling once more.'); return inp.focus(); } if (!told && words(v) > longest && !(q.no || []).some(([x]) => same(x) === v)) { told = true; msg.textContent = longest === 1 ? tr('One word is enough. Shorten it, or send it as it is.') : tr('{0} words are enough. Shorten it, or send it as it is.', longest); return inp.focus(); } msg.remove(); inp.disabled = true; row.remove(); const ok = [q.text, ...(q.also || [])].some(x => same(x) === v); finish(ok, ok ? '' : [(q.no || []).find(([x]) => same(x) === v)?.[1], tr('The answer is **{0}**.', esc(q.text))].filter(Boolean).join(' '), conf); };
    const row = commit(settle); if (q.code) box.append(codeEl(q.code, '', q.prose));
    box.append(el('form', { class: 'nline', onsubmit: e => { e.preventDefault(); if (sure && inp.value.trim()) $('button', row)?.focus(); else settle(); } }, inp, row), msg);
  } else if (q.num != null) {
    if (q.code) box.append(codeEl(q.code, '', q.prose));
    const msg = el('p', { class: 'small msg', id: id + '-m', role: 'status' });
    const inp = el('input', { class: 'inp', type: 'text', inputmode: 'text', autocomplete: 'off', spellcheck: 'false', 'aria-labelledby': id, 'aria-describedby': id + '-m', placeholder: tr('Your answer…'), oninput: () => { msg.textContent = ''; inp.removeAttribute('aria-invalid'); } });
    const settle = conf => {
      const vs = readNumber(inp.value);
      if (answered) return;
      if (!vs.length) { inp.setAttribute('aria-invalid', 'true'); msg.textContent = tr('Type one number, such as 0.5, 1/2 or 30,000.'); return inp.focus(); }
      const near = (a, tol) => vs.some(v => Math.abs(v - a) <= tol), exact = q.tol == null ? Number.isInteger(q.num) && !q.unit && !q.calc && !q.vary : !q.tol, ok = near(q.num, exact ? 0 : q.tol ?? slack(q.num));      // a whole number without a unit or a computation is a year, a count, an article
      inp.disabled = true; row.remove();
      // two known mistakes can lie close together, so the nearest one speaks
      const off = a => Math.min(...vs.map(v => Math.abs(v - a)));
      finish(ok, ((q.no || []).filter(([a]) => near(a, exact ? 0 : slack(a, .01))).sort((x, y) => off(x[0]) - off(y[0]))[0] || [])[1], conf);
    };
    const row = commit(settle);
    box.append(el('form', { class: 'nline', onsubmit: e => { e.preventDefault(); if (sure && readNumber(inp.value).length) $('button', row)?.focus(); else settle(); } }, el('label', { class: 'unit' }, inp, q.unit ? el('span', {}, q.unit) : null), row, msg));
  } else {
    const mark = (b, cls, sign) => { b.classList.add(cls); $('.m', b).textContent = sign; b.append(el('span', { class: 'sr' }, ' ' + (cls === 'ok' ? tr('(the right answer)') : tr('(your answer, not right)')))); };
    if (q.spots) {
      const names = el('ul', { class: 'spot-key' }), btns = q.spots.map(([x, y, , where], i) => el('button', { type: 'button', class: 'spot', style: `left:${x}%;top:${y}%`, 'aria-label': tr('Place {0}', i + 1) + (where ? ': ' + where : '') }, el('span', { class: 'm' }, String(i + 1))));
      const row = choose(btns, btns.map((_, i) => i), (b, cls, sign) => { const name = q.spots[btns.indexOf(b)][2]; mark(b, cls, sign); b.setAttribute('aria-label', name + (', ' + (cls === 'ok' ? tr('the right place') : tr('your answer, not right')))); names[cls === 'ok' ? 'prepend' : 'append'](el('li', { class: cls }, el('span', { class: 'm', 'aria-hidden': 'true' }, sign), name)); });
      box.append(el('div', { class: 'spots', style: q.fig.svg && natural(q.fig.svg) ? `max-width:${q.fig.w || natural(q.fig.svg)}px` : null }, picture(q.fig), btns), names); if (row) box.append(row);
    } else {
      if (q.code) box.append(codeEl(q.code, '', q.prose));
      const shown = q.keep ? q.opts.map((_, i) => i) : shuffle(q.opts.map((_, i) => i));
      const btns = q.opts.map((o, i) => el('button', { type: 'button', class: 'opt' }, el('span', { class: 'm', 'aria-hidden': 'true' }, String(shown.indexOf(i) + 1)), el('span', { html: md(o) })));
      const row = choose(btns, shown, mark);
      box.append(el('div', { class: 'opts' }, shown.map(i => btns[i]))); if (row) box.append(row);
    }
  }
  box.append(...[hint, why].filter(Boolean));
  return box;
}
/* How far a typed number may be from the right one when the question does not say it: 2%, or the last digit of a usual rounding: two decimals, below 0.1 two digits */
function slack(x, share = .02) { const a = Math.abs(x); return Math.max(a * share, a && a < .1 ? .5 * 10 ** (Math.floor(Math.log10(a)) - 1) : .01); }
/* What a typed number can mean: “0,31” and “0.31”, “30,000” and “30 000”, simple fractions such as “5/16”, “3 × 10^8”.
   “1,500” can be read in two ways, so both are returned and the right one counts. A unit behind it is fine.
   “15 + 3”, “3 or 9” and “1 2” are no number yet: nothing comes back, and the learner is asked again. */
function readNumber(text) {
  const one = t => {
    const m = t.match(/^[$€£≈~]?([-+]?)(\d[\d.,]*|[.,]\d+)(e[-+]?\d+)?(.*)$/i); if (!m || !/^([\p{L}%‰°µ][\p{L}%°²³^\/.()-]*\d?)?$/u.test(m[4]) || /^[x]\d/i.test(m[4])) return [];
    const b = m[2].replace(/[.,]$/, ''), g = b.match(/^([1-9]\d{0,2}(?:([.,])\d{3})(?:\2\d{3})*)((?!\2)[.,]\d+)?$/), out = /^\d*([.,]\d+)?$/.test(b) ? [b.replace(',', '.')] : []; if (g) out.push(g[1].split(g[2]).join('') + (g[3] || '').replace(',', '.'));
    return out.map(x => Number(m[1] + x + (m[3] || ''))).filter(Number.isFinite);
  };
  if (/\d[\s\u00a0]+(?!\d{3}(?!\d))\d|\d\s*(or|to|and|[-–—?])\s*\d/i.test(text.replace(/e[-−]\d/gi, ''))) return [];
  const t = text.replace(/[\s\u00a0'’]/g, '').replace(/[−⁻]/g, '-').replace(/[⁰¹²³⁴-⁹]+/g, (s, at, all) => /10-?$/.test(all.slice(0, at)) ? [...s].map(c => '⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c)).join('') : s).replace(/(\d)[x×·*]10\^?(-?\d+)/i, '$1e$2').replace(/^([-+]?)10\^(-?\d+)/, '$11e$2'), f = t.match(/^([^/]+)\/([-+]?[\d.,][^/]*)$/);
  return f ? one(f[1]).flatMap(a => one(f[2]).filter(b => b).map(b => a / b)) : one(t);
}
/* Put the lines in order: a tap adds a piece at the end, a tap on a placed line takes it back.
   Two attempts: the first wrong one tells you how far you were right. */
/* Focus, and scroll only if it lies outside the window */
const see = x => { x.focus({ preventScroll: true }); x.scrollIntoView({ block: 'nearest' }); };
/* Decide whether text is source code when q.prose is omitted.
   Prose markup (formulas, inline code, bold) never belongs in raw code blocks, so treat it as prose. */
function looksLikeCode(s) {
  const t = String(s ?? '');
  if (t.search(INERT) >= 0 || /\*\*[^*\n]+\*\*/.test(t)) return false;
  if (/[a-z)][.!?]\s*$/.test(t) && /(?:\b[a-z]{2,}\b[ ,:;]+){5}/i.test(t.replace(/\([^)]*\)/g, ' '))) return false;      // five words in a row and a full stop: a sentence, even if it speaks of {A, B}
  return /[{}]\s*$|[\])'"\d];\s*$|^\s*\}|=>|::|!=|==|<=|>=|\+=|-=|^\s*[A-Za-z_][\w.\[\]]*\s*=(?!=)|(?:^|[\s=:(.])(?!(?:log|ln|exp|sin|cos|tan|max|min|lim)\()[a-z_]\w{2,}\((?!s\))[^)]*\)|^\s{2,}\S/m.test(t)
    || /^\s*(?:(?:for|while|if|elif)\b.*(?:[<>\[\]()]| in | True| False).*|(?:if|while)\s+(?:not\s+)?[\w.]+|else|try|finally|except\b[^:]*)\s*:\s*$|^\s*(?:return|import)\s+[\w.]+\s*$|^\s*(?:const|let|var)\s+[\w\[{].*=|^\s*(?:def|class)\s+\w+.*[:({]|^\s*#\s*(?:include|pragma)|\b(?:SELECT|INSERT INTO|DELETE FROM|UPDATE \w+ SET|CREATE TABLE|WHERE|GROUP BY|ORDER BY)\b/m.test(t);
}
function orderEl(q, box, finish, commit) {
  const all0 = [...q.order, ...(q.extra || [])].map(s => ({ s })); let pieces, built = [], tries = 0, bad = -1;
  do pieces = shuffle(all0); while (q.order.length > 1 && pieces.filter(p => q.order.includes(p.s)).every((p, k) => p.s === q.order[k]));   // never the answer itself
  if (q.prose == null) q = { ...q, prose: !all0.some(p => looksLikeCode(p.s)) };                       // notes, dates and steps are no program
  const src = s => q.prose ? md(s) : s.split('\n').map(l => `<span class="pl">${hlLine(l) || ' '}</span>`).join('');
  const bank = el('div', { class: 'bank' }), prog = el('ol', { class: 'built', 'aria-label': q.prose ? tr('Your order') : tr('Your program') }), msg = el('p', { class: 'small', role: 'status' });
  const row = commit(conf => {
    bad = built.findIndex((p, k) => p.s !== q.order[k]); const right = bad < 0 ? built.length : bad;
    if (bad < 0 && built.length === q.order.length) return end(true, '', conf);
    const said = bad < 0 ? '' : (q.no || {})[built[bad].s] || '';
    if (++tries > 1) return end(false, said, conf);
    msg.innerHTML = said ? md(said) + ' ' + tr('You have one more attempt.') : bad < 0 ? tr('Right so far, but something is still missing.') : right ? (right === 1 ? tr('The first piece is right. Look again at the next one. You have one more attempt.') : tr('The first {0} pieces are right. Look again at the next one. You have one more attempt.', right)) : tr('The first piece is not right yet. You have one more attempt.');
    draw(); row.ready(false); see($$('li>.piece', prog)[bad] || $('.piece', bank) || $('.piece', prog));      // the same order once more would only use up the attempt
  }, false);
  const end = (ok, said, conf) => {
    if (!ok) all.before(el('p', { class: 'small muted' }, tr('Your order')), el('ol', { class: 'mine' }, built.map((p, k) => el('li', { class: p.s === q.order[k] ? 'ok' : 'no' }, el('b', {}, p.s === q.order[k] ? '✓' : '×', el('span', { class: 'sr' }, p.s === q.order[k] ? tr('right') : tr('not here'))), el('span', { html: q.prose ? md(p.s) : src(p.s) })))), el('p', { class: 'small muted' }, tr('The right order')));
    all.replaceWith(q.prose ? el('ol', { 'aria-label': tr('The right order') }, q.order.map(s => el('li', { html: md(s) }))) : codeEl(q.order.join('\n'), tr('The right order'))); finish(ok, said, conf, ok && tries > 0); };
  const move = f => { f(); bad = -1; msg.textContent = built.length ? tr('{0} placed.', built.length) : ''; draw(); const b = $('.piece', bank) || $('button', row); see(b); };
  function draw() {
    bank.replaceChildren(...pieces.filter(p => !built.includes(p)).map(p => el('button', { type: 'button', class: 'piece', html: src(p.s), onclick: () => move(() => built.push(p)) })));
    prog.replaceChildren(...built.map((p, k) => el('li', { class: k === bad ? 'no' : '' }, el('button', { type: 'button', class: 'piece', title: tr('Take it back'), html: src(p.s), onclick: () => move(() => built.splice(k, 1)) }),
      k ? el('button', { type: 'button', class: 'up', 'aria-label': tr('Move it up'), title: tr('Move it up'), onclick: () => move(() => built.splice(k - 1, 0, built.splice(k, 1)[0])) }, '↑') : null)));
    row.ready(q.extra ? built.length > 0 : built.length === q.order.length);
  }
  const all = el('div', { class: 'parsons' + (q.prose ? ' prose' : '') }, el('p', { class: 'small muted' }, tr('Tap the pieces in the right order.') + (q.extra ? ' ' + (q.extra.length === 1 ? tr('One of them does not belong.') : tr('Some of them do not belong.')) : '')), bank, el('p', { class: 'small muted' }, (q.prose ? tr('Your order') : tr('Your program')) + ' ' + tr('(tap a piece to take it back)')), prog, msg, row);
  draw(); box.append(all);
}
/* Choose what goes in the gaps of the code */
function fillEl(q, box, finish, commit) {
  const MARKS = '①②③④⑤⑥', pre = codeEl(q.code, q.prose ? tr('Text with gaps') : tr('Code with gaps'), q.prose);
  const sel = q.fill.map((o, k) => el('select', { class: 'gap', 'aria-label': tr('Gap {0}', k + 1) }, el('option', { value: '' }, '?'), shuffle(o).map(t => el('option', { value: t }, t))));
  pre.innerHTML = pre.innerHTML.replace(/[①-⑥]/g, c => `<span class="slot" data-k="${MARKS.indexOf(c)}"></span>`);
  const again = sel.map(() => []);                        // the same gap in a second place repeats the choice
  $$('.slot', pre).forEach(s => { const k = +s.dataset.k; if (!pre.contains(sel[k])) return s.replaceWith(sel[k]); const b = el('b', { class: 'gap same' }, '?'); again[k].push(b); s.replaceWith(b); });
  const row = commit(conf => {
    let ok = true; row.remove();
    sel.forEach((s, k) => { const good = s.value === q.fill[k][0]; ok = ok && good; s.disabled = true; s.classList.add(good ? 'ok' : 'no'); if (!good) s.after(el('b', { class: 'gap ok' }, '✓ ' + q.fill[k][0])); again[k].forEach(b => { b.textContent = q.fill[k][0]; }); });
    finish(ok, sel.map(s => (q.no || {})[s.value]).filter(Boolean).join(' '), conf);
  }, false);
  sel.forEach((s, k) => s.addEventListener('change', () => { again[k].forEach(b => { b.textContent = s.value || '?'; }); row.ready(sel.every(x => x.value)); }));
  box.append(pre, row);
}
/* Put each case in its group: the way to learn a distinction that people confuse */
function sortEl(q, box, finish, commit) {
  const msg = el('p', { class: 'small msg', role: 'status' });
  const rows = shuffle(q.items).map(([text, group, why]) => {
    let at = -1; const id = newId('case');
    const btns = q.sort.map((g, k) => el('button', { type: 'button', 'aria-pressed': 'false', onclick: () => { at = k; msg.textContent = ''; btns.forEach((b, j) => b.setAttribute('aria-pressed', String(j === k))); } }, g));
    const li = el('li', {}, el('div', { class: 'tx', id, html: md(text) }), el('div', { class: 'seg', role: 'group', 'aria-labelledby': id }, btns));
    return { li, open: () => at < 0, settle() { const ok = at === group; li.className = ok ? 'ok' : 'no'; btns.forEach((b, k) => { b.disabled = true; if (k === group) b.classList.add('right'); }); li.append(el('p', { class: 'small', html: `<b>${ok ? esc(tr('Right.')) : esc(tr('Answer: {0}.', q.sort[group]))}</b> ${md(why)}` })); return ok; } };
  });
  const row = commit(conf => {
    const left = rows.filter(r => r.open());
    if (left.length) { msg.textContent = left.length === 1 ? tr('One case still has no group.') : tr('{0} cases still have no group.', left.length); return $('button', left[0].li).focus(); }
    const ok = rows.map(r => r.settle()).every(Boolean); row.remove(); finish(ok, '', conf);
  });
  box.append(el('ul', { class: 'sort' }, rows.map(r => r.li)), msg, row);
}

/* Write a piece of JavaScript that passes the tests. It runs in a worker, so a loop that never ends can be stopped.
   The checker runs the same RUNNER: the tests must fail with the starting code and pass with the solution. */
/* Writing something that the page cannot run or judge: a query, a clause, a formula, a paragraph.
   The learner writes, compares with one good version, and ticks what theirs has. A connected AI can check it too.
   What was written stays in S.own, on the progress page. In the text it comes back into its field, in a quiz it does not */
function writeEl(q, box, finish) {
  const prose = q.prose ?? !looksLikeCode(q.solution), t = el('textarea', { class: 'inp' + (prose ? '' : ' src'), maxlength: 4000, rows: Math.max(4, q.solution.split('\n').length + 1), spellcheck: String(prose), 'aria-label': tr('Your version'), placeholder: tr('Write it here…') }), msg = el('p', { class: 'small msg', role: 'status' }); const key = q.rid || 'w:' + plain(q.q).slice(0, 80); t.value = !q.rid && S.own[key]?.t || q.write || ''; draftOf(key, t);
  const compare = el('button', { class: 'btn primary', type: 'button', onclick: () => {
    if (!t.value.trim() || t.value.trim() === q.write.trim()) { msg.textContent = tr('Write your version first, even if you are not sure of it.'); return t.focus(); }
    msg.remove(); row.remove(); t.used(); t.readOnly = true; S.own[key] = { q: q.q, t: t.value.trim().slice(0, 4000), d: today() }; save();
    const h = el('b', { class: 'h', tabindex: -1 }, tr('One good version')), ticks = el('ul', { class: 'rubric' }, q.points.map(p => el('li', {}, el('label', {}, el('input', { type: 'checkbox' }), el('span', { html: md(p) })))));
    const end = el('button', { class: 'btn primary', type: 'button', onclick: () => { const all = $$('input', ticks), left = q.points.filter((_, i) => !all[i].checked), n = all.length - left.length, most = left.length > 0 && n / all.length >= .6; all.forEach(x => { x.disabled = true; }); end.remove(); finish(!left.length || most, most ? tr('Still missing: {0}', left.join('; ')) : n ? tr('Yours has {0} of {1} points.', n, all.length) : '', undefined, most ? tr('Mostly right: {0} of {1} points', n, all.length) : undefined); } }, tr('Done'));
    box.insertBefore(el('div', { class: 'written' }, h, prose ? el('p', { html: mdLines(q.solution) }) : codeEl(q.solution, tr('One good version')), el('p', { class: 'small muted' }, tr('Another way can be right too. Tick what yours really has.')), ticks, el('div', { class: 'row' }, end)), $('.why', box)); h.focus({ preventScroll: true });
  } }, tr('Compare')), row = el('div', { class: 'row commit' }, compare, aiTools('write', box, q, t));
  box.append(t, msg, row);
}
const RUNNER = `function run({ code, tests, setup }) {
  const log = [], show = v => { if (typeof v === 'function') return 'a function'; if (typeof v === 'number' || v === undefined) return String(v); try { return JSON.stringify(v); } catch (e) { return String(v); } };
  const same = (a, b) => typeof a === 'number' && typeof b === 'number' ? a === b || (a !== a && b !== b) || Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b))
    : a && b && typeof a === 'object' && typeof b === 'object' ? Array.isArray(a) === Array.isArray(b) && Object.keys(a).length === Object.keys(b).length && Object.keys(a).every(k => same(a[k], b[k])) : a === b;
  const console = { log: (...a) => { if (log.length < 50) log.push(a.map(x => typeof x === 'string' ? x : show(x)).join(' ')); } };
  let f; try { f = new Function('console', '$call', '"use strict";' + (setup || '') + '\\n' + code + '\\n;return eval($call)'); } catch (e) { return { error: String(e) }; }
  return { log, out: tests.map(([call, want]) => { try { const got = f(console, call); return { ok: same(got, want), got: show(got) }; } catch (e) { return { ok: false, got: String(e) }; } }) };
}`;
function runTests(code, tests, setup, then) {
  let w, url, t; const end = r => { clearTimeout(t); if (w) w.terminate(); URL.revokeObjectURL(url); then(r); };
  try {
    url = URL.createObjectURL(new Blob([RUNNER + ';onmessage = e => postMessage(run(e.data))'], { type: 'text/javascript' })); w = new Worker(url);
    w.onmessage = e => end(e.data); w.onerror = e => end({ error: e.message || tr('This browser does not run the tests here.') });
    t = setTimeout(() => end({ error: tr('It ran for 3 seconds without an end. Look for a loop that never stops.') }), 3000); w.postMessage({ code, tests, setup });
  } catch (e) { end({ error: String(e) }); }
}
const LANG_NAME = { js: 'JavaScript', javascript: 'JavaScript', ts: 'TypeScript', typescript: 'TypeScript', py: 'Python', python: 'Python', python3: 'Python', sql: 'SQL', sqlite: 'SQL', sqlite3: 'SQL', cpp: 'C++', 'c++': 'C++', cc: 'C++', c: 'C', java: 'Java', go: 'Go', rust: 'Rust', rs: 'Rust', bash: 'Bash', sh: 'Shell', ruby: 'Ruby', rb: 'Ruby' };
const hasLocalRunner = () => !!$('meta[name=ai-local]');
const isPhoneCode = () => matchMedia('(max-width:640px),(pointer:coarse)').matches;
/* An exercise in code cannot be done on a phone: there the quiz and the review leave it out, so that a skip never counts as knowing */
const cantDo = q => !!q && q.make != null && isPhoneCode();
function makeEl(q, box, finish) {
  const value = v => typeof v === 'number' || v === undefined ? String(v) : JSON.stringify(v), start = q.make.replace(/^\n+|\s+$/g, '');
  const lang = String(q.lang || 'js').toLowerCase(), langLabel = LANG_NAME[lang] || lang.toUpperCase();
  const tab = langLabel === 'Python' && !/^ {2}\S/m.test(start) ? '    ' : '  ';      // as in the starting code, otherwise as people write the language
  const isJS = lang === 'js' || lang === 'javascript', exId = q.rid || q.mid || '';
  const canRun = isJS || (hasLocalRunner() && !!exId);
  const rows = q.tests.map(([call, want, say]) => el('li', {}, el('span', { class: 'm', 'aria-hidden': 'true' }), say ? el('span', { html: md(say) }) : el('span', {}, el('code', {}, call), ' → ', el('code', {}, value(want))), el('span', { class: 'got small' })));

  /* Desktop web only: keep phone/touch learners unblocked without showing a cramped code editor */
  if (isPhoneCode()) {
    const sol = el('details', {}, el('summary', {}, tr('Show a solution')), codeEl(q.solution, tr('One solution')));
    const skip = el('button', { class: 'btn', type: 'button', onclick: () => { skip.remove(); finish(true, tr('Skipped on phone — try this {0} snippet on a computer.', langLabel), undefined, tr('Skipped on phone')); } }, tr('Skip on phone'));
    box.append(el('div', { class: 'code-phone' },
      el('p', {}, el('b', {}, tr('Coding exercise ({0}).', langLabel)), ' ', tr('Best done on a computer with a keyboard.')),
      el('ul', { class: 'tests' }, rows),
      el('div', { class: 'row' }, skip),
      sol));
    return;
  }

  const mac = /Mac/.test(navigator.platform || '');
  const head = el('div', { class: 'code-head' }, el('span', { class: 'lang' }, langLabel), el('span', { class: 'small muted' }, canRun ? tr('Tab indents · Esc leaves · {0}+Enter runs', mac ? '⌘' : 'Ctrl') : tr('Tab indents · Esc leaves')));
  const ed = el('textarea', { class: 'code editor', 'aria-label': tr('Your {0} code', langLabel), spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', wrap: 'off', rows: Math.max(6, start.split('\n').length + 2) }); ed.value = start;
  const msg = el('p', { class: 'small msg', role: 'status' }), log = el('pre', { class: 'out', hidden: true, 'aria-label': tr('What your code printed') });
  const stop = (ok, helped) => { ed.used(); ed.disabled = true; bar.remove(); finish(ok, '', undefined, helped); box.append(el('details', { open: !ok }, el('summary', {}, tr('One solution')), codeEl(q.solution, tr('One solution')))); };
  const handleResult = r => {
    run.disabled = false; if (document.activeElement === document.body) run.focus({ preventScroll: true }); give.hidden = false; log.hidden = !(r.log || []).length; log.textContent = (r.log || []).join('\n');
    if (r.error) { msg.textContent = r.error; rows.forEach(li => { li.className = ''; $('.m', li).textContent = ''; $('.got', li).textContent = ''; }); return; }
    r.out.forEach((o, k) => { rows[k].className = o.ok ? 'ok' : 'no'; $('.m', rows[k]).textContent = o.ok ? '✓' : '×'; $('.got', rows[k]).textContent = o.ok || q.tests[k][2] ? '' : tr('Got {0}', o.got); });
    const n = r.out.filter(o => o.ok).length; msg.textContent = tr('{0} of {1} tests pass.', n, r.out.length); if (n === r.out.length) stop(true);
  };
  const go = () => {
    if (!canRun) return;
    run.disabled = true; msg.textContent = tr('Running…');
    if (isJS) return runTests(ed.value, q.tests, q.setup, handleResult);
    fetch('/code/run', { method: 'POST', headers: { 'content-type': 'application/json', 'x-ai': '1' }, body: JSON.stringify({ id: exId, code: ed.value }) })
      .then(async res => { const d = await res.json().catch(() => null); if (!res.ok) throw new Error(d?.error || tr('The local runner returned {0}.', res.status)); return d; })
      .then(handleResult)
      .catch(e => handleResult({ error: e.message || tr('Could not reach the local runner.') }));
  };
  const run = el('button', { class: 'btn primary', type: 'button', onclick: go }, tr('Run the tests'));
  const copyBtn = el('button', { class: 'btn quiet', type: 'button', onclick: async () => { try { await navigator.clipboard.writeText(ed.value); copyBtn.textContent = tr('Copied'); setTimeout(() => { copyBtn.textContent = tr('Copy code'); }, 1400); } catch (e) {} } }, tr('Copy code'));
  /* without a runner nobody can test the code: the learner compares, and says how it went */
  const selfCheck = () => {
    give.remove(); const own = el('button', { class: 'btn', type: 'button', onclick: () => judge(true) }, tr('Mine does the same')), not = el('button', { class: 'btn', type: 'button', onclick: () => judge(false) }, tr('Not yet'));
    const sol = codeEl(q.solution, tr('One solution')), ask = el('div', { class: 'row', role: 'group', 'aria-label': tr('Compare yours with this solution') }, own, not);
    const judge = ok => { sol.remove(); ask.remove(); stop(ok, ok ? tr('Checked by yourself') : undefined); };
    bar.after(sol, ask); own.focus({ preventScroll: true });
  };
  const give = el('button', { class: 'link-btn', type: 'button', hidden: canRun, onclick: () => canRun ? stop(false) : selfCheck() }, canRun ? tr('Show a solution') : tr('Compare with a solution'));
  const note = !canRun ? el('p', { class: 'small muted' }, tr('Open this site with Open.command (Mac), Open.bat (Windows) or Open.sh (Linux) to run {0} tests automatically.', langLabel)) : null;
  const bar = el('div', { class: 'row' }, canRun ? run : null, el('button', { class: 'btn quiet', type: 'button', onclick: () => { ed.value = start; ed.used(); ed.focus(); } }, tr('Start again')), copyBtn, give);
  ed.addEventListener('keydown', e => {
    if (e.key === 'Escape') { e.preventDefault(); return (bar.querySelector('button:not([hidden])') || give).focus(); }
    if (e.key === 'Tab') {
      e.preventDefault();
      const s = ed.selectionStart, en = ed.selectionEnd, v = ed.value;
      if (!e.shiftKey && s === en) { ed.setRangeText(tab, s, en, 'end'); }
      else {
        const lineStart = s ? v.lastIndexOf('\n', s - 1) + 1 : 0, lineEnd = s < en ? en : v.indexOf('\n', s) < 0 ? v.length : v.indexOf('\n', s);
        const block = v.slice(lineStart, lineEnd);
        const lines = block.split('\n').map(l => e.shiftKey ? l.replace(new RegExp(`^ {1,${tab.length}}`), '') : tab + l);
        const next = lines.join('\n');
        ed.setRangeText(next, lineStart, lineEnd, 'select'); if (s === en) ed.selectionStart = ed.selectionEnd = Math.max(lineStart, s - block.length + next.length);
      }
      ed.dispatchEvent(new Event('input'));
      return;
    }
    if (e.key !== 'Enter') return;
    if (e.metaKey || e.ctrlKey) { e.preventDefault(); return go(); }
    const line = ed.value.slice(0, ed.selectionStart).split('\n').pop(), pad = line.match(/^\s*/)[0] + (/[{([:]\s*$/.test(line) ? tab : ''); if (pad) { e.preventDefault(); ed.setRangeText('\n' + pad, ed.selectionStart, ed.selectionEnd, 'end'); ed.dispatchEvent(new Event('input')); }
  });
  draftOf('m:' + exId + plain(q.q).slice(0, 80), ed);
  box.append(head, ed, el('ul', { class: 'tests' }, rows), msg, log, note || '', bar);
}
const askEl = (q, tag = q.make != null || q.write != null || q.order || q.fill || q.lines ? tr('Your turn') : tr('Predict before you read on')) => {
  const box = el('div', { class: 'ask' }, el('div', { class: 'tag' }, tr(tag)), questionEl(q)); if (!q.vary || tag !== 'Your turn' && tag !== tr('Your turn')) return box;
  /* a method is practised until it works: the same question with other numbers, as often as somebody likes */
  box.addEventListener('answered', () => { const z = $('.qz', box), ok = $('.why.ok', z); box.append(el('div', { class: 'row again' }, el('button', { class: ok ? 'link-btn small' : 'btn sm', type: 'button', onclick: e => { e.currentTarget.parentNode.remove(); const n = questionEl(q); z.replaceWith(n); $('.q', n).focus({ preventScroll: true }); reveal(n); } }, ok ? tr('One more, with another case') : tr('Try another one')))); });
  return box;
};

/* A run of questions, one at a time, with a second pass on the ones you missed.
   The focus moves to each new question, so that keyboard and screen reader users do not start from the top of the page */
function quizEl(items, { onDone, onCleared, onAnswer, doneLabel, summary, id } = {}) {
  const root = el('section', { class: 'quiz', 'aria-label': tr('Quiz') }); let shown = false;
  items = items.filter(q => !cantDo(q));
  if (!items.length) { root.append(el('p', { class: 'muted' }, tr('These questions ask for code: open the site on a computer.'))); return root; }
  const show = (sel, body) => { root.replaceChildren(...body); if (shown) { scrollTo({ top: scrollY, behavior: 'instant' }); $(sel, root).focus({ preventScroll: true }); const y = root.getBoundingClientRect().top; if (y < covered() || y > innerHeight * .7) root.scrollIntoView(); } shown = true; };   // a long question can end far below its start
  const run = (list, round) => {
    let i = 0, right = 0; const missed = [], log = [], kept = id && list === items ? begun('quiz:' + id) : null;
    ((kept && kept.get() || {}).log || []).slice(0, list.length).forEach(([ok, sure], k) => { log.push({ q: list[k], ok, sure }); if (ok) right++; else missed.push(list[k]); i++; });
    const bar = () => el('div', { class: 'bar-p', role: 'progressbar', 'aria-label': tr('Quiz'), 'aria-valuemin': 0, 'aria-valuemax': list.length, 'aria-valuenow': i }, list.map((_, k) => el('i', { class: k < log.length ? log[k].ok ? 'ok' : 'no' : k === i ? 'now' : '' })));
    const step = () => {
      const foot = el('div', { class: 'foot' });
      const body = el('div', { class: 'in-q' });
      if (i >= list.length) {
        const pct = Math.round(right / list.length * 100);
        if (kept) kept.set(null); if (round === 0 && onDone) onDone(pct, log); if (round && !missed.length && onCleared) onCleared();
        const sc = el('div', { class: 'score' },
          el('div', { class: 'big', tabindex: -1 }, `${right} / ${list.length}`),
          el('p', { style: 'margin:0;max-width:60ch' }, pct === 100 ? tr('Every answer right.') : pct >= 70 ? tr('Solid. Go once more over the ones you missed.') : tr('Worth another look at the lesson, then try the missed ones again.')));
        if (summary) sc.append(summary(log));
        sc.append(el('div', { class: 'row' },
          missed.length ? el('button', { class: 'btn primary', type: 'button', onclick: () => run(missed, round + 1) }, tr('Retry {0} missed', missed.length)) : null,
          el('button', { class: 'btn', type: 'button', onclick: () => run(shuffle(items), 0) }, doneLabel || tr('Start over'))));
        body.append(sc);
        show('.big', [bar(), body]);
        return;
      }
      const q = list[i], tally = el('span', {}, tr('{0} right so far', right));
      body.append(el('div', { class: 'meta' }, el('span', {}, tr('Question {0} of {1}', i + 1, list.length)), tally));                 // not where it comes from: recognising that is part of the exercise
      body.append(questionEl(q, (ok, sure, helped) => {
        if (q.from) $('.meta', body).append(el('span', {}, tr('From {0}', q.from)));
        log.push({ q, ok, sure }); if (kept) kept.set({ log: log.map(x => [x.ok, x.sure]) }); if (ok) right++; else missed.push(q); tally.textContent = tr('{0} right so far', right); root.firstChild.replaceWith(bar());
        const note = onAnswer && onAnswer(q, ok, sure, helped); if (note) foot.append(el('span', { class: 'small muted', style: 'order:2' }, note));
        const nx = el('button', { class: 'btn primary', type: 'button', onclick: () => { i++; step(); } }, i + 1 < list.length ? tr('Next question') : tr('See result'));
        foot.append(nx); nx.focus({ preventScroll: true });
      }, { sure: S.set.sure }), foot);
      show('.q', [bar(), body]);
    };
    step();
  };
  run(items, 0);
  return root;
}

/* ---------- scripted trace of a program, or of two actors side by side (leave out b for one) ----------
   a, b: {name, code}; frames: [{a:line, b:line, state:{k:v}, s:'caption', bad, good}] */
function traceEl({ a, b = null, frames }) {
  let i = 0;
  const mk = (x, c) => {
    const pre = codeEl(x.code, x.name); pre.classList.add('dim');
    return { root: el('div', {}, el('div', { class: 'actor', style: `--c:${TC(c)}` }, el('i'), x.name), pre), lines: $$('.ln', pre) };
  };
  const A = mk(a, 0), B = b && mk(b, 1);
  const cap = el('p', { class: 'caption', role: 'status' });
  const st = el('div', { class: 'state' });
  const dots = el('div', { class: 'dots', 'aria-hidden': 'true' });
  const prev = el('button', { class: 'btn quiet', type: 'button', onclick: () => { i--; draw(); } }, tr('Back'));
  const next = el('button', { class: 'btn primary', type: 'button', onclick: () => { i = i + 1 >= frames.length ? 0 : i + 1; draw(); } }, tr('Next step'));
  function draw() {
    const f = frames[i], p = i ? frames[i - 1] : f;
    const mark = (L, v) => L.lines.forEach((l, k) => l.classList.toggle('hl', [].concat(v || []).includes(k + 1)));
    mark(A, f.a); if (B) mark(B, f.b);
    st.replaceChildren(...Object.entries(f.state || {}).map(([k, v]) => el('div', { class: (p.state || {})[k] !== v ? 'ch' : '' }, k, el('b', {}, String(v)))));
    cap.innerHTML = md(f.s);
    cap.className = 'caption' + (f.bad ? ' verdict bad' : f.good ? ' verdict good' : '');
    dots.replaceChildren(...frames.map((_, k) => el('i', { class: k <= i ? 'on' : '' })));
    prev.disabled = i === 0;
    next.textContent = i + 1 >= frames.length ? tr('Replay') : tr('Next step');
  }
  draw();
  return el('div', {}, el('div', { class: 'trace-code', style: `--w:${Math.max(...[a, b].filter(Boolean).flatMap(x => x.code.split('\n').map(l => l.length)))}` }, A.root, B && B.root), st, cap, el('div', { class: 'row' }, prev, next, dots));
}

/* ---------- animation, step by step ----------
   playEl(n, i => { draw step i, from 0 to n - 1; return 'what is happening now'; }, { label: 'Year', show: i => 1789 + i, ms: 900 })
   Play, pause, back, forward and a slider. Many small steps only where each is a unit of time; movement between two steps: references/starter.md of the skill, section 6.
   It never starts by itself. Whoever asked the system for less motion gets the steps without “Play”. */
function playEl(n, draw, { label = tr('Step'), show = i => tr('{0} of {1}', i + 1, n), ms = 900, start = 0 } = {}) {
  let i = start, timer = 0; const says = el('p', { class: 'caption', role: 'status' }), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const stop = () => { clearInterval(timer); timer = 0; play.textContent = i >= n - 1 ? tr('Play again') : tr('Play'); says.setAttribute('aria-live', 'polite'); };
  const go = to => { i = clamp(to, 0, n - 1); const [t, more = ''] = [draw(i)].flat(), had = document.activeElement; if (typeof t === 'string') says.innerHTML = `<span class="sr">${esc(label)} ${esc(String(show(i)))}${more ? ', ' + esc(more) : ''}. </span>` + md(t); bar.setValue(i); back.disabled = i === 0; next.disabled = i === n - 1; if (!timer) play.textContent = i >= n - 1 ? tr('Play again') : tr('Play'); if (had && had.disabled && (had === next || had === back)) (had === next ? back : next).focus(); };
  const hand = to => { if (timer) stop(); go(to); };
  const bar = sliderEl(label, { min: 0, max: n - 1, value: i, show, set: hand });
  const back = el('button', { class: 'btn quiet', type: 'button', onclick: () => hand(i - 1) }, tr('Back')), next = el('button', { class: 'btn quiet', type: 'button', onclick: () => hand(i + 1) }, tr('Next step'));
  const play = el('button', { class: 'btn primary', type: 'button', onclick: () => {
    if (timer) return stop();
    if (i >= n - 1) go(0);
    says.setAttribute('aria-live', 'off'); play.textContent = tr('Pause'); timer = setInterval(() => { go(i + 1); if (i >= n - 1) stop(); }, ms);      // a screen reader is not read every step
  } }, tr('Play'));
  onLeave(() => clearInterval(timer)); go(i);
  return el('div', { class: 'play' }, says, el('div', { class: 'ctl' }, bar), el('div', { class: 'row' }, back, calm ? null : play, next));
}

/* ---------- simulations that only need to be filled in, in js/labs.js ----------
   LABS.predators = STEPS({ title, lesson, blurb, label: 'Year', unit, bars: ['Hares', 'Foxes'], frames: [['1900', [30, 4], 'what happens now'], …] })       values that change
   LABS.water = STEPS({ title, lesson, blurb, flow: ['Sea', 'Cloud', 'Rain'], loop: true, frames: [['1', 0, 'what happens here'], …] })                     a place that moves on: the number of the step, or several */
const STEPS = ({ title, lesson, blurb, model, label = tr('Step'), unit, bars, flow, loop, frames, ms = 1600 }) => ({ title, lesson, blurb, model, mount(host) {
  const top = bars && Math.max(...frames.flatMap(f => f[1])), made = bars ? barsEl({ rows: bars.map((n, i) => [n, frames[0][1][i]]), unit, colors: bars.length > 1, top }) : flowEl({ steps: flow, loop }), li = $$(':scope > li, :scope > ol > li', made);
  host.append(made, playEl(frames.length, i => {
    const [, now, say] = frames[i];
    if (bars) li.forEach((x, k) => { $('i i', x).style.width = now[k] / (top || 1) * 100 + '%'; $('b', x).textContent = amount(now[k], unit); }); else li.forEach((x, k) => { const on = [now].flat().includes(k); x.classList.toggle('on', on); on ? x.setAttribute('aria-current', 'step') : x.removeAttribute('aria-current'); });
    return [say, bars ? bars.map((n, k) => plain(n) + ' ' + amount(now[k], unit)).join(', ') : [now].flat().map(k => plain([flow[k]].flat()[0])).join(', ')];
  }, { label, show: i => frames[i][0], ms }));
} });
/* LABS.loan = SLIDERS({ title, lesson, blurb, inputs: { rate: ['Interest rate', 0, 10, 3, .1, '%'], years: ['Term', 5, 40, 20, 1, 'years'] },      name, least, most, at the start, step, unit
     results: [['Monthly payment', v => pay(v.rate, v.years), '€', 0]], plot: 'years', say: v => 'what this state means' })                          plot: the input along which the first result is drawn. limit: [2.6, 'needed'] draws a line that must be reached or not passed */
const SLIDERS = ({ title, lesson, blurb, model, inputs, results, plot, limit, say }) => ({ title, lesson, blurb, model, mount(host) {
  /* a slider shows as many decimals as its step and its least value are written with: 3 for 0.005 */
  const places = x => { const [m, e = 0] = String(x).split('e'); return Math.max(0, (m.split('.')[1] || '').length - e); };
  const v = Object.fromEntries(Object.entries(inputs).map(([k, x]) => [k, x[3]])), first = { ...v }, out = el('div', { role: 'status' }), pic = el('div', { style: 'margin-bottom:.9rem' }), [name, f, unit] = results[0], P = plot && inputs[plot];
  const curve = w => Array.from({ length: 101 }, (_, i) => P[1] + (P[2] - P[1]) * i / 100).map(x => [x, f({ ...w, [plot]: x })]), moved = () => Object.keys(v).some(k => k !== plot && v[k] !== first[k]), of = (n, u) => n + (u ? ', ' + u : '');
  const paint = plot && lineChart(pic, () => {
    const now = curve(v), base = moved() ? curve(first) : null, old = base && now.some((p, i) => Math.abs(p[1] - base[i][1]) > 1e-9 * Math.max(Math.abs(p[1]), Math.abs(base[i][1]))) ? base : null;
    const lim = limit ? (typeof limit[0] === 'function' ? limit[0](v) : limit[0]) : null;
    return { xl: of(P[0], P[5]), yl: of(name, unit), ymax: Math.max(0, ...now.concat(old || []).map(p => p[1]), lim ?? 0) * 1.1, series: [{ name: old ? tr('now') : limit ? name : '', color: TC(0), pts: now }, ...(old ? [{ name: tr('at the start'), color: 'var(--ink3)', pts: old, ref: true }] : []), ...(limit ? [{ name: limit[1], color: 'var(--t1)', pts: [[P[1], lim], [P[2], lim]], ref: true }] : [])], mark: [v[plot], f(v), TC(0)] };
  });
  const draw = () => { if (paint) paint(); out.replaceChildren(kpis(results.map(([n, g, u, d]) => { const x = g(v); return [d == null ? amount(Math.abs(x) < 1e-12 ? 0 : x, u) : amount(+x.toFixed(d), u, d), n]; })), say ? el('div', { class: 'verdict', html: md(say(v)) }) : ''); };
  host.append(el('div', { class: 'ctl' }, Object.entries(inputs).map(([k, [n, min, max, value, step = 1, u]]) => sliderEl(n, { min, max, step, value, show: x => amount(x, u, Math.max(2, places(step), places(min))), set: x => { v[k] = x; draw(); } }))), pic, out); draw();
} });

/* segmented control: returns the element; calls set(value) on change */
function segEl(options, value, set, label) {
  const btns = options.map(([v, t]) => el('button', { type: 'button', 'aria-pressed': String(v === value), onclick: () => { btns.forEach(b => b.setAttribute('aria-pressed', b.dataset.v === String(v))); set(v); }, 'data-v': v }, t));
  return el('div', { class: 'seg', role: 'group', 'aria-label': label || '' }, btns);
}
/* labelled slider */
function sliderEl(label, { min, max, step = 1, value, show = x => x, set }) {
  const out = el('output', { 'aria-live': 'off' }, String(show(value)));             // the slider itself says its value
  const inp = el('input', { type: 'range', min, max, step, value, 'aria-label': label });
  const draw = () => { const t = String(show(+inp.value)); out.textContent = t; inp.setAttribute('aria-valuetext', t); inp.style.setProperty('--p', (inp.value - min) / (max - min || 1)); };
  inp.addEventListener('input', () => { draw(); set(+inp.value); });
  const f = el('label', { class: 'fld grow' }, el('span', { class: 'lb' }, label, out), inp);
  f.setValue = v => { inp.value = v; draw(); }; draw();
  return f;
}
function selectEl(label, options, value, set) {
  const s = el('select', {}, options.map(([v, t]) => el('option', { value: v, selected: v === value }, t)));
  s.addEventListener('change', () => set(s.value));
  const f = el('label', { class: 'fld' }, label, s);
  f.setValue = v => { s.value = v; };
  return f;
}
const kpis = pairs => el('div', { class: 'kpis' }, pairs.map(([v, l]) => el('div', {}, el('b', {}, v), l)));

/* ---------- line chart with crosshair ----------
   series: [{name, color, pts:[[x,y]...], ref}]  */
const line = c => `color-mix(in oklab,${c} 76%,var(--ink))`;          // thin lines need more contrast than areas
/* a line in words: where it begins, turns and ends. Without a turn, a few points on the way */
const turns = p => { const t = p.filter((x, i) => !i || i === p.length - 1 || (x[1] - p[i - 1][1]) * (p[i + 1][1] - x[1]) < 0); return t.length > 2 && t.length < 14 ? t : p.length < 9 ? p : [0, .25, .5, .75, 1].map(f => p[Math.round(f * (p.length - 1))]); };
function lineChart(host, get) {
  const wrap = el('div', { class: 'rel', tabindex: 0, role: 'group', 'aria-label': tr('Chart: the arrow keys read its values') }), leg = el('div', { class: 'legend' }), tip = el('div', { class: 'tip', role: 'status', hidden: true });
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'chart'); svg.setAttribute('role', 'img');
  wrap.append(svg, tip); host.append(leg, wrap);
  let G = null;
  const nice = m => { const p = 10 ** Math.floor(Math.log10(m || 1)); const r = m / p; return (r <= 1 ? 1 : r <= 2 ? 2 : r <= 5 ? 5 : 10) * p; };
  function draw() {
    const { series, xl, yl, ymax, label, mark } = get();
    const W = Math.max(280, wrap.clientWidth), Hh = Math.min(340, Math.max(230, W * .46));
    const xs = series.flatMap(s => s.pts.map(p => p[0])), x0 = Math.min(...xs), x1 = Math.max(...xs);
    const own = Math.max(0, ...series.filter(s => !s.ref).flatMap(s => s.pts.map(p => p[1]))), refs = series.filter(s => s.ref).flatMap(s => s.pts.map(p => p[1])).filter(v => v <= own * 3), top = ymax || Math.max(own, ...refs) * 1.1;      // a limit above the curve is seen, unless it lies so high that the curve would vanish      // when everything lies below zero, the zero line is the top
    const low = Math.min(0, ...series.flatMap(s => s.pts.map(p => p[1]))) * 1.1, fx = (/\b(year|date|decade|century|time)s?\b/i.test(xl) || x0 >= 1000 && x1 <= 2100 && x1 - x0 >= 5 && !/[,(]/.test(xl)) && !/\b(after|since|from|of)\b/i.test(xl) ? v => String(+v.toFixed(2)) : fmt; const st = nice((top - low) / 4), X = v => m.l + (v - x0) / (x1 - x0 || 1) * (W - m.l - m.r), Y = v => Hh - m.b - (v - low) / (top - low || 1) * (Hh - m.t - m.b);
    /* the numbers beside the axes: as many decimals as their distance needs, and room for the longest. What is nothing beside the largest value is 0 */
    const tick = (s, most) => { const d = Math.max(2, -Math.floor(Math.log10(s) + 1e-9)), big = most >= 1e9 || s < 1e-6; return v => { if (Math.abs(v) < s * 1e-6) return fmt(0); return big ? fmt.power(v) : fmt(v, d); }; };
    const ty = tick(st, Math.max(top, -low)), rows = []; for (let k = Math.ceil(low / st), v = k * st || 0; v <= top + st * 1e-6; v = ++k * st) rows.push([v, ty(v)]);
    const m = { l: Math.max(48, Math.ceil(Math.max(0, ...rows.map(r => r[1].length)) * 7.6 + 12)), r: 14, t: 14, b: 42 }, large = Math.max(0, ...series.flatMap(s => s.pts.map(p => Math.abs(p[1])))), fy = v => Math.abs(v) < large * 1e-9 ? fmt(0) : amount(v);
    let h = '';
    for (const [v, text] of rows) h += `<line class="grid" x1="${m.l}" x2="${W - m.r}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${m.l - 8}" y="${Y(v) + 4.5}" text-anchor="end">${text}</text>`;
    const xst = nice((x1 - x0) / (W < 480 ? 5 : 6)), tx = fx === fmt ? tick(xst, Math.max(Math.abs(x0), Math.abs(x1))) : fx;
    for (let k = Math.ceil(x0 / xst - 1e-9), v = k * xst; v <= x1 + xst * 1e-6; v = ++k * xst) h += `<text x="${X(v)}" y="${Hh - m.b + 19}" text-anchor="middle">${tx(v)}</text>`;
    h += `<line class="axis" x1="${m.l}" x2="${W - m.r}" y1="${Y(0)}" y2="${Y(0)}"/><text x="${(m.l + W - m.r) / 2}" y="${Hh - 4}" text-anchor="middle">${esc(xl)}</text>`;
    h += `<defs><clipPath id="cp${draw.id}"><rect x="${m.l}" y="${m.t - 6}" width="${W - m.l - m.r + 6}" height="${Hh - m.t - m.b + 8}"/></clipPath></defs><g clip-path="url(#cp${draw.id})">`;
    for (const s of series) h += `<path d="${s.pts.map((p, i) => (i ? 'L' : 'M') + X(p[0]).toFixed(1) + ' ' + Y(p[1]).toFixed(1)).join('')}" fill="none" stroke="${line(s.color)}" stroke-width="${s.ref ? 1.5 : 2.4}" stroke-linejoin="round" ${s.ref ? 'stroke-dasharray="6 4"' : ''}/>`;
    h += '</g>';
    if (mark && mark[1] <= top) h += `<circle cx="${X(mark[0])}" cy="${Y(mark[1])}" r="6" fill="${mark[2]}" stroke="var(--panel)" stroke-width="2"/>`;
    h += `<line class="axis cross" y1="${m.t}" y2="${Hh - m.b}" visibility="hidden"/>`;
    svg.setAttribute('viewBox', `0 0 ${W} ${Hh}`); svg.setAttribute('aria-label', [label || yl, ...series.map(s => `${s.name || yl}: ${turns(s.pts).map(p => tr('{0} at {1}', fy(p[1]), fx(p[0]))).join(', ')}`)].join('. ')); svg.innerHTML = h;
    leg.innerHTML = `<span style="color:var(--ink);font-weight:600">${esc(yl || label || '')}</span>` + (series.length < 2 ? [] : series).map(s => `<span><i style="background:${line(s.color)}"></i>${esc(s.name)}</span>`).join('');
    G = { series, x0, x1, m, W, X, fx, fy };
  }
  draw.id = Math.random().toString(36).slice(2, 8);
  /* the values under the mouse, under a finger, or with the arrow keys */
  let at = -1; const near = (v, pts = G.series[0].pts) => pts.reduce((a, p, i) => Math.abs(p[0] - v) < Math.abs(pts[a][0] - v) ? i : a, 0);
  const point = e => { const r = svg.getBoundingClientRect(), px = (e.clientX - r.left) * G.W / r.width; read(near(clamp(G.x0 + (px - G.m.l) / (G.W - G.m.l - G.m.r) * (G.x1 - G.x0), G.x0, G.x1))); };
  const read = i => {
    if (!G) return; const pts = G.series[0].pts, r = svg.getBoundingClientRect(); at = clamp(i, 0, pts.length - 1); const base = pts[at][0];
    const c = $('.cross', svg); c.setAttribute('visibility', 'visible'); c.setAttribute('x1', G.X(base)); c.setAttribute('x2', G.X(base));
    tip.hidden = false;
    tip.replaceChildren(el('div', {}, `${get().xl}: ${G.fx(base)}`), ...G.series.map(s => { const p = s.pts.length === 2 && s.ref ? s.pts[0] : s.pts.find(p => p[0] === base); return p ? el('div', {}, el('b', {}, G.fy(p[1])), ' ' + (s.name || '')) : ''; }));
    const left = G.X(base) / G.W * r.width;
    tip.style.top = '8px'; tip.style.left = clamp(left > r.width * .6 ? left - tip.offsetWidth - 12 : left + 12, 0, Math.max(0, r.width - tip.offsetWidth)) + 'px';
  };
  const hide = () => { tip.hidden = true; const c = $('.cross', svg); c && c.setAttribute('visibility', 'hidden'); };
  svg.addEventListener('pointerdown', point); svg.addEventListener('pointermove', point); svg.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') hide(); });
  wrap.addEventListener('blur', hide); wrap.addEventListener('keydown', e => { const n = G ? G.series[0].pts.length : 0, big = e.shiftKey ? Math.max(1, Math.round(n / 12)) : 1, to = { ArrowRight: at + big, ArrowLeft: at < 0 ? 0 : at - big, Home: 0, End: n - 1, Escape: -1 }[e.key]; if (to == null) return; e.preventDefault(); e.stopPropagation(); if (e.key === 'Escape') hide(); else read(to); });
  let seen = 0;
  const ro = new ResizeObserver(() => { if (wrap.clientWidth !== seen) { seen = wrap.clientWidth; requestAnimationFrame(draw); } }); ro.observe(wrap); onLeave(() => ro.disconnect());
  return draw;
}

/* bars: one row per worker, segments in time order. segs: [{s,e,label,color,ov,tip}] */
function ganttEl(rows, T, colorOf = TC, names) {
  const g = el('div', { class: 'gantt' });
  rows.forEach((segs, i) => {
    g.append(el('span', { class: 'chip', style: `--c:${colorOf(i)}` }, names ? names[i] : String(i + 1)));
    const bar = el('div', { class: 'bar' });
    for (const x of segs) {
      const w = (x.e - x.s) / T * 100;
      const n = el('i', { class: x.ov ? 'ov' : '', title: x.tip || '', role: 'img', 'aria-label': [x.label, x.tip || tr('{0} to {1}', fmt(x.s), fmt(x.e))].filter(Boolean).join(', '), style: `left:${x.s / T * 100}%;width:${w}%;background:${x.color || colorOf(i)}` });
      if (x.label && w > 5) n.append(el('span', {}, x.label));
      bar.append(n);
    }
    g.append(bar);
  });
  return g;
}
