#!/usr/bin/env node
/**
 * bake-school-yard.mjs — [BLDG-B86] Bake school-yard.glb plates (masato dirt + white track and lines + low curb) into public/chunks/bake.json (A48·A50 format).
 *   Input: manifest.playgrounds rows [x, z, t, L, g(, n)] from build-playgrounds.mjs (B85 OSM rectangles, B86 plate clearance).
 *   Run it after flatten-school-yards.mjs and build-playgrounds.mjs.
 *   Plate rectangle: half-length L + 3 along t, half-width |g| + 3. That is the rectangle build-playgrounds keeps clear of buildings and roads.
 *   [B88] A plate is baked only where the ground range over it (5 m grid, runtime heightAt) is ≤ 0.3 m, shrinking sides within the equipment limits (see fit), i.e. where flatten-school-yards
 *   made the yard flat. The model top is 0.06 m above y and its skirt reaches 0.6 m below, so y = highest sample:
 *   the plate covers the cover-4 blotch, and terrain never shows through it.
 *   Row: [x, y, z, yaw = −t, sx = 2(L + 3)/84, 1, sz = 2(|g| + 3)/48]. The model is 84 × 48 m with its long axis on local +X;
 *   makeRotationY(−t) turns local +X to (cos t, sin t).
 *   estimated: procedural. Line layout and colours are generic, not surveyed per school.
 * Usage: node scripts/bake-school-yard.mjs [--check] [--dir <chunks folder>]
 */
import fs from 'node:fs';
import path from 'node:path';
import { bakeSlot, heightAt } from './bake-props.mjs';

const ROOT = path.resolve(import.meta.dirname, '..'), argv = process.argv.slice(2), ai = argv.indexOf('--dir');
const DIR = ai >= 0 ? path.resolve(argv[ai + 1]) : path.join(ROOT, 'public/chunks');
const man = JSON.parse(fs.readFileSync(path.join(DIR, 'manifest.json'), 'utf8'));
const REF_X = 84, REF_Z = 48, MAX_RANGE = 0.3, rows = [];
let skipped = 0;
// [B88] Re-measured on the flattened result: sample the ground on a 5 m grid (edges and corners included) instead of 9×5.
//   If the range is above MAX_RANGE, shrink one side at a time by 0.5 m (the side nearest the sample farthest from the median), down to limits that keep the equipment on the plate:
//   along t ≥ L − 2 each way (goals at L − 4); school side (sign g) ≥ |g| + 1.5 (platform and stand); other side ≥ |g| + 0.5 (pull-up bar at −g).
//   The plate may then sit off-centre: centre and scale come from the four sides.
const fit = (x, z, t, L, g) => {
  const ux = Math.cos(t), uz = Math.sin(t), sg = Math.sign(g) || 1, A = Math.abs(g), lim = [L - 2, L - 2, A + 1.5, A + .5];
  const S = [L + 3, L + 3, A + 3, A + 3];
  for (;;) {
    const p0 = -S[1], p1 = S[0], k0 = -S[3], k1 = S[2], np = Math.max(2, Math.ceil((p1 - p0) / 5)), nk = Math.max(2, Math.ceil((k1 - k0) / 5)), H = [];
    for (let i = 0; i <= np; i++) for (let j = 0; j <= nk; j++) { const p = p0 + (p1 - p0) * i / np, k = (k0 + (k1 - k0) * j / nk) * sg; H.push([heightAt(x + p * ux - k * uz, z + p * uz + k * ux, DIR), p, k * sg]); }
    const hs = H.map(h => h[0]).sort((a, b) => a - b), lo = hs[0], hi = hs[hs.length - 1];
    if (hi - lo <= MAX_RANGE) { const cp = (S[0] - S[1]) / 2, ck = (S[2] - S[3]) / 2 * sg; return [x + cp * ux - ck * uz, hi, z + cp * uz + ck * ux, -t, (S[0] + S[1]) / REF_X, 1, (S[2] + S[3]) / REF_Z]; }
    const med = hs[hs.length >> 1], [, bp, bk] = H.reduce((a, b) => Math.abs(b[0] - med) > Math.abs(a[0] - med) ? b : a);
    // side nearest the worst sample (distance from each edge), among sides still above their limit
    const d = [S[0] - bp, bp + S[1], S[2] - bk, bk + S[3]];
    let side = -1;
    for (const s2 of [0, 1, 2, 3].sort((a, b) => d[a] - d[b])) if (S[s2] - .5 >= lim[s2]) { side = s2; break; }
    if (side < 0) return null;
    S[side] -= .5;
  }
};
for (const k of Object.keys(man.playgrounds || {}).sort()) for (const [x, z, t, L, g] of man.playgrounds[k]) {
  const r = fit(x, z, t, L, g);
  if (r) rows.push(r); else skipped++;
}
// density check: runtime draws at most 200 per slot within 400 m of the player
let worst = 0;
for (const [x, , z] of rows) worst = Math.max(worst, rows.filter(r => (r[0] - x) ** 2 + (r[2] - z) ** 2 < 16e4).length);
if (worst > 200) { console.error(`[bake-school-yard] ${worst} plates within 400 m > slot cap 200`); process.exit(1); }
const r = bakeSlot('school-yard', rows, { dir: DIR });
console.log(`[bake-school-yard] plates ${rows.length} (skipped ${skipped}: ground range > ${MAX_RANGE} m) · max within 400 m ${worst} (cap 200) · estimated`);
if (r.changed === false) process.exitCode = 0;
