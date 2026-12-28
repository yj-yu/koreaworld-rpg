#!/usr/bin/env node
/**
 * add-river-paths.mjs: the cycle paths and footpaths of data/roads/river-paths.json (OpenStreetMap, ODbL) on the river banks of Seoul.
 *
 * Problem: the chunks hold about half of the paths beside Dorimcheon, Yangjaecheon and other streams, and a cycle path looked the same as a footpath.
 *   1. A ground path (class 7, 2.6 m) that runs along a cycle path of the map becomes 3.1 m wide.
 *   2. Stretches of the map with no way within APART metres are added: 3 m for a cycle path, 2.7 m for a footpath.
 *   The width is the mark: 3 and 3.1 m are cycle paths (public/structs/road-structs.js marks them, road.1.1.glsl paints their lines), 2.7 and 3 m are the added ones, so a second
 *   run replaces them. Street fits leave added paths out and read 3.1 as 2.6 (public/structs/road-paint.js).
 * A new stretch ends at a street, a building, the water and at a wall or step in the ground. It is cut at the 500 m chunk borders.
 * Estimates: the widths (a two-way cycle path is at least 3 m wide by the rule for cycle facilities), the height (the path lies on the terrain).
 * Usage: node scripts/add-river-paths.mjs [--check], then node scripts/sync-chunk-index.mjs --write. Run it before add-estate-paths.mjs.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { decodeChunk, encodeChunk, CHUNK_SIZE, RFLAG_BRIDGE } from '../src/chunk-format.js';
import { riverGrid } from './lib/river-water.mjs';
import { inCgcBand } from '../src/cheonggyecheon.js';

const ROOT = path.resolve(import.meta.dirname, '..'), at = p => path.join(ROOT, p), json = p => JSON.parse(readFileSync(at(p), 'utf8'));
const PATH = 7, PLAIN = 2.6, CYCLE = 3.1, NEW_CYCLE = 3, NEW_FOOT = 2.7, STEP = 2, APART = 2.9, SHORT = 16, STEEP = .45, { hypot, floor, ceil, max, min, abs, round } = Math;
const is = (r, w) => r.c === PATH && abs(r.w - w) < .01, porch = r => is(r, 2.4), ours = r => is(r, NEW_CYCLE) || is(r, NEW_FOOT);
const manifest = json('public/chunks/manifest.json'), arch = json('public/data/arch-map/index.json'), water = riverGrid(ROOT), tiles = new Map(), was = new Map();
for (const [key, { file }] of Object.entries(manifest.chunks)) {
  const raw = readFileSync(at('public/chunks/' + file)), c = decodeChunk(Uint8Array.from(raw).buffer);
  was.set(key, raw); c.roads = c.roads.filter(r => !ours(r)); for (const r of c.roads) if (is(r, CYCLE)) r.w = PLAIN; tiles.set(key, c);
}
// Lines in 20 m squares: distance to the nearest one and how it runs there
const lines = () => {
  const cells = new Map(), S = 20;
  return {
    add(p, tag) {
      for (let i = 0; i + 3 < p.length; i += 2) {
        const s = [p[i], p[i + 1], p[i + 2], p[i + 3], tag];
        for (let a = floor((min(s[0], s[2]) - 12) / S); a <= floor((max(s[0], s[2]) + 12) / S); a++) for (let b = floor((min(s[1], s[3]) - 12) / S); b <= floor((max(s[1], s[3]) + 12) / S); b++) { const k = a + ',' + b; if (!cells.has(k)) cells.set(k, []); cells.get(k).push(s); }
      }
    },
    near(x, z, dx, dz, test) { // nearest within 12 m, dx, dz: heading that has to match within 25 degrees
      let d = Infinity, tag;
      for (const [ax, az, bx, bz, t] of cells.get(floor(x / S) + ',' + floor(z / S)) || []) {
        const ex = bx - ax, ez = bz - az, L = ex * ex + ez * ez || 1; if (dx !== undefined && abs(ex * dx + ez * dz) < .9 * Math.sqrt(L)) continue;
        const u = max(0, min(1, ((x - ax) * ex + (z - az) * ez) / L)), q = hypot(ax + ex * u - x, az + ez * u - z); if (q < d && (!test || test(q, t))) { d = q; tag = t; }
      }
      return { d, tag };
    },
  };
};
const map = json('data/roads/river-paths.json').ways.map(([kind, ...v]) => { const p = v.slice(); for (let i = 2; i < p.length; i++) p[i] += p[i - 2]; return { kind, p: p.map(q => q / 10) }; });
const cycle = lines(), foot = lines(), ways = lines(), streets = lines();
for (const w of map) (w.kind ? cycle : foot).add(w.p, 0);
const sample = (p, step) => {
  const out = [];
  for (let i = 0; i + 3 < p.length; i += 2) { const dx = p[i + 2] - p[i], dz = p[i + 3] - p[i + 1], L = hypot(dx, dz); if (!L) continue; const n = max(1, ceil(L / step)); for (let k = i && out.length ? 1 : 0; k <= n; k++) out.push([p[i] + dx * k / n, p[i + 1] + dz * k / n, dx / L, dz / L]); }
  return out;
};
let turned = 0, turnedLength = 0;
for (const c of tiles.values()) for (const r of c.roads) {
  if (is(r, PLAIN) && !r.flags) {
    const S = sample(r.pts, 4); let hit = 0;
    for (const [x, z, dx, dz] of S) { const d = cycle.near(x, z, dx, dz).d; if (d < 2.6 && d <= foot.near(x, z, dx, dz).d + .3) hit++; }
    if (hit > S.length * .6) { r.w = CYCLE; turned++; turnedLength += (S.length - 1) * 4; }
  }
  if (r.flags & RFLAG_BRIDGE || porch(r)) continue; // paths to porches follow later and lead to these
  if (r.c <= 5) streets.add(r.pts, r.w / 2); else ways.add(r.pts, r.w / 2);
}
// Buildings, and campuses with a map of their own, by the 20 m squares their box touches
const built = new Map();
for (const P of [...[...tiles.values()].flatMap(c => c.buildings.map(b => b.pts)), ...manifest.zones.map(z => z.poly || [])]) {
  let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (let i = 0; i < P.length; i += 2) { x0 = min(x0, P[i]); x1 = max(x1, P[i]); z0 = min(z0, P[i + 1]); z1 = max(z1, P[i + 1]); }
  for (let a = floor((x0 - 2) / 20); a <= floor((x1 + 2) / 20); a++) for (let b = floor((z0 - 2) / 20); b <= floor((z1 + 2) / 20); b++) { const k = a + ',' + b; if (!built.has(k)) built.set(k, []); built.get(k).push(P); }
}
const walled = (x, z, r) => (built.get(floor(x / 20) + ',' + floor(z / 20)) || []).some(P => {
  let hit = false;
  for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) {
    const ex = P[i] - P[j], ez = P[i + 1] - P[j + 1], u = max(0, min(1, ((x - P[j]) * ex + (z - P[j + 1]) * ez) / (ex * ex + ez * ez || 1)));
    if (hypot(P[j] + ex * u - x, P[j + 1] + ez * u - z) < r) return true;
    if (P[i + 1] > z !== P[j + 1] > z && x < (P[j] - P[i]) * (z - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) hit = !hit;
  }
  return hit;
});
const thin = P => { // points within 0.15 m of the chord go
  const keep = new Set([0, P.length - 1]), todo = [[0, P.length - 1]];
  while (todo.length) { const [a, b] = todo.pop(), [ax, az] = P[a], dx = P[b][0] - ax, dz = P[b][1] - az, L = hypot(dx, dz) || 1; let far = .15, k = -1; for (let i = a + 1; i < b; i++) { const d = abs((P[i][0] - ax) * dz - (P[i][1] - az) * dx) / L; if (d > far) { far = d; k = i; } } if (k > 0) { keep.add(k); todo.push([a, k], [k, b]); } }
  return P.filter((_, i) => keep.has(i));
};
const added = [0, 0];
for (const kind of [1, 0]) for (const w of map) {
  if (w.kind !== kind) continue;
  const S = sample(w.p, STEP), half = (kind ? NEW_CYCLE : NEW_FOOT) / 2;
  const open = S.map(([x, z], i) => {
    if (inCgcBand(x, z, half)) return false; // the two walled streams draw their own paths on their floors
    if (water.cover(x, z) === 3 || walled(x, z, half + .3) || streets.near(x, z, undefined, undefined, (d, t) => d < t + half + .3).d < Infinity) return false;
    const n = S[i + 1] || S[i - 1]; return !n || abs(water.height(n[0], n[1]) - water.height(x, z)) <= STEEP * max(1, hypot(n[0] - x, n[1] - z));
  });
  const free = S.map(([x, z], i) => open[i] && ways.near(x, z).d > APART), runs = [];
  for (let i = 0; i < S.length; i++) {
    if (!free[i]) continue;
    let a = i, b = i; while (b + 1 < S.length && free[b + 1]) b++; i = b;
    const length = (b - a) * STEP; if (length < SHORT) continue;
    // on to the way it leaves or joins
    for (let k = 0; k < 2 && a > 0 && open[a - 1]; k++) a--; for (let k = 0; k < 2 && b + 1 < S.length && open[b + 1]; k++) b++;
    runs.push(thin(S.slice(a, b + 1).map(([x, z]) => [round(x * 10) / 10, round(z * 10) / 10])));
  }
  for (const P of runs) {
    let part = [P[0]], cell = null; const flush = () => {
      if (part.length > 1 && cell && tiles.has(cell)) { tiles.get(cell).roads.push({ c: PATH, flags: 0, w: kind ? NEW_CYCLE : NEW_FOOT, pts: Float32Array.from(part.flat()) }); for (let i = 1; i < part.length; i++) added[kind] += hypot(part[i][0] - part[i - 1][0], part[i][1] - part[i - 1][1]); }
    };
    for (let i = 1; i < P.length; i++) {
      const [ax, az] = P[i - 1], [bx, bz] = P[i], cuts = [0, 1];
      for (const [p, q] of [[ax, bx], [az, bz]]) for (let g = ceil(min(p, q) / CHUNK_SIZE) * CHUNK_SIZE; g <= max(p, q); g += CHUNK_SIZE) if (p !== q) cuts.push((g - p) / (q - p));
      cuts.sort((a, b) => a - b);
      for (let k = 1; k < cuts.length; k++) {
        const [t, u] = [cuts[k - 1], cuts[k]]; if (u - t < 1e-6) continue;
        const m = (t + u) / 2, key = floor((ax + (bx - ax) * m) / CHUNK_SIZE) + ',' + floor((az + (bz - az) * m) / CHUNK_SIZE), s = [ax + (bx - ax) * t, az + (bz - az) * t], e = [ax + (bx - ax) * u, az + (bz - az) * u];
        if (key !== cell) { flush(); part = [s]; cell = key; }
        part.push(e);
      }
    }
    flush(); ways.add(P.flat(), half);
  }
}
const out = new Map(); let bytes = 0;
for (const [key, c] of tiles) {
  c.roads = [...c.roads.filter(r => !porch(r)), ...c.roads.filter(porch)]; // where add-estate-paths.mjs puts them
  const { file } = manifest.chunks[key], old = was.get(key), raw = Buffer.from(encodeChunk(c.tx, c.tz, c.buildings, c.roads)); if (raw.equals(old)) continue;
  bytes += raw.length - old.length; out.set('public/chunks/' + file, raw);
  const sha = createHash('sha256').update(raw).digest(), inst = `public/data/arch-inst/${key.replace(',', '_')}.bin`;
  if (existsSync(at(inst))) { const q = readFileSync(at(inst)); sha.copy(q, 16, 0, 32); out.set(inst, q); }
  if (arch.chunks[file]) arch.chunks[file].chunkSha256 = sha.toString('hex');
  Object.assign(manifest.chunks[key], { bytes: raw.length, r: c.roads.length });
}
console.log(`[river-paths] ${turned} paths (${(turnedLength / 1000).toFixed(1)} km) are cycle paths, added ${(added[1] / 1000).toFixed(1)} km of cycle paths and ${(added[0] / 1000).toFixed(1)} km of footpaths, ${out.size} files, ${bytes} bytes`);
if (process.argv.includes('--check')) { if (out.size) { console.error('Run node scripts/add-river-paths.mjs'); process.exit(1); } } else if (out.size) {
  out.set('public/data/arch-map/index.json', JSON.stringify(arch)); out.set('public/chunks/manifest.json', JSON.stringify(manifest));
  for (const [p, data] of out) writeFileSync(at(p), data);
}
