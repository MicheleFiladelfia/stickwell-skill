#!/usr/bin/env node
/* Opens this site on your own computer and lets its AI use a program that you have already signed in to:
   Claude Code (claude), Antigravity (agy) or Codex (codex).         node local/ai.mjs
   Options:  --port 4321   --no-open

   - You sign in inside those programs, in their own way. This file never asks for, reads or stores a password, key or token:
     it only starts the program, as you would in a terminal, and passes on what it prints.
   - Only this computer can reach it (127.0.0.1), and only the page that it opened: other sites, and pages without the
     cookie of this start, get an error. The page sends the fields of js/ai-prompt.js, not a free prompt.
   - The programs run in an empty folder, without tools, and file names after @ are defused: a text on the page cannot make
     them read files or run commands.
   For your own use. Before you give a site to others, read section 6 of references/ai.md in the skill. */
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import crypto from 'node:crypto';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { collectExercises, runExercise, availableRuntimes } from './code.mjs';

/* A site is code, and node:vm is not a security boundary: a function handed to the site leads back to Node through its constructor.
   So the program starts itself again with no code from strings outside the site's own context, and lets the site add nothing to the
   shared prototypes (an added `shell` or `env` would reach the next spawn). This narrows the way out, it is not a sandbox */
const NO_EVAL = '--disallow-code-generation-from-strings';
if (!process.execArgv.includes(NO_EVAL)) {
  const r = spawnSync(process.execPath, [NO_EVAL, ...process.execArgv, ...process.argv.slice(1)], { stdio: 'inherit' });
  process.exit(r.status ?? 1);
}
for (const o of [Object, Function, Array, String]) Object.preventExtensions(o.prototype);

const ROOT = fs.realpathSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'));
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const { aiPrompt, aiPromptText } = vm.runInNewContext(read('js/ai-prompt.js') + ';({ aiPrompt, aiPromptText })');
const SITE = vm.runInNewContext(read('js/content/site.js') + ';({ name: SITE.name, key: SITE.key })');
let codeData = { exercises: new Map(), runners: {} };
try { codeData = collectExercises(ROOT); } catch (e) { console.error('Could not load coding exercises:', e.message); }

/* The progress is saved for an address, so each site keeps its own port for ever */
const arg = k => { const i = process.argv.indexOf(k); return i < 0 ? null : process.argv[i + 1]; };
const PORT = Number(arg('--port')) || 42000 + [...SITE.key].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 5000, 7);
const HOST = `127.0.0.1:${PORT}`, ORIGIN = `http://${HOST}`, COOKIE = `ai${PORT}`, SECRET = crypto.randomBytes(24).toString('hex');
const EMPTY = fs.mkdtempSync(path.join(os.tmpdir(), 'site-ai-'));
/* macOS: ChatGPT.app bundles codex-cli outside the default PATH; append as a fallback so a standalone codex still wins */
if (process.platform === 'darwin') {
  const macCodex = '/Applications/ChatGPT.app/Contents/Resources/codex-cli/bin';
  if (fs.existsSync(path.join(macCodex, 'codex')) && !(process.env.PATH || '').split(path.delimiter).includes(macCodex)) {
    process.env.PATH = (process.env.PATH ? process.env.PATH + path.delimiter : '') + macCodex;
  }
}

/* ---------- the three programs ---------- */
/* Runs a short command and gives back { code, out }. code is null when the program is not installed */
const quick = (cmd, args, ms = 15000) => new Promise(done => {
  let out = '', p; try { p = spawn(cmd, args, { cwd: EMPTY, stdio: ['ignore', 'pipe', 'ignore'] }); } catch (e) { return done({ code: null, out: '' }); }
  const t = setTimeout(() => p.kill(), ms); p.stdout.on('data', d => { out += d; }); p.on('error', () => { clearTimeout(t); done({ code: null, out: '' }); }); p.on('close', code => { clearTimeout(t); done({ code: code ?? 1, out }); });
});
const DENY = JSON.stringify({ toolPermission: 'strict', allowNonWorkspaceAccess: false, permissions: { allow: [], ask: [], deny: ['command(*)', 'unsandboxed(*)', 'read_file(*)', 'write_file(*)', 'read_url(*)', 'execute_url(*)', 'mcp(*)'] } });
/* Everything in Codex that could touch the computer. Only names that the installed version knows are passed on */
const CODEX_OFF = 'shell_tool unified_exec code_mode_host apps plugins hooks browser_use browser_use_external computer_use in_app_browser image_generation view_image multi_agent goals sleep_tool tool_suggest skill_mcp_dependency_install workspace_dependencies memories'.split(' ');
let codexOff = [];

