#!/usr/bin/env node
/**
 * mark-korea-river-paths.mjs: cycle paths by the river outside the Seoul chunks (public/korea/r_*.bin, data only).
 *
 * Problem: the nationwide roads come from the address map, which lists the cycle paths by the Han river as streets 3.4 m wide. Just outside the
 *   Seoul chunks (Gangseo, Haengju to Nanji, Guri) the path became a street with pavements, and cars drove on it.
 *   A narrow street of which SHARE lies on a cycle path of data/roads/river-paths*.json (OpenStreetMap, ODbL) becomes a cycle path: class 7, 3.1 m,
 *   the mark that add-river-paths.mjs uses. A second street of the same slot that lies on such a path is the same way twice and is left out.
 *   Then the cycle paths of the same map that the nationwide roads lack (Guri, Goyang, Gimpo and Hanam, about 9 km) are added 3 m wide, the mark of an added path. A stretch ends
 *   where it would lie on a street or beside a path that is there already, and it is cut at the borders of the 500 m slots. Inside the Seoul chunks add-river-paths.mjs does this.
 * Usage: node scripts/mark-korea-river-paths.mjs [--check]. Run it after build-korea-roads.mjs. Idempotent.
 */
import fs from 'node:fs';
import path from 'node:path';
import { readPacks, savePacks } from './lib/regional-packs.mjs';

