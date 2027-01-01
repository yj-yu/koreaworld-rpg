#!/usr/bin/env node
// Classroom buildings that the address map gives one or two floors (data/places/seoul-school-floors.json) get their real
// floors from OpenStreetMap, or an estimate that keeps the estimated flag. A row whose building no longer has the old height
// is skipped, so a second run changes nothing. A storey is 3.5 m, as for all other floors in the chunks, plus the .3 m of a parapet.
// Usage: node scripts/raise-school-blocks.mjs [--check], then bake-annexes.mjs, build-playgrounds.mjs --dir public/chunks, bake-school-clock.mjs
import fs from 'node:fs';
import path from 'node:path';
import { decodeChunk } from '../src/chunk-decode.js';
import { SEOUL_ORIGIN as O } from '../src/districts.js';
import { hideBuildings } from './lib/hide-buildings.mjs';
import { isHiddenFootprint } from './lib/carriageway-buildings.mjs';

const ROOT = path.resolve(import.meta.dirname, '..'), DIR = path.join(ROOT, 'public/chunks');
const manTxt = fs.readFileSync(path.join(DIR, 'manifest.json'), 'utf8'), manifest = JSON.parse(manTxt);
const rows = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/places/seoul-school-floors.json'), 'utf8')).rows
  .map(([lat, lon, was, floors, est]) => ({ x: (lon - O.lon) * O.kx, z: (O.lat - lat) * O.kz, was, to: floors * 3.5 + .3, est }));
const chunks = new Map(), targets = [];
let done = 0;
for (const [ck, meta] of Object.entries(manifest.chunks)) {
  const buf = fs.readFileSync(path.join(DIR, meta.file));
  const c = { ck, meta, buf, dec: decodeChunk(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength)) };
  chunks.set(ck, c);
  c.dec.buildings.forEach((b, bi) => {
    if (b.k !== 4 || isHiddenFootprint(b.pts)) return;
    let cx = 0, cz = 0; const n = b.pts.length / 2;
    for (let k = 0; k < b.pts.length; k += 2) { cx += b.pts[k] / n; cz += b.pts[k + 1] / n; }
    const row = rows.find(r => Math.hypot(cx - r.x, cz - r.z) < .5);
    if (!row) return;
    if (Math.abs(b.h - row.was) < .06) targets.push({ ck, bi, h: b.h, P: b.pts, cx, cz, to: row.to, est: row.est });
    else if (Math.abs(b.h - row.to) < .06) done++;
  });
}
console.log(`[raise-school-blocks] ${rows.length} rows: ${done} already raised, ${targets.length} still to raise`);
if (process.argv.includes('--check')) process.exitCode = targets.length || done < rows.length ? 1 : 0;
else if (targets.length) hideBuildings({ ROOT, manifest, manTxt, chunks, targets, tag: 'raise' });
