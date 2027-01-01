#!/usr/bin/env node
/**
 * fill-overview-outside-seoul.mjs, data step (runtime JS 0 B).
 * Problem: chunks/terrain_overview.bin (100 m) spans 39 x 33 km, but only vertices under Seoul's 1 km DEM tiles carry real
 *   heights; the rest (Goyang side of Bukhansan, Uijeongbu, Gwacheon, Hanam ...) sits on a flat 18 m fill. From Seoul's mountains
 *   that reads as a flat green plain and a cliff wall at the city border.
 * Rule: every land overview vertex that is not on or inside a Seoul DEM tile gets the AWS Terrain Tiles (Terrarium z13, ODbL/public)
 *   height, bilinear; cover becomes forest (1) where ESA WorldCover (public/korea/lc_*.bin, CC BY 4.0) says tree, farmland (11) for
 *   cropland, lawn (2) for grass, urban ground (0) for built-up. Water vertices (cover 3) and every vertex of a Seoul tile stay as they are.
 * Idempotent (same inputs, same output). Usage: node scripts/fill-overview-outside-seoul.mjs [--check]
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { PNG } from 'pngjs';
import { decodeTerrainOverview, encodeTerrainOverview } from '../src/chunk-format.js';

const ROOT = path.resolve(import.meta.dirname, '..'), CHECK = process.argv.includes('--check');
const man = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8')), O = man.origin;
const ovPath = path.join(ROOT, 'public', man.terrain.overview), raw = fs.readFileSync(ovPath);
const ov = decodeTerrainOverview(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength));
const tiles = new Set(man.terrain.tiles);
const inTile = (x, z) => { // on or inside any Seoul DEM tile (edges belong to the tile)
  const fx = x / 1000, fz = z / 1000, ix = Math.floor(fx), iz = Math.floor(fz);
  for (const a of fx === ix ? [ix - 1, ix] : [ix]) for (const b of fz === iz ? [iz - 1, iz] : [iz]) if (tiles.has(a + ',' + b)) return true;
  return false;
};
const Z = 13, CACHE = path.join(ROOT, 'raw/terrarium13'); fs.mkdirSync(CACHE, { recursive: true });
const pngC = new Map();
async function px(tx, ty) {
  const k = tx + '_' + ty; if (pngC.has(k)) return pngC.get(k);
  const f = path.join(CACHE, `${k}.png`);
  if (!fs.existsSync(f)) {
    const r = await fetch(`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${Z}/${tx}/${ty}.png`);
    if (!r.ok) throw new Error(`terrarium ${k} ${r.status}`);
    fs.writeFileSync(f, Buffer.from(await r.arrayBuffer()));
  }
  const p = PNG.sync.read(fs.readFileSync(f)); pngC.set(k, p); return p;
}
async function demAt(lat, lon) {
  const n = 2 ** Z, fx = (lon + 180) / 360 * n * 256, r = lat * Math.PI / 180, fy = (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * n * 256;
  const x0 = Math.floor(fx - .5), y0 = Math.floor(fy - .5), u = fx - .5 - x0, v = fy - .5 - y0;
  const h = async (x, y) => { const p = await px(Math.floor(x / 256), Math.floor(y / 256)), i = ((y & 255) * 256 + (x & 255)) * 4; return p.data[i] * 256 + p.data[i + 1] + p.data[i + 2] / 256 - 32768; };
  const a = await h(x0, y0), b = await h(x0 + 1, y0), c = await h(x0, y0 + 1), d = await h(x0 + 1, y0 + 1);
  return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
}
const lcC = new Map();
function lcAt(x, z) {
  const gx = Math.floor(x / 16000), gz = Math.floor(z / 16000), k = gx + '_' + gz;
  if (!lcC.has(k)) { const f = path.join(ROOT, `public/korea/lc_${k}.bin`); lcC.set(k, fs.existsSync(f) ? zlib.inflateRawSync(fs.readFileSync(f)) : null); }
  const b = lcC.get(k); if (!b) return 255;
  const i = Math.floor((x - gx * 16000) / 40), j = Math.floor((z - gz * 16000) / 40);
  // majority of the 3x3 lc cells (120 m) around the 100 m vertex
  const cnt = new Map();
  for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
    const ii = i + di, jj = j + dj; if (ii < 0 || jj < 0 || ii >= 400 || jj >= 400) continue;
    const v = b[8 + jj * 400 + ii]; cnt.set(v, (cnt.get(v) || 0) + 1);
  }
  let best = 255, bn = 0; for (const [v, c] of cnt) if (c > bn) { best = v; bn = c; }
  return best;
}
const LC2COV = { 0: 0, 1: 1, 2: 2, 10: 2, 11: 11, 12: 0 };
const H = Float32Array.from(ov.heights), C = Uint8Array.from(ov.cover);
let nh = 0, nc = 0, maxD = 0;
for (let j = 0; j < ov.nz; j++) for (let i = 0; i < ov.nx; i++) {
  const q = j * ov.nx + i, x = ov.x0 + i * ov.cell, z = ov.z0 + j * ov.cell;
  if (C[q] === 3 || inTile(x, z)) continue;
  const la = O.lat - z / O.kz, lo = O.lon + x / O.kx;
  const h = Math.max(0.5, Math.round((await demAt(la, lo)) * 10) / 10);
  if (Math.abs(h - H[q]) >= 0.05) { maxD = Math.max(maxD, Math.abs(h - H[q])); H[q] = h; nh++; }
  const l = lcAt(x, z), c = l in LC2COV ? LC2COV[l] : C[q];
  if (c !== C[q]) { C[q] = c; nc++; }
}
console.log(`[fill-overview-outside-seoul] heights ${nh} (max change ${maxD.toFixed(1)} m), cover ${nc}` + (CHECK ? ' (check)' : ''));
if (CHECK) process.exit(nh || nc ? 1 : 0);
const out = encodeTerrainOverview({ cell: ov.cell, x0: ov.x0, z0: ov.z0, nx: ov.nx, nz: ov.nz, heights: H, cover: C });
fs.writeFileSync(ovPath, Buffer.from(out));
