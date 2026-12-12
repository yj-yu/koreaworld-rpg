#!/usr/bin/env node
// Adds the road underpasses under rail station houses (scripts/lib/station-underpasses.mjs, estimated) to public/data/road-structures.bin
// without the Overture input that scripts/build-road-structures.mjs needs (raw/overture is not in every checkout): reads the baked file,
// drops any items it added before (same type and first point), appends the items (after the baked ones, so the name appendix indices
// stay valid) and writes the file back. build-road-structures.mjs adds the same items on a full rebake.
// Ground heights: the same DEM sampler as build-road-structures.mjs (height tiles, else the overview).
// Then run node scripts/add-tunnel-map-roads.mjs so the traffic graph drives through the covered sections.
// Usage: node scripts/add-station-underpasses.mjs [--check]   (--check: exit 1 if the file would change)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { decodeTerrainTile, decodeTerrainOverview, terrainTileCoords } from '../src/chunk-format.js';
import { stationUnderpassItems } from './lib/station-underpasses.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), CH = path.join(ROOT, 'public/chunks'), OUT = path.join(ROOT, 'public/data/road-structures.bin');
const CHECK = process.argv.includes('--check');
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
// DEM, as build-road-structures.mjs (the worker's triangle interpolation)
const manifest = JSON.parse(fs.readFileSync(path.join(CH, 'manifest.json'), 'utf8'));
const OV = decodeTerrainOverview(ab(fs.readFileSync(path.join(CH, path.basename(manifest.terrain.overview)))));
const tiles = new Map();
const tri = (H, nx, nz, x0, z0, cell, x, z) => {
  const fx = Math.min(Math.max((x - x0) / cell, 0), nx - 1.0001), fz = Math.min(Math.max((z - z0) / cell, 0), nz - 1.0001);
  const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j;
  const ha = H[j * nx + i], hb = H[j * nx + i + 1], hc = H[(j + 1) * nx + i], hd = H[(j + 1) * nx + i + 1];
  return u + v <= 1 ? ha + (hb - ha) * u + (hc - ha) * v : hd + (hc - hd) * (1 - u) + (hb - hd) * (1 - v);
};
function ht(x, z) {
  const [tx, tz] = terrainTileCoords(x, z), k = tx + ',' + tz;
  if (!tiles.has(k)) { const f = path.join(CH, `height_${tx}_${tz}.bin`); tiles.set(k, fs.existsSync(f) ? decodeTerrainTile(ab(fs.readFileSync(f)), true) : null); }
  const t = tiles.get(k);
  if (t && x >= t.x0 && z >= t.z0 && x <= t.x0 + (t.n - 1.0001) * t.cell && z <= t.z0 + (t.n - 1.0001) * t.cell) return tri(t.heights, t.n, t.n, t.x0, t.z0, t.cell, x, z);
  return tri(OV.heights, OV.nx, OV.nz, OV.x0, OV.z0, OV.cell, x, z);
}

// read
const src = fs.readFileSync(OUT), dv = new DataView(src.buffer, src.byteOffset, src.byteLength);
if (dv.getUint32(0, true) !== 0x52545352) throw new Error('road-structures.bin: bad magic');
const items = [];
let o = 8;
for (let k = 0, n = dv.getUint32(4, true); k < n; k++) {
  const type = dv.getUint8(o), w10 = dv.getUint8(o + 1), m = dv.getUint16(o + 2, true), P = [], Y = [];
  o += 4;
  for (let i = 0; i < m; i++, o += 10) { P.push([dv.getInt32(o, true), dv.getInt32(o + 4, true)]); Y.push(dv.getInt16(o + 8, true)); }
  items.push({ type, w10, P, Y });
}
const names = [];
for (let k = 0, n = dv.getUint16(o, true), p = o + 2; k < n; k++) { const i = dv.getUint16(p, true), len = src[p + 2]; names.push([i, src.subarray(p + 3, p + 3 + len)]); p += 3 + len; }
// replace earlier copies of ours (only ever at the end, after every named item)
const add = stationUnderpassItems(ht).map(it => ({ type: it.type, w10: Math.round(it.w * 10), P: it.P.map(([x, z]) => [Math.round(x * 10), Math.round(z * 10)]), Y: it.Y.map(y => Math.round(y * 10)) }));
const same = (a, b) => a.type === b.type && Math.hypot(a.P[0][0] - b.P[0][0], a.P[0][1] - b.P[0][1]) <= 5;
let keep = items.length; while (keep > 0 && add.some(a => same(a, items[keep - 1]))) keep--;
const lastNamed = names.reduce((m, [i]) => Math.max(m, i), -1);
if (keep <= lastNamed) throw new Error('an earlier underpass item sits before a named item: rebake road-structures first');
const all = [...items.slice(0, keep), ...add];
// write
let bytes = 8; for (const it of all) bytes += 4 + it.P.length * 10;
bytes += 2 + names.reduce((s, [, b]) => s + 3 + b.length, 0);
const buf = Buffer.alloc(bytes);
let q = buf.writeUInt32LE(0x52545352, 0); q = buf.writeUInt32LE(all.length, q);
for (const it of all) {
  q = buf.writeUInt8(it.type, q); q = buf.writeUInt8(it.w10, q); q = buf.writeUInt16LE(it.P.length, q);
  it.P.forEach((p, i) => { q = buf.writeInt32LE(p[0], q); q = buf.writeInt32LE(p[1], q); q = buf.writeInt16LE(it.Y[i], q); });
}
q = buf.writeUInt16LE(names.length, q);
for (const [i, b] of names) { q = buf.writeUInt16LE(i, q); q = buf.writeUInt8(b.length, q); q += b.copy(buf, q); }
const changed = !buf.equals(src), info = add.map(it => `type ${it.type} ${it.P.length} pts y ${it.Y[0] / 10}..${it.Y.at(-1) / 10}`).join('; ');
if (CHECK) { console.log(`[station-underpasses] --check: ${add.length} items, ${changed ? 'WOULD CHANGE' : 'same'} (${info})`); process.exit(changed ? 1 : 0); }
if (changed) fs.writeFileSync(OUT, buf);
console.log(`[station-underpasses] ${add.length} items ${changed ? 'written' : 'already there'} (${items.length - keep} replaced), ${all.length} items in all: ${info}`);
