/* The AI of the site: it explains a selected text, asks questions while you read, judges your answers, talks through your mistakes.
   Lessons contain nothing for it: it works from their text. It is the same in every site; SITE.ai = false switches it off.
   What it is told: js/ai-prompt.js. Who answers: an API key of the learner (WAYS), or a program on their computer (local/ai.mjs).
   Its settings and keys are kept apart from the progress, so that a saved copy of the progress never contains a key. */
'use strict';

const AI = (() => {
  const OFF = SITE.ai === false, LOCAL = !!$('meta[name=ai-local]'), STORE = KEY + '-ai', KEYS = KEY + '-ai-keys';
  const load = k => readState(k) || {}, str = (v, n) => typeof v === 'string' ? v.slice(0, n) : '', obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {}, arr = v => Array.isArray(v) ? v.filter(x => typeof x === 'string').slice(-4) : [];
  /* ask: how often it asks by itself. CAP: how many of these questions a day at most. few: 1 for somebody who chose 5 a day while that was a setting, until they choose again */
  const CAP = { off: 0, some: 12, every: 30 }, cap = () => T.few ? Math.min(5, CAP[T.ask]) : CAP[T.ask], often = v => { T.ask = v; T.few = 0; keep(); };
  const read = o => ({ who: str(o.who, 20), model: obj(o.model), ask: ['off', 'some', 'every'].includes(o.ask) ? o.ask : 'some', few: o.few || o.cap === 5 ? 1 : 0, lang: str(o.lang, 40), long: o.long === 'long' ? 'long' : 'short', about: str(o.about, 400),
    used: { d: +obj(o.used).d || 0, auto: +obj(o.used).auto || 0, all: +obj(o.used).all || 0 }, asked: obj(o.asked), liked: arr(o.liked), bad: arr(o.bad), skips: +o.skips || 0, pause: +o.pause || 0 });
  let T = read(load(STORE)); const keys = load(KEYS), lists = {};              // lists: the models that each way offers, asked for once per visit
  const keep = () => { try { localStorage.setItem(STORE, JSON.stringify(T)); } catch (e) {} };
  addEventListener('storage', e => { if (e.key === STORE) { T = read(load(STORE)); paintOn(); } });
  const used = () => T.used.d === today() ? T.used : (T.used = { d: today(), auto: 0, all: 0 });

  /* ---------- who answers ---------- */
  const lines = async function* (res) { const r = res.body.getReader(), d = new TextDecoder(); let rest = ''; for (;;) { const { done, value } = await r.read(); const ls = (rest + (done ? d.decode() : d.decode(value, { stream: true }))).split('\n'); rest = done ? '' : ls.pop(); yield* ls; if (done) return; } };
  const events = async function* (res) { for await (const l of lines(res)) if (l.startsWith('data:')) { let o; try { o = JSON.parse(l.slice(5)); } catch (e) { continue; } yield o; } };
  const stopIf = (bad, why) => { if (bad) throw new Error(why); };
  const get = async (url, headers) => { const r = await fetch(url, { headers, referrerPolicy: 'no-referrer' }); if (!r.ok) await refuse(r); return r.json(); };
  const post = async (url, headers, body, signal) => { const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body), signal, referrerPolicy: 'no-referrer' }); if (!r.ok) await refuse(r); return r; };
  const refuse = async r => {
    let said = ''; try { const t = await r.text(); try { const o = JSON.parse(t); said = (Array.isArray(o) ? o[0] : o).error?.message || ''; } catch (e) { said = r.headers.get('content-type')?.startsWith('text/plain') ? t : ''; } } catch (e) {}
    const what = r.status === 401 || r.status === 403 ? tr('The key or the sign-in was not accepted.') : r.status === 404 ? tr('This model is not available to you. Choose another one in Settings.') : r.status === 429 ? tr('The limit of your plan or credit is reached for now.') : r.status >= 500 ? tr('The service is busy. Try again in a minute.') : tr('The service refused the request.');
    throw Object.assign(new Error(said ? tr('{0} It says: “{1}”', what, said.slice(0, 240)) : what), { status: r.status });
  };
  const claude = key => ({ 'x-api-key': key, 'anthropic-version': '2026-10-21', 'anthropic-dangerous-direct-browser-access': 'true' });
  /* models: [[id, name], …], and a check of the key at the same time. first: the model used until another one is chosen */
  const WAYS = {
    claude: { name: tr('Claude, with an API key'), by: 'Claude', keysAt: 'https://platform.claude.com/settings/keys', first: ['claude-opus-5-6'],
      models: async key => (await get('https://api.anthropic.com/v1/models?limit=100', claude(key))).data.map(m => [m.id, m.display_name || m.id]),
      async *say(p, model, key, signal) {
        const back = !/haiku/.test(model), old = /haiku-4|-3-|sonnet-4-5|opus-4-[015]/.test(model);      // Haiku has no substitute model for refused requests, older models have no effort setting
        const r = await post('https://api.anthropic.com/v1/messages', { ...claude(key), ...(back && !old ? { 'anthropic-beta': 'server-side-fallback-2026-07-01' } : {}) }, { model, max_tokens: 8000, stream: true, system: p.system, messages: p.turns.map(t => ({ role: t.role, content: t.text })), ...(old ? {} : { output_config: { effort: 'low' } }), ...(back && !old ? { fallbacks: 'default' } : {}) }, signal);
        for await (const o of events(r)) { if (o.delta?.type === 'text_delta') yield o.delta.text; stopIf(o.type === 'error', o.error?.message || tr('The answer broke off.')); stopIf(o.delta?.stop_reason === 'refusal', tr('The model declined to answer this.')); }
      } },
    gemini: { name: tr('Gemini, with an API key'), by: 'Gemini', keysAt: 'https://aistudio.google.com/apikey', first: ['gemini-flash-latest', 'gemini-3.8-flash'],
      models: async key => (await get('https://generativelanguage.googleapis.com/v1beta/models?pageSize=200', { 'x-goog-api-key': key })).models.filter(m => (m.supportedGenerationMethods || []).includes('generateContent') && /^models\/gemini/.test(m.name) && !/image|tts|audio|live|embed|robot|computer/.test(m.name)).map(m => [m.name.slice(7), m.displayName || m.name.slice(7)]),
      async *say(p, model, key, signal) {
        const r = await post(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:streamGenerateContent?alt=sse`, { 'x-goog-api-key': key }, { systemInstruction: { parts: [{ text: p.system }] }, contents: p.turns.map(t => ({ role: t.role === 'user' ? 'user' : 'model', parts: [{ text: t.text }] })) }, signal);
        for await (const o of events(r)) { stopIf(o.error, o.error?.message); stopIf(o.promptFeedback?.blockReason, tr('The model declined to answer this.')); for (const x of o.candidates?.[0]?.content?.parts || []) if (x.text && !x.thought) yield x.text; }
      } },
    openai: { name: tr('ChatGPT, with an API key'), by: 'OpenAI', keysAt: 'https://platform.openai.com/api-keys', first: ['gpt-6.2-sol'],
      models: async key => (await get('https://api.openai.com/v1/models', { authorization: 'Bearer ' + key })).data.filter(m => /^(gpt-[5-9]|gpt-4\.1|o\d)/.test(m.id) && !/audio|image|realtime|tts|transcri|search|embed|codex|instruct|live/.test(m.id)).sort((a, b) => b.created - a.created).map(m => [m.id, m.id]),
      async *say(p, model, key, signal) {
        const r = await post('https://api.openai.com/v1/responses', { authorization: 'Bearer ' + key }, { model, store: false, stream: true, instructions: p.system, input: p.turns.map(t => ({ role: t.role, content: t.text })), ...(/^(gpt-[5-9]|o\d)/.test(model) ? { reasoning: { effort: 'low' } } : {}) }, signal);
        for await (const o of events(r)) { if (o.type === 'response.output_text.delta') yield o.delta; stopIf(o.type === 'error' || o.type === 'response.failed', o.message || o.response?.error?.message || tr('The answer broke off.')); stopIf(o.type === 'response.refusal.done', tr('The model declined to answer this.')); }
      } }
  };
  /* The programs: only there when local/ai.mjs has opened the site */
  const program = (id, name, by) => ({ name, by, local: id, first: [''],
    async *say(p, model, key, signal, req) { const r = await post('/ai/ask', { 'x-ai': '1' }, { way: id, model, req }, signal); for await (const l of lines(r)) { if (!l) continue; const o = JSON.parse(l); stopIf(o.error, o.error); if (o.text) yield o.text; } } });
  if (LOCAL) Object.assign(WAYS, { 'local-claude': program('claude', tr('Claude Code, with your Claude plan'), 'Claude Code'), 'local-agy': program('agy', tr('Antigravity, with your Google plan'), 'Antigravity'), 'local-codex': program('codex', tr('Codex, with your ChatGPT plan'), 'Codex') });
  let redraw = null, state = {};                                             // what local/ai.mjs says about each program
  const askState = async () => { if (!LOCAL) return; const was = ready(); try { state = Object.fromEntries((await get('/ai/status', { 'x-ai': '1' })).map(s => [s.id, s])); } catch (e) { state = { error: e.message }; } paintOn(); if (redraw && ready() !== was) redraw(); };
  /* why a program cannot be used, in the words of local/ai.mjs */
  const why = s => { const m = /^not signed in: run “(.+)” in a terminal$/.exec(s.why || ''); return m ? tr('not signed in: run “{0}” in a terminal', m[1]) : s.why === 'not installed' ? tr('not installed') : s.why; };
  const way = () => Object.hasOwn(WAYS, T.who) ? WAYS[T.who] : null;
  const ready = () => { const w = way(); return !OFF && !!w && (w.local ? !!state[w.local]?.ready : !!keys[T.who]); };
  const listOf = async id => { const w = WAYS[id]; if (w.local) { await askState(); const s = state[w.local]; stopIf(!s?.ready, s ? `${w.by}: ${why(s)}.` : state.error || tr('The program does not answer.')); return s.models; } return lists[id] ||= await w.models(keys[id]); };
  const modelOf = id => { const m = T.model[id]; return typeof m === 'string' ? m : WAYS[id].first[0]; };
  const paintOn = () => { document.body.classList.toggle('ai-on', !OFF && !!way()); paintFab(); dispatchEvent(new Event('ai-change')); };

  /* One request. Calls onText with the whole text so far */
  async function run(req, { auto = false, signal, onText = () => {} } = {}) {
    const u = used(); u.all++; if (auto) u.auto++; keep(); const id = T.who, w = WAYS[id], full = { ...req, lang: T.lang, long: T.long, about: T.about }; let t = '';
    try { for await (const x of w.say(aiPrompt(full), modelOf(id), keys[id], signal, full)) { t += x; onText(t); } }
    catch (e) { if (e.name === 'AbortError' || !(e instanceof TypeError)) throw e; throw new Error(w.local ? tr('The program in the terminal does not answer. Is it still running?') : tr('No connection to {0}.', w.by)); }
    if (!t.trim()) throw new Error(tr('The answer came back empty.')); return t.trim();
  }

  /* ---------- what the AI gets to see ---------- */
  /* Text of a part of the page. Formulas as LaTeX, blocks on lines of their own */
  function textOf(node) {
    const c = node.cloneNode(true), q = s => c.querySelectorAll ? [...c.querySelectorAll(s)] : [];
    /* what was typed or chosen is not in the text of the page: write it in */
    if (node.querySelectorAll) { const now = [...node.querySelectorAll('input:not([type=checkbox]):not([type=range]),select,textarea')]; q('input:not([type=checkbox]):not([type=range]),select,textarea').forEach((x, i) => { const v = now[i].tagName === 'SELECT' ? now[i].selectedOptions[0]?.textContent : now[i].value; x.replaceWith(v ? ` [answer of the learner: ${v}] ` : ' '); }); q('button[aria-pressed=true]').forEach(x => x.append(' [chosen by the learner]')); q('.opt.no,.spot.no').forEach(x => x.append(' [chosen by the learner, wrong]')); }
    q('math').forEach(m => m.replaceWith(m.dataset.tex ? `$${m.dataset.tex}$` : m.textContent)); q('.sr,.ai-only,svg,select,[hidden],.shut .d').forEach(x => x.remove()); q('.m,td,th,.unit').forEach(x => x.append(' ')); q('p,li,tr,button,h1,h2,h3,h4,div,.ln,b.h').forEach(x => x.append('\n'));
    return c.textContent.replace(/[ \t\u00a0]+/g, ' ').replace(/\s*\n\s*/g, '\n').trim();
  }
  const textBut = box => { const c = box.cloneNode(true); c.querySelectorAll('.qz:not(.done),.seg,.filters,.meta,button').forEach(x => x.remove()); return textOf(c); };       // without the questions that still wait
  /* The source of a text without its markup, but with the formulas as they were written */
  const source = s => String(s ?? '').replace(INERT, (m, code) => code != null ? '`' + code + '`' : m.replace(/\\hue\{?\d\}?/g, '')).replace(/\[\[(?:[^\]|]+\|)?([^\]]+)\]\]/g, '$1').replace(/\{[#a-z0-9:-]+\|([^}]+)\}/g, '$1').replace(/<[^>]*>/g, ' ');
  const asked = q => { try { return source(q.vary ? q.vary(RANDOM).q : q.q); } catch (e) { return ''; } };
  /* A question that waits, with everything that the learner sees but not which answer is right: the pieces in alphabetical order */
  const whole = q0 => { try { const q = q0.vary ? { ...q0, ...q0.vary(RANDOM) } : q0, list = [q.opts, q.sort, q.items?.map(i => i[0]), [...(q.order || []), ...(q.extra || [])], q.fill?.flat(), q.spots?.map(s => s[2])].filter(x => x?.length).map(x => x.map(source).sort().join(' | ')); return [source(q.q), q.code, ...list].filter(Boolean).join('\n'); } catch (e) { return asked(q0); } };
  const wholeOf = z => { const c = z.cloneNode(true); c.querySelectorAll('.commit,.hint,.listen,form').forEach(x => x.remove()); return textOf(c); };
  /* The text of a section, from the lesson itself. What the learner has not opened or answered yet is left out */
  function sectionText(l, sec) {
    const live = location.hash.startsWith('#' + l.id), exs = live ? $$('.lesson > .ex', main) : [], asks = live ? $$('.lesson > .ask:not(.say)', main) : [], out = []; let at = null, ex = -1, ask = -1;
    const put = (...x) => { if (at === sec) out.push(...x.flat(3).map(source)); };
    for (const b of l.blocks) {
      if (b.t === 'h') at = b.id; if (b.t === 'ex') ex++; if (b.t === 'ask') ask++; if (at !== sec) continue;
      const deep = d => [].concat(d).map(x => typeof x === 'string' ? x : [x.s, x.f, x.src, x.items, (x.rows || []).map(r => r.join(' | '))]).flat(3).filter(Boolean);
      if (['p', 'key'].includes(b.t)) put(b.s); else if (b.t === 'h3') put(b.text); else if (b.t === 'trap') put(b.title + ': ' + b.s); else if (b.t === 'form') put(b.f, b.note || '');
      else if (b.t === 'ul' || b.t === 'ol') put(b.items.map(i => '- ' + i)); else if (b.t === 'table') put([b.head, ...b.rows].map(r => r.join(' | '))); else if (b.t === 'code') { if (at === sec) out.push(b.src); }
      else if (madeText(b).length) put(madeText(b)); else if (b.t === 'fig') put('Figure: ' + b.alt, b.cap || ''); else if (b.t === 'walk') { put(b.title, b.intro || ''); out.push(b.code); put(b.steps.map(s => `- ${s.h}: ${s.d}`)); } else if (b.t === 'tabs') b.tabs.forEach(t => { put(`${t.name}: ${t.s}`); if (t.code) out.push(t.code); });
      else if (b.t === 'lab' && LABS[b.id]) put(`Simulation “${LABS[b.id].title}”: ${LABS[b.id].blurb}`); else if (b.t === 'real') put(b.items.map(i => `- ${i[0]}: ${i[1]}`), b.habit); else if (b.t === 'raw') put(b.html);
      else if (b.t === 'ex') { put('Worked example: ' + b.title, b.given ? deep(b.given) : ''); const li = exs[ex] ? $$(':scope > ol > li', exs[ex]) : []; b.steps.forEach(([h, d], k) => { if (!live || li[k] && !li[k].classList.contains('shut')) put(`- ${h}: `, deep(d)); }); }
      else if (b.t === 'ask' && asks[ask] && $('.qz.done', asks[ask])) out.push('Question already answered: ' + textOf($('.qz', asks[ask])));
    }
    const terms = new Set(JSON.stringify(l.blocks.slice(l.blocks.findIndex(b => b.t === 'h' && b.id === sec))).match(/\[\[[^\]|]+/g)?.map(x => GL.get(x.slice(2).toLowerCase())).filter(Boolean));
    return out.filter(Boolean).join('\n') + ([...terms].length ? '\n\nTerms:\n' + [...terms].slice(0, 8).map(g => `- ${g.term}: ${source(g.def)}`).join('\n') : '');
  }
  function openOnes(l, but = '') {
    if (!l) return []; const live = location.hash.startsWith('#' + l.id), asks = live ? $$('.lesson > .ask', main) : [], list = []; let k = -1;
    l.blocks.forEach(b => { if (b.t !== 'ask' && b.t !== 'say') return; k++; const d = asks[k]; if (b.t === 'say') { if (!d || $('.why[hidden]', d)) list.push(source(b.q)); } else if (!d || !$('.qz.done', d)) list.push(d ? wholeOf($('.qz', d)) : whole(b.q)); });
    /* the steps of a worked example that the learner solves */
    if (live) $$('.lesson > .ex .qz:not(.done)', main).forEach(z => list.push(wholeOf(z))); else l.blocks.forEach(b => { if (b.t === 'ex') b.steps.forEach(s => [].concat(s[1]).forEach(x => { if (x && x.t === 'ask') list.push(whole(x.q)); })); });
    /* a quiz question is open until it was answered today; the one on the page counts as it stands there */
    l.quiz.forEach(q => { const id = `q:${l.id}:${q.id}`, c = S.cards[id], on = $$('.qz', main).find(x => x.dataset.rid === id); if (on) { if (!on.classList.contains('done')) list.push(wholeOf(on)); } else if (!(c && c.n && c.last === today())) list.push(whole(q)); }); return list.filter(q => q && !but.includes(q.split('\n')[0].slice(0, 60)));
  }
  const secHere = () => { let r = null; for (const h of $$('.lesson > h2', main)) if (h.getBoundingClientRect().top < Math.max(200, innerHeight * .4)) r = h; return r; };
  const lessonHere = () => lessonById(hashParts()[0]);
  const about = (l, id) => { const h = headings(l).find(x => x.id === id); return { lesson: plain(l.title), section: h ? plain(h.text) : '', context: h ? sectionText(l, id) : 'Goals of the lesson:\n' + l.goals.map(g => '- ' + source(g[0])).join('\n'), open: openOnes(l), trouble: trouble(l) }; };
  /* Where a piece of the page belongs. shut: a question that still waits for its answer */
  function place(node) {
    const e = node.nodeType === 1 ? node : node.parentElement, q = e.closest('.qz'), card = e.closest('.fc,.recall'), say = e.closest('.say'), item = q && ITEM.get(q.dataset.rid);
    const shut = say ? !!$('.why[hidden]', say) : q ? !q.classList.contains('done') : !!card && !$('.aa,.ans,.done', card), l = lessonHere();
    if (item) { const r = shut ? '' : textOf(q), b = about(item.lesson, item.sec.slice(2)); return { shut, l: item.lesson, sec: item.sec.slice(2), req: { ...b, record: r, open: r ? openOnes(item.lesson, r) : b.open } }; }
    if (l) { let id = '', box = e.closest('.quiz,.lesson'); for (const h of $$('.lesson > h2', main)) if (h === e || h.contains(e) || h.compareDocumentPosition(e) & 4) id = h.id.slice(2); const r = q && !shut ? textOf(q) : ''; const a = about(l, box && box.matches('.quiz') ? '' : id); return { shut, l, sec: id, req: { ...a, record: r, open: r ? openOnes(l, r) : a.open } }; }
    const waiting = $$('.qz:not(.done) > .q', main).map(x => wholeOf(x.parentNode));
    const a = card && $('a[href*="/s-"]', card), [lid, sid] = a ? a.getAttribute('href').slice(1).split('/s-') : [], cl = lessonById(lid);
    const [name, id] = hashParts(), lab = name === 'lab' && LABS[id], box = e.closest('article,section,.gl > div,.case') || main;
    if (cl) return { shut, l: cl, sec: sid, req: { ...about(cl, sid), record: textOf(card) } };
    return { shut, l: null, sec: '', req: { lesson: lab ? plain(lessonById(lab.lesson).title) : NAME, section: lab ? lab.title : pageTitle, context: textBut(box).slice(0, 6000), open: waiting } };
  }

  /* ---------- the answer of a model as HTML ----------
     It is text from outside: everything is escaped first, then a few signs get a meaning. No links, no pictures */
  function show(text) {
    const kept = [], put = h => '\u0001' + (kept.push(h) - 1) + '\u0002', tex = (s, b) => { try { return put(TEX(s.trim(), b)); } catch (e) { return put(`<code>${esc(s)}</code>`); } };
    const t = text.replace(/[\u0001\u0002]/g, '').replace(/```[\w+-]*\n?([^]*?)(?:```|$)/g, (_, c) => `\n\n${put(`<pre class="code" tabindex="0" aria-label="${esc(tr('Code'))}"><span class="in">${codeHTML(c)}</span></pre>`)}\n\n`)
      .replace(/\$\$([^]+?)\$\$|\\\[([^]+?)\\\]/g, (_, a, b) => tex(a || b, true)).replace(/`([^`\n]+)`/g, (_, c) => put(`<code>${esc(c)}</code>`)).replace(/\\\((.+?)\\\)/g, (_, a) => tex(a))
      .replace(/\$(?=[^\s$])((?:\\\$|[^$\n])*?[^\s$\\]|\\.)\$(?!\d)/g, (_, a) => tex(a));
    const line = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\*\*/g, '');
    return t.split(/\n\s*\n/).map(p => {
      const out = []; let list = null;
      for (const l of p.split('\n')) {
        if (!l.trim()) continue; const m = l.match(/^\s*(?:([-*•])|(\d{1,2})[.)])\s+(.*)$/);
        if (m) { const k = m[1] ? 'ul' : 'ol'; if (!list || list.k !== k) { list = { k, i: [] }; out.push(list); } list.i.push(line(m[3])); } else { list = null; out.push(line(l.replace(/^\s*#{1,6}\s+(.*)$/, '**$1**'))); }
      }
      return out.map((x, i) => typeof x === 'string' ? (typeof out[i - 1] === 'string' ? '<br>' : '<p>') + x + (typeof out[i + 1] === 'string' ? '' : '</p>') : `<${x.k}>${x.i.map(y => `<li>${y}</li>`).join('')}</${x.k}>`).join('');
    }).join('').replace(/<p>\s*(\u0001\d+\u0002)\s*<\/p>/g, (m, k) => /^<pre|display="block"/.test(kept[+k.slice(1, -1)].slice(0, 60)) ? k : m).replace(/\u0001(\d+)\u0002/g, (_, k) => kept[k] ?? '');
  }

  /* ---------- the panel beside the lesson ---------- */
  const panel = el('aside', { id: 'ai', class: 'ai', 'aria-label': tr('AI'), tabindex: -1, hidden: true }), fab = el('button', { class: 'ai-fab btn', type: 'button', hidden: true, onclick: () => held ? showProbe(held) : kept() ? reopen() : home() }, tr('Ask AI')), bar = el('div', { class: 'ai-bar', role: 'toolbar', 'aria-label': tr('Selected text'), hidden: true });
  let live = null, from = null, probing = null, held = null, sent = null;  // live: the conversation in the panel. probing: a question that the AI is preparing. held: one that waits for its answer. sent: the same, while the AI judges it
  /* on a small screen it lies over the lesson: see veil and openLayer in js/app.js */
  const away = () => { if (isOpen()) $('.x', panel).click(); }, over = on => { veil(); if (on) openLayer(away); else dropLayer(away); };
  const isOpen = () => !panel.hidden, stop = () => { if (live && live.ctl) live.ctl.abort(); };
  const paintFab = () => { fab.hidden = !way() || isOpen() || !(lessonHere() || kept() || held && held.at === location.hash); fab.textContent = held ? tr('The AI has a question for you') : kept() ? tr('Back to the AI') : tr('Ask AI'); fab.classList.toggle('primary', !!held); };
  /* × and another page only hide a conversation: the button brings it back. In another lesson, and with the next card, it is over */
  const kept = () => panel.hidden && live && !live.probe && (live.turns.length > 0 || live.asked) && (!live.home || !lessonHere() || live.home === lessonHere());
  function hide() { const had = panel.contains(document.activeElement); panel.hidden = true; document.body.classList.remove('ai-open'); dock(false); over(false); paintFab(); if (had) (from && from.isConnected && from !== document.body ? from : main).focus({ preventScroll: true }); }
  function reopen() { panel.hidden = false; document.body.classList.add('ai-open'); dock(true); over(true); paintFab(); panel.focus({ preventScroll: true }); }
  function forget() { if (panel.hidden && live && !live.probe) { stop(); live = null; panel.replaceChildren(); sent = null; } }
  function close() { forget(); if (panel.hidden) return; stop(); if (sent) { held = sent; sent = null; } const had = panel.contains(document.activeElement); panel.hidden = true; panel.replaceChildren(); live = null; document.body.classList.remove('ai-open'); dock(false); over(false); paintFab(); if (had) (from && from.isConnected && from !== document.body ? from : main).focus({ preventScroll: true }); from = null; }
  /* On a wide screen the lesson makes room for the panel. What is being read stays where it is */
  function dock(on) {
    if (document.body.classList.contains('ai-dock') === on) return; const e = $$('.lesson > *', main).find(x => x.getBoundingClientRect().bottom > 90), y = e && e.getBoundingClientRect().top;
    document.body.classList.toggle('ai-dock', on); if (e && scrollY > 40) scrollBy({ top: e.getBoundingClientRect().top - y, behavior: 'instant' });
  }
  /* quiet: it comes by itself, so it does not take the focus */
  function frame(title, kids, { quiet = false, onClose = close } = {}) {
    stop(); if (panel.hidden) from = document.activeElement; bar.hidden = true; Remind.close();
    panel.replaceChildren(el('header', {}, el('h2', {}, title), el('a', { class: 'small', href: '#settings/ai', onclick: leaveFor }, tr('Settings')), el('button', { class: 'x', type: 'button', 'aria-label': tr('Close'), onclick: onClose }, '×')), ...kids.filter(Boolean));
    panel.hidden = false; document.body.classList.add('ai-open'); dock(true); over(true); paintFab(); if (!quiet) panel.focus({ preventScroll: true });
  }
  const BY = () => tr('{0} wrote this. It can be wrong: the lesson and its sources count more.', way().by);
  const field = (label, place, go, text) => { const t = el('textarea', { class: 'inp', rows: 2, 'aria-label': label, placeholder: place, onkeydown: e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); f.requestSubmit(); } } }), f = el('form', { class: 'ai-form', onsubmit: e => { e.preventDefault(); const v = t.value.trim(); if (!v) return t.focus(); t.value = ''; go(v); } }, t, el('button', { class: 'btn sm primary', type: 'submit' }, text)); f.field = t; return f; };
  const copyBtn = req => { const b = el('button', { class: 'btn sm quiet', type: 'button', onclick: async () => { const t = aiPromptText({ ...req, lang: T.lang, long: T.long, about: T.about }); try { await navigator.clipboard.writeText(t); b.textContent = tr('Copied: paste it into your AI chat'); } catch (e) { const a = el('textarea', { class: 'inp', 'aria-label': tr('Text for your AI chat'), readonly: true }); a.value = t; b.replaceWith(a); a.select(); } } }, tr('Copy it for an AI chat')); return b; };

  /* A conversation. first: true when the AI speaks first */
  function talk(title, req, { quote = '', l = null, sec = '', then = null } = {}) {
    if (!ready()) return setup(title, req, () => talk(title, req, { quote, l, sec, then }));
    const log = el('div', { class: 'ai-log', role: 'log', 'aria-label': tr('Conversation') }), judged = req.kind === 'grade';
    const form = field(tr('Your reply'), judged ? tr('Try again, ask, or disagree…') : tr('Answer, or ask more…'), v => { log.append(el('div', { class: 'ai-me' }, v)); me.turns.push({ role: 'user', text: v }); reply(); }, tr('Send'));
    frame(title, [log, form, el('p', { class: 'ai-by small muted' }, BY())], { onClose: () => live === me ? hide() : close() });
    const me = live = { turns: [], ctl: null, asked: true, home: lessonHere() };
    if (quote) log.append(el('blockquote', {}, quote.length > 260 ? quote.slice(0, 250) + '…' : quote)); if (req.kind === 'grade') log.append(el('div', { class: 'ai-ask' }, el('p', { html: show(req.question) })), el('div', { class: 'ai-me' }, req.answer)); else if (req.kind === 'ask') log.append(el('div', { class: 'ai-me' }, req.question));
    async function reply() {
      const out = el('div', { class: 'ai-it' }, el('span', { class: 'ai-wait' }, judged ? tr('Reading your answer…') : tr('Thinking…'))), send = $('button', form), ctl = me.ctl = new AbortController(); let shown = '', tick = 0;
      const draw = () => { tick = 0; const at = log.scrollHeight - log.scrollTop - log.clientHeight < 60, { v, text } = verdict(shown); if (!text && !v) return; out.replaceChildren(...[v && el('b', { class: 'ai-v ' + v[0] }, v[1]), el('div', { html: show(text) })].filter(Boolean)); if (at) log.scrollTop = log.scrollHeight; };
      log.append(out); log.setAttribute('aria-busy', 'true'); log.scrollTop = log.scrollHeight; send.textContent = tr('Stop'); send.type = 'button'; send.onclick = () => ctl.abort();
      try {
        const text = await run({ ...req, turns: me.turns }, { signal: ctl.signal, onText: t => { shown = t; if (!tick) tick = requestAnimationFrame(draw); } }); if (tick) cancelAnimationFrame(tick); shown = text; draw(); me.turns.push({ role: 'assistant', text });
        sent = null; const { v } = verdict(text); if (v) after(v[0], out); else if (judged && me.turns.length === 1) out.append(el('p', { class: 'small muted' }, tr('No clear judgement, so nothing was recorded.')));
      } catch (e) {
        if (tick) cancelAnimationFrame(tick); if (live !== me) return; if (shown && me.turns.at(-1)?.role !== 'assistant') { draw(); me.turns.push({ role: 'assistant', text: shown }); } else if (!shown) out.replaceChildren();
        if (e.name === 'AbortError') out.append(el('p', { class: 'small muted' }, tr('Stopped.')), again(out)); else if ([401, 403].includes(e.status) && !way()?.local) { const box = connect(() => { box.remove(); out.remove(); reply(); }); out.append(el('p', { class: 'ai-err' }, e.message), box); } else out.append(el('p', { class: 'ai-err' }, e.message), again(out));
      } finally { me.ctl = null; log.removeAttribute('aria-busy'); send.textContent = tr('Send'); send.onclick = null; setTimeout(() => { send.type = 'submit'; }); }
    }
    const again = out => el('button', { class: 'link-btn', type: 'button', onclick: () => { out.remove(); if (me.turns.at(-1)?.role === 'assistant') me.turns.pop(); reply(); form.field.focus(); } }, tr('Try again'));
    /* What was not known comes back tomorrow, or as soon as the lesson enters the review. The learner has the last word.
       A right answer at once clears an older mark. After a hint it does not: the question comes back all the same */
    let undo = null, first = true;
    const after = (v, out) => {
      const start = first; first = false; if (then) return then(v); if (!sec || !l) return; const k = l.id + '/' + sec;
      if (v === 'off') { if (undo) undo(); undo = null; $$('.ai-mark', log).forEach(x => x.remove()); return; }
      if (v === 'good') { if (start && S.weak[k] < today()) { delete S.weak[k]; save(); } return; }
      if (undo) return; undo = flag(l, sec);
      const mark = el('div', { class: 'ai-mark small' }, el('p', {}, el('a', { class: 'to', href: `#${l.id}/s-${sec}`, onclick: () => { if (innerWidth <= 640) hide(); } }, tr('Reread “{0}”', plain(secName(l, sec)))), S.learn[l.id] ? tr('. Its questions come back tomorrow.') : tr('. Its questions come first when this lesson enters the review.')),
        el('button', { class: 'link-btn', type: 'button', onclick: () => { if (undo) undo(); undo = null; mark.replaceChildren(el('p', { class: 'muted', role: 'status' }, tr('Taken back: this judgement changes nothing.'))); } }, tr('This judgement is wrong')));
      out.append(mark);
    };
    reply(); return log;
  }
  /* The first line of a judgement. While it is still being written nothing is shown */
  function verdict(t) {
    const m = t.match(/^\W*VERDICT\W+(right|partly|partially|not yet|withdrawn)\b[*_”"'.!:,]*[ \t]*[–—]?[ \t]*\n?/i); if (m) return { v: { withdrawn: ['off', tr('Judgement withdrawn')], partially: ['warn', tr('Partly right')], right: ['good', tr('Right')], partly: ['warn', tr('Partly right')], 'not yet': ['bad', tr('Not yet')] }[m[1].toLowerCase()], text: t.slice(m[0].length).trim() };
    return { v: null, text: /^\W*(V|VE|VER|VERD|VERDI|VERDIC|VERDICT\b.{0,12})$/i.test(t) ? '' : t };
  }

  /* ---------- no AI connected yet ---------- */
  function setup(title, req, go) {
    frame(title, [el('div', { class: 'ai-log' }, el('p', {}, way() && !way().local ? tr('The key for {0} was not remembered, so it is gone since the page was closed. Paste it again, and tick “Remember” if you want to keep it.', way().by) : tr('Connect an AI once, and it explains, asks and answers here. Or copy the text with its context, and paste it into the chat you already use.')), copyBtn(req), el('h3', {}, tr('Connect an AI')), connect(go))]);
  }
  /* Choosing who answers. Used in the panel and in the settings. done runs when it works */
  function connect(done) {
    const box = el('div', { class: 'ai-set' }), msg = el('p', { class: 'small msg', role: 'status' }), ids = [...(LOCAL ? [] : [PLAN]), ...Object.keys(WAYS).sort((a, b) => !!WAYS[b].local - !!WAYS[a].local)];
    let id = way() ? T.who : ids.find(i => WAYS[i]?.local && state[WAYS[i].local]?.ready) || (LOCAL || HOME ? ids[0] : ids[1]);
    const who = () => selectEl(tr('Who answers'), ids.map(i => [i, i === PLAN ? tr('My Claude, Google or ChatGPT plan') : WAYS[i].name]), id, v => { id = v; msg.textContent = ''; draw(); $('select', box).focus(); });
    const draw = () => {
      if (id === PLAN) return box.replaceChildren(who(), ...planHelp());
      const w = WAYS[id], key = el('input', { class: 'inp', type: 'password', autocomplete: 'off', spellcheck: 'false', 'aria-label': tr('API key'), placeholder: keys[id] ? tr('A key is in use') : tr('Paste your API key') }), stay = el('input', { type: 'checkbox', checked: !!load(KEYS)[id] }), s = w.local && state[w.local];
      const go = async e => {
        e.preventDefault(); const v = key.value.trim(); msg.textContent = ''; if (!w.local && !v && !keys[id]) { msg.textContent = tr('Paste a key first.'); return key.focus(); }
        const was = keys[id]; if (v) { keys[id] = v; delete lists[id]; } b.disabled = true; b.textContent = tr('Checking…');
        try { const list = await listOf(id); T.who = id; if (!list.some(m => m[0] === modelOf(id))) T.model[id] = (list.find(m => w.first.includes(m[0])) || list[0] || [''])[0]; else T.model[id] = modelOf(id); if (!w.local) keepKey(id, stay.checked); keep(); paintOn(); done(); }
        catch (x) { if (v) { if (was) keys[id] = was; else delete keys[id]; } b.disabled = false; b.textContent = tr('Connect'); msg.textContent = x instanceof TypeError ? tr('No connection to {0}.', w.by) : x.message; }
      };
      const b = el('button', { class: 'btn sm primary', type: 'submit' }, tr('Connect'));
      box.replaceChildren(who(),
        el('div', {}, el('p', { class: 'small', style: 'font-weight:600' }, tr('It may ask me questions while I read')), segEl([['off', tr('Never')], ['some', tr('Now and then')], ['every', tr('After each section')]], T.ask, often, tr('How often the AI asks by itself')), el('p', { class: 'small muted' }, tr('Using the AI may involve costs.'))),
        el('form', { onsubmit: go }, ...(w.local ? [el('p', { class: 'small muted' }, state.error ? state.error : !s ? tr('Looking for the program…') : s.ready ? tr('It uses the {0} on this computer, where you are signed in. This site never sees the sign-in.', w.by) : tr('{0} is {1}.', w.by, why(s)))]
          : [key, el('label', { class: 'chk' }, stay, tr('Remember the key in this browser')), el('p', { class: 'small muted' }, tr('If not, the key is gone when you close or reload the page. If so, every page under {0} can read it: use a key with a spending limit. It goes only to {1}. ', location.host || tr('your local files'), w.by), el('a', { href: w.keysAt, target: '_blank', rel: 'noopener noreferrer' }, tr('Get a key')))]), b), msg);
    };
    draw(); if (LOCAL && !Object.keys(state).length) askState().then(() => { if (box.isConnected) draw(); }); return box;
  }
  /* A plan needs a program on this computer. A page opened from the disk, or from the web, cannot reach it: say how, instead of offering only keys */
  const HOME = location.protocol === 'file:' || /^(localhost|127\.0\.0\.1)$/.test(location.hostname), PLAN = 'plan';
  const planHelp = () => HOME ? [el('p', {}, tr('Your plan works when the site is opened in another way:')), el('ol', {}, el('li', {}, tr('Close this page and open the folder of the site.')), el('li', {}, tr('Double-click '), el('b', {}, 'Open.command'), tr(' (on Windows '), el('b', {}, 'Open.bat'), tr('). A small window appears: leave it open.'), ' ', tr('On Linux, run this in a terminal in that folder: '), el('code', {}, 'sh Open.sh')), el('li', {}, tr('In the page that opens, come back here and choose your plan.'))),
      el('p', { class: 'small muted' }, tr('You need Node, and Claude Code, Antigravity or Codex, where you are signed in. That page keeps its own progress: move yours with '), link('#progress/data', tr('a copy')), '.')]
    : [el('p', {}, tr('A plan does not work in a page on the web, only on the computer that has the folder of this site. Here you can use an API key. Or select a text, choose “Copy it for an AI chat”, and paste it into the app of your plan.'))];
  const keepKey = (id, stay) => { const o = load(KEYS); if (stay) o[id] = keys[id]; else delete o[id]; try { if (Object.keys(o).length) localStorage.setItem(KEYS, JSON.stringify(o)); else localStorage.removeItem(KEYS); } catch (e) {} };

  /* ---------- opened from the button ---------- */
  function home() {
    const l = lessonHere(); if (!l) return; const h = secHere() || $('.lesson > h2', main), quiz = h && h.id === 's-check-yourself', id = h && !quiz ? h.id.slice(2) : '', a = about(l, id), name = a.section || a.lesson, w = { l, sec: id };
    if (!ready()) return setup(tr('Ask AI'), { ...a, kind: 'explain', selection: name }, home);
    const f = field(tr('Your question'), tr('Your question…'), v => talk(tr('Ask AI'), { ...a, kind: 'ask', question: v }, w), tr('Ask'));
    frame(tr('Ask AI'), [el('div', { class: 'ai-log' }, el('p', { class: 'small muted' }, tr('About “{0}”', name)), id ? el('div', { class: 'ai-pick' }, el('button', { class: 'btn', type: 'button', onclick: () => probe(l, id) }, tr('Ask me a question')), el('button', { class: 'btn', type: 'button', onclick: () => talk(tr('Explain'), { ...a, kind: 'explain', selection: `The whole section “${name}”` }, w) }, tr('Explain it another way'))) : null), f]);
    if (!matchMedia('(pointer:coarse)').matches) f.field.focus({ preventScroll: true });           // on a phone the keyboard would cover half of it
  }

  /* ---------- questions from the AI ---------- */
  const history = id => (Array.isArray(T.asked[id]) ? T.asked[id] : []);        // [day, question, question, …] for each section
  const note = (id, q) => { T.asked[id] = [today(), ...history(id).slice(1), q].filter((x, i, a) => !i || i > a.length - 5); keep(); };
  const makeProbe = (l, sec, more) => { const id = l.id + '/' + sec; return run({ ...about(l, sec), kind: 'probe', asked: history(id).slice(1), liked: T.liked, bad: T.bad }, more).then(q => { q = q.replace(/^["“\s]+|["”\s]+$/g, '').slice(0, 600); note(id, q); return q; }); };
  /* p: { l, sec, q, auto, draft }. Closing it keeps the question, and what was typed, behind the button. Only “Not now” and “Not useful” send it away */
  function showProbe(p, itself = false) {
    const { l, sec, q, auto } = p, gone = () => { held = null; close(); };
    const skip = () => { gone(); if (!auto) return; if (++T.skips >= 3) { T.skips = 0; T.pause = today(); Remind.message(tr('The AI asks nothing more today'), tr('You sent three questions away in a row. How often it asks is up to you in '), link('#settings/ai', tr('Settings')), '.'); } keep(); };
    const vote = (k, text) => { const b = el('button', { class: 'link-btn small', type: 'button', onclick: () => { T[k] = [...T[k], q].slice(-4); keep(); if (k === 'bad') { T.skips = 0; gone(); } else b.replaceWith(el('span', { class: 'small muted' }, tr('Noted.'))); } }, text); return b; };
    const f = field(tr('Your answer'), tr('In your own words, from memory…'), v => { p.draft = v; held = null; T.skips = 0; keep(); const a = about(l, sec); setTimeout(() => { sent = p; }); talk(tr('Your answer'), { ...a, open: openOnes(l, q), kind: 'grade', question: q, answer: v }, { l, sec }); }, tr('Check my answer'));
    p.at ||= location.hash; held = p; f.field.value = p.draft || ''; f.field.addEventListener('input', () => { p.draft = f.field.value; });
    frame(tr('A question for you'), [el('div', { class: 'ai-log', role: 'status' }, el('p', { class: 'small muted' }, l === lessonHere() ? tr('About “{0}”', plain(secName(l, sec))) : tr('About “{0}”, in {1}', plain(secName(l, sec)), plain(l.title))), el('div', { class: 'ai-ask', html: show(q) })), f, el('div', { class: 'row ai-votes' }, vote('liked', tr('More like this')), vote('bad', tr('Not useful')), el('button', { class: 'link-btn small', type: 'button', onclick: skip }, tr('Not now')))], { quiet: itself });
    live = { probe: true, turns: [] }; if (!itself) f.field.focus({ preventScroll: true });
  }
  async function probe(l, sec) {
    const ctl = new AbortController(); frame(tr('A question for you'), [el('div', { class: 'ai-log' }, el('span', { class: 'ai-wait', role: 'status' }, tr('Thinking of a question…')))]); const me = live = { ctl, turns: [] };
    try { const q = await makeProbe(l, sec, { signal: ctl.signal }); if (live === me) { me.ctl = null; showProbe({ l, sec, q, auto: false }); } } catch (e) { if (live === me && e.name !== 'AbortError') $('.ai-log', panel).replaceChildren(el('p', { class: 'ai-err' }, e.message), el('button', { class: 'btn sm', type: 'button', onclick: () => probe(l, sec) }, tr('Try again'))); }
  }
  /* Called when a section has been read. True: the AI takes this pause, so no other reminder comes. Both share one clock, S.rem.at.
     It asks about the section just read or, every other time, about one of an earlier lesson that was not understood.
     On a wide screen the question opens beside the lesson, which makes room. On a smaller one it waits behind the button and covers nothing */
  const GAP = { some: 10, every: 1.5 }, started = Date.now() - 8 * 6e4, wide = matchMedia('(min-width:1400px)'); let turn = 0;
  const busy = () => document.hidden || isOpen() || Remind.open || pal.open || !pop.hidden || !bar.hidden || document.body.classList.contains('nav-open') || !!document.activeElement?.matches('textarea,select,input:not([type=range]):not([type=checkbox])');
  const fits = (l, sec) => !(history(l.id + '/' + sec)[0] >= today() - 6) && headings(l).some(h => h.id === sec) && sectionText(l, sec).split(/\s+/).length >= 40;
  const weakest = not => Object.keys(S.weak).map(k => k.split('/')).map(([a, b]) => [lessonById(a), b]).filter(([l, s]) => l && l !== not && fits(l, s))[0]
    || dueFirst().filter(i => i.lesson !== not && S.cards[i.id].miss).map(i => [i.lesson, i.sec.slice(2)]).find(([l, s]) => fits(l, s));
  const dueFirst = () => studied().sort((a, b) => strength(S.cards[a.id]) - strength(S.cards[b.id]));
  function pauseAt(here, read) {
    if (!ready() || !GAP[T.ask] || T.pause === today() || probing || held || used().auto >= cap() || Date.now() - Math.max(S.rem.at, started) < GAP[T.ask] * 6e4) return false;
    const old = turn % 2 ? weakest(here) : null, [l, sec] = old || [here, read]; if (!old && !fits(l, sec)) return false;
    turn++; S.rem.at = Date.now(); save(); const me = probing = { ctl: new AbortController() }, end = () => { if (probing === me) probing = null; };
    makeProbe(l, sec, { auto: true, signal: me.ctl.signal }).then(q => {
      if (probing !== me) return; end(); held = { l, sec, q, auto: true }; Remind.close(); paintFab(); const mine = held, until = Date.now() + 6e4;
      const wait = () => { if (held !== mine || lessonHere() !== here || !wide.matches || Date.now() > until) return; if (busy() || answering()) return setTimeout(wait, 3000); showProbe(mine, true); }; setTimeout(wait, 800);
    }).catch(e => { end(); if ([401, 403, 429].includes(e.status)) { T.pause = today(); keep(); Remind.message(tr('The AI cannot ask today'), e.message + ' ', link('#settings/ai', tr('Settings'))); } });      // any other failure stays silent: nobody asked for it
    return true;
  }
  const answering = () => !!document.activeElement?.closest('.qz');
  function leave() { if (probing) { probing.ctl.abort(); probing = null; } bar.hidden = true; if (live && !live.probe && (live.turns.length || live.asked)) { if (isOpen() && !(wayBack && innerWidth > 640)) hide(); } else if (isOpen()) close(); paintFab(); }
  /* the review goes on to the next card: what was said about the last one goes with it */
  const cardDone = () => { if (live && !live.probe && !live.home) { if (isOpen()) close(); else forget(); } paintFab(); };

  /* ---------- buttons inside the lesson: only visible while an AI is connected ---------- */
  aiTools = (kind, ...a) => {
    if (OFF) return null; const btn = (text, go, cls = 'link-btn') => el('button', { class: cls + ' ai-only', type: 'button', onclick: go }, text);
    if (kind === 'wrong') return btn(tr('Talk it through with the AI'), () => { const p = place(a[0]); talk(tr('What happened here?'), { ...p.req, record: textOf(a[0]), open: p.l ? openOnes(p.l, textOf(a[0])) : p.req.open, kind: 'talk' }, { l: p.l, sec: p.sec }); });
    /* a card of the review: write the answer first. The judgement shows the answer, the learner still grades */
    if (kind === 'card') { const it = a[0], b = btn(tr('Write it, and the AI checks it'), () => { const f = field(tr('Your answer'), tr('In your own words, from memory…'), v => { const p = about(it.lesson, it.sec.slice(2)); f.remove(); a[1].append(el('p', { class: 'ai-me' }, v)); talk(tr('Your answer'), { ...p, open: p.open.filter(x => !x.startsWith(source(it.q))), kind: 'grade', question: source(it.q), points: [source(it.a)], answer: v }, { then: a[2] }); }, tr('Check it')); b.remove(); a[1].append(f); f.field.focus(); }, 'btn'); return b; }
    if (kind === 'write') return btn(tr('The AI checks it'), () => { const q = a[1], v = a[2].value.trim(); if (!v) return a[2].focus(); const p = place(a[0]); talk(tr('Your version'), { ...p.req, open: (p.req.open || []).filter(x => !x.startsWith(source(q.q))), kind: 'grade', question: source(q.q), points: [q.solution, ...q.points.map(source)], answer: v }, { then: () => {} }); }, 'btn');
    /* after the review: a new question about the weakest section */
    if (kind === 'more') { const w = weakest(null) || dueFirst().map(i => [i.lesson, i.sec.slice(2)]).find(([l, s]) => fits(l, s)); return w ? btn(tr('A new question from the AI'), () => probe(...w), 'btn') : null; }
    if (kind === 'say') { const b = btn(tr('Write it, and the AI checks it'), () => { const f = field(tr('Your explanation'), tr('In your own words…'), v => { const p = place(f); talk(tr('Your explanation'), { ...p.req, open: (p.req.open || []).filter(x => !x.startsWith(source(a[0]))), kind: 'grade', question: source(a[0]), points: [source(a[1])], answer: v }, { l: p.l, sec: p.sec }); }, tr('Check it')); b.replaceWith(f); f.field.focus(); }); return b; }
    if (kind === 'notes') return btn(tr('The AI checks my notes'), () => { const v = a[1].value.trim(); if (!v) { a[1].placeholder = tr('Write a few lines first, then the AI can check them.'); return a[1].focus(); } const x = a[0], l = lessonById(x.lesson); talk(tr('Your explanation'), { ...about(l, x.sec), kind: 'grade', question: source(x.q), points: x.points.map(source), answer: v }, { l, sec: x.sec }); }, 'btn');
  };

  /* ---------- selected text ---------- */
  function picked() {
    const s = getSelection(); if (OFF || !s.rangeCount || s.isCollapsed) return null; const r = s.getRangeAt(0), n = r.commonAncestorContainer, e = n.nodeType === 1 ? n : n.parentElement;
    if (!main.contains(e) || e.closest('input,textarea,select,.lesson-head h1')) return null;
    const m = e.closest('math'), text = m ? `$${m.dataset.tex || m.textContent}$` : textOf(r.cloneContents()); return text.length < 2 ? null : { text: text.slice(0, 2000), node: r.startContainer, rect: r.getBoundingClientRect(), all: text.length };
  }
  let settle = 0; const drop = () => { bar.hidden = true; };
  function offer() {
    const p = picked(); if (!p || !p.rect.width) return drop(); const w = place(p.node), title = w.req.section || tr('Ask AI');
    const act = (text, go) => el('button', { type: 'button', onclick: () => { drop(); go(); } }, text);
    bar.replaceChildren(...(w.shut ? [el('span', { role: 'status' }, tr('Answer first: then the AI can explain it.'))] : [
      act(tr('Explain'), () => talk(tr('Explain'), { ...w.req, kind: 'explain', selection: p.text }, { quote: p.text, l: w.l, sec: w.sec })),
      act(tr('Ask AI'), () => { const req = { ...w.req, selection: p.text }; if (!ready()) return setup(tr('Ask AI'), { ...req, kind: 'explain' }, () => ask(req)); ask(req); })]));
    const ask = req => { const f = field(tr('Your question'), tr('What do you want to know about it?'), v => talk(tr('Ask AI'), { ...req, kind: 'ask', question: v }, { quote: p.text, l: w.l, sec: w.sec }), tr('Ask')); frame(tr('Ask AI'), [el('div', { class: 'ai-log' }, el('blockquote', {}, p.text.length > 260 ? p.text.slice(0, 250) + '…' : p.text)), f]); f.field.focus({ preventScroll: true }); };
    bar.hidden = false; const h = bar.offsetHeight, r = p.rect, below = r.bottom + 10, y = below + h > innerHeight ? Math.max(60, r.top - h - 10) : below;
    bar.style.left = clamp(r.left + r.width / 2 - bar.offsetWidth / 2, 8, document.documentElement.clientWidth - bar.offsetWidth - 8) + scrollX + 'px'; bar.style.top = y + scrollY + 'px'; bar.setAttribute('aria-label', tr('Selected text in {0}', title));
  }
  if (!OFF) {
    document.body.append(bar, fab, panel);
    document.addEventListener('selectionchange', () => { clearTimeout(settle); if (getSelection().isCollapsed) { if (!bar.contains(document.activeElement)) drop(); return; } settle = setTimeout(offer, 350); });
    bar.addEventListener('pointerdown', e => e.preventDefault());               // a press on the bar must not clear the selection
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') { if (!bar.hidden) { drop(); if (bar.contains(document.activeElement)) main.focus({ preventScroll: true }); } else if (isOpen() && pop.hidden && !pal.open && !document.body.classList.contains('nav-open')) $('.x', panel).click(); }
      if (e.key === 'Tab' && !e.shiftKey && !bar.hidden && !bar.contains(document.activeElement)) { const b = $('button', bar); if (b) { e.preventDefault(); b.focus(); } }   // from a selection made with the keyboard straight to the bar
    });
    if (LOCAL) askState();
  }

  /* ---------- its part of the settings page ---------- */
  function settings() {
    if (OFF) return null; const box = el('section', { class: 'section', id: 'ai-settings' }), row = (t, ...d) => el('div', {}, el('dt', {}, t), el('dd', {}, ...d.filter(Boolean)));
    const draw = () => {
      const on = ready(), w = way(), u = used(), rows = [], most = el('p', { class: 'small muted', role: 'status' }), count = () => { most.textContent = (cap() ? tr('At most {0} a day. ', cap()) : '') + tr('Today: {0} by itself, {1} in all.', plural(u.auto, 'question'), plural(u.all, 'request')); }; count();
      if (on) {
        const id = T.who, sel = selectEl(tr('Model'), [[modelOf(id), modelOf(id) || w.name]], modelOf(id), v => { T.model[id] = v; keep(); }), info = el('p', { class: 'small muted', role: 'status' }, tr('Asking which models you can use…'));
        listOf(id).then(list => { const has = list.some(m => m[0] === modelOf(id)); $('select', sel).replaceChildren(...[...(has ? [] : [[modelOf(id), modelOf(id) + tr(' (not offered any more)')]]), ...list].map(([v, t]) => el('option', { value: v }, t === v || !v ? t : t + (w.local ? '' : ` (${v})`)))); sel.setValue(modelOf(id)); info.textContent = tr('{0}, as {1} lists them now. Smaller ones are faster.', plural(list.length, 'model'), w.by); }).catch(e => { info.textContent = e instanceof TypeError ? tr('No connection to {0}.', w.by) : e.message; });
        rows.push(row(tr('Who answers'), el('p', {}, el('b', {}, w.name)), el('div', { class: 'row' }, el('button', { class: 'btn sm', type: 'button', onclick: () => { close(); if (!w.local) { delete keys[id]; delete lists[id]; keepKey(id, false); } T.who = ''; keep(); paintOn(); draw(); $('select', box)?.focus({ preventScroll: true }); } }, w.local ? tr('Disconnect') : tr('Disconnect and forget the key')))), row(tr('Model'), sel, info));
      } else rows.push(row(tr('Who answers'), connect(draw)));
      if (on) rows.push(row(tr('Questions while I read'), segEl([['off', tr('Never')], ['some', tr('Now and then')], ['every', tr('After each section')]], T.ask, v => { T.pause = 0; T.skips = 0; often(v); count(); }, tr('How often the AI asks by itself')), el('p', { class: 'small muted' }, tr('When you finish a section, the AI writes a question about it, or about something you missed in an earlier lesson. You answer in your own words, and it judges the answer. It never asks while you type or answer.')), most, el('p', { class: 'small muted' }, tr('Using the AI may involve costs.'))),
        row(tr('Answers'), segEl([['short', tr('Short')], ['long', tr('More detailed')]], T.long, v => { T.long = v; keep(); }, tr('Length of the answers')), el('label', { class: 'fld' }, tr('Language of the AI'), el('input', { class: 'inp', list: 'ai-langs', maxlength: 40, value: T.lang, placeholder: tr('As the lesson'), onchange: e => { T.lang = e.target.value.trim(); keep(); } })), el('datalist', { id: 'ai-langs' }, ['English', 'Italiano', 'Español', 'Français', 'Deutsch', 'Português', '中文', '日本語'].map(x => el('option', { value: x })))),
        row(tr('About me'), el('textarea', { class: 'inp', maxlength: 400, 'aria-label': tr('What the AI should know about you'), placeholder: tr('For example: I study engineering, and examples from music help me.'), onchange: e => { T.about = e.target.value.trim(); keep(); } }, T.about), el('p', { class: 'small muted' }, tr('Sent with each request, to choose examples and depth.'))));
      box.replaceChildren(el('h2', { id: 'ai-title' }, tr('AI')), el('p', { class: 'lead' }, tr('It explains what you select, asks you questions, judges your answers and talks through your mistakes. A request contains the section with its open questions, what you select and write, “About me”, what you missed lately in that lesson and the last questions of the AI. It goes only to the service you choose. Without a connection the site works as before.')), el('dl', { class: 'opts2' }, rows));
    };
    redraw = () => { if (box.isConnected) draw(); }; draw(); return box;
  }
  /* The plan for an exam: the text of the model, which readPlan in js/memory.js checks line by line */
  const plan = signal => run({ kind: 'plan', lesson: NAME, context: planFacts(), question: S.set.wish }, { signal });
  return { plan, by: () => way() ? way().by : '', off: OFF, pauseAt, leave, cardDone, get on() { return !OFF && ready(); }, settings, close, show, start: paintOn, get open() { return isOpen(); }, get waiting() { return !!held || !!probing; } };
})();
