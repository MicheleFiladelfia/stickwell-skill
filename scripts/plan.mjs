/* What course-plan.md says about a site that is about to be handed over. It reads the table of the path, the approval and the table of the checks.
   It cannot know whether a reader existed or an approval was given: it finds what the plan itself calls open, and where plan and site contradict each other */
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';

/* a cell is open when it is empty, or when it says so at its start: “pending”, “to do”, “(awaiting approval)”, “not yet”. A word further on does not count: “approved, without waiting” */
const OPEN = /^$|^[-–—?…. ]+$|^\W*(pending|to ?do|tbd|awaiting|waiting|not yet|not started|planned|in progress|open)\b/i, REASON = /^\W*(not run|not available|not needed|skipped)\b[:,]?\s*\S+(\s+\S+){2}/i;
/* a check or a state that is done in part is open too: “part 1 done, rest pending”, “half done, still to do”; “nothing pending” is not */
const PARTLY = /(?<!\b(?:no|not|nothing|none|without|longer|never)\s(?:\w+\s)?)\b(pending|tbd|awaiting|to[ -]do|todo|not yet|unfinished|in progress)\b/i, isOpen = c => OPEN.test(c) || PARTLY.test(c);
const CLOSED = /^\W*(done|ran|\d)/i;
const cells = row => row.trim().replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map(c => c.replace(/[*`]|(?<!\w)_|_(?!\w)/g, '').trim());
/* the tables of a text: [{ head: […], rows: [[…], …] }] */
const tables = text => { const out = []; let at = null; for (const l of text.split('\n')) { if (!/^\s*\|/.test(l)) { at = null; continue; } if (!at) { at = { head: cells(l), rows: [] }; out.push(at); } else if (!/^[\s|:-]+$/.test(l)) at.rows.push(cells(l)); } return out; };
const col = (tb, re) => tb.head.findIndex(h => re.test(h)), parse = text => { const t = text.replace(/<!--[^]*?-->/g, ''), ts = tables(t); return { t, way: ts.find(tb => col(tb, /^state$/i) >= 0), done: ts.find(tb => col(tb, /blind.?test/i) >= 0) }; };
const quote = c => `“${c.length > 70 ? c.slice(0, 68) + '…' : c || 'empty'}”`;
/* how many simulations a cell promises. Several are numbered, “1) a cannon 2) a table that fills”, or counted, “two simulations”; or joined, “a noise explorer + a key-recovery demo”, when each part names one; anything else is one, also “open string + fretted note; plays both”.
   Only a numbering that starts at 1 and goes on 2, 3 counts, and an item that says it is no simulation (“2) the log: a worked example instead of an animation”) does not */
const NOT_SIM = /\b(?:no|not an?|without|instead of an?)\s+(?:simulation|animation|lab)|^\W*none\b|\bworked example\b/i;
const SIM = /\b(simulat\w*|animation|lab|demo\w*|explorer|calculator|visuali[sz]\w+|player|stepper|game)\b/i;
const promised = says => { const joined = says.split(/\s\+\s|;\s/).filter(x => SIM.test(x) && !NOT_SIM.test(x)).length; const at = []; for (const m of says.matchAll(/(?:^|[\s(;,])([1-9])[.)]\s/g)) if (+m[1] === at.length + 1) at.push(m.index + m[0].length); const items = at.map((a, i) => says.slice(a, at[i + 1])), n = at.length > 1 ? [1, Math.max(1, items.filter(x => !NOT_SIM.test(x)).length)] : [], w = (says.match(/\b(two|three|four|2|3|4) (?:simulations|animations|labs)\b/i) || [])[1]; return Math.max(joined, n.length ? n[1] : 1, w ? { two: 2, three: 3, four: 4 }[w.toLowerCase()] || +w : 1, says.split(/<br\s*\/?>/i).filter(x => x.trim()).length); };

/* the plan says that nobody but the author checks: no fresh agent can be started here. Then a missing second reader is said to the user once, and is no work left */
export const authorOnly = text => { const t = String(text || '').replace(/<!--[^]*?-->/g, ''), level = t.match(/^.*\bverification level\b.*$/im); return /\bno (?:fresh|second|other) (?:agent|reviewer)|\bauthor only\b|\bonly I (?:will )?check\b/i.test(level ? level[0] : t); };
/* course-plan.md beside the site, or the only file there whose name ends in plan.md */
export const planOf = root => { const up = path.dirname(root), f = [path.join(up, 'course-plan.md'), path.join(root, 'course-plan.md')].find(f => fs.existsSync(f)); if (f) return f; const other = fs.readdirSync(up).filter(x => /plan\.md$/i.test(x)); return other.length === 1 ? path.join(up, other[0]) : undefined; };
/* the ids in the column “id” of the path: the lessons that are coming */
export const plannedIds = text => { const { way } = parse(text), k = way ? col(way, /^id$/i) : -1; return k < 0 ? [] : way.rows.map(r => r[k]).filter(Boolean); };

const row = (tb, l, LESSONS) => tb.rows.find(r => r.includes(l.id)) || tb.rows.find(r => r.slice(0, 3).some(c => c.toLowerCase().includes(l.title.toLowerCase()) || c.split(/[\s.:]+/).includes(l.id))) || tb.rows.find(r => new RegExp(`^${LESSONS.indexOf(l) + 1}\\.?(\\s|$)`).test(r[0]));
const name = (l, LESSONS) => `lesson ${LESSONS.indexOf(l) + 1}, “${l.title}”`;

/* [what is open, …]. LESSONS and LABS are those of the site. Each says which cell made it open */
export function planProblems(text, LESSONS, LABS = {}) {
  const out = [], { t, way, done } = parse(text);
  const yes = (t.match(/path approved by the user:?\**:?\s*(.*)/i) || [])[1]?.replace(/[*_`]/g, '').trim();
  if (yes === undefined) out.push('the plan does not say whether the user approved the path'); else if (OPEN.test(yes) || /^date, and what they changed/i.test(yes)) out.push(`the approval of the path is open: it says ${quote(yes)}. Write the date, or that they told you to go ahead`);
  if (!way) { if (LESSONS.length > 1) out.push('the plan has no table of the path with a column “State”'); }
  else {
    for (const l of LESSONS) { const r = row(way, l, LESSONS); if (!r) out.push(`${name(l, LESSONS)}: not in the path of the plan`); else { const s = r[col(way, /^state$/i)] || ''; if (isOpen(s) || s.split('/').length > 2) out.push(`${name(l, LESSONS)}: its state in the plan is ${quote(s)}`); } }
    /* a simulation that was promised: only its absence can be seen, not whether it is the one */
    const k = col(way, /simulation/i); if (k >= 0) for (const l of LESSONS) { const r = row(way, l, LESSONS), says = r?.[k] || ''; if (!says || /^(none|no\b|-|–|—)/i.test(says)) continue; const have = new Set(l.blocks.filter(b => b.t === 'lab').map(b => b.id)).size, want = promised(says); if (have < want) out.push(`${name(l, LESSONS)}: the plan promises ${want === 1 ? 'a simulation' : want + ' simulations'} (${quote(says)}), the lesson has ${have || 'none'}`); }
  }
  if (!done) out.push('the plan has no table of the checks (section 6)');
  else for (const l of LESSONS) {
    const r = row(done, l, LESSONS); if (!r) { out.push(`${name(l, LESSONS)}: not in the table of the checks`); continue; }
    const open = done.head.map((h, i) => [h, r[i] || '']).slice(1).filter(([, c]) => (isOpen(c) || !CLOSED.test(c)) && !REASON.test(c)); if (open.length) out.push(`${name(l, LESSONS)}: ${open.map(([h, c]) => `${h} (${quote(c)})`).join(', ')} ${open.length === 1 ? 'is' : 'are'} open in the plan. Run it, or write why it was not run`);
    const k = col(done, /second|fact/i); if (l.second && k >= 0 && (isOpen(r[k] || '') || /\bnot run\b|\bno (second|agent|reader)\b/i.test(r[k]))) out.push(`${name(l, LESSONS)}: the site tells the learner that a second reader checked the facts, and the plan says ${quote(r[k] || '')}. One of the two is wrong. Never report a reader who did not exist`);
  }
  return out;
}

