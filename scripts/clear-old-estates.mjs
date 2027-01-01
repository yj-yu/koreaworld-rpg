#!/usr/bin/env node
// Take away the houses that made way for new estates and towers.
//
// The survey behind the city is older than many estates. Between and under
// their towers it still draws the cleared alley houses.
// scripts/lib/seoul-new-estates.json lists
//   hide: low houses inside a named estate of the open map whose towers were
//         mostly absent, and houses or slivers of a wall that overlap an absent tower
//   add:  the outline, height and kind of the absent towers
//   lots: the whole ground of an estate, where its alleys have gone with the cars parked in them
// A low shop or hall that really stands in such an estate goes too, because
// the old data cannot tell it from a cleared house.
// The stairs, gates, bins and hydrants baked onto those houses, or standing
// where a tower goes, leave with them, and so do cars parked there.
//
//   node scripts/clear-old-estates.mjs [--check]
//   node scripts/add-seoul-gap-buildings.mjs --towers=scripts/lib/seoul-new-estates.json
// Running it again changes nothing.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { decodeChunk } from '../src/chunk-format.js';
import { isHiddenFootprint } from './lib/carriageway-buildings.mjs';
import { clearHouses } from './lib/clear-houses.mjs';

const ROOT = path.resolve(import.meta.dirname, '..'), DIR = path.join(ROOT, 'public/chunks');
const { hide, add, lots: grounds = {} } = JSON.parse(readFileSync(path.join(ROOT, 'scripts/lib/seoul-new-estates.json')));
const manTxt = readFileSync(path.join(DIR, 'manifest.json'), 'utf8'), manifest = JSON.parse(manTxt);
const chunks = new Map(), targets = [];
for (const [ck, meta] of Object.entries(manifest.chunks)) {
  if (meta.kr) continue;
  const buf = readFileSync(path.join(DIR, meta.file));
  chunks.set(ck, { ck, meta, buf, dec: decodeChunk(Uint8Array.from(buf).buffer) });
}
let rows = 0;
for (const [ck, list] of Object.entries(hide)) {
  const old = chunks.get(ck).dec.buildings.map((b, bi) => {
    let cx = 0, cz = 0, a = 0; const P = b.pts, n = P.length / 2;
    for (let i = 0, j = n - 1; i < n; j = i++) {
      cx += P[i * 2] / n; cz += P[i * 2 + 1] / n;
      a += P[j * 2] * P[i * 2 + 1] - P[i * 2] * P[j * 2 + 1];
    }
    return { ck, bi, h: b.h, P, cx, cz, a: Math.abs(a / 2) };
  });
  // a tower of the list may stand on the outline of the old building
  const fresh = o => (add[ck] || []).some(([h, , , P]) => Math.abs(o.h - h) < .1 && Math.abs(o.P[0] - P[0]) + Math.abs(o.P[1] - P[1]) < 1);
  for (const [x, z, area, below = Infinity] of list) {
    rows++;
    const t = old.find(o => !o.taken && o.h < below && Math.hypot(o.cx - x, o.cz - z) < .2 && Math.abs(o.a - area) < 1.5 + area * .01 && !fresh(o));
    if (!t || isHiddenFootprint(t.P)) continue;
    t.taken = true;
    targets.push(t);
  }
}
console.log(`[clear-old-estates] ${targets.length} of ${rows} listed houses still stand`);
if (process.argv.includes('--check')) process.exit(targets.length ? 1 : 0);
if (!targets.length) process.exit(0);

clearHouses({ ROOT, manifest, manTxt, chunks, targets, add, lots: grounds, tag: 'clear-old-estates' });
