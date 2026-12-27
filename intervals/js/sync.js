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
  const fmtTime = ms => ms ? new Date(ms).toLocaleTimeString(UI_LOCALE, { hour: '2-digit', minute: '2-digit' }) : '';

  async function req(url, opts) {
    let res;
    try { res = await fetch(url, opts); }
    catch { throw new Error(tr('Could not reach GitHub. Check your connection.')); }
    const data = await res.json().catch(() => null);
    if (res.status === 429 || (res.status === 403 && (res.headers?.get?.('x-ratelimit-remaining') === '0' || /rate limit/i.test(data?.message || '')))) throw new Error(tr('GitHub rate limit reached. Try again in a few minutes.'));
    if (res.status === 401 || res.status === 403) throw new Error(tr('GitHub refused this token. Check that it has Gists (Read & write) permission.'));
    if (res.status === 404) throw new Error(tr('Gist not found. Check the Gist ID, or leave it empty to create a new secret Gist.'));
    if (!res.ok) throw new Error(data?.message || tr('GitHub returned {0}.', res.status));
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
    if (busy) return { ok: false, error: tr('Sync already in progress.') };
    const token = cfg.token.trim(), gistId = cleanId(cfg.gistId);
    if (!token) { const error = tr('Paste a GitHub token first.'); if (!silent) { note = error; fire(); } return { ok: false, error }; }
    const myEpoch = epoch, ctl = new AbortController();
    activeCtl = ctl; busy = true; if (!silent) { note = tr('Syncing…'); fire(); }
    try {
      let all = {}, merged = 0, created = false;
      if (gistId) {
        const g = await req(`${API}/${encodeURIComponent(gistId)}`, { headers: headers(token), cache: 'no-store', signal: ctl.signal });
        if (epoch !== myEpoch) return { ok: false, error: tr('Disconnected.') };
        const f = g.files && g.files[FILE];
        let rawText = f && f.content ? f.content : '';
        if (f && f.truncated && f.raw_url) {
          let rRaw;
          try { rRaw = await fetch(f.raw_url, { cache: 'no-store', signal: ctl.signal }); }
          catch (err) { if (err.name === 'AbortError') throw err; throw new Error(tr('Could not reach GitHub. Check your connection.')); }
          if (epoch !== myEpoch) return { ok: false, error: tr('Disconnected.') };
          if (!rRaw.ok) throw new Error(tr('Could not load all of {0} from the Gist ({1}).', FILE, rRaw.status));
          rawText = await rRaw.text();
        }
        if (rawText) {
          let parsed;
          try { parsed = JSON.parse(rawText); }
          catch { throw new Error(tr('The file {0} in that Gist is not valid JSON.', FILE)); }
          if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error(tr('The file {0} in that Gist must be a JSON object.', FILE));
          all = parsed;
        }
        const prevRemote = all[KEY];
        if (prevRemote) {
          syncingSave = true;
          try {
            const r = mergeProgress(prevRemote, (here, there) => !silent && confirm(tr('Keep the synced exam date ({0}) instead of {1}?', there, here)));
            merged = r.n;
          } finally { syncingSave = false; }
          if (typeof refreshCounts === 'function') refreshCounts();
        }
        all[KEY] = preserveUnknown(prevRemote, S);
        await req(`${API}/${encodeURIComponent(gistId)}`, {
          method: 'PATCH', headers: headers(token), signal: ctl.signal,
          body: JSON.stringify({ files: { [FILE]: { content: JSON.stringify(all, null, 1) } } })
        });
        if (epoch !== myEpoch) return { ok: false, error: tr('Disconnected.') };
        cfg.gistId = gistId;
      } else {
        all[KEY] = { app: KEY, ...S };
        const g = await req(API, {
          method: 'POST', headers: headers(token), signal: ctl.signal,
          body: JSON.stringify({ description: 'Stickwell learning progress (secret Gist sync)', public: false, files: { [FILE]: { content: JSON.stringify(all, null, 1) } } })
        });
        if (epoch !== myEpoch) return { ok: false, error: tr('Disconnected.') };
        cfg.gistId = g.id;
        created = true;
      }
      cfg.lastAt = Date.now(); keep();
      note = created ? tr('Secret Gist created ({0}). Paste this ID on your other device.', cfg.gistId)
        : merged ? tr('Synced at {0} ({1} updated from your other device).', fmtTime(cfg.lastAt), merged)
        : tr('Synced at {0}.', fmtTime(cfg.lastAt));
      return { ok: true, merged, created, gistId: cfg.gistId };
    } catch (e) {
      if (epoch !== myEpoch) return { ok: false, error: tr('Disconnected.') };
      note = e.message || tr('Sync failed.');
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
      note = tr('Disconnected in another tab.');
    }
    fire();
  });

  function settings() {
    return el('section', { class: 'section', id: 'sync' },
      el('h2', {}, tr('Sync across devices')),
      el('p', { class: 'lead' }, tr('Sync is not available in this demo website.')),
      el('p', { class: 'small muted' }, tr('In a site you generate with Stickwell, you can sync your progress between computer and phone using a secret GitHub Gist.')));
  }

  return { now, settings, get configured() { return !!(cfg.token && cfg.gistId); } };
})();
