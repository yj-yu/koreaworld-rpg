#!/usr/bin/env node
// Take the small roofs over the mouths of the Hangang park passages (나들목) out of the map blocks: drawn as brick houses they shut the way.
// A block goes if it is at most 4 m high and 60 m2 large and stands within 3 m of the open part of a passage of road-structures.bin.
// So does the visitor centre of 서울함공원, which public/sights/seoulham-ships.js draws with its ships (REPLACED: a point in its outline).
// In place, see lib/hide-buildings.mjs. Run again after the chunks or the passages are rebuilt. Idempotent. Usage: node scripts/hide-passage-buildings.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
import { decodeChunk } from '../src/chunk-decode.js';
import { hideBuildings } from './lib/hide-buildings.mjs';
import { isHiddenFootprint } from './lib/carriageway-buildings.mjs';

const ROOT = path.resolve(import.meta.dirname, '..'), DIR = path.join(ROOT, 'public/chunks'), manTxt = fs.readFileSync(path.join(DIR, 'manifest.json'), 'utf8'), manifest = JSON.parse(manTxt);
const b = fs.readFileSync(path.join(ROOT, 'public/data/road-structures.bin')), items = [], open = [], { abs, hypot, max, min } = Math; let o = 8;
for (let k = b.readUInt32LE(4); k--;) { const it = { type: b[o], P: [], nm: '' }, n = b.readUInt16LE(o + 2); o += 4; for (let i = 0; i < n; i++, o += 10) it.P.push([b.readInt32LE(o) / 10, b.readInt32LE(o + 4) / 10]); items.push(it); }
for (let k = b.readUInt16LE(o), p = o + 2; k--;) { const l = b[p + 2]; items[b.readUInt16LE(p)].nm = b.toString('utf8', p + 3, p + 3 + l); p += 3 + l; }
items.forEach((it, i) => { const c = items[i + 1]; if (it.type === 8 && /나들목/.test(it.nm) && c?.type === 9) open.push([it.P[0], c.P[0]], [c.P.at(-1), it.P.at(-1)]); });
const far = (x, z, [[ax, az], [bx, bz]]) => { const dx = bx - ax, dz = bz - az, u = max(0, min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return hypot(ax + dx * u - x, az + dz * u - z); };
const REPLACED = [[-7126.5, 1432]], within = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) if (P[i + 1] > z !== P[j + 1] > z && x < (P[j] - P[i]) * (z - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) c = !c; return c; };
const chunks = new Map(), targets = [];
for (const [ck, meta] of Object.entries(manifest.chunks)) {
  const near = open.filter(([p]) => abs(p[0] - meta.tx * 500 - 250) < 320 && abs(p[1] - meta.tz * 500 - 250) < 320), model = REPLACED.filter(([x, z]) => abs(x - meta.tx * 500 - 250) < 320 && abs(z - meta.tz * 500 - 250) < 320); if (!near.length && !model.length) continue;
  const buf = fs.readFileSync(path.join(DIR, meta.file)), dec = decodeChunk(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength)); chunks.set(ck, { ck, meta, buf, dec });
  dec.buildings.forEach((q, bi) => {
    const P = q.pts, n = P.length / 2; if (isHiddenFootprint(P)) return; const own = model.some(([x, z]) => within(P, x, z)); if (q.h > 4 && !own) return; let cx = 0, cz = 0, area = 0;
    for (let k = 0; k < n; k++) { const j = (k + 1) % n; cx += P[2 * k] / n; cz += P[2 * k + 1] / n; area += (P[2 * k] * P[2 * j + 1] - P[2 * j] * P[2 * k + 1]) / 2; }
    if (own || abs(area) < 60 && near.some(s => far(cx, cz, s) < 3 || Array.from({ length: n }, (_, k) => k).some(k => far(P[2 * k], P[2 * k + 1], s) < 3))) targets.push({ ck, bi, h: q.h, P, cx, cz });
  });
}
console.log(`[passage-buildings] ${targets.length} small roofs over ${open.length} mouths ${targets.map(t => [t.cx, t.cz].map(Math.round))}`);
if (process.argv.includes('--check')) process.exit(targets.length ? 1 : 0);
if (targets.length) hideBuildings({ ROOT, manifest, manTxt, chunks, targets, tag: 'passage' });
