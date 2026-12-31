#!/usr/bin/env node
// Hide ordinary map buildings that stand inside a landmark's exclusion area,
// in place (indices, counts and chunk byte sizes stay, see lib/hide-buildings.mjs).
// Run after moving or reshaping a landmark. Idempotent. Usage: node scripts/hide-landmark-buildings.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
import { decodeChunk } from '../src/chunk-decode.js';
import { SEOUL_ORIGIN as O, SEOUL_HERO_LANDMARKS, heroLandmarkExclusion, heroLandmarkHitsBuilding } from '../src/districts.js';
import { hideBuildings } from './lib/hide-buildings.mjs';
import './lib/world-static.mjs'; // fills SEOUL_HERO_LANDMARKS
import { isHiddenFootprint } from './lib/carriageway-buildings.mjs';

const ROOT = path.resolve(import.meta.dirname, '..'), DIR = path.join(ROOT, 'public/chunks');
const manTxt = fs.readFileSync(path.join(DIR, 'manifest.json'), 'utf8'), manifest = JSON.parse(manTxt);
// Leftovers just outside an outline: two annexes of the old market lane, a false box on the car park of the football field,
//   and the stele house of Tapgol Park, which stood as a brick block (its own model has it),
//   the shrine and the main gate of Hyochang Park (public/places/hyochang-park-build.js draws both).
const EXTRA = [[-3522.8, 5784.6], [-3516.8, 5778.9], [-3354.5, 5697.2], [937.7, -508.0], [-1542.7, 2347.6], [-1403.5, 2454.0]]; // centres, x z
const chunks = new Map(), targets = [], count = {};
for (const [ck, meta] of Object.entries(manifest.chunks)) {
  const buf = fs.readFileSync(path.join(DIR, meta.file));
  chunks.set(ck, { ck, meta, buf, dec: decodeChunk(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength)) });
}
const zones = SEOUL_HERO_LANDMARKS.map(l => heroLandmarkExclusion(l, lon => (lon - O.lon) * O.kx, lat => (O.lat - lat) * O.kz));
for (const c of chunks.values()) c.dec.buildings.forEach((b, bi) => {
  if (isHiddenFootprint(b.pts)) return;
  let cx = 0, cz = 0; const n = b.pts.length / 2;
  for (let k = 0; k < b.pts.length; k += 2) { cx += b.pts[k] / n; cz += b.pts[k + 1] / n; }
  const z = zones.find(z => Math.hypot(cx - z.x, cz - z.z) < 700 && heroLandmarkHitsBuilding(z, b.pts, cx, cz));
  const extra = EXTRA.some(e => Math.hypot(cx - e[0], cz - e[1]) < 1);
  if (!z && !extra) return;
  const id = z?.id || 'extra';
  count[id] = (count[id] || 0) + 1;
  targets.push({ ck: c.ck, bi, h: b.h, P: b.pts, cx, cz });
});
console.log('[landmark] buildings inside landmarks:', targets.length, JSON.stringify(count));
if (process.argv.includes('--check')) process.exit(targets.length ? 1 : 0);
if (targets.length) hideBuildings({ ROOT, manifest, manTxt, chunks, targets, tag: 'landmark' });