/* args: the command line. input: what goes to the program. text(o): the new text in one line of its output, whole(o): the complete answer, bad(o): an error */
const PROGRAMS = {
  claude: {
    cmd: 'claude', signIn: 'claude auth login', signedIn: ['auth', 'status'],
    models: async () => [['', 'Default of Claude Code'], ['haiku', 'Haiku, latest'], ['sonnet', 'Sonnet, latest'], ['opus', 'Opus, latest'], ['fable', 'Fable, latest']],
    args: (m, p) => ['-p', '--safe-mode', '--tools', '', '--strict-mcp-config', '--disable-slash-commands', '--no-chrome', '--no-session-persistence', '--effort', 'low', '--output-format', 'stream-json', '--include-partial-messages', '--verbose', '--system-prompt', p.system, ...(m ? ['--model', m] : [])],
    input: r => aiPromptText(r, false),
    text: o => o.type === 'stream_event' && o.event?.delta?.type === 'text_delta' ? o.event.delta.text : '',
    whole: o => o.type === 'result' && !o.is_error ? o.result : '',
    bad: o => o.type === 'result' && (o.is_error || (o.subtype && o.subtype !== 'success')) ? String(o.result || o.subtype) : ''
  },
  agy: {
    cmd: 'agy', signIn: 'agy', signedIn: ['login', '--status'],
    models: async () => [['', 'Default of Antigravity'], ...(await quick('agy', ['models'])).out.split('\n').map(l => (l.replace(/\x1b\[[\d;]*m/g, '').match(/\b(?:gemini|claude|gpt)-[\w.-]+/) || [])[0]).filter((x, i, a) => x && a.indexOf(x) === i).map(x => [x, x])],
    args: m => ['--input-format', 'stream-json', '--output-format', 'stream-json', '--sandbox', '--settings', DENY, ...(m ? ['--model', m] : [])],
    input: r => JSON.stringify({ event: 'user', message: { role: 'user', content: aiPromptText(r) } }) + '\n',
    text: o => { const s = o.step_update || o.payload || o; return o.event === 'step_update' && s.step_type === 'agent_response' ? s.text_delta || '' : ''; },
    whole: o => { const s = o.result && typeof o.result === 'object' ? o.result : o.payload || o; return o.event === 'result' && s.status === 'SUCCESS' ? s.response || '' : ''; },
    bad: o => { const s = o.result && typeof o.result === 'object' ? o.result : o.payload || o; return o.event === 'result' && s.status !== 'SUCCESS' ? String(s.error?.message || s.error || s.status) : ''; }
  },
  codex: {
    cmd: 'codex', signIn: 'codex login', signedIn: ['login', 'status'],
    models: async () => {
      const known = (await quick('codex', ['features', 'list'])).out.split('\n').filter(l => !/\bremoved\b/.test(l)).map(l => l.split(/\s+/)[0]); codexOff = CODEX_OFF.filter(f => known.includes(f));
      let list = []; try { list = JSON.parse((await quick('codex', ['debug', 'models'])).out).models.filter(m => m.visibility === 'list').map(m => [m.slug, m.display_name || m.slug]); } catch (e) {}
      return [['', 'Default of Codex'], ...list];
    },
    refuse: () => codexOff.includes('shell_tool') ? '' : 'This version of Codex does not let its command tool be switched off. Update Codex.',
    args: m => ['exec', '--ignore-user-config', '--ignore-rules', '--ephemeral', '--skip-git-repo-check', '--sandbox', 'read-only', '--web-search', 'disabled', '--no-subagents', ...codexOff.flatMap(f => ['--disable', f]), '--effort', 'low', '--color', 'never', '--json', ...(m ? ['--model', m] : []), '-'],
    input: r => aiPromptText(r),
    text: o => o.type === 'item.completed' && o.item?.type === 'agent_message' ? o.item.text + '\n\n' : '',
    whole: () => '',
    bad: o => o.type === 'turn.failed' ? String(o.error?.message || 'the turn failed') : ''
  }
};
let known = null, knownAt = 0;
const status = () => {                                        // asked again after half a minute: you may have signed in meanwhile
  if (known && Date.now() - knownAt < 30000) return known; knownAt = Date.now();
  return known = Promise.all(Object.entries(PROGRAMS).map(async ([id, p]) => {
    const { code } = await quick(p.cmd, p.signedIn);
    if (code !== 0) return { id, ready: false, why: code == null ? 'not installed' : `not signed in: run “${p.signIn}” in a terminal`, models: [] };
    const models = await p.models(), no = p.refuse ? p.refuse() : ''; return { id, ready: !no, why: no, models };
  }));
};

/* Claude Code and Antigravity read a file by themselves when a prompt contains @ and its path, even without tools. A lesson, or
   something pasted into a question, could name any file: so the programs get another sign for @, and the answer gets @ back. */
const quiet = s => s.replaceAll('@', '＠'), loud = s => s.replaceAll('＠', '@');

let running = 0;
async function ask(req, res) {
  let size = 0; const parts = [];
  for await (const d of req) { size += d.length; if (size > 100000) return end(res, 413, 'Too long.'); parts.push(d); }
  let b, prompt, input; try { b = JSON.parse(Buffer.concat(parts)); prompt = aiPrompt(b.req); } catch (e) { return end(res, 400, 'Not a question that this program knows.'); }
  const p = Object.hasOwn(PROGRAMS, b.way) ? PROGRAMS[b.way] : null, s = p && (await status()).find(x => x.id === b.way);
  if (!p) return end(res, 400, 'Unknown program.'); if (!s.ready) return end(res, 409, s.why);
  if (!s.models.some(m => m[0] === (b.model || ''))) return end(res, 400, 'This model is not in the list of the program. Choose another one in Settings.');
  if (running >= 2) return end(res, 429, 'Two answers are already being written.');
  input = quiet(p.input(b.req)); prompt.system = quiet(prompt.system); running++;
  res.writeHead(200, { ...SAFE, 'content-type': 'application/x-ndjson; charset=utf-8', 'cache-control': 'no-store' });
  const say = o => { if (!res.writableEnded) res.write(JSON.stringify(o) + '\n'); };
  const child = spawn(p.cmd, p.args(b.model || '', prompt), { cwd: EMPTY, stdio: ['pipe', 'pipe', 'pipe'] });
  let rest = '', got = false, wrong = '', log = '', over = false;
  const BAD_FLAG = /\b(?:unknown|unrecognized|invalid|unexpected|unsupported)\s+(?:option|flag|argument)\b|flag provided but not defined|no such option/i;
  const line = l => { let o; try { o = JSON.parse(l); } catch (e) { return; } const t = p.text(o), w = p.whole(o), x = p.bad(o); if (t) { got = true; say({ text: loud(t) }); } if (w && !got) { got = true; say({ text: loud(w) }); } if (x) wrong = x; };
  const finish = code => {
    if (over) return; over = true; running--; clearTimeout(timer); clearTimeout(hard); if (rest) line(rest);
    if (wrong || !got) {
      const flagLine = !wrong && log.split('\n').find(l => BAD_FLAG.test(l))?.trim().slice(0, 180);
      const err = wrong || (flagLine ? `${p.cmd} rejected a command-line flag (${flagLine}). Your installed ${p.cmd} version may have changed its flags: update ${p.cmd} or update the site engine (scripts/update_site.mjs).` : log.trim().split('\n').pop()?.slice(0, 300) || `${p.cmd} ended without an answer (${code}).`);
      say({ error: err });
    }
    res.end();
  };
  let hard; const stop = () => { child.kill(); hard = setTimeout(() => child.kill('SIGKILL'), 3000); }, timer = setTimeout(() => { wrong = 'No answer within three minutes.'; stop(); }, 180000);
  child.stdout.setEncoding('utf8'); child.stdout.on('data', d => { const ls = (rest + d).split('\n'); rest = ls.pop(); ls.forEach(line); });
  child.stderr.setEncoding('utf8'); child.stderr.on('data', d => { log = (log + d).slice(-2000); });
  child.on('error', e => { wrong = String(e.message); finish(null); }); child.on('close', finish);
  child.stdin.on('error', () => {}); child.stdin.end(input);
  res.on('close', () => { if (!over) stop(); });
}

/* ---------- the site ---------- */
const TYPES = { html: 'text/html', js: 'text/javascript', mjs: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', json: 'application/json', webmanifest: 'application/manifest+json', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', avif: 'image/avif', woff2: 'font/woff2', mp3: 'audio/mpeg', mp4: 'video/mp4', pdf: 'application/pdf', txt: 'text/plain', md: 'text/plain', csv: 'text/csv' };
const SAFE = { 'x-content-type-options': 'nosniff', 'cross-origin-resource-policy': 'same-origin', 'cross-origin-opener-policy': 'same-origin', 'content-security-policy': "frame-ancestors 'none'", 'referrer-policy': 'no-referrer' };
const end = (res, code, text, more = {}) => { if (!res.headersSent) res.writeHead(code, { ...SAFE, 'content-type': 'text/plain; charset=utf-8', ...more }); res.end(text); };
function file(url, res) {
  let rel; try { rel = decodeURIComponent(url.pathname); } catch (e) { return end(res, 400, 'Bad address.'); }
  if (rel.endsWith('/')) rel += 'index.html';
  const p = path.join(ROOT, rel); let real; try { real = fs.realpathSync(p); } catch (e) { return end(res, 404, 'Not found.'); }
  if (!real.startsWith(ROOT + path.sep) || path.relative(ROOT, real).split(path.sep).some(x => x.startsWith('.')) || !fs.statSync(real).isFile()) return end(res, 404, 'Not found.');
  const type = TYPES[path.extname(real).slice(1).toLowerCase()] || 'application/octet-stream'; let body = fs.readFileSync(real);
  if (real === path.join(ROOT, 'index.html')) body = body.toString().replace(/<meta charset[^>]*>/i, m => m + '\n<meta name="ai-local" content="1">');
  res.writeHead(200, { ...SAFE, 'content-type': /^(text|application\/(json|manifest))/.test(type) ? type + '; charset=utf-8' : type, 'cache-control': 'no-cache' }); res.end(body);
}
let codeRunning = 0;
async function runCodeReq(req, res) {
  let size = 0; const parts = [];
  for await (const d of req) { size += d.length; if (size > 65536) return end(res, 413, 'Too long.'); parts.push(d); }
  let b; try { b = JSON.parse(Buffer.concat(parts)); } catch (e) { return end(res, 400, 'Bad JSON.'); }
  const id = typeof b.id === 'string' ? b.id : '', ex = codeData.exercises.get(id);
  if (!ex || ex.lang === 'js') return end(res, 404, 'Unknown exercise.');          // JavaScript runs in the page, never in this process
  if (codeRunning >= 2) return end(res, 429, 'Two snippets are already running.');
  codeRunning++;
  try {
    const out = await runExercise(ex, typeof b.code === 'string' ? b.code : '', codeData.runners);
    return end(res, 200, JSON.stringify(out), { 'content-type': 'application/json', 'cache-control': 'no-store' });
  } finally { codeRunning--; }
}

const same = (a, b) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && crypto.timingSafeEqual(x, y); };
function checkLocalAuth(req, res) {
  const mine = (req.headers.cookie || '').split(/;\s*/).some(c => c.startsWith(COOKIE + '=') && same(c.slice(COOKIE.length + 1), SECRET)), from = req.headers['sec-fetch-site'];
  if ((req.headers.origin && req.headers.origin !== ORIGIN) || (from && from !== 'same-origin') || req.headers['x-ai'] !== '1') { end(res, 403, 'Only the page of this program can ask.'); return false; }
  if (!mine) { end(res, 401, 'Open the site with the link that the program printed in the terminal.'); return false; }
  return true;
}
const server = http.createServer((req, res) => {
  /* the name in the request must be ours: a foreign domain that points to 127.0.0.1 is turned away */
  if (req.headers.host === `localhost:${PORT}` && req.method === 'GET') return end(res, 302, '', { location: ORIGIN + '/' });
  if (req.headers.host !== HOST) return end(res, 403, 'Wrong address.');
  let url; try { url = new URL(req.url, ORIGIN); } catch (e) { return end(res, 400, 'Bad address.'); }
  const k = url.searchParams.get('k');
  if (req.method === 'GET' && url.pathname === '/' && k) return same(k, SECRET) ? end(res, 302, '', { location: '/', 'set-cookie': `${COOKIE}=${SECRET}; HttpOnly; SameSite=Strict; Path=/` }) : end(res, 302, '', { location: '/' });
  if (url.pathname.startsWith('/ai/')) {
    if (!checkLocalAuth(req, res)) return;
    if (req.method === 'GET' && url.pathname === '/ai/status') return status().then(s => end(res, 200, JSON.stringify(s), { 'content-type': 'application/json', 'cache-control': 'no-store' }));
    if (req.method === 'POST' && url.pathname === '/ai/ask' && req.headers.origin === ORIGIN && /^application\/json/.test(req.headers['content-type'] || '')) return ask(req, res).catch(e => { end(res, 500, 'The program failed: ' + e.message); });
    return end(res, 404, 'Not found.');
  }
  if (url.pathname.startsWith('/code/')) {
    if (!checkLocalAuth(req, res)) return;
    if (req.method === 'GET' && url.pathname === '/code/status') return end(res, 200, JSON.stringify(availableRuntimes(codeData.runners)), { 'content-type': 'application/json', 'cache-control': 'no-store' });
    if (req.method === 'POST' && url.pathname === '/code/run' && req.headers.origin === ORIGIN && /^application\/json/.test(req.headers['content-type'] || '')) return runCodeReq(req, res).catch(e => { end(res, 500, 'The runner failed: ' + e.message); });
    return end(res, 404, 'Not found.');
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') return end(res, 405, 'Not allowed.');
  file(url, res);
});
server.on('error', e => { console.error(e.code === 'EADDRINUSE' ? `Port ${PORT} is taken: the site is probably open already in another terminal. With --port you can choose another one, but your progress is saved separately for each port.` : e.message); process.exit(1); });
server.listen(PORT, '127.0.0.1', async () => {
  const start = `${ORIGIN}/?k=${SECRET}`;
  console.log(`${SITE.name}\n\n  ${start}\n\nKeep this window open while you study. Ctrl C ends it.\n`);
  for (const s of await status()) console.log(`  ${PROGRAMS[s.id].cmd.padEnd(7)} ${s.ready ? 'ready' : s.why}`);
  for (const [v, who] of [['ANTHROPIC_API_KEY', 'Claude Code'], ['ANTHROPIC_AUTH_TOKEN', 'Claude Code'], ['CODEX_API_KEY', 'Codex'], ['GEMINI_API_KEY', 'Antigravity']]) if (process.env[v]) console.log(`\n  ${v} is set in this terminal: ${who} may use and bill it instead of your plan. To avoid that, run “unset ${v}” and start again.`);
  if (!process.argv.includes('--no-open')) { const [c, ...a] = process.platform === 'darwin' ? ['open', start] : process.platform === 'win32' ? ['explorer', start] : ['xdg-open', start]; try { spawn(c, a, { stdio: 'ignore', detached: true }).on('error', () => {}).unref(); } catch (e) {} }
});
const bye = () => { try { fs.rmSync(EMPTY, { recursive: true, force: true }); } catch (e) {} process.exit(0); };
process.on('SIGINT', bye); process.on('SIGTERM', bye);
