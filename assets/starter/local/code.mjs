/* Local multi-language small-snippet exercise runner for stickwell sites.
   Used by local/ai.mjs (runtime /code/run) and scripts/check_content.mjs (build-time verification).
   Zero dependencies; executes each exercise in a fresh temp directory with strict timeouts.
   NOTE: Built-in runners trust exercise definitions loaded from disk (never from HTTP requests). */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { spawn, spawnSync } from 'node:child_process';

const MARK = '__SW_JSON__';
const MAX_CODE_BYTES = 32 * 1024;
const MAX_IO_BYTES = 32 * 1024;
const COMPILE_TIMEOUT_MS = 12000;
const RUN_TIMEOUT_MS = 3000;

/* Normalize language aliases */
const ALIAS = {
  js: 'js', javascript: 'js', mjs: 'js',
  ts: 'ts', typescript: 'ts',
  py: 'py', python: 'py', python3: 'py',
  sql: 'sql', sqlite: 'sql', sqlite3: 'sql',
  cpp: 'cpp', 'c++': 'cpp', cc: 'cpp', cxx: 'cpp',
  c: 'c',
  java: 'java',
  go: 'go', golang: 'go',
  rust: 'rust', rs: 'rust',
  ruby: 'ruby', rb: 'ruby',
  bash: 'bash', sh: 'bash', shell: 'bash'
};
export const normalizeLang = l => ALIAS[String(l || 'js').toLowerCase().trim()] || String(l || 'js').toLowerCase().trim();

/* ---------- binary detection ---------- */
const binCache = new Map();
function hasBin(cmd) {
  if (binCache.has(cmd)) return binCache.get(cmd);
  const res = spawnSync(process.platform === 'win32' ? 'where' : 'which', [cmd], { stdio: 'ignore' });
  const ok = res.status === 0;
  binCache.set(cmd, ok);
  return ok;
}
const pickBin = (...cmds) => cmds.find(hasBin) || null;

/* ---------- subprocess helper ---------- */
/* Keys and tokens of this computer are not the business of a snippet */
const SECRET_NAME = /KEY|TOKEN|SECRET|PASSW|CREDENTIAL|^(ANTHROPIC|CLAUDE|OPENAI|AWS|GH_|GITHUB)/i;
const cleanEnv = () => Object.fromEntries(Object.entries(process.env).filter(([k]) => !SECRET_NAME.test(k)));
/* The program and everything it started: a loop inside `go`, `bash` or a child process would otherwise go on for ever */
function killTree(child) {
  try {
    if (process.platform === 'win32') spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
    else process.kill(-child.pid, 'SIGKILL');
  } catch (e) {}
}
function execCmd(cmd, args, { cwd, timeoutMs = RUN_TIMEOUT_MS, input = undefined } = {}) {
  return new Promise(resolve => {
    let stdout = '', stderr = '', timedOut = false, done = false;
    let child;
    try {
      child = spawn(cmd, args, {
        cwd,
        detached: process.platform !== 'win32',
        stdio: [input != null ? 'pipe' : 'ignore', 'pipe', 'pipe'],
        env: { ...cleanEnv(), LC_ALL: 'C.UTF-8', PYTHONDONTWRITEBYTECODE: '1' }
      });
    } catch (e) {
      return resolve({ code: null, stdout: '', stderr: String(e.message || e), timedOut: false, missing: e.code === 'ENOENT' });
    }
    const timer = setTimeout(() => { timedOut = true; killTree(child); }, timeoutMs);
    const finish = (code, extraErr = '', missing = false) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      /* the folder of this run means nothing to the learner */
      const tidy = t => cwd ? t.split(cwd + path.sep).join('') : t;
      resolve({ code, stdout, stderr: tidy(stderr + extraErr).slice(0, MAX_IO_BYTES), timedOut, missing, limit: timeoutMs });
    };
    const append = (cur, d) => (cur + d.toString('utf8')).slice(-MAX_IO_BYTES);      // the end holds the result
    child.stdout.on('data', d => { stdout = append(stdout, d); });
    child.stderr.on('data', d => { stderr = append(stderr, d); });
    child.on('error', e => finish(null, String(e.message || e), e.code === 'ENOENT'));
    child.on('exit', () => killTree(child));
    child.on('close', code => finish(code));
    if (input != null) {
      child.stdin.on('error', () => {});
      child.stdin.end(input);
    }
  });
}

function parseMarker(stdout) {
  const lines = String(stdout || '').split(/\r?\n/);
  for (let i = lines.length - 1; i >= 0; i--) {
    const idx = lines[i].indexOf(MARK);
    if (idx >= 0) {
      try { return JSON.parse(lines[i].slice(idx + MARK.length)); } catch (e) {}
    }
  }
  return null;
}

function formatErr(res, fallback) {
  if (res.timedOut) return `Timed out after ${res.limit / 1000} seconds. Check for an infinite loop.`;
  const msg = (res.stderr || res.stdout || '').trim();
  return msg ? msg.slice(0, 1200) : fallback;
}

