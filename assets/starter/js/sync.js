/* Optional zero-backend sync between devices using a secret GitHub Gist.
   Never contacts GitHub until the learner pastes a personal access token (Gists: Read & write).
   One secret Gist (stickwell-progress.json) can hold progress for multiple Stickwell sites keyed by SITE.key.
   Note: secret Gists are unlisted, not private — anyone with the Gist URL can read it. */
'use strict';

const SYNC = (() => {
  const STORE = KEY + '-sync', FILE = 'stickwell-progress.json', API = 'https://api.github.com/gists';
  const readCfg = () => { try { const o = JSON.parse(localStorage.getItem(STORE)); return o && typeof o === 'object' ? { token: String(o.token || ''), gistId: String(o.gistId || ''), auto: !!o.auto, lastAt: +o.lastAt || 0 } : { token: '', gistId: '', auto: false, lastAt: 0 }; } catch (e) { return { token: '', gistId: '', auto: false, lastAt: 0 }; } };
  let cfg = readCfg(), busy = false, note = '', timer = 0, syncingSave = false, epoch = 0, activeCtl = null;
  const keep = () => { try { if (cfg.token || cfg.gistId) localStorage.setItem(STORE, JSON.stringify(cfg)); else localStorage.removeItem(STORE); } catch (e) {} };
  const fire = () => dispatchEvent(new Event('sync-change'));
  const headers = token => ({ Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'Content-Type': 'application/json' });
  const cleanId = s => String(s || '').trim().replace(/^https?:\/\/gist\.github\.com\/(?:[^/]+\/)?([a-f0-9]+).*$/i, '$1');
  const fmtTime = ms => ms ? new Date(ms).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';

  async function req(url, opts) {
    let res;
    try { res = await fetch(url, opts); }
    catch { throw new Error('Could not reach GitHub. Check your connection.'); }
    const data = await res.json().catch(() => null);
    if (res.status === 429 || (res.status === 403 && (res.headers?.get?.('x-ratelimit-remaining') === '0' || /rate limit/i.test(data?.message || '')))) throw new Error('GitHub rate limit reached. Try again in a few minutes.');
    if (res.status === 401 || res.status === 403) throw new Error('GitHub refused this token. Check that it has Gists (Read & write) permission.');
    if (res.status === 404) throw new Error('Gist not found. Check the Gist ID, or leave it empty to create a new secret Gist.');
    if (!res.ok) throw new Error(data?.message || `GitHub returned ${res.status}.`);
    return data;
  }

  /* Keep remote entries that this copy of the site does not know (e.g. newer lessons or questions on another device) */
  function preserveUnknown(prev, local) {
    const out = { app: KEY, ...local };
    if (!prev || typeof prev !== 'object' || Array.isArray(prev)) return out;
    const keepMap = (k, known) => {
      if (!prev[k] || typeof prev[k] !== 'object' || Array.isArray(prev[k])) return;
      const merged = { ...(out[k] || {}) };
      for (const [id, v] of Object.entries(prev[k])) if (!known(id) && !(id in merged)) merged[id] = v;
      out[k] = merged;
    };
    const hasLesson = id => !!lessonById(id);
    keepMap('cards', id => ITEM.has(id));
    for (const k of ['done', 'doneAt', 'learn', 'seen', 'quiz', 'read', 'pos']) keepMap(k, hasLesson);
    keepMap('cases', id => CASES.some(x => x.id === id));
    keepMap('tried', id => CASES.some(x => x.id === id));
    keepMap('exams', id => EXAMS.some(x => x.id === id));
    keepMap('explain', id => EXPLAIN.some(x => x.id === id));
    keepMap('weak', k => { const l = lessonById(k.split('/')[0]); return !!l && headings(l).some(h => k === l.id + '/' + h.id); });
    return out;
  }

  async function now({ silent = false } = {}) {
    if (busy) return { ok: false, error: 'Sync already in progress.' };
    const token = cfg.token.trim(), gistId = cleanId(cfg.gistId);
    if (!token) { const error = 'Paste a GitHub token first.'; if (!silent) { note = error; fire(); } return { ok: false, error }; }
    const myEpoch = epoch, ctl = new AbortController();
    activeCtl = ctl; busy = true; if (!silent) { note = 'Syncing…'; fire(); }
    try {
      let all = {}, merged = 0, created = false;
      if (gistId) {
        const g = await req(`${API}/${encodeURIComponent(gistId)}`, { headers: headers(token), cache: 'no-store', signal: ctl.signal });
        if (epoch !== myEpoch) return { ok: false, error: 'Disconnected.' };
        const f = g.files && g.files[FILE];
        let rawText = f && f.content ? f.content : '';
        if (f && f.truncated && f.raw_url) {
          let rRaw;
          try { rRaw = await fetch(f.raw_url, { cache: 'no-store', signal: ctl.signal }); }
          catch (err) { if (err.name === 'AbortError') throw err; throw new Error('Could not reach GitHub. Check your connection.'); }
          if (epoch !== myEpoch) return { ok: false, error: 'Disconnected.' };
          if (!rRaw.ok) throw new Error(`Could not load full ${FILE} from Gist (${rRaw.status}).`);
          rawText = await rRaw.text();
        }
        if (rawText) {
          let parsed;
          try { parsed = JSON.parse(rawText); }
          catch { throw new Error(`The file ${FILE} in that Gist is not valid JSON.`); }
          if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error(`The file ${FILE} in that Gist must be a JSON object.`);
          all = parsed;
        }
        const prevRemote = all[KEY];
        if (prevRemote) {
          syncingSave = true;
          try {
            const r = mergeProgress(prevRemote, (here, there) => !silent && confirm(`Keep the synced exam date (${there}) instead of ${here}?`));
            merged = r.n;
          } finally { syncingSave = false; }
          if (typeof refreshCounts === 'function') refreshCounts();
        }
        all[KEY] = preserveUnknown(prevRemote, S);
        await req(`${API}/${encodeURIComponent(gistId)}`, {
          method: 'PATCH', headers: headers(token), signal: ctl.signal,
          body: JSON.stringify({ files: { [FILE]: { content: JSON.stringify(all, null, 1) } } })
        });
        if (epoch !== myEpoch) return { ok: false, error: 'Disconnected.' };
        cfg.gistId = gistId;
      } else {
        all[KEY] = { app: KEY, ...S };
        const g = await req(API, {
          method: 'POST', headers: headers(token), signal: ctl.signal,
          body: JSON.stringify({ description: 'Stickwell learning progress (secret Gist sync)', public: false, files: { [FILE]: { content: JSON.stringify(all, null, 1) } } })
        });
        if (epoch !== myEpoch) return { ok: false, error: 'Disconnected.' };
        cfg.gistId = g.id;
        created = true;
      }
      cfg.lastAt = Date.now(); keep();
      note = created ? `Secret Gist created (${cfg.gistId}). Paste this ID on your other device.`
        : merged ? `Synced at ${fmtTime(cfg.lastAt)} (${merged} updated from your other device).`
        : `Synced at ${fmtTime(cfg.lastAt)}.`;
      return { ok: true, merged, created, gistId: cfg.gistId };
    } catch (e) {
      if (epoch !== myEpoch) return { ok: false, error: 'Disconnected.' };
      note = e.message || 'Sync failed.';
      return { ok: false, error: note };
    } finally {
      if (epoch === myEpoch) { busy = false; activeCtl = null; fire(); }
    }
  }

  /* Debounced auto-sync after local progress saves, and on tab return */
  const schedule = () => {
    if (syncingSave || !cfg.auto || !cfg.token || !cfg.gistId) return;
    clearTimeout(timer);
    timer = setTimeout(() => { if (navigator.onLine !== false) now({ silent: true }); }, 15000);
  };
  if (typeof onSaveHooks !== 'undefined') onSaveHooks.push(schedule);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && cfg.auto && cfg.token && cfg.gistId && Date.now() - cfg.lastAt > 60000 && navigator.onLine !== false) now({ silent: true });
  });
  addEventListener('online', () => {
    if (cfg.auto && cfg.token && cfg.gistId && Date.now() - cfg.lastAt > 30000) now({ silent: true });
  });
  /* Sync config changed or disconnected in another tab: drop stale in-memory token immediately */
  addEventListener('storage', e => {
    if (e.key !== STORE && e.key !== null) return;
    cfg = readCfg();
    clearTimeout(timer);
    if (!cfg.token && !cfg.gistId) {
      epoch++;
      if (activeCtl) { activeCtl.abort(); activeCtl = null; }
      busy = false;
      note = 'Disconnected in another tab.';
    }
    fire();
  });

  function settings() {
    const box = el('section', { class: 'section', id: 'sync' });
    const tokInp = el('input', { class: 'inp', type: 'password', autocomplete: 'off', spellcheck: 'false', value: cfg.token, 'aria-label': 'GitHub token', placeholder: 'github_pat_… or ghp_…', oninput: () => { cfg.token = tokInp.value.trim(); keep(); draw(); } });
    const idInp = el('input', { class: 'inp', type: 'text', autocomplete: 'off', spellcheck: 'false', value: cfg.gistId, 'aria-label': 'Gist ID', placeholder: 'Leave empty to create a new secret Gist', oninput: () => { cfg.gistId = cleanId(idInp.value); keep(); draw(); } });
    const status = el('p', { class: 'small', role: 'status' });
    const syncBtn = el('button', { class: 'btn primary', type: 'button', onclick: async () => { cfg.token = tokInp.value.trim(); cfg.gistId = cleanId(idInp.value); keep(); await now(); idInp.value = cfg.gistId; } }, 'Sync now');
    const copyBtn = el('button', { class: 'btn sm quiet', type: 'button', onclick: async () => { if (!cfg.gistId) return; try { await navigator.clipboard.writeText(cfg.gistId); copyBtn.textContent = 'Copied'; setTimeout(() => { copyBtn.textContent = 'Copy ID'; }, 1400); } catch (e) {} } }, 'Copy ID');
    const discBtn = el('button', { class: 'link-btn', type: 'button', onclick: () => { epoch++; if (activeCtl) { activeCtl.abort(); activeCtl = null; } busy = false; clearTimeout(timer); cfg = { token: '', gistId: '', auto: false, lastAt: 0 }; note = 'Disconnected.'; keep(); tokInp.value = ''; idInp.value = ''; draw(); } }, 'Disconnect');
    const autoSeg = segEl([['off', 'Manual only'], ['on', 'Automatic']], cfg.auto ? 'on' : 'off', v => { cfg.auto = v === 'on'; keep(); if (cfg.auto && cfg.token && cfg.gistId) schedule(); }, 'Automatic sync');
    const draw = () => {
      if (document.activeElement !== tokInp) tokInp.value = cfg.token;
      if (document.activeElement !== idInp) idInp.value = cfg.gistId;
      syncBtn.disabled = busy;
      tokInp.disabled = busy;
      idInp.disabled = busy;
      copyBtn.hidden = !cfg.gistId;
      discBtn.hidden = !cfg.token && !cfg.gistId;
      status.textContent = note || (cfg.lastAt ? `Last synced at ${fmtTime(cfg.lastAt)}.` : 'Not synced yet.');
      $$('button', autoSeg).forEach((b, i) => b.setAttribute('aria-pressed', String((i === 1) === cfg.auto)));
    };
    box.append(
      el('h2', {}, 'Sync across devices'),
      el('p', { class: 'lead' }, 'Optional. Keep your progress in sync between computer and phone using a secret GitHub Gist — one Gist works for all your Stickwell sites. A secret Gist is unlisted, not private: anyone with its URL can read it, and it includes your written answers and notes.'),
      el('dl', { class: 'opts2' },
        setRow('GitHub token', tokInp, el('p', { class: 'small muted' }, 'Create a fine-grained token on GitHub with only Gists (Read & write) permission. Stored only in this browser, never exported with your progress.')),
        setRow('Gist ID', el('div', { class: 'row' }, idInp, copyBtn), el('p', { class: 'small muted' }, 'Leave empty on your first device to create a secret Gist automatically, then paste that ID on your other device.')),
        setRow('Auto-sync', autoSeg, el('p', { class: 'small muted' }, 'Syncs quietly after you study and when you return to this tab.')),
        setRow('Action', el('div', { class: 'row' }, syncBtn, discBtn), status)
      )
    );
    draw();
    addEventListener('sync-change', draw);
    onLeave(() => removeEventListener('sync-change', draw));
    return box;
  }

  return { now, settings, get configured() { return !!(cfg.token && cfg.gistId); } };
})();
