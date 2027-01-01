/* Checks every page of a site built on assets/starter in a real browser: width, names, headings, contrast, broken text, simulations.
   It also answers every question of the lessons, except written code. Open the site and run the text of this file in the page (the JavaScript tool of the browser, or its console). It adds the function
   pageCheck(), which goes through all the pages and returns a list of problems. The saved progress stays as it was. Then:
     await pageCheck()      four times: about 1280 and 375 pixels wide, each in the light and the dark theme */
window.pageCheck = async () => {
  const wait = ms => new Promise(r => setTimeout(r, ms)), found = new Map(), saved = localStorage.getItem(SITE.key), kept = JSON.stringify(S);
  const still = document.head.appendChild(document.createElement('style')); still.textContent = '*,*::before,*::after{transition:none!important;animation:none!important}';
  /* the check presses “Next” sooner than a person can: an animated scroll would still be running */
  const scroller = window.scrollBy; window.scrollBy = o => scroller.call(window, { ...o, behavior: 'instant' });
  let page = ''; await wait(400); const add = (kind, what) => { const k = kind + ': ' + what; found.set(k, (found.get(k) || new Set()).add(page)); };
  const name = e => e.tagName.toLowerCase() + (e.id && !/-\d+$/.test(e.id) ? '#' + e.id : '') + (typeof e.className === 'string' && e.className ? '.' + e.className.trim().split(/\s+/).join('.') : '');
  const old = console.error; console.error = (...a) => { add('console', a.map(String).join(' ').slice(0, 160)); old(...a); };
  const onErr = e => add('error', String(e.message || e.reason).slice(0, 160)); addEventListener('error', onErr); addEventListener('unhandledrejection', onErr);
  /* colours as the browser draws them */
  const cv = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true }), memo = new Map();
  const rgba = c => { if (!memo.has(c)) { cv.clearRect(0, 0, 1, 1); cv.fillStyle = c; cv.fillRect(0, 0, 1, 1); const d = cv.getImageData(0, 0, 1, 1).data; memo.set(c, [d[0], d[1], d[2], d[3] / 255]); } return memo.get(c); };
  const over = (a, b) => [0, 1, 2].map(i => a[i] * a[3] + b[i] * (1 - a[3])).concat(1);
  const lum = c => { const [r, g, b] = c.map(v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };
  const ground = e => { const stack = []; for (let x = e; x; x = x.parentElement) { const s = getComputedStyle(x); if (s.backgroundImage !== 'none') return null; const c = rgba(s.backgroundColor); if (c[3]) { stack.push(c); if (c[3] > .99) break; } } return stack.reverse().reduce((b, c) => over(c, b), [255, 255, 255, 1]); };
  const seen = e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 1 && r.height > 1 && s.visibility !== 'hidden' && !e.closest('[inert],.sr'); };
  const written = JSON.stringify([LESSONS, GLOSSARY, EXPLAIN, CASES, ROSETTA]);           // a lesson on JavaScript may speak of NaN
  const look = () => {
    const wide = document.scrollingElement.scrollWidth - innerWidth;
    if (wide > 1) { const e = [...document.querySelectorAll('main *')].filter(x => x.getBoundingClientRect().right > innerWidth + 1 && !x.closest('.tbl,.code,.formula,.secnav,.list')).pop(); add('wider than the screen', e ? name(e) : wide + 'px'); }
    if (innerWidth < 640) document.querySelectorAll('.code').forEach(e => { if (seen(e) && e.scrollWidth > e.clientWidth + 1) add('cut off', name(e)); });
    document.querySelectorAll('.written .code').forEach(e => { if (!seen(e)) return; const t = e.textContent || ''; if (/\$[^\s$][^$]*\$|\\[a-zA-Z]{2,}/.test(t) || e.scrollWidth > e.clientWidth + 1) add('broken text', 'prose rendered as code in ' + name(e)); });
    /* a drawing stretched to the column can be taller than the window: the controls and the result are then out of sight */
    if (innerWidth >= 1000) document.querySelectorAll('main :is(svg,canvas)').forEach(e => { const h = e.getBoundingClientRect().height; if (seen(e) && h > innerHeight * .75) add('too large on a computer', `${name(e)} is ${Math.round(h)} pixels tall in a window of ${innerHeight}: give it a max-width`); });
    document.querySelectorAll('main .seg').forEach(e => { if (seen(e) && e.querySelectorAll('button').length < 2) add('a choice with one option', name(e)); });
    const ids = [...document.querySelectorAll('[id]')].map(e => e.id); ids.filter((x, i) => ids.indexOf(x) !== i).forEach(x => add('id used twice', x));
    for (const a of ['aria-controls', 'aria-labelledby', 'aria-describedby', 'aria-activedescendant']) document.querySelectorAll(`[${a}]`).forEach(e => e.getAttribute(a).split(/\s+/).forEach(i => { if (i && !document.getElementById(i)) add('points at nothing', `${name(e)} ${a}`); }));
    const hs = [...document.querySelectorAll('main :is(h1,h2,h3,h4)')].filter(seen).map(h => +h.tagName[1]);
    if (hs.filter(x => x === 1).length !== 1) add('headings', `${hs.filter(x => x === 1).length} h1 on the page`); hs.forEach((x, i) => { if (i && x > hs[i - 1] + 1) add('headings', `h${hs[i - 1]} is followed by h${x}`); });
    document.querySelectorAll('img:not([alt])').forEach(e => add('picture without alt', e.src.split('/').pop())); document.querySelectorAll('img').forEach(e => { if (e.complete && !e.naturalWidth) add('picture missing', e.src.split('/').pop()); });
    document.querySelectorAll('a[href],button,input,select,textarea,[role=button],summary').forEach(e => {
      if (!seen(e)) return; const r = e.getBoundingClientRect();
      const label = e.getAttribute('aria-label') || (e.getAttribute('aria-labelledby') || '').split(' ').map(i => document.getElementById(i)?.textContent || '').join('') || e.closest('label')?.textContent || [...(e.labels || [])].map(l => l.textContent).join('') || e.textContent;
      if (!label.trim()) add('without a name', name(e));
      const inText = getComputedStyle(e).display === 'inline'; if (!inText && (r.width < 24 || r.height < 24) && !e.closest('label')) add('smaller than 24 pixels', `${name(e)} ${Math.round(r.width)}×${Math.round(r.height)}`);
    });
    const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n;
    while ((n = walk.nextNode())) {
      const e = n.parentElement; if (!n.data.trim() || /^(SCRIPT|STYLE|NOSCRIPT|OPTION|TITLE)$/.test(e.tagName) || !seen(e) || e.closest('dialog:not([open]),:disabled,svg')) continue;
      if (/^(null|undefined|NaN|false|\[object \w+\])$/.test(n.data.trim()) && !e.closest('code,.code,td,button,select') && !written.includes('*' + n.data.trim() + '*')) add('broken text', `${n.data.trim().slice(0, 20)} in ${name(e)}`);
      const s = getComputedStyle(e), bg = ground(e); if (!bg) continue; let op = 1; for (let x = e; x; x = x.parentElement) op *= +getComputedStyle(x).opacity;
      const c = rgba(s.color), f = over([c[0], c[1], c[2], c[3] * op], bg), [a, b] = [lum(f), lum(bg)].sort((x, y) => y - x), ratio = (a + .05) / (b + .05), px = parseFloat(s.fontSize), need = px >= 24 || (px >= 18.66 && +s.fontWeight >= 700) ? 3 : 4.5;
      if (ratio < need - .02) add('contrast', `${ratio.toFixed(2)} in ${name(e)} “${n.data.trim().slice(0, 24)}”`);
      if (px < 12.5 && !e.closest('math')) add('small letters', `${px}px in ${name(e)}`);
    }
    /* a text that touches the line around it looks broken */
    document.querySelectorAll('main :is(p,h2,h3,h4,li,dd,label,figcaption)').forEach(e => { if (!seen(e) || ![...e.childNodes].some(n => n.nodeType === 3 && n.data.trim())) return; const g = document.createRange(); g.selectNodeContents(e); const t = g.getBoundingClientRect(); for (let x = e; x && x.id !== 'main'; x = x.parentElement) { const s = getComputedStyle(x); if (!(parseFloat(s.borderLeftWidth) > 0 && parseFloat(s.borderRightWidth) > 0 && s.borderLeftStyle !== 'none' && rgba(s.borderLeftColor)[3] > .05)) continue; const r = x.getBoundingClientRect(); if (t.left - r.left < 4 && t.width > 20 && r.width > 60) add('touches the border', `${name(e)} in ${name(x)}`); break; } });
    document.querySelectorAll('main svg text').forEach(e => { const r = e.getBoundingClientRect(), m = e.getScreenCTM(); if (!r.width || !e.textContent.trim() || !m) return; const px = parseFloat(getComputedStyle(e).fontSize) * Math.hypot(m.a, m.b); if (px < 10) add('small letters', `${px.toFixed(1)}px in a drawing: “${e.textContent.trim().slice(0, 24)}”`); });
    /* words in a drawing stay clear: of other words, and of the lines, curves and dots of the drawing (thin grid lines aside) */
    document.querySelectorAll('main svg').forEach(svg => {
      if (!seen(svg)) return; const words = [...svg.querySelectorAll('text')].filter(t => t.textContent.trim() && seen(t)).map(t => ({ t, r: t.getBoundingClientRect() })), say = t => `“${t.textContent.trim().slice(0, 24)}”`;
      words.forEach((a, i) => words.slice(i + 1).forEach(b => { if (Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left) > 2 && Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top) > 3) add('words on words', `${say(a.t)} and ${say(b.t)}`); }));
      for (const g of svg.querySelectorAll('path,line,polyline,circle')) {
        const s = getComputedStyle(g), m = g.getScreenCTM(); if (!m || g.closest('defs,marker') || s.stroke === 'none' || parseFloat(s.strokeWidth) < 1.5 || s.visibility === 'hidden' || !+s.opacity) continue;
        const len = g.tagName === 'path' && !g.getAttribute('d')?.trim() ? 0 : g.getTotalLength(), at = []; if (!len) continue; for (let d = 0; d <= len; d += 2) { const p = g.getPointAtLength(d).matrixTransform(m); at.push(p); }
        for (const { t, r } of words) if (at.filter(p => p.x > r.left + 2 && p.x < r.right - 2 && p.y > r.top + r.height * .25 && p.y < r.bottom - r.height * .2).length > 1) add('words on a line', `${say(t)} is crossed by ${name(g)}: move the words`);
      }
    });
    for (const t of document.querySelector('main').innerText.matchAll(/.{0,24}(\bNaN\b|\bundefined\b(?!\s+behaviou?r)|\bInfinity\b|\[object \w+\]).{0,24}/g)) if (!written.includes(t[1])) add('broken text', t[0]);
  };
  /* one cause often gives fifty lines: five of each kind are enough to find it */
  const shorten = list => { const n = {}, kind = x => x.split(':')[0]; list.forEach(x => { n[kind(x)] = (n[kind(x)] || 0) + 1; }); const seen = {}; return list.flatMap(x => { const k = kind(x), i = seen[k] = (seen[k] || 0) + 1; return i < 6 ? [x] : i === 6 ? [`${k}: … and ${n[k] - 5} more`] : []; }); };
  const go = async h => { page = h; location.hash = '#' + h; await wait(320); if (h === 'settings') { document.querySelectorAll('.fold').forEach(d => { d.open = true; }); await wait(60); } look(); if (h === 'home') { path(); await film(); } };
  /* the preview on the home page, at five moments */
  const film = async () => { const f = document.querySelector('.preview'); if (f) for (const t of [0, .25, .5, .75, 1]) { f.show(t); await wait(20); look(); } };
  /* the learning path is the first thing on the home page after the title: every lesson, in order */
  const path = () => { const m = document.querySelector('main .hero + .path .map'), to = m && [...m.querySelectorAll('a.stop')].map(a => a.hash.slice(1).split('/')[0]); if (!m) return add('learning path', 'not at the top of the home page'); const gone = LESSONS.filter(l => !to.includes(l.id)); if (gone.length) add('learning path', 'without ' + gone.map(l => l.id).join(', ')); };
  for (const h of ['home', 'review', ...(ROSETTA.length ? ['forms'] : []), 'test', ...(EXPLAIN.length ? ['test/explain'] : []), ...CASES.map(c => 'test/cases/' + c.id), ...(typeof EXAMS === 'undefined' ? [] : EXAMS.map(x => 'test/exam/' + x.id)), 'progress', 'settings', 'glossary', ...LESSONS.map(l => l.id)]) await go(h);
  /* every question, answered as somebody with a keyboard does: afterwards the focus must be on something, and the next question on the screen */
  const drawn = () => new Promise(r => { const t = setTimeout(r, 400); requestAnimationFrame(() => setTimeout(() => { clearTimeout(t); r(); })); });      // the page moves in the next frame: go on only after it
  const press = async (b, box) => { b.focus({ preventScroll: true }); b.click(); await wait(20); await drawn(); if (box && document.activeElement === document.body) add('focus lost', `after “${b.textContent.trim().slice(0, 24)}”`); };
  const answer = async box => {
    const all = s => [...box.querySelectorAll(s)], num = box.querySelector('.nline input'), check = () => all('.commit button, .row > .btn.primary')[0];
    if (num) { num.value = '1'; num.dispatchEvent(new Event('input', { bubbles: true })); }
    else if (box.querySelector('.editor')) return false;                      // written code: try it by hand
    else if (box.querySelector('.code-phone')) await press(box.querySelector('.code-phone button'), box);      // phone fallback: skip cleanly
    else if (box.querySelector('.bank')) { for (let k = 0; k < 40 && box.querySelector('.bank .piece'); k++) await press(box.querySelector('.bank .piece')); if (check()) await press(check()); const up = box.querySelector('.built .up'); if (up && !box.classList.contains('done')) await press(up); }      // the second attempt needs another order
    else if (box.querySelector('.gap')) all('select.gap').forEach(s => { s.value = s.options[1].value; s.dispatchEvent(new Event('change', { bubbles: true })); });
    else if (box.querySelector('textarea') && !box.querySelector('.ai-form')) { box.querySelector('textarea').value = 'my version, with something in it'; await press(all('.btn')[0], box); all('.rubric input').forEach(x => x.click()); }
    else if (box.querySelector('.sort')) all('.sort .seg').forEach(s => s.querySelector('button').click());
    else await press(all('.opt, .spot, .pick .ln')[0], box);
    if (!box.classList.contains('done') && check()) await press(check(), box);
    if (!box.classList.contains('done')) add('question', `no answer possible: “${box.querySelector('.q').textContent.slice(0, 40)}”`); look(); return true;
  };
  for (const l of LESSONS) {
    await go(l.id); page = l.id + ', answered'; for (const box of document.querySelectorAll('.ask .qz[role=group]')) { const shut = box.closest('.ex li.shut'); if (shut) [...shut.closest('.ex').querySelectorAll('.row > .link-btn')].pop()?.click(); await answer(box); }
    const quiz = document.querySelector('section.quiz'); if (quiz) quiz.scrollIntoView();
    for (let k = 0; quiz && k < l.quiz.length; k++) {
      const box = quiz.querySelector('.qz'); if (!box || !await answer(box)) break; const nx = quiz.querySelector('.foot .btn.primary'); if (!nx) break; nx.scrollIntoView({ block: 'end' }); await press(nx, quiz); await wait(60);
      const y = quiz.getBoundingClientRect().top; if (y < -1 || y > innerHeight) add('off the screen', `what follows question ${k + 1} of the quiz`);
    }
  }
  /* every simulation, with every control at its ends and in the middle */
  for (const id of Object.keys(LABS)) {
    await go('lab/' + id); const lab = document.getElementById('lab-' + id); if (!lab) continue;
    for (const r of lab.querySelectorAll('input[type=range]')) { const was = r.value; for (const v of [r.min, r.max, (+r.min + +r.max) / 2]) { r.value = v; r.dispatchEvent(new Event('input', { bubbles: true })); await wait(20); look(); } r.value = was; r.dispatchEvent(new Event('input', { bubbles: true })); }
    for (const b of lab.querySelectorAll('button')) if (b.isConnected && !b.disabled) { b.click(); await wait(60); look(); }
    for (const s of lab.querySelectorAll('select')) for (const o of s.options) { s.value = o.value; s.dispatchEvent(new Event('change', { bubbles: true })); await wait(20); look(); }
  }
  still.remove(); window.scrollBy = scroller; console.error = old; removeEventListener('error', onErr); removeEventListener('unhandledrejection', onErr);
  const st = JSON.parse(kept); Object.keys(S).forEach(k => { if (!(k in st)) delete S[k]; }); Object.assign(S, st); if (saved == null) localStorage.removeItem(SITE.key); else localStorage.setItem(SITE.key, saved);
  location.hash = '#home'; await wait(300);
  return `${innerWidth} pixels, ${getComputedStyle(document.body).colorScheme} ${matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'}. ` + (found.size ? `${found.size} problems. Repair them and run this again:\n` + shorten([...found].map(([k, p]) => `${k}   (${[...p].slice(0, 3).join(', ')}${p.size > 3 ? ', …' : ''})`)).join('\n') : 'No problems.');
};
'pageCheck is ready'
