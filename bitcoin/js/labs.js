/* Simulations. Each one answers a question that the lesson has just asked, and says in words what the learner is seeing.
   Models live in js/model.js, so that Node can test them. */
'use strict';

/* The home page: one person, one coin, two shops. The coin goes to the first shop; then the same coin goes to the second one too. */
SITE.preview = {
  caption: 'Online money is only data, and data can be copied. What stops someone paying two shops with the same coin?',
  alt: 'A person stands between two shops. A gold coin flies from the person into the left shop. Then an identical coin appears in the person’s hand and flies into the right shop. Both shops now hold the same coin.',
  ms: 7000, still: 1,
  mount(host) {
    const coin = (id) => el('g', { id }, el('circle', { r: 13, fill: '#e3b341', stroke: '#8a6510', 'stroke-width': 2.5 }), el('circle', { r: 7, fill: 'none', stroke: '#8a6510', 'stroke-width': 1.5 }));
    const shop = x => el('g', { transform: `translate(${x} 70)` },
      el('rect', { x: 0, y: 30, width: 92, height: 74, fill: 'var(--bg2)', stroke: 'var(--ink2)', 'stroke-width': 2 }),
      el('path', { d: 'M-8 30L8 4h76l16 26z', fill: 'var(--t0)', stroke: 'var(--ink2)', 'stroke-width': 2 }),
      el('rect', { x: 30, y: 62, width: 32, height: 42, fill: 'var(--bg3)', stroke: 'var(--ink2)', 'stroke-width': 2 }));
    const person = el('g', { transform: 'translate(180 150)' },
      el('circle', { cy: 0, r: 13, fill: 'var(--ink2)' }), el('path', { d: 'M-18 52v-22a18 18 0 0 1 36 0v22z', fill: 'var(--ink2)' }));
    const a = coin('a'), b = coin('b');
    host.append(el('svg', { viewBox: '0 0 360 250' },
      el('path', { d: 'M0 214H360', stroke: 'var(--rule)', 'stroke-width': 2 }), shop(14), shop(254), person, a, b));
    const part = (t, x, y) => clamp((t - x) / (y - x), 0, 1);
    const fly = (g, s, toX) => { const x = 198 + (toX - 198) * s, y = 158 - 70 * Math.sin(Math.PI * s) + (140 - 158) * s; g.setAttribute('transform', `translate(${x} ${y})`); };
    return t => {
      fly(a, part(t, .1, .38), 60);
      const s2 = part(t, .58, .86); fly(b, s2, 300); b.setAttribute('opacity', part(t, .44, .54));
    };
  }
};

