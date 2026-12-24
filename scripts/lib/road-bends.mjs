// Shared by scripts/audit-road-bends.mjs and scripts/round-road-bends.mjs: which corners of a wide carriageway show as a
// fold. Pieces of one road cut at a chunk edge or between two ways are read as one chain, so a fold at a cut counts too.
import fs from 'node:fs';
import path from 'node:path';
import { decodeChunk } from '../../src/chunk-format.js';

export const H = Math.hypot;
export const pk = (x, z) => Math.round(x * 10) * 16777216 + Math.round(z * 10);
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
const push = (m, k, v) => { const a = m.get(k); if (a) a.push(v); else m.set(k, [v]); };

// A corner shows as a fold when it turns 5 degrees or more, throws the outer kerb (half width times turn) half a metre or
// more, and lies 10 cm or more off the arc through its neighbours (mean chord times turn / 8). The last one passes a tight
// loop drawn with a point every few metres, which already looks round.
export const folds = (w, turn, chord) => turn >= 5 * Math.PI / 180 && w / 2 * turn >= .5 && chord * turn / 8 >= .1;
export const foldAt = (w, a, b, c) => folds(w, turnAt(a, b, c), (H(b[0] - a[0], b[1] - a[1]) + H(c[0] - b[0], c[1] - b[1])) / 2);
export const turnAt = (a, b, c) => {
  const x = b[0] - a[0], z = b[1] - a[1], u = c[0] - b[0], v = c[1] - b[1];
  return Math.abs(Math.atan2(x * v - z * u, x * u + z * v));
};

// read(rel) returns the bytes of a repository file, so a step can prefer its own output folder
export function loadRoads(manifest, read) {
  const chunks = [], roads = [];
  for (const ck of Object.keys(manifest.chunks)) {
    const f = 'c_' + ck.replace(',', '_') + '.bin', raw = read('public/chunks/' + f);
    if (!raw) continue;
    const c = { ck, f, dec: decodeChunk(ab(raw)) };
    chunks.push(c);
    for (const r of c.dec.roads) {
      const V = [];
      for (let i = 0; i < r.pts.length; i += 2) V.push([Math.round(r.pts[i] * 10) / 10, Math.round(r.pts[i + 1] * 10) / 10]);
      if (V.length > 1) roads.push({ id: roads.length, c, r, V });
    }
  }
  return { chunks, roads };
}

// Chains of class 0 to 3 pieces that run on into each other: same class, bridge and one-way bits, widths within 0.45 m
// (tapers are drawn in such steps), nothing else of class 0 to 3 at the point, and a turn under 60 degrees. `at` holds
// every road at every vertex.
export function chainRoads(roads) {
  const at = new Map(), wide = o => o.r.c <= 3;
  for (const o of roads) o.V.forEach((p, i) => push(at, pk(...p), [o, i]));
  const next = (o, end) => {
    const p = end ? o.V.at(-1) : o.V[0], list = at.get(pk(...p)).filter(([q]) => wide(q));
    if (list.length !== 2) return null;
    const [q, i] = list[0][0] === o ? list[1] : list[0];
    if (q === o || i && i !== q.V.length - 1 || q.r.c !== o.r.c || Math.abs(q.r.w - o.r.w) > .45 || (q.r.flags & 3) !== (o.r.flags & 3)) return null;
    if (o.r.flags & 2 && !i !== !!end) return null;
    const a = end ? o.V.at(-2) : o.V[1], b = i ? q.V.at(-2) : q.V[1];
    return turnAt(a, p, b) < Math.PI / 3 ? [q, !i] : null;
  };
  const seen = new Set(), chains = [];
  for (const o of roads) {
    if (!wide(o) || seen.has(o)) continue;
    let s = o, fwd = false; // walk back to the first piece
    for (let n; (n = next(s, fwd)) && n[0] !== o;) { s = n[0]; fwd = n[1]; }
    const parts = [];
    let dir = !fwd;
    for (let q = s; q && !seen.has(q);) { seen.add(q); parts.push([q, dir]); const n = next(q, dir); if (!n) break; [q, dir] = n; }
    chains.push(parts);
  }
  return { at, chains };
}

// One polyline per chain: every point knows its piece. A join appears once, owned by the piece before it.
export function chainLine(parts, at) {
  const P = [];
  parts.forEach(([o, dir], k) => {
    const V = dir ? o.V : o.V.slice().reverse();
    for (let i = k ? 1 : 0; i < V.length; i++) {
      const others = at.get(pk(...V[i])).filter(([q]) => !parts.some(p => p[0] === q));
      const cut = i === V.length - 1 && k + 1 < parts.length;
      P.push({ x: V[i][0], z: V[i][1], cut, shared: others.length > 0, junction: others.some(([q]) => q.r.c <= 3) });
    }
  });
  return P;
}

export const reader = (root, out) => rel => {
  for (const base of [out, root]) if (base) { const f = path.join(base, rel); if (fs.existsSync(f)) return fs.readFileSync(f); }
  return null;
};