const ROOT = path.resolve(import.meta.dirname, '..'), DIR = path.join(ROOT, 'public/korea'), CHECK = process.argv.includes('--check');
const cycles = [], seoul = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8')).chunks;
const ADDED = 30, SLOT = 500, STEP = 2, SHORT = 16, APART = 2.9, { min, round } = Math;
const CELL = 10, NEAR = 6, SHARE = .6, NARROW = 34, CYCLE = 31, { floor, hypot, abs, max, ceil } = Math, grid = new Map(), macros = new Set();
const walk = (p, step, f) => { for (let i = 2; i < p.length; i += 2) { const dx = p[i] - p[i - 2], dz = p[i + 1] - p[i - 1], L = hypot(dx, dz); if (!L) continue; const n = max(1, ceil(L / step)); for (let k = 0; k < n; k++) f(p[i - 2] + dx * k / n, p[i - 1] + dz * k / n, dx / L, dz / L); } };
const put = (g, p) => walk(p, 5, (x, z, u, v) => { const k = floor(x / CELL) + ',' + floor(z / CELL); (g.get(k) || g.set(k, []).get(k)).push([x, z, u, v]); });
for (const f of ['river-paths', 'river-paths-more', 'park-cycleways']) for (const [kind, ...v] of JSON.parse(fs.readFileSync(path.join(ROOT, `data/roads/${f}.json`), 'utf8')).ways) {
  if (!kind) continue; for (let i = 2; i < v.length; i++) v[i] += v[i - 2]; const p = v.map(q => q / 10); put(grid, p); cycles.push(p); walk(p, 100, (x, z) => macros.add(floor(x / 16000) + ',' + floor(z / 16000)));
}
const share = (g, r) => { let all = 0, on = 0; walk(r.pts, 4, (x, z, u, v) => { all++; const i = floor(x / CELL), j = floor(z / CELL); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) if ((g.get(i + a + ',' + (j + b)) || []).some(q => hypot(q[0] - x, q[1] - z) < NEAR && abs(q[2] * u + q[3] * v) > .9)) { on++; return; } }); return all ? on / all : 0; };
const index = [...macros].map(k => k.split(',').map(Number)).filter(([a, b]) => fs.existsSync(path.join(DIR, `r_${a}_${b}.bin`))).flat(), all = readPacks(DIR, index); let turned = 0, twice = 0, length = 0;
for (const t of all.values()) {
  const paths = new Map();
  for (const r of t.roads) { if (r.c === 4 && r.w10 <= NARROW && share(grid, r) > SHARE) { r.c = 7; r.w10 = CYCLE; turned++; for (let i = 2; i < r.pts.length; i += 2) length += hypot(r.pts[i] - r.pts[i - 2], r.pts[i + 1] - r.pts[i - 1]); } if (r.c === 7) put(paths, r.pts); }
  if (paths.size) { const rest = t.roads.filter(r => r.c === 7 || r.fl || r.c < 3 || r.w10 > 60 || share(paths, r) < SHARE); twice += t.roads.length - rest.length; t.roads = rest; }
}
// Cycle paths the nationwide roads lack
const before = new Map(); for (const [k, t] of all) { const was = t.roads.filter(r => r.c === 7 && r.w10 === ADDED); if (was.length) { before.set(k, JSON.stringify(was)); t.roads = t.roads.filter(r => r.c !== 7 || r.w10 !== ADDED); } }
const near = new Map(), lay = (p, half) => { for (let i = 2; i < p.length; i += 2) { const s = [p[i - 2], p[i - 1], p[i], p[i + 1], half]; for (let a = floor((min(s[0], s[2]) - 12) / 20); a <= floor((max(s[0], s[2]) + 12) / 20); a++) for (let b = floor((min(s[1], s[3]) - 12) / 20); b <= floor((max(s[1], s[3]) + 12) / 20); b++) { const k = a + ',' + b; (near.get(k) || near.set(k, []).get(k)).push(s); } } };
for (const t of all.values()) for (const r of t.roads) if (!(r.fl & 1)) lay(r.pts, r.c === 7 ? 0 : r.w10 / 20);
const taken = (x, z) => (near.get(floor(x / 20) + ',' + floor(z / 20)) || []).some(([a, b, c, d, half]) => { const u = c - a, v = d - b, t = max(0, min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v || 1))); return hypot(a + u * t - x, b + v * t - z) < (half ? half + 1.8 : APART); });
let added = 0; const fresh = new Map();
for (const p of cycles) {
  const S = []; for (let i = 2; i < p.length; i += 2) { const dx = p[i] - p[i - 2], dz = p[i + 1] - p[i - 1], n = max(1, ceil(hypot(dx, dz) / STEP)); for (let k = i > 2 ? 1 : 0; k <= n; k++) S.push([p[i - 2] + dx * k / n, p[i - 1] + dz * k / n, k === 0 || k === n]); }
  const slot = ([x, z]) => floor(x / SLOT) + ',' + floor(z / SLOT), free = S.map(q => all.has(slot(q)) && !seoul[slot(q)] && !taken(q[0], q[1]));
  for (let i = 0; i < S.length; i++) {
    if (!free[i]) continue; let a = i, b = i; while (b + 1 < S.length && free[b + 1]) b++; i = b; if ((b - a) * STEP < SHORT) continue;
    for (let k = 0; k < 2 && a > 0 && all.has(slot(S[a - 1])) && !seoul[slot(S[a - 1])]; k++) a--; for (let k = 0; k < 2 && b + 1 < S.length && all.has(slot(S[b + 1])) && !seoul[slot(S[b + 1])]; k++) b++; // on to the way it leaves or joins
    const run = S.slice(a, b + 1).filter((q, k, A) => !k || k === A.length - 1 || q[2]).map(q => q.slice(0, 2)); lay(run.flat(), 0);
    for (let k = 1; k < run.length; k++) { const [x, z] = run[k - 1], [X, Z] = run[k], cuts = [0, 1]; for (const [u, v] of [[x, X], [z, Z]]) for (let g = ceil(min(u, v) / SLOT) * SLOT; g <= max(u, v); g += SLOT) if (u !== v) cuts.push((g - u) / (v - u)); cuts.sort((u, v) => u - v);
      for (let c = 1; c < cuts.length; c++) { const [u, v] = [cuts[c - 1], cuts[c]]; if (v - u < 1e-6) continue; const at = t => [round((x + (X - x) * t) * 10) / 10, round((z + (Z - z) * t) * 10) / 10], key = slot(at((u + v) / 2)), L = fresh.get(key) || fresh.set(key, []).get(key), A = at(u), B = at(v), last = L.at(-1); added += hypot(B[0] - A[0], B[1] - A[1]);
        if (last && last.pts.at(-2) === A[0] && last.pts.at(-1) === A[1]) last.pts.push(...B); else L.push({ c: 7, fl: 0, w10: ADDED, pts: [...A, ...B] }); } }
  }
}
let changed = 0; for (const [k, t] of all) { const now = fresh.get(k); if (now) t.roads.push(...now); if ((before.get(k) || '') !== (now ? JSON.stringify(now) : '')) changed++; }
console.log(`[korea-river-paths] ${turned} streets (${(length / 1e3).toFixed(1)} km) are cycle paths, ${twice} drawn twice, ${(added / 1e3).toFixed(1)} km of cycle paths added (${changed} slots differ)${CHECK ? ' (check)' : ''}`);
if (turned || twice || changed) { if (CHECK) process.exit(1); console.log(savePacks(DIR, DIR, index, all, true)); }