/* Lesson 1: two payments of the same coin spread through a network of nodes. */
LABS.gossip = {
  title: 'Which payment came first?', lesson: 'coins',
  blurb: 'Alice signs the same coin over to Bob and to Carol, and sends the two payments into the network from opposite sides. Every node keeps the first payment it hears and passes only that one on.',
  model: 'Each message travels along the links at the same speed: 1 millisecond for each unit of distance in the drawing. The network, its links and all the times are invented to show the effect. A real network has thousands of nodes and uneven delays.',
  mount(host) {
    const N = [[30, 120], [70, 60], [75, 180], [120, 110], [140, 40], [150, 200], [180, 130], [200, 70], [215, 185], [250, 110], [265, 40], [280, 200], [300, 140], [330, 80], [335, 190], [110, 150]];
    const L = [[0, 1], [0, 2], [0, 3], [1, 3], [1, 4], [2, 15], [3, 15], [15, 5], [2, 5], [3, 6], [4, 7], [3, 7], [5, 8], [6, 8], [6, 9], [7, 9], [7, 10], [8, 11], [9, 12], [10, 13], [9, 13], [11, 12], [12, 14], [11, 14], [12, 13], [6, 7], [15, 6]];
    const FROM = [0, 13], v = { gap: 0 }, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const nodes = N.map(([x, y]) => el('circle', { cx: x, cy: y, r: 11, fill: 'var(--bg2)', stroke: 'var(--ink2)', 'stroke-width': 2 }));
    const tags = [['Bob’s payment enters', 0, -18], ['Carol’s payment enters', 13, -18]].map(([s, i, dy]) => el('text', { x: N[i][0], y: N[i][1] + dy, 'text-anchor': i ? 'end' : 'start', 'font-size': 13, fill: 'var(--ink)' }, s));
    const tick = el('path', { stroke: 'var(--t1)', 'stroke-width': 4 }), tickTxt = el('text', { y: 250, 'font-size': 13, fill: 'var(--ink)' });
    const TX = ms => 40 + ms * 0.7;          // the time line under the network: 0 to 400 ms
    const timeline = el('g', {}, el('path', { d: `M${TX(0)} 236H${TX(400)}`, stroke: 'var(--ink3)', 'stroke-width': 1.5 }), el('path', { d: `M${TX(0)} 228v16`, stroke: 'var(--t0)', 'stroke-width': 4 }),
      el('text', { x: TX(0) - 6, y: 240, 'text-anchor': 'end', 'font-size': 13, fill: 'var(--ink)' }, 'sent'), tick, tickTxt);
    const showGap = () => { tick.setAttribute('d', `M${TX(v.gap)} 228v16`); tickTxt.setAttribute('x', TX(v.gap) + 6); tickTxt.textContent = v.gap ? `Carol’s, ${v.gap} ms later` : 'both at once'; };
    const svg = el('svg', { viewBox: '0 0 360 262', role: 'img', 'aria-label': 'A network of 16 nodes joined by links. The payment to Bob enters at the far left node, the payment to Carol at the far right node.', style: 'max-width:520px' },
      ...L.map(([a, b]) => el('line', { x1: N[a][0], y1: N[a][1], x2: N[b][0], y2: N[b][1], stroke: 'var(--rule)', 'stroke-width': 2 })), ...nodes, ...tags, timeline);
    const says = el('div', { class: 'verdict', role: 'status' });
    let frame = 0; const halt = () => { cancelAnimationFrame(frame); frame = 0; }; onLeave(halt);
    const paint = (res, now) => res.forEach((r, i) => { const on = r.t <= now; nodes[i].setAttribute('fill', on ? (r.which ? 'var(--t1)' : 'var(--t0)') : 'var(--bg2)'); });
    const ready = () => { halt(); showGap(); paint(N.map(() => ({ t: Infinity })), 0); says.className = 'verdict'; says.textContent = `Bob’s payment leaves ${v.gap} ms before Carol’s. Decide first: will every node keep the same one?`; };
    const finish = res => {
      halt(); paint(res, Infinity);
      const bob = res.filter(r => r.which === 0).length, carol = N.length - bob;
      says.className = 'verdict ' + (carol && bob ? 'bad' : 'good');
      says.innerHTML = md(carol && bob ? `**The network is split: ${bob} nodes kept Bob’s payment, ${carol} kept Carol’s.** Each side honestly saw “its” payment first, and no node can prove its order to the others.` : `**All ${N.length} nodes kept ${bob ? 'Bob’s' : 'Carol’s'} payment.** It had a head start of ${v.gap} ms, enough to reach every node before the other one.`);
    };
    const run = () => {
      ready(); const res = gossip(N, L, [[FROM[0], 0], [FROM[1], v.gap]]); says.textContent = 'The two payments spread…';
      if (calm) return finish(res);
      const end = Math.max(...res.map(r => r.t)); let from = 0;
      const step = now => { from ||= now; const t = (now - from) / 4; if (t >= end) return finish(res); paint(res, t); frame = requestAnimationFrame(step); };   // slowed down 4 times
      frame = requestAnimationFrame(step);
    };
    host.append(el('div', { class: 'ctl' }, sliderEl('Head start for Bob', { min: 0, max: 400, step: 20, value: v.gap, show: x => x + ' ms', set: x => { v.gap = x; ready(); } })),
      svg, el('div', { class: 'row' }, el('button', { class: 'btn primary', type: 'button', onclick: run }, 'Send both'), el('span', { class: 'small muted' }, 'Four times slower than the model’s clock. Blue: kept Bob’s. Orange: kept Carol’s. The line below: when each payment is sent.')), says);
    ready();
  }
};

