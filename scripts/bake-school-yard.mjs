#!/usr/bin/env node
/**
 * bake-school-yard.mjs — [BLDG-B86] Bake school-yard.glb plates (masato dirt + white track and lines + low curb) into public/chunks/bake.json (A48·A50 format).
 *   Input: manifest.playgrounds rows [x, z, t, L, g(, n)] from build-playgrounds.mjs (B85 OSM rectangles, B86 plate clearance).
 *   Run it after flatten-school-yards.mjs and build-playgrounds.mjs.
 *   Plate rectangle: half-length L + 3 along t, half-width |g| + 3. That is the rectangle build-playgrounds keeps clear of buildings and roads.
 *   A plate is baked only where the ground range over the rectangle (9×5 samples, runtime heightAt) is ≤ 0.3 m, i.e. where flatten-school-yards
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
for (const k of Object.keys(man.playgrounds || {}).sort()) for (const [x, z, t, L, g] of man.playgrounds[k]) {
  const ux = Math.cos(t), uz = Math.sin(t), P = L + 3, Q = Math.abs(g) + 3, H = [];
  for (let i = -4; i <= 4; i++) for (let j = -2; j <= 2; j++) { const p = i / 4 * P, q = j / 2 * Q; H.push(heightAt(x + p * ux - q * uz, z + p * uz + q * ux, DIR)); }
  const hi = Math.max(...H);
  if (hi - Math.min(...H) > MAX_RANGE) { skipped++; continue; }
  rows.push([x, hi, z, -t, 2 * P / REF_X, 1, 2 * Q / REF_Z]);
}
// density check: runtime draws at most 200 per slot within 400 m of the player
let worst = 0;
for (const [x, , z] of rows) worst = Math.max(worst, rows.filter(r => (r[0] - x) ** 2 + (r[2] - z) ** 2 < 16e4).length);
if (worst > 200) { console.error(`[bake-school-yard] ${worst} plates within 400 m > slot cap 200`); process.exit(1); }
const r = bakeSlot('school-yard', rows, { dir: DIR });
console.log(`[bake-school-yard] plates ${rows.length} (skipped ${skipped}: ground range > ${MAX_RANGE} m) · max within 400 m ${worst} (cap 200) · estimated`);
if (r.changed === false) process.exitCode = 0;
