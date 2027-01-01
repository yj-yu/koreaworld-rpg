#!/usr/bin/env node
/**
 * mark-korea-river-paths.mjs: cycle paths by the river outside the Seoul chunks (public/korea/r_*.bin, data only).
 *
 * Problem: the nationwide roads come from the address map, which lists the cycle paths by the Han river as streets 3.4 m wide. Just outside the
 *   Seoul chunks (Gangseo, Haengju to Nanji, Guri) the path became a street with pavements, and cars drove on it.
 *   A narrow street of which SHARE lies on a cycle path of data/roads/river-paths*.json (OpenStreetMap, ODbL) becomes a cycle path: class 7, 3.1 m,
 *   the mark that add-river-paths.mjs uses. A second street of the same slot that lies on such a path is the same way twice and is left out.
 * Usage: node scripts/mark-korea-river-paths.mjs [--check]. Run it after build-korea-roads.mjs. Idempotent.
 */
import fs from 'node:fs';
import path from 'node:path';
import { readPacks, savePacks } from './lib/regional-packs.mjs';

const ROOT = path.resolve(import.meta.dirname, '..'), DIR = path.join(ROOT, 'public/korea'), CHECK = process.argv.includes('--check');
const CELL = 10, NEAR = 6, SHARE = .6, NARROW = 34, CYCLE = 31, { floor, hypot, abs, max, ceil } = Math, grid = new Map(), macros = new Set();
const walk = (p, step, f) => { for (let i = 2; i < p.length; i += 2) { const dx = p[i] - p[i - 2], dz = p[i + 1] - p[i - 1], L = hypot(dx, dz); if (!L) continue; const n = max(1, ceil(L / step)); for (let k = 0; k < n; k++) f(p[i - 2] + dx * k / n, p[i - 1] + dz * k / n, dx / L, dz / L); } };
const put = (g, p) => walk(p, 5, (x, z, u, v) => { const k = floor(x / CELL) + ',' + floor(z / CELL); (g.get(k) || g.set(k, []).get(k)).push([x, z, u, v]); });
for (const f of ['river-paths', 'river-paths-more', 'park-cycleways']) for (const [kind, ...v] of JSON.parse(fs.readFileSync(path.join(ROOT, `data/roads/${f}.json`), 'utf8')).ways) {
  if (!kind) continue; for (let i = 2; i < v.length; i++) v[i] += v[i - 2]; const p = v.map(q => q / 10); put(grid, p); walk(p, 100, (x, z) => macros.add(floor(x / 16000) + ',' + floor(z / 16000)));
}
const share = (g, r) => { let all = 0, on = 0; walk(r.pts, 4, (x, z, u, v) => { all++; const i = floor(x / CELL), j = floor(z / CELL); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) if ((g.get(i + a + ',' + (j + b)) || []).some(q => hypot(q[0] - x, q[1] - z) < NEAR && abs(q[2] * u + q[3] * v) > .9)) { on++; return; } }); return all ? on / all : 0; };
const index = [...macros].map(k => k.split(',').map(Number)).filter(([a, b]) => fs.existsSync(path.join(DIR, `r_${a}_${b}.bin`))).flat(), all = readPacks(DIR, index); let turned = 0, twice = 0, length = 0;
for (const t of all.values()) {
  const paths = new Map();
  for (const r of t.roads) { if (r.c === 4 && r.w10 <= NARROW && share(grid, r) > SHARE) { r.c = 7; r.w10 = CYCLE; turned++; for (let i = 2; i < r.pts.length; i += 2) length += hypot(r.pts[i] - r.pts[i - 2], r.pts[i + 1] - r.pts[i - 1]); } if (r.c === 7) put(paths, r.pts); }
  if (paths.size) { const rest = t.roads.filter(r => r.c === 7 || r.fl || r.c < 3 || r.w10 > 60 || share(paths, r) < SHARE); twice += t.roads.length - rest.length; t.roads = rest; }
}
console.log(`[korea-river-paths] ${turned} streets (${(length / 1e3).toFixed(1)} km) are cycle paths, ${twice} drawn twice${CHECK ? ' (check)' : ''}`);
if (turned || twice) { if (CHECK) process.exit(1); console.log(savePacks(DIR, DIR, index, all, true)); }