/* Lesson 2: what a hash does when the text changes. */
LABS.hasher = {
  title: 'Fingerprints of text', lesson: 'work',
  blurb: 'Type any text and see its SHA-256 hash: 64 hexadecimal digits. Each time you change the text, the hash before stays below for comparison.',
  model: 'Real SHA-256 of the text as UTF-8, computed in your browser. Bitcoin hashes the block header, a fixed layout of bytes, and hashes it twice; the idea is the same.',
  mount(host) {
    let before = null;
    const field = el('input', { type: 'text', value: 'Alice pays Bob 5 coins', 'aria-label': 'Text to hash', style: 'width:100%;font:inherit;padding:8px' });
    const now = el('div', { class: 'mono', style: 'word-break:break-all;font-size:15px;line-height:1.6' }), was = el('div', { class: 'mono small muted', style: 'word-break:break-all;line-height:1.6' });
    const says = el('div', { class: 'verdict', role: 'status' });
    const draw = () => {
      const h = sha256(field.value), old = before;
      now.innerHTML = [...h].map((ch, i) => old && old.h[i] !== ch ? `<b style="background:var(--t3);color:var(--on3)">${ch}</b>` : ch).join('');
      was.textContent = old ? `before (“${old.t}”): ${old.h}` : '';
      const changed = old ? [...h].filter((ch, i) => ch !== old.h[i]).length : 0;
      says.innerHTML = md(!old ? 'Change one character of the text and compare.' : old.h === h ? 'Same text, same hash.' : `**${changed} of 64 digits changed.** The marked digits differ from the hash before.`);
    };
    let typed = field.value;
    field.addEventListener('change', () => { before = { t: typed, h: sha256(typed) }; typed = field.value; draw(); });
    host.append(el('label', { class: 'small' }, 'Text (press Enter or leave the field to hash it)'), field, el('div', { class: 'small muted', style: 'margin-top:10px' }, 'SHA-256 hash'), now, was, says);
    draw();
  }
};

