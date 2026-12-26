/* An event the learner starts: an example for section 6 of motion.md. It is read, not copied into a site as it is.
   What to take from it: a pure model that Node can test · a quiet opening that gives nothing away · a button that commits · the thing itself
   on the move, with its cause drawn on it · earlier runs that stay, with their settings · the outcome in words · less motion · onLeave.
   Task that goes with it: LAB('braking', { task: 'On a dry road you stop in time from 50 km/h. Decide what a wet road changes. Then find the highest speed that still stops on it.' }) */
LABS.braking = {
  title: 'Will the car stop in time?', lesson: 'stopping-distance',
  blurb: 'A box falls on the road 40 metres ahead. The driver needs one second to react, then brakes.',
  model: 'One second at full speed, then even braking: 7 m/s² on a dry road, 4 m/s² on a wet one. These numbers are assumed. Tyres, slope and a tired driver are left out.',
  mount(host) {
    const BOX = 40, REACT = 1, GRIP = { dry: 7, wet: 4 }, X = m => 40 + m * 7, v = { kmh: 50, road: 'dry' }, past = [];
    /* the model, apart from the drawing: where the car is after t seconds, and how it ends */
    const trip = (kmh, a) => {
      const s = kmh / 3.6, need = s * REACT + s * s / (2 * a), hit = need > BOX;
      const left = BOX - s * REACT, crash = !hit ? 0 : left <= 0 ? s : Math.sqrt(s * s - 2 * a * left);                    // speed when it reaches the box
      const end = !hit ? REACT + s / a : left <= 0 ? BOX / s : REACT + (s - crash) / a;
      return { hit, need, crash: crash * 3.6, end, speed: t => Math.max(0, s - a * Math.max(0, t - REACT)), at: t => { const b = Math.max(0, Math.min(t, end) - REACT); return s * Math.min(t, end, REACT) + s * b - a * b * b / 2; } };
    };
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const car = el('g', {}, el('path', { d: 'M-34 0v-9l7-2 5-8h14l6 8 2 2v9z', fill: 'var(--t0)' }), el('circle', { cx: -26, r: 4, fill: 'var(--ink)' }), el('circle', { cx: -7, r: 4, fill: 'var(--ink)' }));
    const pull = el('path', { d: 'M-38 -10h-20m6 -5l-6 5 6 5', fill: 'none', stroke: 'var(--t1)', 'stroke-width': 3, opacity: 0 });        // the force that slows it: only while it acts
    const pace = el('path', { fill: 'none', stroke: 'var(--ink)', 'stroke-width': 2 });                                              // how fast it is: the arrow shrinks as it brakes
    const burst = el('path', { d: 'M0 -26l4 9 9-5-4 10 10 3-10 4 4 9-9-4-4 9-4-9-9 4 4-9-10-4 10-3-4-10 9 5z', transform: `translate(${X(BOX)} 74)`, fill: 'var(--t7)', opacity: 0 });
    const old = el('g', {}), road = el('rect', { x: 0, y: 84, width: 360, height: 10 });
    const svg = el('svg', { viewBox: '0 0 360 176', role: 'img', 'aria-label': 'A car on a road, and a box 40 metres ahead of it', style: 'max-width:520px' },
      road, el('rect', { x: X(BOX), y: 66, width: 18, height: 18, fill: 'var(--t3)' }), burst, el('g', { transform: 'translate(0 80)' }, car, pull, pace), old,
      el('text', { x: X(BOX) + 18, y: 42, 'text-anchor': 'end', 'font-size': 13, fill: 'var(--ink)' }, '40 m'));
    const says = el('div', { class: 'verdict', role: 'status' });
    const put = (m, speed) => { car.setAttribute('transform', `translate(${X(m)} 0)`); pull.setAttribute('transform', `translate(${X(m)} 0)`); const w = speed * 1.6; pace.setAttribute('d', w > 5 ? `M${X(m) - 22} -32h${w}m-5 -4l5 4 -5 4` : ''); };
    let frame = 0; const halt = () => { cancelAnimationFrame(frame); frame = 0; pull.setAttribute('opacity', 0); };
    onLeave(halt);                                                                                  // the page changes: nothing goes on behind it
    /* before the button is pressed nothing moves, and nothing tells the outcome */
    const ready = () => { halt(); put(0, v.kmh / 3.6); burst.setAttribute('opacity', 0); road.setAttribute('fill', v.road === 'wet' ? 'var(--t0)' : 'var(--ink3)'); road.setAttribute('opacity', v.road === 'wet' ? .45 : 1); says.className = 'verdict'; says.textContent = `${v.kmh} km/h, ${v.road} road. Decide first: does it stop?`; };
    const finish = (r, kmh, name) => {
      halt(); put(r.at(r.end), 0); if (r.hit) burst.setAttribute('opacity', 1); says.className = 'verdict ' + (r.hit ? 'bad' : 'good');
      says.innerHTML = md(r.hit ? `**It hits the box at ${fmt(r.crash, 0)} km/h.** From ${kmh} km/h on a ${name} road it needs ${fmt(r.need, 0)} m.` : `**It stops after ${fmt(r.need, 0)} m**, ${fmt(BOX - r.need, 0)} m before the box. ${fmt(kmh / 3.6 * REACT, 0)} m of them pass before the driver brakes.`);
      /* earlier runs stay as faint lines, each with its settings: comparing them is the lesson */
      past.unshift({ m: Math.min(r.need, BOX), text: `${kmh} km/h, ${name} ${r.hit ? '×' : '✓'}` }); past.length = Math.min(past.length, 4);
      old.replaceChildren(...past.flatMap((p, i) => [el('path', { d: `M${X(0)} ${112 + i * 17}H${X(p.m)}m0 -4v8`, stroke: 'var(--ink3)', 'stroke-width': 2, opacity: i ? .55 : 1 }), el('text', { x: X(0) + 4, y: 108 + i * 17, 'font-size': 13, fill: 'var(--ink2)' }, p.text)]));
    };
    const run = () => {
      ready(); const r = trip(v.kmh, GRIP[v.road]), { kmh, road: name } = v; says.textContent = 'It is on its way…';
      if (calm) return finish(r, kmh, name);                                                        // less motion: the end at once, the lines below show the way
      let from = 0; const step = now => { from ||= now; const t = (now - from) / 1000; if (t >= r.end) return finish(r, kmh, name); put(r.at(t), r.speed(t)); pull.setAttribute('opacity', t > REACT ? 1 : 0); frame = requestAnimationFrame(step); };
      frame = requestAnimationFrame(step);
    };
    host.append(el('div', { class: 'ctl' }, sliderEl('Speed', { min: 20, max: 80, step: 5, value: v.kmh, show: x => x + ' km/h', set: x => { v.kmh = x; ready(); } }), segEl([['dry', 'Dry road'], ['wet', 'Wet road']], v.road, x => { v.road = x; ready(); }, 'Road')),
      svg, el('div', { class: 'row' }, el('button', { class: 'btn primary', type: 'button', onclick: run }, 'Drive'), el('span', { class: 'small muted' }, 'In real time. Arrow above the car: speed. Arrow behind it: braking force.')), says);
    ready();
  }
};
