import fs from 'node:fs';
import { decodeSurfaceTile } from '../../src/streamer.js';
import { fineHeight, quadFlip, quadH } from '../../src/chunk-format.js';
import { HAN_RIVER } from './han-river.mjs';
import { setHanRiverData } from '../../src/hanriver.js';

// The 1 m survey patches of a height tile (YDM1, HBM1, src/survey-surface.js), changed in place.
// eachPatch(bytes, (i, j, heights) => changed): heights in centimetres, 51 x 51 points from (50 i, 50 j) on. Patches beside each other share their edge points.
export function eachPatch(b, change) {
  const n = b.readUInt16LE(12); let p = 16 + n * n * 3;
  for (const [tag, size] of [['YDM1', 5206], ['HBM1', 5858]]) {
    if (b.toString('ascii', p, p + 4) !== tag) continue;
    const count = b.readUInt16LE(p + 4); p += 6;
    for (let c = 0; c < count; c++, p += size) {
      const h = new Int16Array(2601), at = p + 4;
      for (let k = 0; k < 2601; k++) h[k] = (k ? h[k % 51 ? k - 1 : k - 51] : 0) + (b[at + k] | b[at + 2601 + k] << 8);
      if (!change(b.readInt16LE(p), b.readInt16LE(p + 2), h)) continue;
      for (let k = 0; k < 2601; k++) { const d = h[k] - (k ? h[k % 51 ? k - 1 : k - 51] : 0); b[at + k] = d; b[at + 2601 + k] = d >> 8; }
    }
  }
}
// The tile's own heights round the patches (HTM1): index of the point -> where its height in centimetres is written
export function rimHeights(b) {
  const n = b.readUInt16LE(12), at = new Map(); let p = 16 + n * n * 3;
  for (const [tag, size] of [['YDM1', 5206], ['HBM1', 5858]]) if (b.toString('ascii', p, p + 4) === tag) p += 6 + b.readUInt16LE(p + 4) * size;
  if (b.toString('ascii', p, p + 4) === 'HTM1') for (let k = b.readUInt16LE(p + 4), q = p + 6; k--; q += 4) at.set(b.readUInt16LE(q), q + 2);
  return at;
}
// The ground as the game draws it, patches and the heights round them included.
export function drawnGround(root) {
  setHanRiverData(HAN_RIVER); const { floor, round } = Math, tiles = new Map();
  const tileAt = (x, z) => { const k = floor(x / 1000) + '_' + floor(z / 1000); if (!tiles.has(k)) { const f = `${root}/public/chunks/height_${k}.bin`; tiles.set(k, fs.existsSync(f) ? decodeSurfaceTile(fs.readFileSync(f)) : null); } return tiles.get(k); };
  const ground = (x, z) => { const t = tileAt(x, z); if (!t) return NaN; const near = fineHeight(t, x, z); if (near !== undefined) return near; const u = (x - t.x0) / t.cell, v = (z - t.z0) / t.cell, i = floor(u), j = floor(v), q = j * t.n + i, h = t.heights; return quadH(h[q], h[q + 1], h[q + t.n], h[q + t.n + 1], u - i, v - j, quadFlip(h, t.cover, q, t.n)); };
  return { tileAt, ground, wet: (x, z) => { const t = tileAt(x, z); return !t || t.cover[round((z - t.z0) / t.cell) * t.n + round((x - t.x0) / t.cell)] === 3; } };
}