/* Lesson 2: a chain of four blocks with proof-of-work. Change a payment, then mine blocks again. */
LABS.miner = {
  title: 'Rewrite a chain of blocks', lesson: 'work',
  blurb: 'Four blocks, each holding one payment, the hash of the block before and a nonce. A block counts only if its hash begins with 000 and it names the real hash of the block before.',
  model: 'Real SHA-256 of “previous hash | payment | nonce”. Mining tries nonces 0, 1, 2 … until the hash begins with three zeros: 4,096 tries on average. Real blocks hold many payments and need far more zeros; your browser here plays all the miners at once.',
  mount(host) {
    const D = 3, START = ['Alice pays Bob 5', 'Bob pays Carol 2', 'Carol pays Dan 1', 'Dan pays Eve 3'];
    const blocks = []; let prev = '0'.repeat(64);
    for (const data of START) { const m = mineBlock(prev, data, D); blocks.push({ prev, data, nonce: m.nonce }); prev = m.hash; }
    const hashOf = b => sha256(blockText(b.prev, b.data, b.nonce));
    let total = 0, frame = 0; const halt = () => { cancelAnimationFrame(frame); frame = 0; }; onLeave(halt);
    const count = el('div', { class: 'small', role: 'status' }), says = el('div', { class: 'verdict', role: 'status' });
    const cards = blocks.map((b, i) => {
      const input = el('input', { type: 'text', value: b.data, 'aria-label': `Payment in block ${i + 1}`, style: 'width:100%;font:inherit;padding:4px' });
      input.addEventListener('input', () => { b.data = input.value; draw(); });
      const info = el('div', { class: 'mono small', style: 'word-break:break-all' }), state = el('div', { class: 'small' });
      const btn = el('button', { class: 'btn', type: 'button', onclick: () => mineAt(i) }, `Mine block ${i + 1}`);
      const box = el('div', { style: 'border:2px solid var(--rule);padding:8px;margin:6px 0;border-radius:var(--r)' }, el('b', {}, `Block ${i + 1}`), input, info, state, btn);
      return { box, info, state, btn };
    });
    const ok = i => { const h = hashOf(blocks[i]); return { pow: meets(h, D), link: i === 0 || blocks[i].prev === hashOf(blocks[i - 1]), h }; };
    const draw = () => {
      let bad = 0;
      blocks.forEach((b, i) => {
        const r = ok(i), c = cards[i], good = r.pow && r.link; if (!good) bad++;
        c.box.style.borderColor = good ? 'var(--t0)' : 'var(--t1)';
        c.info.innerHTML = `before: ${b.prev.slice(0, 12)}…<br>nonce: ${b.nonce}<br>hash: <b>${r.h.slice(0, 3)}</b>${r.h.slice(3, 16)}…`;
        c.state.innerHTML = good ? '✓ counts' : `✗ ${!r.link ? 'names an old hash of block ' + i : ''}${!r.link && !r.pow ? '; ' : ''}${!r.pow ? 'hash does not begin with 000' : ''}`;
      });
      count.textContent = `Tries so far: ${total.toLocaleString('en')}`;
      says.className = 'verdict ' + (bad ? 'bad' : 'good');
      says.innerHTML = md(bad ? `**${bad} of 4 blocks do not count.** The chain would be rejected as it stands.` : '**All four blocks count.** The chain is valid again.');
    };
    const mineAt = i => {
      halt(); const b = blocks[i]; b.prev = i ? hashOf(blocks[i - 1]) : '0'.repeat(64); b.nonce = 0;
      cards.forEach(c => { c.btn.disabled = true; });
      const step = () => {
        for (let k = 0; k < 400; k++) { total++; if (meets(hashOf(b), D)) { cards.forEach(c => { c.btn.disabled = false; }); return draw(); } b.nonce++; }
        draw(); frame = requestAnimationFrame(step);
      };
      step();
    };
    host.append(count, ...cards.map(c => c.box), says);
    draw();
  }
};

