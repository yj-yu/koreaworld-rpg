#!/usr/bin/env node
// Takes the villa stair entrances (bake slot 17) off shop and office fronts, main road homes, schools, churches and workshops. The placer follows
//   the same rule now (scripts/lib/entry-fit.mjs); this trims the rows already baked so every other row stays as it is.
// It also takes off entrances left standing alone after their house made way for a model (no wall within 1.5 m). Awnings are not touched:
//   some hang on the models themselves, as at the 63 Building.
// Usage: node scripts/trim-shop-entrances.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
import { decodeChunk } from '../src/chunk-format.js';
import { stairEntryFits } from './lib/entry-fit.mjs';

const CD = path.resolve(import.meta.dirname, '../public/chunks'), SLOT = 17, S = 500, read = f => JSON.parse(fs.readFileSync(path.join(CD, f), 'utf8'));
const all = read('bake.json'), rows = all.filter(r => r[0] === SLOT);
const chunks = new Map(), chunk = (tx, tz) => {
  const k = tx + ',' + tz; if (chunks.has(k)) return chunks.get(k);
  const f = path.join(CD, `c_${tx}_${tz}.bin`), b = fs.existsSync(f) ? fs.readFileSync(f) : null;
  const d = b ? decodeChunk(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)) : null;
  for (const o of [...d?.buildings || [], ...d?.roads || []]) { // a box spares most of the wall and road distances
    let a = 1e9, u = 1e9, e = -1e9, v = -1e9; for (let i = 0; i < o.pts.length; i += 2) { a = Math.min(a, o.pts[i]); e = Math.max(e, o.pts[i]); u = Math.min(u, o.pts[i + 1]); v = Math.max(v, o.pts[i + 1]); }
    o.box = [a - 40, u - 40, e + 40, v + 40];
  }
  chunks.set(k, d); return d;
};
const far = (o, x, z, m) => x < o.box[0] + m || z < o.box[1] + m || x > o.box[2] - m || z > o.box[3] - m; // more than 40 - m metres off
const edge = (x, z, a, b, c, d) => { const X = c - a, Z = d - b, L = X * X + Z * Z, t = L ? Math.max(0, Math.min(1, ((x - a) * X + (z - b) * Z) / L)) : 0; return Math.hypot(x - a - t * X, z - b - t * Z); };
const drop = new Set(), out = {};
for (const r of rows) {
  const [, x, , z, yaw] = r, segs = []; let k = -1, best = 1.5; // the host: the building whose wall the row stands on
  for (let tx = Math.floor((x - 30) / S); tx <= Math.floor((x + 30) / S); tx++) for (let tz = Math.floor((z - 30) / S); tz <= Math.floor((z + 30) / S); tz++) {
    const c = chunk(tx, tz); if (!c) continue;
    for (const b of c.buildings) if (!far(b, x, z, 38)) for (let P = b.pts, i = 0, j = P.length - 2; i < P.length; j = i, i += 2) { const d = edge(x, z, P[j], P[j + 1], P[i], P[i + 1]); if (d < best) { best = d; k = b.k; } }
    for (const q of c.roads) if (!far(q, x, z, 0)) for (let P = q.pts, i = 2; i < P.length; i += 2) segs.push({ ax: P[i - 2], az: P[i - 1], bx: P[i], bz: P[i + 1], w: q.w, c: q.c });
  }
  if (k < 0 || !stairEntryFits(k, x, z, Math.sin(yaw), Math.cos(yaw), segs)) { drop.add(JSON.stringify(r)); const why = k < 0 ? 'no wall' : k; out[why] = (out[why] || 0) + 1; }
}
console.log(`[entrances] ${rows.length} rows, ${drop.size} to take off by building kind ${JSON.stringify(out)}`);
if (process.argv.includes('--check')) process.exit(drop.size ? 1 : 0);
// Only these rows leave the source and its 1 km tiles. A tile left empty goes, with its key in the index.
const stay = r => r[0] !== SLOT || !drop.has(JSON.stringify(r)), put = (f, v) => fs.writeFileSync(path.join(CD, f), JSON.stringify(v));
if (drop.size) {
  put('bake.json', all.filter(stay));
  put('bake-tiles.json', read('bake-tiles.json').filter(k => {
    const f = `bake_${k}.json`, old = read(f), now = old.filter(stay);
    if (now.length === old.length) return true;
    if (now.length) put(f, now); else fs.unlinkSync(path.join(CD, f));
    return now.length > 0;
  }));
}
