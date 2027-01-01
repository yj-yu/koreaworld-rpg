// [BLDG-A] V47 regional ground cover as the game draws it, for bakes: ESA WorldCover 2021 (CC BY 4.0) game classes from public/korea/lc_{gx}_{gz}.bin
//   (scripts/build-korea-landcover.py: 0 built-up ground, 1 forest, 2 grass, 10 wetland, 11 farmland, 12 bare soil, 13 water, 255 no data).
//   lcAt is a copy of the runtime vote in src/korea-stream.js (terrain tile build: lcRaw, lcAt with lcWarp, imported from there), and the
//   runtime samples it on the 10 m terrain grid, so groundAt(x, z) returns the classes of the 4 grid vertices around the point (their colours blend).
//   MVT landuse/landcover zones (parks, grass) drawn over it at runtime are not known offline.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { lcWarp } from '../../src/korea-stream.js';

const ROOT = path.resolve(import.meta.dirname, '../..'), LM = 16e3, tiles = new Map();
const tile = (gx, gz) => {
  const k = gx + '_' + gz; if (tiles.has(k)) return tiles.get(k);
  const f = path.join(ROOT, `public/korea/lc_${k}.bin`); let t = null;
  if (fs.existsSync(f)) { const u8 = zlib.inflateRawSync(fs.readFileSync(f)); if (u8.length >= 8 && u8.readUInt32LE(0) === 0x434c4b53) t = { gx, gz, n: u8[4] | u8[5] << 8, cell: u8[6] | u8[7] << 8, u8 }; }
  tiles.set(k, t); return t;
};
const lcRaw = (gi, gj, cell) => { const t = tile(Math.floor(gi * cell / LM), Math.floor(gj * cell / LM)); if (!t) return 255; const i = gi - t.gx * t.n, j = gj - t.gz * t.n; return i >= 0 && j >= 0 && i < t.n && j < t.n ? t.u8[8 + j * t.n + i] : 255; };
const lcV = new Float32Array(16);
export function lcAt(wx, wz, lcCell = 40) {
  const w1 = lcWarp(wx, wz, 23.7), w2 = lcWarp(wx + 517, wz - 331, 23.7);
  const u = (wx + w1 * 13) / lcCell - .5, v = (wz + w2 * 13) / lcCell - .5;
  const i0 = Math.floor(u), j0 = Math.floor(v); lcV.fill(0); let best = 255, bw = 0;
  for (let dj = -1; dj <= 2; dj++) { const wz_ = 1 - Math.abs(j0 + dj - v) / 1.25; if (wz_ <= 0) continue;
    for (let di = -1; di <= 2; di++) { const wx_ = 1 - Math.abs(i0 + di - u) / 1.25; if (wx_ <= 0) continue;
      const c = lcRaw(i0 + di, j0 + dj, lcCell); if (c > 13) continue; const w = lcV[c] += wx_ * wz_; if (w > bw) { bw = w; best = c; } } }
  return best;
}
// classes of the 4 terrain grid vertices (10 m) around x, z
export function groundAt(x, z) { const i = Math.floor(x / 10), j = Math.floor(z / 10); return [lcAt(i * 10, j * 10), lcAt(i * 10 + 10, j * 10), lcAt(i * 10, j * 10 + 10), lcAt(i * 10 + 10, j * 10 + 10)]; }
// hard ground for site vehicles: built-up (0) or bare (12); no data (255) keeps the macro cover and is allowed
export const hardGround = (x, z) => groundAt(x, z).every(c => c === 0 || c === 12 || c === 255);
