/* Models shared by the lessons and the simulations. Pure functions: Node can test them. */
'use strict';

/* SHA-256, written out so that the site works offline and without a secure context. Input: a text (UTF-8). Output: 64 hex characters. */
const sha256 = (() => {
  const K = [], H0 = [];
  const frac = x => (x - Math.floor(x)) * 4294967296 >>> 0;
  for (let n = 2, found = 0; found < 64; n++) {
    let prime = true; for (let d = 2; d * d <= n; d++) if (n % d === 0) { prime = false; break; }
    if (!prime) continue;
    if (found < 8) H0.push(frac(Math.sqrt(n)));
    K.push(frac(Math.cbrt(n))); found++;
  }
  const rot = (x, n) => (x >>> n) | (x << (32 - n));
  return text => {
    const bytes = [];
    for (const ch of String(text)) {                     // UTF-8 by hand, so that it also runs where TextEncoder is missing
      const c = ch.codePointAt(0);
      if (c < 0x80) bytes.push(c);
      else if (c < 0x800) bytes.push(0xc0 | c >> 6, 0x80 | c & 63);
      else if (c < 0x10000) bytes.push(0xe0 | c >> 12, 0x80 | c >> 6 & 63, 0x80 | c & 63);
      else bytes.push(0xf0 | c >> 18, 0x80 | c >> 12 & 63, 0x80 | c >> 6 & 63, 0x80 | c & 63);
    }
    const bits = bytes.length * 8;
    bytes.push(0x80); while (bytes.length % 64 !== 56) bytes.push(0);
    for (let i = 7; i >= 0; i--) bytes.push(i > 3 ? 0 : (bits >>> (i * 8)) & 255);
    const h = H0.slice(), w = new Array(64);
    for (let o = 0; o < bytes.length; o += 64) {
      for (let i = 0; i < 16; i++) w[i] = (bytes[o + 4 * i] << 24 | bytes[o + 4 * i + 1] << 16 | bytes[o + 4 * i + 2] << 8 | bytes[o + 4 * i + 3]) >>> 0;
      for (let i = 16; i < 64; i++) {
        const s0 = rot(w[i - 15], 7) ^ rot(w[i - 15], 18) ^ (w[i - 15] >>> 3), s1 = rot(w[i - 2], 17) ^ rot(w[i - 2], 19) ^ (w[i - 2] >>> 10);
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
      }
      let [a, b, c, d, e, f, g, hh] = h;
      for (let i = 0; i < 64; i++) {
        const t1 = (hh + (rot(e, 6) ^ rot(e, 11) ^ rot(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) >>> 0;
        const t2 = ((rot(a, 2) ^ rot(a, 13) ^ rot(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) >>> 0;
        hh = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = b; b = a; a = (t1 + t2) >>> 0;
      }
      [a, b, c, d, e, f, g, hh].forEach((x, i) => { h[i] = (h[i] + x) >>> 0; });
    }
    return h.map(x => x.toString(16).padStart(8, '0')).join('');
  };
})();

/* Proof-of-work as in the lessons: a hash "meets difficulty d" when it begins with d zeros (hex digits). */
const zerosAt = hex => hex.length - hex.replace(/^0+/, '').length;
const meets = (hex, d) => zerosAt(hex) >= d;
const expectedTries = d => 16 ** d;                    // each hex digit is 0 with chance 1/16, independently
const blockText = (prev, data, nonce) => `${prev}|${data}|${nonce}`;
const mineBlock = (prev, data, d, from = 0, limit = 5e6) => {   // the first nonce from `from` on whose hash meets d
  for (let n = from; n < from + limit; n++) { const h = sha256(blockText(prev, data, n)); if (meets(h, d)) return { nonce: n, hash: h, tries: n - from + 1 }; }
  return null;
};

/* Lesson 1: two conflicting payments spread through a network. Every node keeps the first one it hears and passes only that one on.
   Returns for each node: which payment it kept (0 or 1) and when it heard it. Same as a race of two shortest-path searches. */
const gossip = (nodes, links, starts) => {                // starts: [[node, time], [node, time]]
  const best = nodes.map(() => [Infinity, -1]);
  const todo = starts.map(([n, t], which) => [t, n, which]);
  while (todo.length) {
    todo.sort((x, y) => x[0] - y[0] || x[2] - y[2]);
    const [t, n, which] = todo.shift();
    if (best[n][1] !== -1) continue;
    best[n] = [t, which];
    for (const [a, b] of links) {
      const other = a === n ? b : b === n ? a : -1;
      if (other >= 0 && best[other][1] === -1) todo.push([t + Math.hypot(nodes[a][0] - nodes[b][0], nodes[a][1] - nodes[b][1]), other, which]);
    }
  }
  return best.map(([t, which]) => ({ t, which }));
};

/* Lesson 3: the race of section 11. */
const catchUp = (q, z) => q >= 0.5 ? 1 : Math.pow(q / (1 - q), z);           // gambler's ruin, as in the paper
const poisson = (lambda, k) => { let x = Math.exp(-lambda); for (let i = 1; i <= k; i++) x *= lambda / i; return x; };
const attackerSuccess = (q, z) => {                                            // the paper's C function, line for line
  const p = 1 - q, lambda = z * (q / p); let sum = 1;
  for (let k = 0; k <= z; k++) sum -= poisson(lambda, k) * (1 - Math.pow(q / p, z - k));
  return sum;
};
/* The same probability, summed the long way (before the paper's rearrangement), so that tiny values do not drown in rounding errors. */
const attackerSuccessSum = (q, z) => {
  if (q >= 0.5) return 1;
  const p = 1 - q, lambda = z * (q / p); let sum = 0;
  for (let k = 0; k <= z + 400; k++) sum += poisson(lambda, k) * (k <= z ? Math.pow(q / p, z - k) : 1);
  return sum;
};
const blocksNeeded = (q, risk) => { let z = 0; while (attackerSuccess(q, z) >= risk && z < 2000) z++; return z; };
/* The exact version (Grunspan & Pérez-Marco 2017): the attacker's progress while the honest nodes find z blocks is negative binomial, not Poisson. */
const attackerSuccessExact = (q, z) => {
  if (q >= 0.5) return 1; if (z === 0) return 1;
  const p = 1 - q; let sum = 1, c = 1;                                         // c = (k+z-1 choose k)
  for (let k = 0; k <= z; k++) { if (k > 0) c = c * (k + z - 1) / k; sum -= c * Math.pow(p, z) * Math.pow(q, k) * (1 - Math.pow(q / p, z - k)); }
  return sum;
};
/* An independent check of catchUp: the chance to ever close a gap, by working through the walk step by step (a gap of 0 means caught up). */
const catchUpByWalking = (q, z, cap = 400, rounds = 20000) => {
  if (z === 0) return 1;
  let prob = new Array(cap + 1).fill(0); prob[z] = 1; let caught = 0;
  for (let r = 0; r < rounds; r++) {
    const next = new Array(cap + 1).fill(0);
    for (let g = 1; g <= cap; g++) { if (!prob[g]) continue; next[g - 1] += prob[g] * q; if (g < cap) next[g + 1] += prob[g] * (1 - q); }
    caught += next[0]; next[0] = 0; prob = next;
  }
  return caught;
};
/* One race of lesson 3: the gap after each new block, until the attacker draws level (gap 0) or falls `cap` blocks behind (counted as lost). */
const raceOnce = (q, z, rand = Math.random, cap = 40, most = 400) => {
  const path = [z]; let g = z;
  while (g > 0 && g < cap && path.length <= most) { g += rand() < q ? -1 : 1; path.push(g); }
  return { path, caught: g === 0 };
};
if (typeof module !== 'undefined') module.exports = { sha256, zerosAt, meets, expectedTries, blockText, mineBlock, gossip, catchUp, poisson, attackerSuccess, attackerSuccessSum, attackerSuccessExact, blocksNeeded, catchUpByWalking, raceOnce };