/* Lesson 2: two blocks found at the same time, and how the network settles on one branch. */
LABS.fork = {
  title: 'Two blocks at once', lesson: 'work',
  blurb: 'Ten nodes agree on a chain. Then two miners find the next block at almost the same moment.',
  model: 'The rule of section 5: work on the first block received, keep the other branch, switch when a branch becomes longer. Ten nodes and the split of 6 to 4 are invented.',
  mount(host) {
    const B = (x, y, name, col) => el('g', {}, el('rect', { x, y, width: 46, height: 34, fill: col, stroke: 'var(--ink2)', 'stroke-width': 1.5 }), el('text', { x: x + 23, y: y + 22, 'text-anchor': 'middle', 'font-size': 14, fill: 'var(--ink)' }, name));
    const arrow = (x1, y1, x2, y2) => el('path', { d: `M${x1} ${y1}L${x2} ${y2}`, stroke: 'var(--ink2)', 'stroke-width': 1.5 });
    const dots = (x, y, n, col) => el('g', {}, ...Array.from({ length: n }, (_, i) => el('circle', { cx: x + i * 13, cy: y, r: 5, fill: col })));
    const g = el('g', {});
    const svg = el('svg', { viewBox: '0 0 360 200', role: 'img', 'aria-label': 'A chain of blocks that splits into two branches', style: 'max-width:520px' }, g);
    const base = () => [B(6, 82, 'A', 'var(--bg2)'), arrow(52, 99, 64, 99), B(64, 82, 'B', 'var(--bg2)'), arrow(110, 99, 122, 99), B(122, 82, 'C', 'var(--bg2)')];
    const frames = [
      () => [...base(), dots(122, 140, 10, 'var(--ink2)'), el('text', { x: 122, y: 166, 'font-size': 13, fill: 'var(--ink)' }, 'all 10 nodes work on top of C')],
      () => [...base(), arrow(168, 99, 190, 60), B(190, 40, 'D', 'var(--t0)'), arrow(168, 99, 190, 140), B(190, 124, 'D′', 'var(--t1)')],
      () => [...base(), arrow(168, 99, 190, 60), B(190, 40, 'D', 'var(--t0)'), arrow(168, 99, 190, 140), B(190, 124, 'D′', 'var(--t1)'),
        dots(244, 57, 6, 'var(--t0)'), dots(244, 141, 4, 'var(--t1)'), el('text', { x: 244, y: 30, 'font-size': 13, fill: 'var(--ink)' }, '6 got D first'), el('text', { x: 244, y: 178, 'font-size': 13, fill: 'var(--ink)' }, '4 got D′ first')],
      () => [...base(), arrow(168, 99, 190, 60), B(190, 40, 'D', 'var(--t0)'), arrow(168, 99, 190, 140), B(190, 124, 'D′', 'var(--t1)'), arrow(236, 141, 250, 141), B(250, 124, 'E', 'var(--t1)'),
        dots(244, 57, 6, 'var(--t0)'), dots(304, 141, 4, 'var(--t1)'), el('text', { x: 273, y: 116, 'text-anchor': 'middle', 'font-size': 13, fill: 'var(--ink)' }, 'longer branch')],
      () => [...base(), el('g', { opacity: .35 }, arrow(168, 99, 190, 60), B(190, 40, 'D', 'var(--t0)')), arrow(168, 99, 190, 140), B(190, 124, 'D′', 'var(--t1)'), arrow(236, 141, 250, 141), B(250, 124, 'E', 'var(--t1)'),
        dots(212, 180, 10, 'var(--t1)'), el('text', { x: 300, y: 50, 'text-anchor': 'middle', 'font-size': 13, fill: 'var(--ink)' }, 'D dropped')]
    ];
    const words = [
      'All ten nodes hold the chain A–B–C and try to find the next block on top of C.',
      'Two miners find a valid next block at almost the same moment: D and D′. Both are broadcast.',
      'Six nodes received D first and work on top of D; four received D′ first and work on top of D′. Each keeps the other branch in case it grows longer.',
      'A node on the D′ side finds block E on top of D′. The branch D′–E is now longer than D.',
      'All nodes switch to D′–E. Block D is dropped; payments that were only in D wait to go into a later block.'
    ];
    host.append(svg, playEl(frames.length, i => { g.replaceChildren(...frames[i]()); return words[i]; }, { ms: 9500 }));
  }
};