/* Deep equality matching JS RUNNER semantics (1e-9 float tolerance) */
function deepEqual(a, b) {
  if (typeof a === 'number' && typeof b === 'number') {
    return a === b || (Number.isNaN(a) && Number.isNaN(b)) || Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b));
  }
  if (a && b && typeof a === 'object' && typeof b === 'object') {
    if (Array.isArray(a) !== Array.isArray(b)) return false;
    const ka = Object.keys(a), kb = Object.keys(b);
    return ka.length === kb.length && ka.every(k => Object.hasOwn(b, k) && deepEqual(a[k], b[k]));
  }
  return a === b;
}

/* Same JS RUNNER used in browser Web Worker */
const JS_RUNNER = `function run({ code, tests, setup }) {
  const log = [], show = v => { if (typeof v === 'function') return 'a function'; if (typeof v === 'number' || v === undefined) return String(v); try { return JSON.stringify(v); } catch (e) { return String(v); } };
  const same = (a, b) => typeof a === 'number' && typeof b === 'number' ? a === b || (a !== a && b !== b) || Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b))
    : a && b && typeof a === 'object' && typeof b === 'object' ? Array.isArray(a) === Array.isArray(b) && Object.keys(a).length === Object.keys(b).length && Object.keys(a).every(k => same(a[k], b[k])) : a === b;
  const console = { log: (...a) => { if (log.length < 50) log.push(a.map(x => typeof x === 'string' ? x : show(x)).join(' ')); } };
  let f; try { f = new Function('console', '$call', '"use strict";' + (setup || '') + '\\n' + code + '\\n;return eval($call)'); } catch (e) { return { error: String(e) }; }
  return { log, out: tests.map(([call, want]) => { try { const got = f(console, call); return { ok: same(got, want), got: show(got) }; } catch (e) { return { ok: false, got: String(e) }; } }) };
}`;

/* ---------- C and C++ literals ---------- */
const cStr = s => JSON.stringify(String(s));
function cppLit(v, type = cppType([v])) {
  if (typeof v === 'boolean') return v ? 'true' : 'false';
  if (typeof v === 'number') return Number.isInteger(v) ? String(v) : reprFloat(v);
  if (typeof v === 'string') return `std::string(${cStr(v)})`;
  if (Array.isArray(v)) {
    if (type === '_sw_empty') return '_sw_empty{}';
    const inner = type.slice('std::vector<'.length, -1);
    return `${type}{${v.map(x => cppLit(x, inner)).join(', ')}}`;
  }
  return cStr(String(v));
}
/* one type for values that stand side by side: [[1], [2.5]] are lists of double. A list with nothing in it anywhere has no type of its own: it equals every empty list */
function cppType(all) {
  const x = all[0];
  if (all.some(Array.isArray)) { const kids = all.filter(Array.isArray).flat(); return kids.length ? `std::vector<${cppType(kids)}>` : '_sw_empty'; }
  if (typeof x === 'boolean') return 'bool';
  if (typeof x !== 'number') return 'std::string';
  return all.some(e => !Number.isInteger(e)) ? 'double' : all.some(e => Math.abs(e) > 2147483647) ? 'long long' : 'int';
}
const reprFloat = v => Number.isFinite(v) ? (Object.is(v, -0) ? '0.0' : (Number.isInteger(v) ? `${v}.0` : String(v))) : (v > 0 ? 'INFINITY' : v < 0 ? '-INFINITY' : 'NAN');
const jsonEscape = s => JSON.stringify(String(s));

/* Go, Java and Rust print each result as JSON, and it is compared here: no literal of the expected value to guess */
function judge(parsed, tests) {
  if (!parsed?.out) return parsed;
  return { ...parsed, out: parsed.out.map((o, i) => {
    const want = tests[i][1];
    let got; try { got = JSON.parse(o.got); } catch (e) { return { ok: o.got === String(want), got: o.got }; }
    if (got === null && Array.isArray(want) && !want.length) got = [];                       // an empty Go slice
    return { ok: deepEqual(got, want), got: o.got };
  }) };
}

/* ---------- built-in language runners ---------- */
async function runJS(ex, code) {
  try {
    return vm.runInNewContext(`(${JS_RUNNER})(input)`, { input: { code, tests: ex.tests, setup: ex.setup || '' } }, { timeout: RUN_TIMEOUT_MS });
  } catch (e) {
    return { error: String(e.message || e) };
  }
}

async function runTS(ex, code, dir) {
  const file = path.join(dir, 'run.ts');
  const script = `${ex.setup || ''}\n${code}\nconst __swTests: any[] = ${JSON.stringify(ex.tests)};\n` +
    `const __swSame = (a: any, b: any): boolean => typeof a === 'number' && typeof b === 'number' ? a === b || (a !== a && b !== b) || Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b)) : a && b && typeof a === 'object' && typeof b === 'object' ? Array.isArray(a) === Array.isArray(b) && Object.keys(a).length === Object.keys(b).length && Object.keys(a).every(k => __swSame(a[k], b[k])) : a === b;\n` +
    `const __swOut = __swTests.map(([call, want]) => { try { const got = eval(call); return { ok: __swSame(got, want), got: typeof got === 'string' ? JSON.stringify(got) : String(got) }; } catch (e: any) { return { ok: false, got: String(e) }; } });\n` +
    `console.log(${JSON.stringify(MARK)} + JSON.stringify({ log: [], out: __swOut }));\n`;
  fs.writeFileSync(file, script);
  let res = await execCmd('node', ['--experimental-strip-types', file], { cwd: dir, timeoutMs: COMPILE_TIMEOUT_MS });
  if (res.code !== 0 && /unknown|bad option/i.test(res.stderr) && hasBin('npx')) {
    res = await execCmd('npx', ['--no-install', 'tsx', file], { cwd: dir, timeoutMs: COMPILE_TIMEOUT_MS });
  }
  const parsed = parseMarker(res.stdout);
  if (parsed) return parsed;
  return { error: formatErr(res, `TypeScript exited with code ${res.code}.`) };
}

