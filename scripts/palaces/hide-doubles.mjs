#!/usr/bin/env node
// Hides map buildings that a palace model already shows. The row number and the size of the tile stay. Run again after a rebuild of the tiles.
// [x, z of the middle, height] in game metres.
import fs from 'node:fs';
import path from 'node:path';
import { decodeChunk } from '../../src/chunk-decode.js';
import { hideBuildings } from '../lib/hide-buildings.mjs';

const DOUBLES = [
  [1026, -1289, 12], // the low tiled range west of Donhwamun stood as a white office block with five floors against the gate
];
const ROOT = path.resolve(import.meta.dirname, '../..'), DIR = path.join(ROOT, 'public/chunks');
const manTxt = fs.readFileSync(path.join(DIR, 'manifest.json'), 'utf8'), manifest = JSON.parse(manTxt), chunks = new Map(), targets = [];
for (const [x, z, h] of DOUBLES) {
  const ck = Math.floor(x / 500) + ',' + Math.floor(z / 500), meta = manifest.chunks[ck], buf = fs.readFileSync(path.join(DIR, meta.file));
  const c = chunks.get(ck) || { ck, meta, buf, dec: decodeChunk(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength)) };
  chunks.set(ck, c);
  c.dec.buildings.forEach((b, bi) => {
    const n = b.pts.length / 2; let cx = 0, cz = 0, wide = 0;
    for (let i = 0; i < n; i++) { cx += b.pts[2 * i] / n; cz += b.pts[2 * i + 1] / n; }
    for (let i = 0; i < n; i++) wide = Math.max(wide, Math.hypot(b.pts[2 * i] - cx, b.pts[2 * i + 1] - cz));
    if (wide > 1 && Math.abs(b.h - h) < .1 && Math.hypot(cx - x, cz - z) < 6) targets.push({ ck, bi, h: b.h, P: b.pts, cx, cz });
  });
}
console.log('[palace doubles] to hide: ' + targets.length);
if (process.argv.includes('--check')) process.exit(targets.length ? 1 : 0);
if (targets.length) hideBuildings({ ROOT, manifest, manTxt, chunks, targets, tag: 'palace doubles' });
