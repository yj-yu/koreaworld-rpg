#!/usr/bin/env node
// Apartment gates (bake slot 16, scripts/lib/street-props-place.mjs) that stand with a building within 8 m behind them: a gate against a
//   wall (2026-12-18 street view check, 1,955 of 4,513 rows). The placer skips those spots now; this trims the rows already baked so the
//   rest of bake.json (moved by the road realign and terrain resnaps) stays as it is. Same probe points as the placer:
//   (0, 2.5), (0, 5), (0, 8), (-2.5, 5), (2.5, 5) m (along, behind), behind = away from the road (the gate faces the road, yaw).
// Usage: node scripts/trim-walled-gates.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
import { decodeChunk } from '../src/chunk-format.js';
import { FILES, bakeSlot } from './bake-props.mjs';

const ROOT = path.resolve(import.meta.dirname, '..'), CD = path.join(ROOT, 'public/chunks'), SLOT = 16, NAME = FILES[SLOT];
const rows = JSON.parse(fs.readFileSync(path.join(CD, 'bake.json'), 'utf8')).filter(r => r[0] === SLOT && r.length <= 8);
const chunks = new Map(), chunk = (tx, tz) => {
  const k = tx + ',' + tz; if (chunks.has(k)) return chunks.get(k);
  const f = path.join(CD, `c_${tx}_${tz}.bin`), b = fs.existsSync(f) ? fs.readFileSync(f) : null;
  const d = b ? decodeChunk(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)) : null; chunks.set(k, d); return d;
};
const inPoly = (x, z, P) => { let c = false; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) if ((P[i + 1] > z) !== (P[j + 1] > z) && x < (P[j] - P[i]) * (z - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) c = !c; return c; };
const inBldg = (x, z) => { const d = chunk(Math.floor(x / 500), Math.floor(z / 500)); return !!d?.buildings?.some(b => inPoly(x, z, b.pts)); };
// Gates that stood across a public walking street: Hongdae's Red Road (어울마당로), which has no apartment entrance there.
const PUBLIC = [[-5002.4, 1732.1]];
const keep = [];
for (const r of rows) {
  const [, x, , z, yaw] = r, bx = -Math.sin(yaw), bz = -Math.cos(yaw), ax = -bz, az = bx;
  if (PUBLIC.some(([a, b]) => Math.hypot(a - x, b - z) < 2)) continue;
  if (![[0, 2.5], [0, 5], [0, 8], [-2.5, 5], [2.5, 5]].some(([u, v]) => inBldg(x + ax * u + bx * v, z + az * u + bz * v))) keep.push(r.slice(1));
}
console.log(`[gates] ${NAME}: ${rows.length} rows, ${rows.length - keep.length} against a wall, ${keep.length} kept`);
bakeSlot(NAME, keep);