async function runPython(ex, code, dir) {
  const py = pickBin('python3', 'python');
  if (!py) return { error: 'python3 is not installed on this computer.', missingRuntime: true };
  const file = path.join(dir, 'run.py');
  const script = `import io, json, math, sys, contextlib
def _sw_key(k):
    # the tests are written in JavaScript, where every key is a text: {1: 2} arrives as {"1": 2}
    if k is None or isinstance(k, bool): return json.dumps(k)
    if isinstance(k, float) and k.is_integer(): return str(int(k))
    return k if isinstance(k, str) else str(k)
def _sw_eq(a, b):
    if isinstance(a, bool) or isinstance(b, bool):
        return type(a) is type(b) and a == b
    if isinstance(a, (int, float)) and isinstance(b, (int, float)):
        if math.isnan(a) and math.isnan(b): return True
        return a == b or abs(a - b) <= 1e-9 * max(1.0, abs(a), abs(b))
    if isinstance(a, (list, tuple)) and isinstance(b, (list, tuple)):
        return len(a) == len(b) and all(_sw_eq(x, y) for x, y in zip(a, b))
    if isinstance(a, dict) and isinstance(b, dict):
        m = {_sw_key(k): v for k, v in a.items()}
        return len(a) == len(b) and m.keys() == b.keys() and all(_sw_eq(m[k], b[k]) for k in m)
    if isinstance(a, set) and isinstance(b, (list, tuple, set)):
        return set(a) == set(b)
    return a == b
def _sw_show(v):
    if isinstance(v, set): return repr(sorted(v)) if all(isinstance(x, (int, float, str)) for x in v) else repr(v)
    try: return json.dumps(v)
    except Exception: return repr(v)
_sw_buf = io.StringIO()
_sw_ns = {}
_sw_setup = ${JSON.stringify(ex.setup || '')}
_sw_code = ${JSON.stringify(code)}
_sw_tests = json.loads(${JSON.stringify(JSON.stringify(ex.tests))})
_sw_err = None
try:
    with contextlib.redirect_stdout(_sw_buf):
        if _sw_setup.strip():
            exec(compile(_sw_setup, '<setup>', 'exec'), _sw_ns)
        exec(compile(_sw_code, '<solution>', 'exec'), _sw_ns)
except Exception as e:
    _sw_err = f"{type(e).__name__}: {e}"
if _sw_err is not None:
    print(${JSON.stringify(MARK)} + json.dumps({"error": _sw_err}))
else:
    _sw_out = []
    for _sw_call, _sw_want in _sw_tests:
        try:
            with contextlib.redirect_stdout(_sw_buf):
                _sw_got = eval(_sw_call, _sw_ns)
            _sw_out.append({"ok": bool(_sw_eq(_sw_got, _sw_want)), "got": _sw_show(_sw_got)})
        except Exception as e:
            _sw_out.append({"ok": False, "got": f"{type(e).__name__}: {e}"})
    _sw_log = _sw_buf.getvalue().splitlines()[:50]
    print(${JSON.stringify(MARK)} + json.dumps({"log": _sw_log, "out": _sw_out}))
`;
  fs.writeFileSync(file, script);
  const res = await execCmd(py, ['-I', file], { cwd: dir, timeoutMs: RUN_TIMEOUT_MS });
  const parsed = parseMarker(res.stdout);
  if (parsed) return parsed;
  return { error: formatErr(res, `Python exited with code ${res.code}.`) };
}

/* What sqlite3 -json prints, as objects and as lists in the order of the columns. Two columns may have the same name, “SELECT c.name, p.name”:
   JSON.parse would keep only the last one, so each key gets its place first. In rows the second one is called “name:1” */
function sqlRows(raw) {
  let k = 0; const names = [], text = raw.replace(/"(?:[^"\\]|\\.)*"(\s*:)?|\{/g, (m, key) => { if (m === '{') { k = 0; return m; } if (!key) return m; names[k] = JSON.parse(m.slice(0, -key.length)); return `"c${k++}":`; });
  const cells = JSON.parse(text).map(r => Object.values(r)), keys = []; names.forEach(n => { let x = n; for (let i = 1; keys.includes(x); i++) x = `${n}:${i}`; keys.push(x); });
  return { cells, rows: cells.map(r => Object.fromEntries(r.map((v, i) => [keys[i], v]))) };
}

