#!/usr/bin/env node
// The riverside terrace (둔치) of the lower Cheonggyecheon, Gosanja Bridge to the Jungnangcheon, in the 10 m terrain. The terrain model
// runs the bank as one slope from the street down to the water, so the cycle path that lies on the terrace went up and down it by as
// much as 8 m in 70 m. The terrace is level across from the stream wall to the path, the bank rises behind it at 1:2 or steeper.
// Heights are an estimate (data/cheonggye-ttukseom-cycle.json). Ground under streets and buildings, and the far bank, stay as they are.
// Usage: node scripts/grade-cheonggye-lower.mjs --write | --check
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { decodeChunk, decodeTerrainTile, encodeTerrainTile } from '../src/chunk-format.js';
import { lowerLine, benchAt } from './lib/cheonggye-lower.mjs';
import { approachCeiling } from './lib/viaduct-ends.mjs';
import { levelled } from './lib/street-crossfall.mjs';

const write = process.argv.includes('--write'); assert.ok(write !== process.argv.includes('--check'), 'Use --write or --check');
const DIR = new URL('../public/chunks/', import.meta.url), read = f => fs.readFileSync(new URL(f, DIR));
const D = JSON.parse(fs.readFileSync(new URL('../public/data/cheonggyecheon.json', import.meta.url), 'utf8'));
const FLAT = 11, SLOPE = .5, REACH = 45, STREET = 9, HOUSE = 8, TIGHT = 5; // right under the path a building keeps only its own ground
const line = lowerLine(2).filter(p => benchAt(p[2]) !== null);
const seg = (x, z, ax, az, bx, bz) => { const u = bx - ax, v = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * u + (z - az) * v) / (u * u + v * v || 1))); return Math.hypot(x - ax - u * t, z - az - v * t); };

// streets on the ground and buildings within reach
const streets = [], houses = [], tiles = new Set();
for (const [x, z] of line) for (const a of [-60, 60]) for (const b of [-60, 60]) tiles.add(Math.floor((x + a) / 500) + '_' + Math.floor((z + b) / 500));
for (const k of tiles) {
  if (!fs.existsSync(new URL(`c_${k}.bin`, DIR))) continue;
  const c = decodeChunk(read(`c_${k}.bin`));
  for (const r of c.roads) if (r.c <= 5 && !(r.flags & 1)) for (let i = 0; i + 3 < r.pts.length; i += 2) streets.push([r.pts[i], r.pts[i + 1], r.pts[i + 2], r.pts[i + 3], r.w / 2 + STREET]);
  for (const b of c.buildings) houses.push(Array.from(b.pts).flat());
}
const kept = (x, z, tight) => streets.some(([a, b, c, d, r]) => Math.min(Math.abs(a - x), Math.abs(c - x)) < 300 && seg(x, z, a, b, c, d) < r) ||
  houses.some(p => { if (Math.abs(p[0] - x) > 200 || Math.abs(p[1] - z) > 200) return false; let inside = false;
    for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) { if (seg(x, z, p[j], p[j + 1], p[i], p[i + 1]) < HOUSE - 1.4 * tight) return true; if ((p[i + 1] > z) !== (p[j + 1] > z) && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) inside = !inside; }
    return inside; });
// metres from the centre line of the stream, positive on the side of the path
function fromStream(x, z) {
  let best = [Infinity, 0];
  for (let i = 1; i < D.s.length; i++) { const [ax, az] = D.s[i - 1], [bx, bz] = D.s[i]; if (Math.abs(ax - x) > 90 || Math.abs(az - z) > 90) continue; const d = seg(x, z, ax, az, bx, bz); if (d < best[0]) best = [d, ((bx - ax) * (z - az) - (bz - az) * (x - ax)) > 0 ? 1 : -1]; }
  return best[0] * best[1];
}
const memo = new Map();
function target(x, z, old, cover) {
  const key = x + ',' + z; if (!memo.has(key)) {
    let d = Infinity, p = null; for (const q of line) { const e = Math.hypot(q[0] - x, q[1] - z); if (e < d) { d = e; p = q; } }
    const f = d < REACH ? fromStream(x, z) : 0, side = p && Math.sign(fromStream(p[0], p[1]));
    memo.set(key, d >= REACH || kept(x, z, d <= FLAT ? TIGHT : 0) ? null : { d, y: benchAt(p[2]), water: Math.abs(f) < 1e8 && f * side < Math.abs(fromStream(p[0], p[1])) && f * side > 0 });
  }
  const m = memo.get(key); if (!m || (cover === 3 && !m.water && m.d > FLAT)) return old;
  if (levelled.has(key)) return old; // a street fitted by grade-seongsu-south.mjs, which also keeps the ground below the ramps
  const y = Math.round((m.d <= FLAT || m.water ? m.y : Math.max(m.y - (m.d - FLAT) * SLOPE, Math.min(old, m.y + (m.d - FLAT) * SLOPE))) * 10) / 10;
  return Math.min(y, Math.max(Math.round(approachCeiling(x, z) * 10) / 10, -99));
}
let changed = 0, files = 0, deep = 0;
for (const f of fs.readdirSync(DIR).filter(f => /^height_-?\d+_-?\d+\.bin$/.test(f)).sort()) {
  const [tx, tz] = f.match(/-?\d+/g).map(Number); if (tx < 4 || tx > 7 || tz < -2 || tz > 2) continue;
  const bytes = read(f), t = decodeTerrainTile(bytes); let n = 0;
  assert.ok(bytes.equals(Buffer.from(encodeTerrainTile(t))));
  for (let j = 0; j < t.n; j++) for (let i = 0; i < t.n; i++) { const q = j * t.n + i, old = Math.round(t.heights[q] * 10) / 10, y = target(t.x0 + i * t.cell, t.z0 + j * t.cell, old, t.cover[q]); if (Math.abs(y - old) > .05) { t.heights[q] = y; n++; deep = Math.max(deep, old - y); } }
  if (!n) continue; files++; changed += n; if (write) fs.writeFileSync(new URL(f, DIR), Buffer.from(encodeTerrainTile(t)));
}
console.log(`[cheonggye-lower] ${changed} terrain points in ${files} tiles, deepest cut ${deep.toFixed(1)} m`);
if (!write && changed) { console.error('Run node scripts/grade-cheonggye-lower.mjs --write'); process.exit(1); }
