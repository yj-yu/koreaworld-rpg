// The rivers and streams of the Seoul terrain on one world grid: connected water (cover 3) longer than 900 m, without the city channel of Cheonggyecheon.
// Ponds, pools and basins do not count. Used by paint-stream-terraces.mjs, fetch-river-paths.mjs and add-river-paths.mjs.
import fs from 'node:fs';
import path from 'node:path';
import { decodeTerrainTile } from '../../src/chunk-format.js';
import { inCgcBand } from '../../src/cheonggyecheon.js';
import { loadStreams } from './streams.mjs';

const LONG = 900, CELL = 10, CGC = 40, { min, max, floor, round, hypot } = Math;
export function riverGrid(root) {
  const dir = path.join(root, 'public/chunks');
  loadStreams();
  const tiles = fs.readdirSync(dir).filter(f => /^height_-?\d+_-?\d+\.bin$/.test(f)).sort().map(f => { const b = fs.readFileSync(path.join(dir, f)); return { f, d: decodeTerrainTile(b.buffer.slice(b.byteOffset, b.byteOffset + b.length), 1) }; });
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (const { d } of tiles) { const w = (d.n - 1) * CELL; x0 = min(x0, d.x0); z0 = min(z0, d.z0); x1 = max(x1, d.x0 + w); z1 = max(z1, d.z0 + w); }
  const nx = round((x1 - x0) / CELL) + 1, nz = round((z1 - z0) / CELL) + 1, N = nx * nz, Y = new Float32Array(N), C = new Uint8Array(N).fill(255);
  for (const { d } of tiles) {
    const oi = round((d.x0 - x0) / CELL), oj = round((d.z0 - z0) / CELL);
    for (let j = 0; j < d.n; j++) for (let i = 0; i < d.n; i++) { const g = (oj + j) * nx + oi + i; Y[g] = d.heights[j * d.n + i]; C[g] = d.cover[j * d.n + i]; }
  }
  const city = q => inCgcBand(x0 + q % nx * CELL, z0 + floor(q / nx) * CELL, CGC);
  const river = new Uint8Array(N), seen = new Uint8Array(N), around = [1, -1, nx, -nx, nx + 1, nx - 1, -nx + 1, -nx - 1];
  for (let s = 0; s < N; s++) {
    if (seen[s] || C[s] !== 3) continue;
    const body = [s]; seen[s] = 1; let a = nx, b = 0, c = nz, d = 0;
    for (let k = 0; k < body.length; k++) {
      const q = body[k], i = q % nx, j = floor(q / nx); a = min(a, i); b = max(b, i); c = min(c, j); d = max(d, j);
      for (const o of around) { const p = q + o; if (p >= 0 && p < N && !seen[p] && C[p] === 3) { seen[p] = 1; body.push(p); } }
    }
    if (max(b - a, d - c) * CELL > LONG) for (const q of body) if (!city(q)) river[q] = 1;
  }
  return {
    tiles, x0, z0, nx, nz, N, CELL, Y, C, river, city,
    /** metres to the nearest river point, Infinity beyond `reach` */
    distance(x, z, reach = 80) {
      const i = (x - x0) / CELL, j = (z - z0) / CELL, r = reach / CELL; let best = Infinity;
      for (let b = max(0, Math.ceil(j - r)); b <= min(nz - 1, floor(j + r)); b++) for (let a = max(0, Math.ceil(i - r)); a <= min(nx - 1, floor(i + r)); a++) if (river[b * nx + a]) best = min(best, hypot(a - i, b - j) * CELL);
      return best <= reach ? best : Infinity;
    },
    /** height of the ground between the grid points */
    height(x, z) { const X = (x - x0) / CELL, Z = (z - z0) / CELL, i = max(0, min(nx - 2, floor(X))), j = max(0, min(nz - 2, floor(Z))), u = X - i, v = Z - j, q = j * nx + i; return (Y[q] * (1 - u) + Y[q + 1] * u) * (1 - v) + (Y[q + nx] * (1 - u) + Y[q + nx + 1] * u) * v; },
    cover: (x, z) => C[round((z - z0) / CELL) * nx + round((x - x0) / CELL)],
  };
}
