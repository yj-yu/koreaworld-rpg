// Bridges and ground roads of the national tiles (public/korea/r_*.bin) as the deck fitter needs them: one entry per
// record, which records meet end to end, and which ends come down to the ground.
import { readPacks } from '../regional-packs.mjs';

const { hypot, round, floor, max } = Math;
export const isDeck = r => (r.fl & 1) === 1 && (r.fl & 64) === 0 && r.c <= 5;
export const isGround = r => (r.fl & 65) === 0 && r.c <= 5;
const node = (x, z) => round(x * 2) + ',' + round(z * 2);

export const lengthOf = p => { let s = 0; for (let i = 2; i < p.length; i += 2) s += hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]); return s; };

export function roadNet(dir, tiles) {
  const decks = [], ground = [];
  for (const { roads } of readPacks(dir, tiles).values()) for (const r of roads) {
    if (r.pts.length < 4) continue;
    if (isDeck(r)) decks.push({ r, p: r.pts, w: r.w10 / 10, L: lengthOf(r.pts) }); else if (isGround(r)) ground.push(r);
  }
  // Records that share an end point form one structure.
  const at = new Map(), parent = decks.map((_, i) => i), find = i => { while (parent[i] !== i) i = parent[i] = parent[parent[i]]; return i; };
  decks.forEach((d, i) => { for (const e of [0, 1]) { const k = node(...(e ? d.p.slice(-2) : d.p)); const l = at.get(k); if (l) { l.push([i, e]); parent[find(i)] = find(l[0][0]); } else at.set(k, [[i, e]]); } });
  const groups = new Map();
  decks.forEach((d, i) => { const g = find(i); (groups.get(g) || groups.set(g, []).get(g)).push(d); d.land = [0, 1].map(e => at.get(node(...(e ? d.p.slice(-2) : d.p))).length === 1); });
  return { decks, ground, groups: [...groups.values()] };
}

// Points along a flat line, at most step apart and always at its own vertices: [x, z, ux, uz, metres].
export function walk(p, step) {
  const out = []; let s = 0;
  for (let i = 2; i < p.length; i += 2) {
    const dx = p[i] - p[i - 2], dz = p[i + 1] - p[i - 1], l = hypot(dx, dz); if (l < .05) continue;
    const n = max(1, Math.ceil(l / step)), ux = dx / l, uz = dz / l;
    for (let k = out.length ? 1 : 0; k <= n; k++) out.push([p[i - 2] + dx * k / n, p[i - 1] + dz * k / n, ux, uz, s + l * k / n]);
    s += l;
  }
  return out;
}

// Values by square cell, for searches of up to one cell around a point.
export function cellMap(size) {
  const cells = new Map(), key = (i, j) => i * 4194304 + j;
  return { size,
    add(x, z, v) { const k = key(floor(x / size), floor(z / size)); const c = cells.get(k); if (c) c.push(v); else cells.set(k, [v]); },
    *near(x, z, r = size) { for (let i = floor((x - r) / size); i <= floor((x + r) / size); i++) for (let j = floor((z - r) / size); j <= floor((z + r) / size); j++) { const c = cells.get(key(i, j)); if (c) yield* c; } },
    has(x, z, r) { for (const _ of this.near(x, z, r)) return true; return false; },
  };
}