/* Lesson 3: the attacker's race as a random walk, run once or a hundred times. */
LABS.race = {
  title: 'The race, run many times', lesson: 'race',
  blurb: 'Each new block is the attacker’s with a chance equal to his share of the computing power, otherwise the honest nodes’. Watch how far behind the attacker is after each block.',
  model: 'A random walk as in section 11: each block moves the gap one up or one down. A race ends when the attacker draws level, or is counted as lost once he is 40 blocks behind (from there his chance is below 0.3% even at 45%). Only the first 60 blocks of each race are drawn.',
  mount(host) {
    const v = { q: 30, z: 2 }, X = n => 34 + n * 5, Y = g => 196 - g * 14, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const runs = el('g', {}), live = el('polyline', { fill: 'none', stroke: 'var(--t1)', 'stroke-width': 2.5 });
    const axis = el('g', {}, el('path', { d: `M${X(0)} ${Y(0)}H${X(64)}`, stroke: 'var(--ink)', 'stroke-width': 1.5 }), el('path', { d: `M${X(0)} ${Y(0)}V${Y(12)}`, stroke: 'var(--ink3)', 'stroke-width': 1 }),
      el('text', { x: X(64), y: Y(0) + 18, 'text-anchor': 'end', 'font-size': 13, fill: 'var(--ink)' }, 'blocks found →'),
      el('text', { x: X(0) + 4, y: Y(0) - 6, 'font-size': 13, fill: 'var(--ink)' }, 'level: attacker caught up'),
      el('text', { x: X(0) + 4, y: Y(12) + 4, 'font-size': 13, fill: 'var(--ink)' }, '12 blocks behind'));
    const start = el('circle', { r: 5, fill: 'var(--t1)' });
    const shareH = el('rect', { x: 236, y: 22, height: 12, fill: 'var(--t0)' }), shareA = el('rect', { y: 22, height: 12, fill: 'var(--t1)' });
    const shareBar = el('g', {}, el('text', { x: 236, y: 16, 'font-size': 12, fill: 'var(--ink)' }, 'who finds the next block'), shareH, shareA,
      el('text', { x: 236, y: 48, 'font-size': 12, fill: 'var(--ink2)' }, 'honest'), el('text', { x: 356, y: 48, 'text-anchor': 'end', 'font-size': 12, fill: 'var(--ink2)' }, 'attacker'));
    const showShare = () => { const w = 120 * v.q / 100; shareH.setAttribute('width', 120 - w); shareA.setAttribute('x', 356 - w); shareA.setAttribute('width', w); };
    const svg = el('svg', { viewBox: '0 0 360 222', role: 'img', 'aria-label': 'Each line is one race: how many blocks the attacker is behind after each new block. A line that reaches the bottom line means the attacker caught up.', style: 'max-width:520px' }, axis, runs, live, start, shareBar);
    const says = el('div', { class: 'verdict', role: 'status' }); let tally = { n: 0, caught: 0 }, frame = 0;
    const halt = () => { cancelAnimationFrame(frame); frame = 0; }; onLeave(halt);
    const pts = path => path.slice(0, 61).map((g, i) => `${X(i)},${Y(Math.min(g, 13))}`).join(' ');
    const keep = r => runs.append(el('polyline', { points: pts(r.path), fill: 'none', stroke: r.caught ? 'var(--t1)' : 'var(--ink3)', 'stroke-width': 1.2, opacity: r.caught ? .8 : .35 }));
    const report = () => { says.className = 'verdict'; says.innerHTML = md(tally.n ? `**The attacker caught up in ${tally.caught} of ${tally.n} races** (${fmt(100 * tally.caught / tally.n, 0)}%), with ${v.q}% of the computing power, starting ${v.z} blocks behind.` : `Attacker’s share ${v.q}%, ${v.z} blocks behind. Decide first how often he will catch up.`); };
    const ready = () => { halt(); showShare(); runs.replaceChildren(); live.setAttribute('points', ''); start.setAttribute('cx', X(0)); start.setAttribute('cy', Y(v.z)); tally = { n: 0, caught: 0 }; report(); };
    const one = () => {
      halt(); const r = raceOnce(v.q / 100, v.z);
      const done = () => { live.setAttribute('points', ''); keep(r); tally.n++; tally.caught += r.caught; report(); says.innerHTML += md(r.caught ? ` This one: **caught up** after ${r.path.length - 1} blocks.` : ' This one: fell too far behind.'); };
      if (calm) return done();
      let i = 1, last = 0; const step = now => { if (now - last > 60) { last = now; i++; live.setAttribute('points', pts(r.path.slice(0, i))); } if (i >= Math.min(r.path.length, 61)) return done(); frame = requestAnimationFrame(step); };
      frame = requestAnimationFrame(step);
    };
    const hundred = () => { halt(); for (let k = 0; k < 100; k++) { const r = raceOnce(v.q / 100, v.z); keep(r); tally.n++; tally.caught += r.caught; } report(); };
    host.append(el('div', { class: 'ctl' },
      sliderEl('Attacker’s share', { min: 5, max: 45, step: 5, value: v.q, show: x => x + '%', set: x => { v.q = x; ready(); } }),
      sliderEl('Blocks behind', { min: 1, max: 6, value: v.z, set: x => { v.z = x; ready(); } })),
      svg, el('div', { class: 'row' }, el('button', { class: 'btn primary', type: 'button', onclick: one }, 'Run one race'), el('button', { class: 'btn', type: 'button', onclick: hundred }, 'Run 100 races')), says);
    ready();
  }
};

