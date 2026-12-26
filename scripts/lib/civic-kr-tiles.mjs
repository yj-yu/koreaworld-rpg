// Nationwide public service points -> 16 km tiles (the macro tile grid of public/korea: gx = floor(x / 16000)).
// Pure functions for scripts/bake-civic-kr.mjs and tests/civic-kr.mjs. No file access here.
import { KINDS, TILE } from '../../public/lib/civic-kr-core.js';

export const DEDUP_M = 30;

// world metres of the game (public/chunks/manifest.json origin), rounded to whole metres: the source is rounded to 1e-5 degrees (about 1 m)
export const project = (O, lat, lon) => [Math.round((lon - O.lon) * O.kx) || 0, Math.round(-(lat - O.lat) * O.kz) || 0];

// rows [kind, lat, lon] -> [{ kind, x, z }] in a stable order. Dropped: unknown kinds, points refused by keep(x, z, lat, lon),
// and a point within DEDUP_M of an earlier one of the same kind (the same facility listed twice under two names).
export function points(rows, O, keep = () => true) {
  const grid = new Map(), out = [];
  const all = rows.filter(r => KINDS.includes(r[0])).map(([kind, lat, lon]) => { const [x, z] = project(O, lat, lon); return { kind, x, z, lat, lon }; })
    .sort((a, b) => KINDS.indexOf(a.kind) - KINDS.indexOf(b.kind) || a.x - b.x || a.z - b.z);
  for (const p of all) {
    if (!keep(p.x, p.z, p.lat, p.lon)) continue;
    const cx = Math.floor(p.x / DEDUP_M), cz = Math.floor(p.z / DEDUP_M);
    let twin = false;
    for (let a = -1; a <= 1 && !twin; a++) for (let b = -1; b <= 1 && !twin; b++) for (const q of grid.get(`${p.kind},${cx + a},${cz + b}`) || []) if (Math.hypot(q.x - p.x, q.z - p.z) < DEDUP_M) { twin = true; break; }
    if (twin) continue;
    const k = `${p.kind},${cx},${cz}`;
    (grid.get(k) || grid.set(k, []).get(k)).push(p);
    out.push({ kind: p.kind, x: p.x, z: p.z });
  }
  return out;
}

// [{ kind, x, z }] -> Map 'gx_gz' -> { kind: [dx, dz, ...] } with whole metres from the tile's corner, kinds in KINDS order
export function tiles(pts) {
  const by = new Map();
  for (const { kind, x, z } of pts) {
    const gx = Math.floor(x / TILE), gz = Math.floor(z / TILE), key = gx + '_' + gz;
    const t = by.get(key) || by.set(key, Object.fromEntries(KINDS.map(k => [k, []]))).get(key);
    t[kind].push(x - gx * TILE, z - gz * TILE);
  }
  for (const t of by.values()) for (const k of KINDS) if (!t[k].length) delete t[k];
  return new Map([...by].sort(([a], [b]) => (a < b ? -1 : 1)));
}

// Province of a point: the nearest region centre of public/data/korea-atlas.json, the rule of the game's own detectRegion.
// An estimate near province borders, so the counts it feeds are approximate. regions: [[sido, sigungu, lat, lon], ...]
export function sidoCounts(pts, regions, O) {
  const R = regions.map(([sido, , lat, lon]) => ({ sido, p: project(O, lat, lon) })), out = {};
  for (const { kind, x, z } of pts) {
    let best = null, bd = Infinity;
    for (const r of R) { const d = Math.hypot(r.p[0] - x, r.p[1] - z); if (d < bd) { bd = d; best = r; } }
    const row = out[best.sido] ||= KINDS.map(() => 0);
    row[KINDS.indexOf(kind)]++;
  }
  return Object.fromEntries(Object.entries(out).sort(([a], [b]) => (a < b ? -1 : 1)));
}

export const tileText = t => JSON.stringify(t) + '\n';