async function runSQL(ex, code, dir) {
  const bin = pickBin('sqlite3');
  if (!bin) return { error: 'sqlite3 is not installed on this computer.', missingRuntime: true };
  const out = [];
  for (const [call, want] of ex.tests) {
    const query = [ex.setup || '', call && call !== 'run' && call !== 'query' ? call : '', code].filter(Boolean).join('\n;\n') + '\n;';
    const res = await execCmd(bin, ['-json', ':memory:'], { cwd: dir, timeoutMs: RUN_TIMEOUT_MS, input: query });
    if (res.timedOut) return { error: formatErr(res, 'SQL timed out.') };
    if (res.code !== 0) return { error: formatErr(res, `SQLite exited with code ${res.code}.`) };
    const raw = res.stdout.trim();
    let rows = [], cells = [];
    if (raw) {
      try { ({ rows, cells } = sqlRows(raw)); } catch (e) { return { error: `Could not parse SQL output: ${raw.slice(0, 300)}` }; }
    }
    let ok = false, gotVal = rows;
    if (Array.isArray(want)) {
      if (want.length && Array.isArray(want[0])) {
        gotVal = cells;
        ok = deepEqual(gotVal, want);
      } else if (want.length && want[0] && typeof want[0] === 'object') {
        ok = deepEqual(rows, want);
      } else if (rows.length && cells[0].length === 1) {
        gotVal = cells.map(r => r[0]);
        ok = deepEqual(gotVal, want);
      } else {
        ok = deepEqual(rows, want);
      }
    } else if (rows.length === 1 && cells[0].length === 1) {
      gotVal = cells[0][0];
      ok = deepEqual(gotVal, want);
    } else {
      ok = deepEqual(rows, want);
    }
    out.push({ ok, got: JSON.stringify(gotVal) });
  }
  return { log: [], out };
}

async function runCpp(ex, code, dir) {
  const cc = pickBin('clang++', 'g++');
  if (!cc) return { error: 'clang++ / g++ is not installed on this computer.', missingRuntime: true };
  const file = path.join(dir, 'main.cpp'), bin = path.join(dir, 'main');
  const hasIncludes = /#\s*include\b/.test(ex.setup || '') || /#\s*include\b/.test(code);
  const stdHdr = hasIncludes ? '' : '#include <iostream>\n#include <vector>\n#include <string>\n#include <cmath>\n#include <algorithm>\n#include <sstream>\n#include <map>\n#include <set>\n#include <unordered_map>\n#include <unordered_set>\n#include <utility>\n#include <type_traits>\n';
  const testLines = ex.tests.map(([call, want]) => {
    const w = cppLit(want);
    return `  { auto _sw_g = (${call}); auto _sw_w = ${w}; _sw_res.push_back({_sw_eq(_sw_g, _sw_w), _sw_str(_sw_g)}); }`;
  }).join('\n');
  const src = `${stdHdr}${ex.setup || ''}\n${code}\n
#include <iostream>
#include <sstream>
#include <string>
#include <vector>
#include <cmath>
#include <type_traits>
static std::string _sw_jesc(const std::string& s) {
  std::string o; o += '"';
  for (unsigned char c : s) {
    if (c == '"' || c == '\\\\') { o += '\\\\'; o += (char)c; }
    else if (c == '\\n') o += "\\\\n";
    else if (c == '\\r') o += "\\\\r";
    else if (c == '\\t') o += "\\\\t";
    else o += (char)c;
  }
  return o + '"';
}
template<typename T> static std::string _sw_str(const T& v) {
  if constexpr (std::is_same_v<std::decay_t<T>, bool>) return v ? "true" : "false";
  else if constexpr (std::is_same_v<std::decay_t<T>, std::string> || std::is_same_v<std::decay_t<T>, const char*>) return _sw_jesc(std::string(v));
  else if constexpr (std::is_arithmetic_v<std::decay_t<T>>) { std::ostringstream os; os << v; return os.str(); }
  else return "<value>";
}
template<typename T> static std::string _sw_str(const std::vector<T>& v) {
  std::string o = "[";
  for (size_t i = 0; i < v.size(); ++i) { if (i) o += ", "; o += _sw_str(v[i]); }
  return o + "]";
}
template<typename A, typename B> static bool _sw_eq(const A& a, const B& b) {
  if constexpr (std::is_floating_point_v<std::decay_t<A>> || std::is_floating_point_v<std::decay_t<B>>) {
    double x = (double)a, y = (double)b;
    if (std::isnan(x) && std::isnan(y)) return true;
    return x == y || std::fabs(x - y) <= 1e-9 * std::max(1.0, std::max(std::fabs(x), std::fabs(y)));
  } else if constexpr (std::is_same_v<std::decay_t<A>, std::string> || std::is_same_v<std::decay_t<A>, const char*> || std::is_same_v<std::decay_t<B>, std::string> || std::is_same_v<std::decay_t<B>, const char*>) {
    return std::string(a) == std::string(b);
  } else return a == b;
}
struct _sw_empty {};
template<typename A> static bool _sw_eq(const std::vector<A>& a, const _sw_empty&) { return a.empty(); }
template<typename A, typename B> static bool _sw_eq(const std::vector<A>& a, const std::vector<B>& b) {
  if (a.size() != b.size()) return false;
  for (size_t i = 0; i < a.size(); ++i) if (!_sw_eq(a[i], b[i])) return false;
  return true;
}
int main() {
  std::vector<std::pair<bool, std::string>> _sw_res;
${testLines}
  std::cout << "\\n${MARK}{\\"log\\":[],\\"out\\":[";
  for (size_t i = 0; i < _sw_res.size(); ++i) {
    if (i) std::cout << ",";
    std::cout << "{\\"ok\\":" << (_sw_res[i].first ? "true" : "false") << ",\\"got\\":" << _sw_jesc(_sw_res[i].second) << "}";
  }
  std::cout << "]}\\n";
  return 0;
}
`;
  fs.writeFileSync(file, src);
  const comp = await execCmd(cc, ['-std=c++20', '-O1', file, '-o', bin], { cwd: dir, timeoutMs: COMPILE_TIMEOUT_MS });
  if (comp.code !== 0) return { error: formatErr(comp, 'C++ compilation failed.') };
  const run = await execCmd(bin, [], { cwd: dir, timeoutMs: RUN_TIMEOUT_MS });
  const parsed = parseMarker(run.stdout);
  if (parsed) return parsed;
  return { error: formatErr(run, `Program exited with code ${run.code}.`) };
}

