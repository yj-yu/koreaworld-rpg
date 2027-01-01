// The ground roads of the national tiles that may be fitted, joined to chains: records that carry on straight through a shared
// end point with the same class, width and flags. A decision is made for a chain, never for one 500 m record alone.
import { cellMap } from '../regional-decks/road-net.mjs';

const { hypot, round, floor, ceil, max, min } = Math;
export const STATION = 10; // metres between the places where a chain is compared with the survey
export const keyOf = (x, z) => round(x * 10) * 16777216 + round(z * 10);
// Expressways and their ramps come from another source already (fit-regional-surfaces.mjs), decks and underpasses have fitted heights.
export const mayFit = r => r.c <= 3 && r.pts.length >= 4 && (r.fl & ~18) === 0;
const oneWay = r => (r.fl & 2) === 2;

const heading = (p, end) => { // out of the record at its end
  const n = p.length, [a, b, c, d] = end ? [p[n - 4], p[n - 3], p[n - 2], p[n - 1]] : [p[2], p[3], p[0], p[1]], l = hypot(c - a, d - b) || 1;
  return [(c - a) / l, (d - b) / l];
};

export function chainsOf(records) {
  const ends = new Map(), next = new Map();
  records.forEach((r, i) => { for (const e of [0, 1]) { const p = r.pts, k = e ? keyOf(p.at(-2), p.at(-1)) : keyOf(p[0], p[1]); (ends.get(k) || ends.set(k, []).get(k)).push([i, e]); } });
  for (const at of ends.values()) {
    // The straightest pairs first, each end once.
    const pairs = [];
    for (let a = 0; a < at.length; a++) for (let b = a + 1; b < at.length; b++) {
      const [i, e] = at[a], [j, f] = at[b], R = records[i], Q = records[j];
      if (i === j || R.c !== Q.c || R.w10 !== Q.w10 || R.fl !== Q.fl || oneWay(R) && e === f) continue;
      const u = heading(R.pts, e), v = heading(Q.pts, f), dot = -(u[0] * v[0] + u[1] * v[1]);
      if (dot > .9) pairs.push([dot, i, e, j, f]);
    }
    pairs.sort((a, b) => b[0] - a[0]);
    for (const [, i, e, j, f] of pairs) if (!next.has(i * 2 + e) && !next.has(j * 2 + f)) { next.set(i * 2 + e, [j, f]); next.set(j * 2 + f, [i, e]); }
  }
  const done = new Uint8Array(records.length), chains = [];
  const follow = (i, e) => { // from record i, leaving through end e: [record, entered through]
    const list = []; let at = next.get(i * 2 + e);
    while (at && !done[at[0]]) { done[at[0]] = 1; list.push(at); at = next.get(at[0] * 2 + 1 - at[1]); }
    return list;
  };
  for (let i = 0; i < records.length; i++) {
    if (done[i]) continue;
    done[i] = 1;
    const after = follow(i, 1), before = follow(i, 0).reverse().map(([j, f]) => [j, 1 - f]);
    chains.push(chain([...before, [i, 0], ...after].map(([j, f]) => ({ r: records[j], back: f === 1 }))));
  }
  return chains;
}

// parts: the records in order, back where one runs against the chain. One flat line with metres along it.
function chain(parts) {
  const { c, w10 } = parts[0].r, P = [], S = []; let s = 0;
  for (const q of parts) {
    q.from = s;
    const p = q.r.pts, n = p.length / 2;
    for (let k = 0; k < n; k++) {
      const v = 2 * (q.back ? n - 1 - k : k), x = p[v], z = p[v + 1];
      if (P.length) { const d = hypot(x - P.at(-1)[0], z - P.at(-1)[1]); if (d < .05) continue; s += d; }
      P.push([x, z]); S.push(s);
    }
    q.to = s;
  }
  return { parts, c, w: w10 / 10, oneWay: oneWay(parts[0].r), P, S, L: s };
}

// The place s metres along: [x, z, ux, uz].
export function placeAt({ P, S }, s) {
  let a = 0, b = S.length - 1;
  while (b - a > 1) { const m = (a + b) >> 1; if (S[m] <= s) a = m; else b = m; }
  const l = S[b] - S[a] || 1, t = max(0, min(1, (s - S[a]) / l)), dx = P[b][0] - P[a][0], dz = P[b][1] - P[a][1];
  return [P[a][0] + dx * t, P[a][1] + dz * t, dx / l, dz / l];
}
export const stationsOf = ch => { const n = max(1, round(ch.L / STATION)); return Array.from({ length: n + 1 }, (_, k) => ch.L * k / n); };

// Pieces of chains by place, for everything that asks which road runs here.
export function chainIndex(chains, size = 32) {
  const at = cellMap(size);
  for (const ch of chains) for (let i = 1; i < ch.P.length; i++) {
    const [ax, az] = ch.P[i - 1], [bx, bz] = ch.P[i], l = ch.S[i] - ch.S[i - 1], n = max(1, ceil(l / (size / 2))), e = { ch, ax, az, ux: (bx - ax) / l, uz: (bz - az) / l, l, s: ch.S[i - 1] }; let last;
    for (let k = 0; k <= n; k++) { const x = ax + (bx - ax) * k / n, z = az + (bz - az) * k / n, c = floor(x / size) * 1e6 + floor(z / size); if (c !== last) at.add(x, z, e); last = c; }
  }
  return at;
}