/* Lesson 3: the paper's final probability, for any share and any number of blocks. */
LABS.wait = {
  title: 'How many blocks to wait', lesson: 'race',
  blurb: 'The probability that an attacker with a given share still undoes a payment after the payee waited for z blocks, as section 11 computes it.',
  model: 'The formula of section 11, computed for every z from 0 to 100 (summed term by term, so that very small values stay exact). The vertical scale is logarithmic: each step down is a factor of 100. The grey curve is the share you looked at before.',
  mount(host) {
    const v = { q: 10, z: 2 }; let before = null;
    const MAX_Z = 100, X = z => 46 + z * 3, Y = P => 18 + Math.min(7, -Math.log10(Math.max(P, 1e-7))) * 28;
    const curve = q => Array.from({ length: MAX_Z + 1 }, (_, z) => `${X(z)},${Y(attackerSuccessSum(q / 100, z))}`).join(' ');
    const ticks = [[1, '100%'], [1e-2, '1%'], [1e-4, '0.01%'], [1e-6, '0.0001%']];
    const old = el('polyline', { fill: 'none', stroke: 'var(--ink3)', 'stroke-width': 1.5 }), now = el('polyline', { fill: 'none', stroke: 'var(--t1)', 'stroke-width': 2.5 });
    const dot = el('circle', { r: 5, fill: 'var(--t1)', stroke: 'var(--ink)', 'stroke-width': 1 });
    const svg = el('svg', { viewBox: '0 0 360 236', role: 'img', 'aria-label': 'The attacker’s probability of success against the number of blocks waited, on a logarithmic scale, with a dashed line at 0.1%.', style: 'max-width:520px' },
      ...ticks.map(([p, s]) => el('g', {}, el('path', { d: `M${X(0)} ${Y(p)}H${X(MAX_Z)}`, stroke: 'var(--rule)' }), el('text', { x: X(0) - 4, y: Y(p) + 4, 'text-anchor': 'end', 'font-size': 12, fill: 'var(--ink2)' }, s))),
      el('path', { d: `M${X(0)} ${Y(1e-3)}H${X(MAX_Z)}`, stroke: 'var(--ink)', 'stroke-dasharray': '5 4' }), el('text', { x: X(MAX_Z), y: Y(1e-3) - 5, 'text-anchor': 'end', 'font-size': 12, fill: 'var(--ink)' }, '0.1%'),
      el('text', { x: X(MAX_Z), y: 232, 'text-anchor': 'end', 'font-size': 13, fill: 'var(--ink)' }, 'blocks waited, z →'), old, now, dot);
    const out = el('div', { role: 'status' });
    const draw = () => {
      const P = attackerSuccessSum(v.q / 100, v.z);
      now.setAttribute('points', curve(v.q)); old.setAttribute('points', before == null || before === v.q ? '' : curve(before));
      dot.setAttribute('cx', X(v.z)); dot.setAttribute('cy', Y(P));
      const pct = P * 100, shown = pct >= 1 ? fmt(pct, 1) : pct >= .001 ? fmt(pct, 4) : pct.toExponential(1);
      out.replaceChildren(kpis([[shown + '%', 'attacker succeeds'], [P >= .5 ? '–' : '1 in ' + Math.round(1 / P).toLocaleString('en'), 'as odds']]),
        el('div', { class: 'verdict ' + (P < 1e-3 ? 'good' : 'bad'), html: md(P < 1e-3 ? `**Below 0.1%** at ${v.z} blocks with an attacker of ${v.q}%.` : `**Above 0.1%** at ${v.z} blocks with an attacker of ${v.q}%.`) }));
    };
    host.append(el('div', { class: 'ctl' },
      sliderEl('Attacker’s share', { min: 5, max: 45, step: 5, value: v.q, show: x => x + '%', set: x => { before = v.q; v.q = x; draw(); } }),
      sliderEl('Blocks waited', { min: 0, max: MAX_Z, value: v.z, set: x => { v.z = x; draw(); } })), svg, out);
    draw();
  }
};