async function runC(ex, code, dir) {
  const cc = pickBin('clang', 'gcc');
  if (!cc) return { error: 'clang / gcc is not installed on this computer.', missingRuntime: true };
  const file = path.join(dir, 'main.c'), bin = path.join(dir, 'main');
  if (ex.tests.some(([, want]) => !['number', 'boolean', 'string'].includes(typeof want))) return { error: 'A C test expects a number, a boolean or a string. For a list, test one element or a sum.' };
  const checks = ex.tests.map(([call, want], i) => {
    if (typeof want === 'boolean') return `  { bool _g = (${call}); printf("${i > 0 ? ',' : ''}{\\"ok\\":%s,\\"got\\":\\"%s\\"}", (_g == ${want}) ? "true" : "false", _g ? "true" : "false"); }`;
    if (typeof want === 'string') return `  { const char* _g = (${call}); int _ok = _g && strcmp(_g, ${cStr(want)}) == 0; printf("${i > 0 ? ',' : ''}{\\"ok\\":%s,\\"got\\":", _ok ? "true" : "false"); _sw_jesc(_g ? _g : "null"); printf("}"); }`;
    if (typeof want === 'number' && !Number.isInteger(want)) {
      return `  { double _g = (double)(${call}); double _w = ${reprFloat(want)}; int _ok = (_g == _w) || (fabs(_g - _w) <= 1e-9 * fmax(1.0, fmax(fabs(_g), fabs(_w)))); printf("${i > 0 ? ',' : ''}{\\"ok\\":%s,\\"got\\":\\"%.10g\\"}", _ok ? "true" : "false", _g); }`;
    }
    return `  { long long _g = (long long)(${call}); long long _w = ${Number(want)}LL; printf("${i > 0 ? ',' : ''}{\\"ok\\":%s,\\"got\\":\\"%lld\\"}", (_g == _w) ? "true" : "false", _g); }`;
  }).join('\n');
  const src = `#include <stdio.h>\n#include <stdlib.h>\n#include <string.h>\n#include <stdbool.h>\n#include <math.h>\n${ex.setup || ''}\n${code}\n
static void _sw_jesc(const char* s) {
  putchar('"');
  for (; *s; ++s) {
    if (*s == '"' || *s == '\\\\') printf("\\\\%c", *s);
    else if (*s == '\\n') printf("\\\\n");
    else if (*s == '\\t') printf("\\\\t");
    else putchar(*s);
  }
  putchar('"');
}
int main(void) {
  printf("\\n${MARK}{\\"log\\":[],\\"out\\":[");
${checks}
  printf("]}\\n");
  return 0;
}
`;
  fs.writeFileSync(file, src);
  const comp = await execCmd(cc, ['-std=c17', '-O1', file, '-lm', '-o', bin], { cwd: dir, timeoutMs: COMPILE_TIMEOUT_MS });
  if (comp.code !== 0) return { error: formatErr(comp, 'C compilation failed.') };
  const run = await execCmd(bin, [], { cwd: dir, timeoutMs: RUN_TIMEOUT_MS });
  const parsed = parseMarker(run.stdout);
  if (parsed) return parsed;
  return { error: formatErr(run, `Program exited with code ${run.code}.`) };
}

