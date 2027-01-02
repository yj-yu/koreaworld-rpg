#!/usr/bin/env node
// Take the floating buildings of the Han river out of the map blocks: public/hanriver/float-houses.js draws each with its own look
// (data/hangang/float-houses.json: at = mean of the corners of the block it replaces). Their shop boards go with them.
// The same for the buildings of the river parks (data/hangang/park-houses.json, `replaces`), drawn by public/hanriver/park-houses.js.
// Then the entrance stairs and rubbish bags (public/chunks/bake*.json) that stood against those blocks go too.
// In place, see lib/hide-buildings.mjs. Run again after the chunks are rebuilt, then nature/river-floats.mjs and nature/park-houses.mjs. Idempotent.
// Usage: node scripts/hide-float-buildings.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
import { decodeChunk } from '../src/chunk-decode.js';
import { hideBuildings } from './lib/hide-buildings.mjs';
import { isHiddenFootprint } from './lib/carriageway-buildings.mjs';
import { FILES } from './bake-props.mjs';

const ROOT = path.resolve(import.meta.dirname, '..'), DIR = path.join(ROOT, 'public/chunks'), manTxt = fs.readFileSync(path.join(DIR, 'manifest.json'), 'utf8'), manifest = JSON.parse(manTxt);
const list = f => JSON.parse(fs.readFileSync(path.join(ROOT, 'data/hangang', f), 'utf8')), spots = [...list('float-houses.json').houses.filter(h => h.at).map(h => h.at), ...list('park-houses.json').replaces], chunks = new Map(), targets = [], { abs, hypot } = Math;
for (const [ck, meta] of Object.entries(manifest.chunks)) {
  const near = spots.filter(([x, z]) => abs(x - meta.tx * 500 - 250) < 320 && abs(z - meta.tz * 500 - 250) < 320); if (!near.length) continue;
  const buf = fs.readFileSync(path.join(DIR, meta.file)), dec = decodeChunk(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength)); chunks.set(ck, { ck, meta, buf, dec });
  dec.buildings.forEach((q, bi) => { const P = q.pts, n = P.length / 2; if (isHiddenFootprint(P)) return; let cx = 0, cz = 0; for (let k = 0; k < n; k++) { cx += P[2 * k] / n; cz += P[2 * k + 1] / n; } if (near.some(([x, z]) => hypot(cx - x, cz - z) < 1)) targets.push({ ck, bi, h: q.h, P, cx, cz }); });
}
console.log(`[float-buildings] ${targets.length} blocks still drawn for ${spots.length} floating and park buildings`);
// what is left standing by a block that is gone: within reach of its middle and by no wall that still stands
const BY_WALL = new Set(['villa-stair-entry', 'alley-bags-2', 'alley-bags-3'].map(f => FILES.indexOf(f))), gone = new Set(targets.map(t => t.ck + ':' + t.bi)), json = f => JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8'));
const walls = []; for (const [ck, { dec }] of chunks) dec.buildings.forEach((q, bi) => { if (!gone.has(ck + ':' + bi) && !isHiddenFootprint(q.pts)) walls.push(q.pts); });
const wallNear = (x, z) => walls.some(P => { for (let a = 0, b = P.length - 2; a < P.length; b = a, a += 2) { const dx = P[a] - P[b], dz = P[a + 1] - P[b + 1], t = Math.max(0, Math.min(1, ((x - P[b]) * dx + (z - P[b + 1]) * dz) / (dx * dx + dz * dz || 1))); if (hypot(x - P[b] - t * dx, z - P[b + 1] - t * dz) < 2.5) return true; } return false; });
const loose = r => BY_WALL.has(r[0]) && spots.some(([x, z]) => hypot(r[1] - x, r[3] - z) < 25) && !wallNear(r[1], r[3]), rows = json('bake.json'), left = rows.filter(loose);
console.log(`[float-buildings] ${left.length} stairs and bags without a wall`);
if (process.argv.includes('--check')) process.exit(targets.length || left.length ? 1 : 0);
for (const f of left.length ? ['bake.json', ...new Set(left.map(r => `bake_${Math.floor(r[1] / 1000)}_${Math.floor(r[3] / 1000)}.json`))] : []) { const all = json(f), txt = fs.readFileSync(path.join(DIR, f), 'utf8'); fs.writeFileSync(path.join(DIR, f), JSON.stringify(all.filter(r => !loose(r))) + (txt.endsWith('\n') ? '\n' : '')); }
if (targets.length) hideBuildings({ ROOT, manifest, manTxt, chunks, targets, tag: 'float' });
