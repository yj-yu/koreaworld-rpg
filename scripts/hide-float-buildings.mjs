#!/usr/bin/env node
// Take the floating buildings of the Han river out of the map blocks: public/hanriver/float-houses.js draws each with its own look
// (data/hangang/float-houses.json: at = mean of the corners of the block it replaces). Their shop boards go with them.
// In place, see lib/hide-buildings.mjs. Run again after the chunks are rebuilt, then nature/river-floats.mjs. Idempotent.
// Usage: node scripts/hide-float-buildings.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
import { decodeChunk } from '../src/chunk-decode.js';
import { hideBuildings } from './lib/hide-buildings.mjs';
import { isHiddenFootprint } from './lib/carriageway-buildings.mjs';

const ROOT = path.resolve(import.meta.dirname, '..'), DIR = path.join(ROOT, 'public/chunks'), manTxt = fs.readFileSync(path.join(DIR, 'manifest.json'), 'utf8'), manifest = JSON.parse(manTxt);
const spots = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/hangang/float-houses.json'), 'utf8')).houses.filter(h => h.at).map(h => h.at), chunks = new Map(), targets = [], { abs, hypot } = Math;
for (const [ck, meta] of Object.entries(manifest.chunks)) {
  const near = spots.filter(([x, z]) => abs(x - meta.tx * 500 - 250) < 320 && abs(z - meta.tz * 500 - 250) < 320); if (!near.length) continue;
  const buf = fs.readFileSync(path.join(DIR, meta.file)), dec = decodeChunk(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength)); chunks.set(ck, { ck, meta, buf, dec });
  dec.buildings.forEach((q, bi) => { const P = q.pts, n = P.length / 2; if (isHiddenFootprint(P)) return; let cx = 0, cz = 0; for (let k = 0; k < n; k++) { cx += P[2 * k] / n; cz += P[2 * k + 1] / n; } if (near.some(([x, z]) => hypot(cx - x, cz - z) < 1)) targets.push({ ck, bi, h: q.h, P, cx, cz }); });
}
console.log(`[float-buildings] ${targets.length} blocks still drawn for ${spots.length} floating buildings`);
if (process.argv.includes('--check')) process.exit(targets.length ? 1 : 0);
if (targets.length) hideBuildings({ ROOT, manifest, manTxt, chunks, targets, tag: 'float' });
