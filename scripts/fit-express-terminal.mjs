// Ground of the two coach yards of the Seoul Express Bus Terminal (Sinbanpo-ro 176 and 194, Seocho-gu).
// The map had the car parks on the terminal roofs drawn as buildings and lanes on the ground, a solid block where coaches pass
// under a parking deck, and bumps of up to 7 m from the elevation grid. All of it stood where coaches load.
// Outlines and lanes: OpenStreetMap contributors, ODbL (ways 356127040, 309352819, 356129682, 516434532, 1206220496, 1206220497).
// The levels of the yards are estimates: both terminals load on one floor. Notes: scripts/express-terminal.md
// Usage: node scripts/fit-express-terminal.mjs [--write]
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { decodeChunk, encodeChunk, decodeTerrainTile, encodeTerrainTile } from '../src/chunk-format.js';
import { hideParcels } from './lib/slab-site.mjs';
import { toWorld, toLocal, yardLevel, YARDS } from '../public/places/express-terminal-plan.js';

process.chdir(fileURLToPath(new URL('..', import.meta.url)));
const WRITE = process.argv.includes('--write'), file = p => 'public/' + p, hash = b => createHash('sha256').update(b).digest('hex');
const need = what => assert.ok(WRITE, what + ' with --write');

// Rooftop huts of the Honam concourse, and the parking deck over the Yeongdong yard (public/places/express-terminal.js draws both).
const OLD = JSON.parse(readFileSync('data/express-terminal/old-blocks.json', 'utf8'));
for (const [tile, rows] of Object.entries(OLD.blocks)) hideParcels(tile, rows, false);

// Lanes that lie on the roofs, and the coach lane that the place draws itself. They keep their index as a short stub at the street end.
for (const [tile, stubs] of Object.entries(OLD.lanes)) {
  const path = file('chunks/c_' + tile + '.bin'), src = readFileSync(path), { tx, tz, buildings, roads } = decodeChunk(Uint8Array.from(src).buffer);
  const encode = () => Buffer.from(encodeChunk(tx, tz, buildings, roads)); assert.ok(src.equals(encode()), 'lossy tile update');
  for (const { index, from, to } of stubs) {
    const p = roads[index].pts, near = (a, b) => a.length === b.length && b.every((v, i) => Math.abs(a[i] - v) < .6);
    if (near(p, to)) continue;
    assert.ok(near([...p.slice(0, 2), ...p.slice(-2)], from), 'review lane ' + tile + ' ' + index);
    roads[index].pts = Float32Array.from(to);
  }
  const out = encode(); if (out.equals(src)) continue;
  need('shorten the lanes of ' + tile);
  const text = readFileSync(file('chunks/manifest.json'), 'utf8'), manifest = JSON.parse(text), row = manifest.chunks[tile.replace('_', ',')];
  assert.equal(JSON.stringify(manifest), text); assert.equal(row.bytes, src.length);
  row.bytes = out.length; manifest.stats.totalChunkBytes += out.length - src.length;
  const a = hash(src), b = hash(out), index = file('data/arch-map/index.json'), inst = file('data/arch-inst/' + tile + '.bin'), table = readFileSync(index, 'utf8'), bytes = readFileSync(inst);
  assert.equal(table.split(a).length, 2); assert.equal(bytes.toString('hex', 16, 48), a); bytes.write(b, 16, 'hex');
  for (const [f, v] of [[path, out], [file('chunks/manifest.json'), JSON.stringify(manifest)], [inst, bytes], [index, table.replace(a, b)]]) writeFileSync(f, v);
}

// Level ground, eased into the streets around it over 12 m. Every tile that holds a node, halo included, gets the same height.
const smooth = t => t * t * (3 - 2 * t); let nodes = 0;
for (const [tx, tz] of [[2, 6], [2, 7]]) {
  const f = file(`chunks/height_${tx}_${tz}.bin`), raw = readFileSync(f), t = decodeTerrainTile(raw), heights = t.heights.slice(), before = OLD.ground[tx + '_' + tz] ??= {};
  assert.ok(raw.equals(Buffer.from(encodeTerrainTile(t))));
  for (let j = 0; j < t.n; j++) for (let i = 0; i < t.n; i++) {
    const x = t.x0 + i * t.cell, z = t.z0 + j * t.cell, [u, v] = toLocal(x, z); let best = 0, level = 0;
    for (const y of YARDS) { const d = Math.hypot(Math.max(y.x0 - u, u - y.x1, 0), Math.max(y.z0 - v, v - y.z1, 0)), w = d < 7.5 ? 1 : d > 19.5 ? 0 : smooth(1 - (d - 7.5) / 12); if (w > best) { best = w; level = yardLevel(y, u, v); } }
    if (!best) continue;
    const k = j * t.n + i, key = x + ',' + z, was = before[key] ??= Math.round(heights[k] * 10) / 10, h = Math.round((was + (level - was) * best) * 10) / 10;
    assert.ok([was, h].some(q => Math.abs(q - heights[k]) < .051), 'review ground ' + key + ' ' + heights[k]);
    heights[k] = h; nodes++;
  }
  const out = Buffer.from(encodeTerrainTile({ ...t, heights }));
  if (!out.equals(raw)) { need('level the yards'); writeFileSync(f, out); }
}
if (WRITE) writeFileSync('data/express-terminal/old-blocks.json', JSON.stringify(OLD) + '\n');

// No street tree, lamp or baked kerbside car stands in a yard.
const inside = (x, z, m = 0) => { const [u, v] = toLocal(x, z); return YARDS.some(y => u > y.x0 - m && u < y.x1 + m && v > y.z0 - m && v < y.z1 + m); };
{
  const path = file('data/landmark-tree-clear.json'), src = readFileSync(path, 'utf8'), trees = JSON.parse(src), label = '서울고속버스터미널 승차장', circles = [];
  for (const y of YARDS) { const r = Math.min(y.x1 - y.x0, y.z1 - y.z0) / 2, long = y.x1 - y.x0 > y.z1 - y.z0, n = Math.ceil((long ? y.x1 - y.x0 : y.z1 - y.z0) / (r * 1.4)); for (let i = 0; i < n; i++) { const t = (i + .5) / n, [x, z] = long ? toWorld(y.x0 + (y.x1 - y.x0) * t, (y.z0 + y.z1) / 2) : toWorld((y.x0 + y.x1) / 2, y.z0 + (y.z1 - y.z0) * t); circles.push([+(37.5665 - z / 110950).toFixed(7), +(126.978 + x / 88237.38064104556).toFixed(7), Math.round(r + 1), label]); } }
  trees.circles = [...circles, ...trees.circles.filter(c => c[3] !== label)];
  const next = JSON.stringify(trees, null, 2) + '\n'; if (next !== src) { need('clear the trees'); writeFileSync(path, next); }
}
{
  const path = file('data/parking/p_1_3.bin'), raw = readFileSync(path), n = raw.readUInt32LE(4), keep = [];
  for (let i = 0; i < n; i++) { const r = raw.subarray(8 + i * 6, 14 + i * 6), x = 2000 + r.readUInt16LE(0) * .05, z = 6000 + r.readUInt16LE(2) * .05; if (!inside(x, z, 1.5)) keep.push(r); }
  if (keep.length < n) { need('take out ' + (n - keep.length) + ' parked cars'); const head = Buffer.from(raw.subarray(0, 8)); head.writeUInt32LE(keep.length, 4); writeFileSync(path, Buffer.concat([head, ...keep])); console.log('parked cars taken out', n - keep.length); }
}
console.log('coach yards', nodes, 'ground nodes');