/* The checks that the plan says were not run, with the reason: not work that is left, but what the user hears */
export function planGaps(text, LESSONS) {
  const { done } = parse(text); if (!done) return [];
  return LESSONS.flatMap(l => { const r = row(done, l, LESSONS); return r ? done.head.map((h, i) => [h, r[i] || '']).slice(1).filter(([, c]) => REASON.test(c) && /\b(not run|not available|skipped|no (browser|agent|second|reader|network|node))\b/i.test(c)).map(([h, c]) => ({ n: LESSONS.indexOf(l) + 1, lesson: name(l, LESSONS), check: h, cell: c })) : []; });
}
export const planNotes = (text, LESSONS) => planGaps(text, LESSONS).map(g => `${g.lesson}: ${g.check} ${quote(g.cell)}`);

/* The same fact of this computer, said once: the checks that the plan says were not run, by kind, with the lessons they concern and the reason in a
   few words. tell is the list of what the user hears; a line of the same kind (no browser, no second reader, no web) is completed, not repeated */
const KIND = [['browser', /\b(browser|chrom\w*|jsdom|headless|svg renderer|screen)/i, /not opened in a browser/], ['reader', /\b(agent|reader|reviewer|second|person|people|nobody)\b/i, /nobody but me has checked the facts/], ['web', /\b(network|web|internet|offline|online|node)\b/i, /could not be opened from here/]];
export function groupGaps(gaps, all, tell = []) {
  const kinds = new Map();
  for (const g of gaps) {
    const why = g.cell.replace(/^\W*(not run|not available|skipped)\b\W*/i, '').split(/\s*[;(—]\s*|\s+-\s+|\.\s/)[0].trim().replace(/[.,:]$/, '') || g.cell, kind = (KIND.find(([, re]) => re.test(why)) || ['other:' + why.toLowerCase()])[0];
    const k = kinds.get(kind) || kinds.set(kind, { checks: new Map(), why: new Set() }).get(kind); (k.checks.get(g.check) || k.checks.set(g.check, new Set()).get(g.check)).add(g.n); k.why.add(why);
  }
  const lessons = s => { const n = [...s].sort((a, b) => a - b); if (n.length === all && all > 1) return 'every lesson'; const runs = []; for (const x of n) { const r = runs.at(-1); if (r && x === r[1] + 1) r[1] = x; else runs.push([x, x]); } return `${n.length === 1 ? 'lesson' : 'lessons'} ${runs.map(([a, b]) => a === b ? a : b === a + 1 ? `${a}, ${b}` : `${a}–${b}`).join(', ')}`; };
  const and = x => x.length > 1 ? `${x.slice(0, -1).join(', ')} and ${x.at(-1)}` : x[0];
  for (const [kind, { checks, why }] of kinds) {
    const sets = new Map(); for (const [c, s] of checks) { const key = lessons(s); sets.set(key, [...(sets.get(key) || []), c]); }
    const said = `${[...sets].map(([where, cs]) => `${and(cs)}, in ${where}`).join('; ')} (${[...why].slice(0, 3).map(w => `“${w.length > 50 ? w.slice(0, 48) + '…' : w}”`).join(', ')}${why.size > 3 ? ', …' : ''})`;
    const at = (KIND.find(k => k[0] === kind) || [])[2], i = at ? tell.findIndex(t => at.test(t)) : -1;
    if (i >= 0) tell[i] += `. The plan records as not run: ${said}`; else tell.push(`the plan records as not run: ${said}`);
  }
  return tell;
}

/* The counts that the table of the checks gives for check_content (“0 err / 0 warn”, “0 errors, 0 open warnings”, “no warnings”), against this run.
   out: what check_content printed. A warning belongs to a lesson by its id at the start, or by its simulation. The warnings that say a reader or a source is
   missing count when the cell says so, “0 / 1 (missing second reader)”, and may be left out otherwise: “0 open warnings” fits one such warning. Accepted ones never count */
const READER = /nobody but the author has checked the facts|nobody has opened its source|nobody has tried to break it|could not be reached from Node/;
export function planCounts(text, LESSONS, LABS, out) {
  const { done } = parse(text), k = done ? col(done, /check.?content/i) : -1, alone = authorOnly(text); if (k < 0) return [];
  const lessonOf = label => { const id = label.split(/[,:]/)[0].trim(), sim = id.match(/^simulation (\S+)$/); return sim ? LABS[sim[1]]?.lesson : id; };
  const tally = new Map(LESSONS.map(l => [l.id, { e: 0, w: 0, r: 0 }]));
  for (const m of out.matchAll(/^(ERROR|WARNING) +(.*)$/gm)) { const t = tally.get(lessonOf(m[2])); if (!t) continue; if (m[1] === 'ERROR') t.e++; else if (READER.test(m[2])) t.r++; else t.w++; }
  return LESSONS.flatMap(l => {
    const r = row(done, l, LESSONS), cell = r?.[k] || '', bare = cell.replace(/\([^)]*\)/g, ' ').toLowerCase(), t = tally.get(l.id), n = s => s === 'no' ? 0 : +s;
    const pair = bare.match(/^\s*(\d+)\s*\/\s*(\d+)\b/), e = pair ? n(pair[1]) : (bare.match(/\b(\d+|no) (?:open )?err(?:or)?s?\b/) || [])[1], w = pair ? n(pair[2]) : (bare.match(/\b(\d+|no) (?:open |content )?warn(?:ing)?s?\b/) || [])[1];
    const said = [e == null ? null : n(e) === t.e, w == null ? null : n(w) === t.w + t.r || !/\b(reader|reviewer|second|fact)/i.test(cell) && n(w) === t.w || alone && (n(w) === t.w || n(w) === t.w + 1)]; if (!said.includes(false)) return [];
    return [`${name(l, LESSONS)}: the plan says ${quote(cell)} for check_content, and this run reports ${t.e} ${t.e === 1 ? 'error' : 'errors'} and ${t.w + t.r} ${t.w + t.r === 1 ? 'warning' : 'warnings'}${t.r ? ` (${t.r} for a missing reader or source)` : ''}. Copy the counts of the last run into the plan`];
  });
}