async function runRuby(ex, code, dir) {
  const rb = pickBin('ruby');
  if (!rb) return { error: 'ruby is not installed on this computer.', missingRuntime: true };
  const file = path.join(dir, 'run.rb');
  const script = `require 'json'\n${ex.setup || ''}\n${code}\n` +
    `tests = JSON.parse(${JSON.stringify(JSON.stringify(ex.tests))})\n` +
    `def _sw_eq(a, b)\n  return (a == b || (a - b).abs <= 1e-9 * [1.0, a.abs, b.abs].max) if a.is_a?(Numeric) && b.is_a?(Numeric)\n` +
    `  return a.size == b.size && a.zip(b).all? { |x, y| _sw_eq(x, y) } if a.is_a?(Array) && b.is_a?(Array)\n` +
    `  if a.is_a?(Hash) && b.is_a?(Hash)\n    m = a.map { |k, v| [k.to_s, v] }.to_h\n    return a.size == b.size && b.all? { |k, v| m.key?(k) && _sw_eq(m[k], v) }\n  end\n  a == b\nend\n` +
    `out = tests.map do |call, want|\n  begin\n    got = eval(call)\n    { ok: !!_sw_eq(got, want), got: got.inspect }\n  rescue StandardError => e\n    { ok: false, got: e.to_s }\n  end\nend\n` +
    `puts ${JSON.stringify(MARK)} + JSON.generate({ log: [], out: out })\n`;
  fs.writeFileSync(file, script);
  const res = await execCmd(rb, [file], { cwd: dir, timeoutMs: RUN_TIMEOUT_MS });
  const parsed = parseMarker(res.stdout);
  if (parsed) return parsed;
  return { error: formatErr(res, `Ruby exited with code ${res.code}.`) };
}

async function runBash(ex, code, dir) {
  const bash = pickBin('bash');
  if (!bash) return { error: 'bash is not installed on this computer.', missingRuntime: true };
  const file = path.join(dir, 'user.sh');
  fs.writeFileSync(file, `${ex.setup || ''}\n${code}\n`);
  const syn = await execCmd(bash, ['-n', file], { cwd: dir, timeoutMs: RUN_TIMEOUT_MS });
  if (syn.code !== 0) return { error: formatErr(syn, 'Shell syntax error.') };
  const out = [];
  for (const [call, want] of ex.tests) {
    const res = await execCmd(bash, ['-c', `source ${JSON.stringify(file)} && ${call}`], { cwd: dir, timeoutMs: RUN_TIMEOUT_MS });
    if (res.timedOut) return { error: formatErr(res, 'Shell command timed out.') };
    const got = res.stdout.replace(/\r?\n$/, '');
    if (typeof want === 'boolean') {
      const ok = (res.code === 0) === want;
      out.push({ ok, got: res.code === 0 ? 'true (exit 0)' : `false (exit ${res.code})` });
    } else {
      const ok = res.code === 0 && got === String(want);
      out.push({ ok, got: res.code === 0 ? got : (res.stderr.trim() || `exit ${res.code}`) });
    }
  }
  return { log: [], out };
}

async function runJava(ex, code, dir) {
  const javac = pickBin('javac'), java = pickBin('java');
  if (!javac || !java) return { error: 'javac / java is not installed on this computer.', missingRuntime: true };
  const file = path.join(dir, 'Main.java');
  const checks = ex.tests.map(([call]) =>
    `    try { Object _g = (${call}); _out.add("{\\"ok\\":false,\\"got\\":" + _swStr(_swVal(_g)) + "}"); } catch (Throwable _e) { _out.add("{\\"ok\\":false,\\"got\\":" + _swStr(_e.toString()) + "}"); }`
  ).join('\n');
  const src = `import java.util.*;\n${ex.setup || ''}\n${code}\nclass _SWDriver {\n` +
    `  static String _swStr(String s) { StringBuilder o = new StringBuilder("\\""); for (char c : s.toCharArray()) { if (c == '"' || c == '\\\\') o.append('\\\\').append(c); else if (c < 32) o.append(String.format("\\\\u%04x", (int) c)); else o.append(c); } return o.append('"').toString(); }\n` +
    `  static String _swVal(Object o) {\n` +
    `    if (o == null || o instanceof Boolean || o instanceof Number) return String.valueOf(o);\n` +
    `    List<String> p = new ArrayList<>();\n` +
    `    if (o.getClass().isArray()) { for (int i = 0; i < java.lang.reflect.Array.getLength(o); i++) p.add(_swVal(java.lang.reflect.Array.get(o, i))); return "[" + String.join(",", p) + "]"; }\n` +
    `    if (o instanceof Iterable) { for (Object x : (Iterable<?>) o) p.add(_swVal(x)); return "[" + String.join(",", p) + "]"; }\n` +
    `    if (o instanceof Map) { for (Map.Entry<?, ?> e : ((Map<?, ?>) o).entrySet()) p.add(_swStr(String.valueOf(e.getKey())) + ":" + _swVal(e.getValue())); return "{" + String.join(",", p) + "}"; }\n` +
    `    return _swStr(o.toString());\n  }\n` +
    `  public static void main(String[] args) {\n    List<String> _out = new ArrayList<>();\n${checks}\n    System.out.println("\\n${MARK}{\\"log\\":[],\\"out\\":[" + String.join(",", _out) + "]}");\n  }\n}\n`;
  fs.writeFileSync(file, src);
  const comp = await execCmd(javac, [file], { cwd: dir, timeoutMs: COMPILE_TIMEOUT_MS });
  if (comp.code !== 0) return { error: formatErr(comp, 'Java compilation failed.') };
  const run = await execCmd(java, ['-cp', dir, '_SWDriver'], { cwd: dir, timeoutMs: RUN_TIMEOUT_MS });
  const parsed = parseMarker(run.stdout);
  if (parsed) return judge(parsed, ex.tests);
  return { error: formatErr(run, `Java exited with code ${run.code}.`) };
}

