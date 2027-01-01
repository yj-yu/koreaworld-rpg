#!/usr/bin/env node
// Take the plain map blocks of the river bus piers off their pontoons: public/hanriver/pier-houses.js draws these buildings.
// In place, see lib/hide-buildings.mjs. Run again after the chunks are rebuilt. Idempotent. Usage: node scripts/hide-pier-buildings.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
import { decodeChunk } from '../src/chunk-decode.js';
import { hideBuildings } from './lib/hide-buildings.mjs';
import { isHiddenFootprint } from './lib/carriageway-buildings.mjs';
import { pierHouse } from '../public/hanriver/pier-houses.js';

const ROOT = path.resolve(import.meta.dirname, '..'), DIR = path.join(ROOT, 'public/chunks'), manTxt = fs.readFileSync(path.join(DIR, 'manifest.json'), 'utf8'), manifest = JSON.parse(manTxt);
const piers = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/hangang-water.json'), 'utf8')).piers.filter(p => pierHouse(p, p.hw + 2.5)), chunks = new Map(), targets = [];
for (const [ck, meta] of Object.entries(manifest.chunks)) {
  const [tx, tz] = meta.file.match(/-?\d+/g).map(Number), near = piers.filter(p => Math.abs(p.c[0] - tx * 500 - 250) < 320 && Math.abs(p.c[1] - tz * 500 - 250) < 320); if (!near.length) continue;
  const buf = fs.readFileSync(path.join(DIR, meta.file)), dec = decodeChunk(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength)); chunks.set(ck, { ck, meta, buf, dec });
  dec.buildings.forEach((b, bi) => {
    if (isHiddenFootprint(b.pts)) return; let cx = 0, cz = 0; const n = b.pts.length / 2; for (let k = 0; k < n; k++) { cx += b.pts[2 * k] / n; cz += b.pts[2 * k + 1] / n; }
    if (near.some(p => Math.abs((cx - p.c[0]) * p.u[0] + (cz - p.c[1]) * p.u[1]) < p.hl && Math.abs(-(cx - p.c[0]) * p.u[1] + (cz - p.c[1]) * p.u[0]) < p.hw)) targets.push({ ck, bi, h: b.h, P: b.pts, cx, cz });
  });
}
console.log(`[pier-buildings] ${targets.length} map blocks on ${piers.length} river bus piers`);
if (process.argv.includes('--check')) process.exit(targets.length ? 1 : 0);
if (targets.length) hideBuildings({ ROOT, manifest, manTxt, chunks, targets, tag: 'pier' });
