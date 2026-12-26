/* What course-plan.md says about a site that is about to be handed over. It reads the table of the path, the approval and the table of the checks.
   It cannot know whether a reader existed or an approval was given: it finds what the plan itself calls open, and where plan and site contradict each other */
import fs from 'node:fs';
import path from 'node:path';

const OPEN = /^$|^[-–—?…. ]+$|\b(pending|to ?do|tbd|awaiting|waiting|not yet|planned|in progress|open)\b/i, REASON = /\b(because|not run|not available|no (browser|agent|second|reader|network|node)|reason|skipped|only)\b[:,]?\s*\S+(\s+\S+){2}/i;
const cells = row => row.trim().replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map(c => c.replace(/[*`]|(?<!\w)_|_(?!\w)/g, '').trim());
/* the tables of a text: [{ head: […], rows: [[…], …] }] */
const tables = text => { const out = []; let at = null; for (const l of text.split('\n')) { if (!/^\s*\|/.test(l)) { at = null; continue; } if (!at) { at = { head: cells(l), rows: [] }; out.push(at); } else if (!/^[\s|:-]+$/.test(l)) at.rows.push(cells(l)); } return out; };

/* course-plan.md beside the site, or the only file there whose name ends in plan.md */
export const planOf = root => { const up = path.dirname(root), f = [path.join(up, 'course-plan.md'), path.join(root, 'course-plan.md')].find(f => fs.existsSync(f)); if (f) return f; const other = fs.readdirSync(up).filter(x => /plan\.md$/i.test(x)); return other.length === 1 ? path.join(up, other[0]) : undefined; };

/* [what is open, …]. LESSONS and LABS are those of the site */
export function planProblems(text, LESSONS, LABS = {}) {
  const out = [], t = text.replace(/<!--[^]*?-->/g, ''), ts = tables(t), col = (tb, re) => tb.head.findIndex(h => re.test(h)), name = l => `lesson ${LESSONS.indexOf(l) + 1}, “${l.title}”`;
  const yes = (t.match(/path approved by the user:?\**:?\s*(.*)/i) || [])[1]?.replace(/[*_`]/g, '').trim();
  if (yes === undefined) out.push('the plan does not say whether the user approved the path'); else if (OPEN.test(yes) || /^date, and what they changed/i.test(yes)) out.push(`the approval of the path is open: “${yes.slice(0, 60) || 'empty'}”. Write the date, or that they told you to go ahead`);
  const row = (tb, l) => tb.rows.find(r => r.includes(l.id)) || tb.rows.find(r => r.slice(0, 3).some(c => c.toLowerCase().includes(l.title.toLowerCase()) || c.split(/[\s.:]+/).includes(l.id))) || tb.rows.find(r => new RegExp(`^${LESSONS.indexOf(l) + 1}\\.?(\\s|$)`).test(r[0]));
  const way = ts.find(tb => col(tb, /^state$/i) >= 0), done = ts.find(tb => col(tb, /blind.?test/i) >= 0);
  if (!way) { if (LESSONS.length > 1) out.push('the plan has no table of the path with a column “State”'); }
  else {
    for (const l of LESSONS) { const r = row(way, l); if (!r) out.push(`${name(l)}: not in the path of the plan`); else { const s = r[col(way, /^state$/i)] || ''; if (OPEN.test(s) || s.split('/').length > 2) out.push(`${name(l)}: its state in the plan is “${s || 'empty'}”`); } }
    /* a simulation that was promised: only its absence can be seen, not whether it is the one */
    const k = col(way, /simulation/i); if (k >= 0) for (const l of LESSONS) { const r = row(way, l), says = r?.[k] || ''; if (!says || /^(none|no\b|-|–|—)/i.test(says)) continue; const have = new Set(l.blocks.filter(b => b.t === 'lab').map(b => b.id)).size, want = says.split(/\s\+\s|;\s/).length; if (have < want) out.push(`${name(l)}: the plan promises ${want === 1 ? 'a simulation' : want + ' simulations'} (“${says.slice(0, 90)}”), the lesson has ${have || 'none'}`); }
  }
  if (!done) out.push('the plan has no table of the checks (section 6)');
  else for (const l of LESSONS) {
    const r = row(done, l); if (!r) { out.push(`${name(l)}: not in the table of the checks`); continue; }
    const open = done.head.map((h, i) => [h, r[i] || '']).slice(1).filter(([, c]) => OPEN.test(c) && !REASON.test(c)); if (open.length) out.push(`${name(l)}: ${open.map(([h]) => h).join(', ')} ${open.length === 1 ? 'is' : 'are'} open in the plan. Run it, or write why it was not run`);
    const k = col(done, /second|fact/i); if (l.second && k >= 0 && OPEN.test(r[k] || '')) out.push(`${name(l)}: the site tells the learner that a second reader checked the facts, and the plan says “${r[k] || 'nothing'}”. One of the two is wrong. Never report a reader who did not exist`);
  }
  return out;
}