async function runGo(ex, code, dir) {
  const go = pickBin('go');
  if (!go) return { error: 'go is not installed on this computer.', missingRuntime: true };
  const file = path.join(dir, 'main.go'), bin = path.join(dir, 'main');
  const checks = ex.tests.map(([call]) => `  { _b, _ := json.Marshal(${call}); _out = append(_out, _swRes{Got: string(_b)}) }`).join('\n');
  const own = /^\s*package\s+/m.test(ex.setup || '') || /^\s*package\s+/m.test(code);
  const pkg = own ? '' : 'package main\nimport ("encoding/json"; "fmt"; "math")\n';
  const src = `${pkg}${ex.setup || ''}\n${code}\n${own ? '' : 'var _ = math.Abs\n'}type _swRes struct { Ok bool \`json:"ok"\`; Got string \`json:"got"\` }\n` +
    `func main() { _out := []_swRes{}\n${checks}\n  _b, _ := json.Marshal(map[string]any{"log": []string{}, "out": _out}); fmt.Println("\\n${MARK}" + string(_b)) }\n`;
  fs.writeFileSync(file, src);
  /* compiled first, so that the limit of a run is the limit of the learner's program */
  const comp = await execCmd(go, ['build', '-o', bin, file], { cwd: dir, timeoutMs: COMPILE_TIMEOUT_MS });
  if (comp.code !== 0) return { error: formatErr(comp, 'Go compilation failed.') };
  const res = await execCmd(bin, [], { cwd: dir, timeoutMs: RUN_TIMEOUT_MS });
  const parsed = parseMarker(res.stdout);
  if (parsed) return judge(parsed, ex.tests);
  return { error: formatErr(res, `Go exited with code ${res.code}.`) };
}

async function runRust(ex, code, dir) {
  const rustc = pickBin('rustc');
  if (!rustc) return { error: 'rustc is not installed on this computer.', missingRuntime: true };
  const file = path.join(dir, 'main.rs'), bin = path.join(dir, 'main');
  /* the Debug form of numbers, booleans, strings and vectors is JSON */
  const checks = ex.tests.map(([call]) => `  { let _g = ${call}; _out.push(format!("{:?}", _g)); }`).join('\n');
  const src = `${ex.setup || ''}\n${code}\nfn _sw_esc(s: &str) -> String { s.replace('\\\\', "\\\\\\\\").replace('"', "\\\\\\"").replace('\\n', "\\\\n") }\nfn main() {\n  let mut _out: Vec<String> = Vec::new();\n${checks}\n  let parts: Vec<String> = _out.iter().map(|g| format!("{{\\"ok\\":false,\\"got\\":\\"{}\\"}}", _sw_esc(g))).collect();\n  println!("\\n${MARK}{{\\"log\\":[],\\"out\\":[{}]}}", parts.join(","));\n}\n`;
  fs.writeFileSync(file, src);
  const comp = await execCmd(rustc, ['--edition', '2021', file, '-o', bin], { cwd: dir, timeoutMs: COMPILE_TIMEOUT_MS });
  if (comp.code !== 0) return { error: formatErr(comp, 'Rust compilation failed.') };
  const run = await execCmd(bin, [], { cwd: dir, timeoutMs: RUN_TIMEOUT_MS });
  const parsed = parseMarker(run.stdout);
  if (parsed) return judge(parsed, ex.tests);
  return { error: formatErr(run, `Program exited with code ${run.code}.`) };
}

/* Custom runner via SITE.runners[lang] + optional ex.harness containing {{CODE}} */
async function runCustom(ex, code, dir, spec) {
  if (!spec || !Array.isArray(spec.run) || !spec.run.length) {
    return { error: `No runner configured for language “${ex.lang}”. Add SITE.runners.${ex.lang} in js/content/site.js.`, missingRuntime: true };
  }
  const cmd0 = spec.run[0];
  if (!hasBin(cmd0)) return { error: `${cmd0} is not installed on this computer.`, missingRuntime: true };
  const ext = spec.ext ? (spec.ext.startsWith('.') ? spec.ext : '.' + spec.ext) : '.txt';
  const file = path.join(dir, 'main' + ext), bin = path.join(dir, 'main');
  const body = ex.harness ? ex.harness.replace('{{CODE}}', () => code).replace('{{TESTS}}', () => JSON.stringify(ex.tests)) : `${ex.setup || ''}\n${code}\n`;
  fs.writeFileSync(file, body);
  const sub = arr => arr.map(x => String(x).replaceAll('{file}', file).replaceAll('{bin}', bin).replaceAll('{dir}', dir));
  if (Array.isArray(spec.compile) && spec.compile.length) {
    const [cc, ...args] = sub(spec.compile);
    const comp = await execCmd(cc, args, { cwd: dir, timeoutMs: COMPILE_TIMEOUT_MS });
    if (comp.code !== 0) return { error: formatErr(comp, `${cc} compilation failed.`) };
  }
  const [rc, ...rargs] = sub(spec.run);
  const run = await execCmd(rc, rargs, { cwd: dir, timeoutMs: RUN_TIMEOUT_MS });
  const parsed = parseMarker(run.stdout);
  if (parsed) return parsed;
  const outLines = run.stdout.split(/\r?\n/);
  const pf = outLines.filter(l => /^(PASS|FAIL)\s+\d+/.test(l));
  if (pf.length) {
    const out = ex.tests.map((_, i) => {
      const m = pf.find(l => new RegExp(`^(PASS|FAIL)\\s+${i}(?:\\s|$)`).test(l));
      if (!m) return { ok: false, got: 'no output' };
      const ok = m.startsWith('PASS');
      return { ok, got: m.replace(/^(PASS|FAIL)\s+\d+\s*/, '') || (ok ? 'ok' : 'failed') };
    });
    return { log: [], out };
  }
  if (run.code !== 0 || run.timedOut) return { error: formatErr(run, `${rc} exited with code ${run.code}.`) };
  return { error: `Runner for “${ex.lang}” produced no ${MARK} or PASS/FAIL output.` };
}