export const lessonHash = l => createHash('sha256').update(JSON.stringify({ ...l, second: undefined }, (k, v) => typeof v === 'function' ? String(v) : v)).digest('hex').slice(0, 16);
const reviewFile = (root, id, kind) => path.join(root + '-reviews', `${id}.${kind}.json`);
export const saveReview = (root, l, kind, result) => { fs.mkdirSync(root + '-reviews', { recursive: true }); fs.writeFileSync(reviewFile(root, l.id, kind), JSON.stringify({ date: new Date().toISOString().slice(0, 10), hash: lessonHash(l), result }, null, 1) + '\n'); };
const READS = [['blind', /blind/i, 'a blind test graded with blind_test.mjs --grade'], ['refute', /second|fact/i, 'an opponent given blind_test.mjs --refute']];
/* the reviews that blind_test.mjs recorded beside the site: missing ones are work left, those of an older text are said */
export function reviewGaps(root, text, LESSONS) {
  if (authorOnly(text)) return { open: [], older: [] };
  const { done } = parse(text), open = [], older = [];
  for (const l of LESSONS) {
    const r = done && row(done, l, LESSONS);
    for (const [kind, head, what] of READS) {
      const k = done ? col(done, head) : -1; if (r && k >= 0 && REASON.test(r[k] || '')) continue;
      let rec = null; try { rec = JSON.parse(fs.readFileSync(reviewFile(root, l.id, kind), 'utf8')); } catch (e) { rec = null; }
      if (!rec) open.push(`${name(l, LESSONS)}: no record of ${what}. A fresh reader runs it; where nobody can, write “not run: <reason>” in the plan`);
      else if (rec.hash !== lessonHash(l)) older.push(`${name(l, LESSONS)}: changed after ${what} on ${rec.date}`);
    }
  }
  return { open, older };
}
