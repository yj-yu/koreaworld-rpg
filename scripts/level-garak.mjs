#!/usr/bin/env node
/**
 * level-garak.mjs, the even asphalt yard of Garak Market (terrain tiles only, runtime JS 0 B).
 *   The 10 m elevation data reads parts of the halls as ground, so the yard had humps and holes of 14.4 to 22 m and stood in the open halls,
 *   and the ground cover was the lawn and paving of a city block. Really lorries and forklifts drive on level asphalt between all halls
 *   (road view, June 2026).
 *   Inside the site every point goes to a plane fitted to the ground under the main hall (19.1 m in the west, 18.5 m in the east), the
 *   difference at the edge runs out over 40 m, cover becomes 14 (asphalt). Water, tracks and car parks stay. Idempotent: the plane is fixed.
 * Usage: node scripts/level-garak.mjs [--check]
 *   Then resnap-baked-ground --from=<rev before>. estimated: the real height of the yard is not published.
 */
import fs from 'node:fs';
import path from 'node:path';
import { decodeTerrainTile, encodeTerrainTile } from '../src/chunk-format.js';
import { SITE, toLocal, toWorld, yard } from '../public/structs/garak-plan.js';

const DIR = path.resolve(import.meta.dirname, '../public/chunks'), CHECK = process.argv.includes('--check'), FADE = 40, ASPHALT = 14, { min, max, hypot, abs } = Math;
const names = fs.readdirSync(DIR).filter(f => /^height_-?\d+_-?\d+\.bin$/.test(f)), tiles = [];
for (const f of names) {
  const [tx, tz] = f.match(/-?\d+/g).map(Number); if (abs(tx - 11.5) > 1 || abs(tz - 7.5) > 1) continue;
  const b = fs.readFileSync(path.join(DIR, f)); tiles.push({ f, t: decodeTerrainTile(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)) });
}
const old = new Map(); for (const { t } of tiles) for (let k = 0; k < t.heights.length; k++) old.set(`${t.x0 + k % t.n * t.cell},${t.z0 + Math.floor(k / t.n) * t.cell}`, t.heights[k]);
const was = (x, z) => { const i = Math.floor(x / 10) * 10, j = Math.floor(z / 10) * 10, u = (x - i) / 10, v = (z - j) / 10, g = (a, b) => old.get(`${a},${b}`); return (g(i, j) * (1 - u) + g(i + 10, j) * u) * (1 - v) + (g(i, j + 10) * (1 - u) + g(i + 10, j + 10) * u) * v; };
// Once every point inside stands on the plane there is nothing left to do: a second run would only push the edge further out.
const inside = (x, z) => { const [s, o] = toLocal(x, z); return s >= SITE.s0 && s <= SITE.s1 && o >= SITE.t0 && o <= SITE.t1 ? yard(s) : null; };
const done = [...old].every(([k, h]) => { const y = inside(...k.split(',').map(Number)); return y == null || abs(h - y) <= .02; });
let moved = 0, painted = 0;
for (const { f, t } of tiles) {
  let n = 0;
  for (let k = 0; k < t.heights.length; k++) {
    const x = t.x0 + k % t.n * t.cell, z = t.z0 + Math.floor(k / t.n) * t.cell, [s, o] = toLocal(x, z), a = min(SITE.s1, max(SITE.s0, s)), b = min(SITE.t1, max(SITE.t0, o)), d = hypot(s - a, o - b);
    if (d >= FADE) continue;
    if (!d) {
      if (abs(t.heights[k] - yard(s)) > .02) { t.heights[k] = yard(s); n++; }
      if ([0, 2].includes(t.cover[k])) { t.cover[k] = ASPHALT; painted++; n++; }
    } else if (!done) { const w = 1 - d / FADE, e = yard(a) - was(...toWorld(a, b)); if (abs(e) > .3) { t.heights[k] += e * w * w * (3 - 2 * w); n++; } }
  }
  moved += n; if (n && !CHECK) fs.writeFileSync(path.join(DIR, f), Buffer.from(encodeTerrainTile(t)));
}
console.log(`[level-garak] ${moved} changes (${painted} asphalt) ${CHECK ? 'missing' : 'made'}`);
if (CHECK && moved) process.exit(1);