const BUILTINS = { js: runJS, ts: runTS, py: runPython, sql: runSQL, cpp: runCpp, c: runC, java: runJava, go: runGo, rust: runRust, ruby: runRuby, bash: runBash };

export async function runExercise(ex, userCode, runners = {}) {
  ex = { ...ex, tests: (ex.tests || []).map(t => t.slice(0, 2)) };      // the third part of a test is for the learner to read, not for the program
  const code = String(userCode ?? '');
  if (Buffer.byteLength(code, 'utf8') > MAX_CODE_BYTES) return { error: 'Code is too long (max 32 KB).' };
  const lang = normalizeLang(ex.lang);
  if (runners && runners[lang]) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sw-code-'));
    try { return await runCustom({ ...ex, lang }, code, dir, runners[lang]); }
    finally { try { fs.rmSync(dir, { recursive: true, force: true }); } catch (e) {} }
  }
  const fn = BUILTINS[lang];
  if (!fn) return { error: `No runner configured for language “${lang}”. Add SITE.runners.${lang} in js/content/site.js.`, missingRuntime: true };
  if (lang === 'js') return await fn(ex, code);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sw-code-'));
  try { return await fn(ex, code, dir); }
  finally { try { fs.rmSync(dir, { recursive: true, force: true }); } catch (e) {} }
}

export function availableRuntimes(runners = {}) {
  const res = {
    js: true,
    ts: hasBin('node'),
    py: !!pickBin('python3', 'python'),
    sql: !!pickBin('sqlite3'),
    cpp: !!pickBin('clang++', 'g++'),
    c: !!pickBin('clang', 'gcc'),
    java: !!(pickBin('javac') && pickBin('java')),
    go: !!pickBin('go'),
    rust: !!pickBin('rustc'),
    ruby: !!pickBin('ruby'),
    bash: !!pickBin('bash')
  };
  for (const [k, spec] of Object.entries(runners || {})) {
    res[normalizeLang(k)] = !!(spec && Array.isArray(spec.run) && spec.run[0] && hasBin(spec.run[0]));
  }
  return res;
}

/* Load all make exercises from a starter site folder into a Map keyed by deterministic id. */
export function collectExercises(root) {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const skip = /^js\/(look|memory|remind|ai-prompt|ai|settings|app|labs)\.js$/;
  const files = [...html.matchAll(/<script src="([^"]+)"/g)].map(m => m[1]).filter(f => !/^https?:/.test(f) && !skip.test(f));
  const noop = () => {}, store = { getItem: () => null, setItem: noop, removeItem: noop };
  const ctx = vm.createContext({
    console: { ...console, error: noop },
    localStorage: store, addEventListener: noop,
    matchMedia: () => ({ matches: false, addEventListener: noop }),
    location: { hash: '' }, setTimeout, clearTimeout,
    document: { documentElement: { dataset: {} }, addEventListener: noop, querySelector: () => null, querySelectorAll: () => [] }
  });
  for (const f of files) {
    const p = path.join(root, f);
    if (fs.existsSync(p)) vm.runInContext(fs.readFileSync(p, 'utf8'), ctx, { filename: f });
  }
  const { SITE, LESSONS, CASES } = vm.runInContext('({ SITE, LESSONS, CASES })', ctx);
  const exercises = new Map();
  const put = (id, q) => {
    if (q && q.make != null) {
      exercises.set(id, { id, lang: normalizeLang(q.lang), make: q.make, tests: q.tests || [], setup: q.setup || '', harness: q.harness || '', solution: q.solution || '' });
    }
  };
  for (const l of LESSONS || []) {
    (l.blocks || []).forEach((b, i) => { if (b.t === 'ask' && b.q?.make != null) put(`b:${l.id}:${i}`, b.q); });
    (l.quiz || []).forEach(q => put(`q:${l.id}:${q.id}`, q));
  }
  for (const c of CASES || []) {
    (c.steps || []).forEach((q, i) => put(`c:${c.id}:${i}`, q));
  }
  return { exercises, runners: SITE.runners || {} };
}
