#!/usr/bin/env node
/**
 * park-woods.mjs: trees for the hills and parks of Seoul that are closed wood from above but stood as open lawn.
 * Source: data/seoul-tree-cells.bin (ESA WorldCover, CC BY 4.0) says where; land cover, ways and buildings of the chunks (OpenStreetMap, ODbL) say
 *   what is in the way. Ground painted as forest has trees of its own and is left alone. Single places, kinds and heights are ESTIMATES.
 * Clearance: 1.2 m from footpaths, 3 m from streets, 4 m from buildings, 6 m from pavilions and springs, and the circles of landmark-tree-clear.json.
 * Output: public/data/nature/park-woods.bin, deflated 'PWDS', u16 tiles; per 250 m tile: i16 i, i16 j, 128 bytes: one bit for each of the 32 x 32 spots of
 *   spot() in public/nature/park-woods.js, which plants them.
 * Usage: node scripts/nature/park-woods.mjs [--check]   (rerun after terrain, road or building changes)
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { decodeTerrainTile, decodeChunk } from '../../src/chunk-format.js';
import { pip } from '../../public/props-ext/alley-life.js';
import { edgeD } from '../../public/props-ext/small-parks-seoul.js';
import { wayIndex } from '../../public/props-ext/park-planting.js';
import { spot, N, TILE } from '../../public/nature/park-woods.js';

const ROOT = path.resolve(import.meta.dirname, '../..'), CH = path.join(ROOT, 'public/chunks'), OUT = path.join(ROOT, 'public/data/nature/park-woods.bin');
const buf = p => { const b = fs.readFileSync(p); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); }, json = p => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
const { floor, hypot, round } = Math, O = json('public/chunks/manifest.json').origin, LAWN = { 2: 1, 5: 1, 32: 1 }, FEW = 6; // fewer trees than this in a tile are left out

// sports grounds and the two stages of Seoul Forest (OpenStreetMap outlines, public/nature/seoulsup.js): middle, half length and width, turn. No tree on them
const LAID = [[5480.2, 2208.9, 41, 15.5, -.32], [5460.9, 2236.6, 31.5, 13.5, -.32], [5533.1, 2239.1, 15.5, 27, -.32], [5572.4, 2246, 14.7, 9.5, -.33], [5561.6, 2281.3, 12.7, 17, -.32], [5677.2, 2383.9, 31.5, 19.3, -.324], [5558, 2529.8, 18.5, 14, -.333], [5368, 2339.7, 11, 18, -.333], [5421.9, 2201, 10.8, 26, -.304]];
const laid = (x, z) => LAID.some(([a, b, l, w, t]) => { const p = x - a, q = z - b, c = Math.cos(t), s = Math.sin(t); return Math.abs(p * c - q * s) < l + 1.5 && Math.abs(p * s + q * c) < w + 1.5; });
// the trees round the family lawn of Seoul Forest stand so close (photographs parks.seoul.go.kr) that these join the ones of the forest ground
const belt = (x, z) => hypot(x - 5440, z - 2392) < 135;
export function build() {
  const t = fs.readFileSync(path.join(ROOT, 'data/seoul-tree-cells.bin')), wx = t.readInt32LE(4), wz = t.readInt32LE(8), nx = t.readUInt16LE(12), nz = t.readUInt16LE(14), bits = zlib.inflateSync(t.subarray(16));
  const wood = (x, z) => { const k = floor((z - wz) / 20) * nx + floor((x - wx) / 20); return bits[k >> 3] >> (k & 7) & 1; };
  const ground = new Map(), chunks = new Map();
  const tileAt = (x, z) => { const k = floor(x / 1000) + '_' + floor(z / 1000); if (!ground.has(k)) { const f = path.join(CH, `height_${k}.bin`); ground.set(k, fs.existsSync(f) ? decodeTerrainTile(buf(f), 1) : null); } return ground.get(k); };
  const coverAt = (x, z) => { const g = tileAt(x, z); return g ? g.cover[round((z - g.z0) / g.cell) * g.n + round((x - g.x0) / g.cell)] : 0; };
  const chunkAt = (a, b) => { const k = a + '_' + b; if (!chunks.has(k)) { const f = path.join(CH, `c_${k}.bin`); chunks.set(k, fs.existsSync(f) ? decodeChunk(buf(f)) : null); } return chunks.get(k); };
  const keep = json('public/data/landmark-tree-clear.json').circles.map(([la, lo, r]) => [(lo - O.lon) * O.kx, (O.lat - la) * O.kz, r]);
  const walks = json('public/data/nature/hill-walks.json'); for (const k of ['pav', 'spring', 'view']) for (const [x, z] of walks[k] || []) keep.push([x, z, 6]);
  for (const r of json('public/data/nature/hill-tops.json').rows) keep.push([r[2], r[3], 9]);
  const out = [];
  for (let i = floor(wx / TILE); i * TILE < wx + nx * 20; i++) for (let j = floor(wz / TILE); j * TILE < wz + nz * 20; j++) {
    const x0 = i * TILE, z0 = j * TILE, x1 = x0 + TILE, z1 = z0 + TILE, m = new Uint8Array(N * N / 8), spots = [];
    for (let k = 0; k < N * N; k++) { const [x, z] = spot(i, j, k); if (wood(x, z) && (LAWN[coverAt(x, z)] || belt(x, z) && coverAt(x, z) === 1)) spots.push([k, x, z]); }
    if (spots.length < FEW) continue;
    const ways = [], blds = [], near = keep.filter(c => c[0] > x0 - c[2] && c[0] < x1 + c[2] && c[1] > z0 - c[2] && c[1] < z1 + c[2]);
    for (let a = floor((x0 - 40) / 500); a <= floor((x1 + 40) / 500); a++) for (let b = floor((z0 - 40) / 500); b <= floor((z1 + 40) / 500); b++) {
      const c = chunkAt(a, b); if (!c) continue;
      for (const r of c.roads) { const pts = []; for (let k = 0; k < r.pts.length; k += 2) pts.push([r.pts[k], r.pts[k + 1]]); if (pts.length > 1) ways.push({ c: r.c, w: r.w, pts }); }
      for (const { pts: P } of c.buildings) { let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9; for (let k = 0; k < P.length; k += 2) { a0 = Math.min(a0, P[k]); a1 = Math.max(a1, P[k]); b0 = Math.min(b0, P[k + 1]); b1 = Math.max(b1, P[k + 1]); } if (a1 > x0 - 5 && a0 < x1 + 5 && b1 > z0 - 5 && b0 < z1 + 5) blds.push([P, a0, a1, b0, b1]); }
    }
    const foot = wayIndex(ways.filter(w => w.c === 6 || w.c === 7)), street = wayIndex(ways.filter(w => w.c !== 6 && w.c !== 7)); let n = 0;
    for (const [k, x, z] of spots) {
      if (laid(x, z) || foot(x, z) < 1.2 || street(x, z) < 3 || near.some(c => hypot(c[0] - x, c[1] - z) < c[2])) continue;
      if (![[3, 0], [-3, 0], [0, 3], [0, -3]].every(([a, b]) => { const c = coverAt(x + a, z + b); return LAWN[c] || c === 1; })) continue;
      if (blds.some(([P, a0, a1, b0, b1]) => x > a0 - 4 && x < a1 + 4 && z > b0 - 4 && z < b1 + 4 && (pip(x, z, P) || edgeD(x, z, P) < 4))) continue;
      m[k >> 3] |= 1 << (k & 7); n++;
    }
    if (n >= FEW) out.push({ i, j, n, m });
  }
  return out;
}
export function encode(tiles) {
  const b = Buffer.alloc(6 + tiles.length * (4 + N * N / 8)); let o = b.write('PWDS'); o = b.writeUInt16LE(tiles.length, o);
  for (const { i, j, m } of tiles) { o = b.writeInt16LE(i, o); o = b.writeInt16LE(j, o); b.set(m, o); o += m.length; }
  return zlib.deflateSync(b, { level: 9 });
}
if (process.argv[1] && path.resolve(process.argv[1]) === import.meta.filename) {
  const tiles = build(), b = encode(tiles), same = fs.existsSync(OUT) && fs.readFileSync(OUT).equals(b);
  console.log(`[park-woods] ${tiles.reduce((a, t) => a + t.n, 0)} trees on ${tiles.length} tiles, ${b.length} bytes${same ? ', no change' : ''}`);
  if (process.argv.includes('--check')) process.exit(same ? 0 : 1);
  if (!same) fs.writeFileSync(OUT, b);
}
