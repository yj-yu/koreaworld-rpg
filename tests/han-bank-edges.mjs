// The 1 m survey patches meet the 10 m ground without new walls, and land of the map does not sink to the level of the river.
// tests/han-bank-edges.json: per side of a patch the metres steeper than 80% that were there before the levee was surveyed (steep), the sides
// that are steeper now, mostly 2 to 5 m of wall beside a road that keeps its surveyed height (walls, a known limit), and per tile the 10 m points of land already as low as the water (low) and those under a surveyed bank (sunk).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { decodeSurfaceTile } from '../src/streamer.js';
import { decodeTerrainTile, fineHeight, quadH, quadFlip } from '../src/chunk-decode.js';
import { setHanRiverData } from '../src/hanriver.js';

const { floor, abs, max, round } = Math;
// Haengdang 7 added metre patches to a tile that had no survey. The 10 m
// plane already had low land far outside them (aa0fd10186). Pin each such
// point by world x,z and cm so a new hollow cannot take the place of an old one.
export function survey(root, floorCm = {}) {
  setHanRiverData(JSON.parse(fs.readFileSync(new URL('public/data/han-river.json', root))));
  const dir = new URL('public/chunks/', root), tiles = new Map(), patches = new Set(), low = {}, steep = {}, sunk = {};
  for (const f of fs.readdirSync(dir)) {
    const m = /^height_(-?\d+)_(-?\d+)\.bin$/.exec(f); if (!m) continue;
    const b = fs.readFileSync(new URL(f, dir)); if (b.length === 33091) continue;
    tiles.set(m[1] + ',' + m[2], decodeSurfaceTile(b)); const t = decodeTerrainTile(b, 1); for (const k of t.fine.keys()) patches.add(k);
    const key = m[1] + ',' + m[2], prior = floorCm[key];
    let n = 0;
    for (let k = 0; k < t.n * t.n; k++) if (t.cover[k] !== 3 && t.heights[k] < 3.6) {
      const cm = prior?.[[t.x0 + (k % t.n) * t.cell, t.z0 + floor(k / t.n) * t.cell]];
      if (cm == null || t.heights[k] < Math.fround(cm / 100)) n++;
    }
    if (n) low[key] = n;
    n = 0; for (const [k, h] of t.fine) { const i = floor((k + 1024) / 2048), j = k - i * 2048; for (let q = 0; q < 2601; q += q % 51 === 40 ? 11 + 9 * 51 : 10) { const p = round((j * 50 + floor(q / 51) - t.z0) / 10) * t.n + round((i * 50 + q % 51 - t.x0) / 10); if (h[q] > 450 && t.heights[p] < 3.6) n++; } } // surveyed land above the river, on ground of the 10 m plane under it
    if (n) sunk[m[1] + ',' + m[2]] = n;
  }
  const ground = (x, z) => {
    const t = tiles.get(floor(x / 1000) + ',' + floor(z / 1000)); if (!t) return NaN; const y = fineHeight(t, x, z); if (y !== undefined) return y;
    const u = (x - t.x0) / 10, v = (z - t.z0) / 10, a = floor(u), b = floor(v), k = b * t.n + a, h = t.heights; return quadH(h[k], h[k + 1], h[k + t.n], h[k + t.n + 1], u - a, v - b, quadFlip(h, t.cover, k, t.n));
  };
  for (const k of patches) {
    const i = floor((k + 1024) / 2048), j = k - i * 2048;
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if (patches.has((i + a) * 2048 + j + b)) continue; let n = 0;
      for (let s = 2; s < 50; s += 2) {
        const x = i * 50 + (a ? a > 0 ? 50 : 0 : s), z = j * 50 + (b ? b > 0 ? 50 : 0 : s); let g = 0;
        for (let d = -2; d < 11; d += 2) g = max(g, abs(ground(x + a * (d + 2), z + b * (d + 2)) - ground(x + a * d, z + b * d)) || 0); // down to 2 m inside, 12 m outside
        for (let d = -10; d < -2; d += 2) g = max(g, abs(ground(x + a * (d + 2), z + b * (d + 2)) - ground(x + a * d, z + b * d)) / 1.5 || 0);
        if (g > 1.6) n += 2;
      }
      if (n) steep[[i, j, a, b]] = n;
    }
  }
  return { steep, low, sunk };
}
if (process.argv[1] === import.meta.filename) {
  const root = new URL('../', import.meta.url), was = JSON.parse(fs.readFileSync(new URL('tests/han-bank-edges.json', root))), { steep, low, sunk } = survey(root, was.floorCm); let sum = 0;
  for (const [k, n] of Object.entries(steep)) { sum += n; assert(n <= max(was.steep[k] || 0, was.walls[k] || 0) + 4, `new wall of ${n} m at the edge of the patch ${k.split(',').slice(0, 2).map(v => v * 50)} (side ${k.split(',').slice(2)}), ${was.steep[k] || 0} m before`); }
  for (const [k, n] of Object.entries(low)) assert(n <= (was.low[k] || 0), `${n - (was.low[k] || 0)} points of land sank to the river in height_${k.replace(',', '_')}`);
  for (const [k, n] of Object.entries(sunk)) assert(n <= (was.sunk[k] || 0) + 2, `${n - (was.sunk[k] || 0)} points that the 1 m survey finds to be land sank to the river in height_${k.replace(',', '_')}, whatever the land cover says`);
  assert(Object.keys(was.steep).length > 300 && sum > 5000, 'the sides are measured'); console.log(`han bank edges ok: ${sum} m steep, ${Object.values(was.steep).reduce((a, b) => a + b, 0)} m before`);
}
