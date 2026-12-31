// node scripts/pangyo-towers/offline.mjs
// The pads in korea-atlas hold only the cells changed by grading. When
// elevation tiles are missing, their neighbours need the matching ground,
// or a single street jumps between the pad and the 2 km overview.
import { readFileSync, writeFileSync } from 'node:fs';
import { encodeDemPatches } from '../../src/dem-patches.js';
import { decodeTerrainOverview } from '../../src/chunk-format.js';
import { sampleTri } from '../../src/streamer.js';
import { AREAS } from './site.mjs';

const [north, , station] = AREAS; // middle grid is Jeongja, 4 km away
const west = JSON.parse(readFileSync(new URL('../pangyo1/ground.json', import.meta.url)));
west.H = west.dm.map(h => h / 10);
const b = readFileSync('public/data/korea-overview.bin');
const ov = decodeTerrainOverview(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
const clamp = t => Math.max(0, Math.min(1, t));
const mix = (a, b, t) => a + (b - a) * clamp(t);

// The source grids share a 10 m lattice. Extend each clamped edge just
// far enough to blend overlaps, including the margins shared by tiles.
function nearest(g, x, z) {
  const i = Math.min(g.nx - 1, Math.max(0, (x - g.x0) / g.cell));
  const j = Math.min(g.nz - 1, Math.max(0, (z - g.z0) / g.cell));
  if (!Number.isInteger(i) || !Number.isInteger(j)) throw Error('Pangyo ground grids out of step');
  return [g.H[j * g.nx + i], Math.hypot(g.x0 + i * g.cell - x, g.z0 + j * g.cell - z)];
}

function ground(x, z) {
  const [n, dn] = nearest(north, x, z);
  const [w, dw] = nearest(west, x, z);
  const [s, ds] = nearest(station, x, z);
  const valley = mix(n, w, dn / 80), distance = Math.min(dn, dw);
  // Stay on the fitted grid around H Square. Cross into the station
  // grid over the last 230 m of the overlap, or as we leave the valley.
  const south = Math.max((z - 18430) / 230, (distance - 10) / 100);
  const local = mix(valley, s, south * clamp(1 - ds / 160));
  const coarse = sampleTri(ov.heights, ov.nx, ov.nz, ov.x0, ov.z0, ov.cell, x, z);
  return mix(coarse, local, 1 - Math.min(distance, ds) / 180);
}

const x0 = 10300, z0 = 17400, n = 241, cell = 10, h = new Int16Array(n * n);
for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
  h[j * n + i] = Math.round(ground(x0 + cell * i, z0 + cell * j) * 10);
}

// The second and third valleys share 10 m samples of the fitted ground.
// Keep alternate rows and columns including the two cut-and-fill reference
// points at x = 9050 and 10050, z = 17050. The grades stay at 10 m.
function terraces() {
  const grid = JSON.parse(readFileSync(new URL('../pangyo2/ground.json', import.meta.url)));
  grid.H = grid.dm.map(y => y / 10);
  // The square fades to the old surface from z = 17970 to 18270.
  // Extend the clamped rows to the north, outside the requested tiles.
  const x0 = 8710, z0 = 16030, n = 113, cell = 20, h = new Int16Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    h[j * n + i] = Math.round(nearest(grid, x0 + i * cell, z0 + j * cell)[0] * 10);
  }
  return { x0, z0, n, cell, name: 'Pangyo terraces', h };
}
const file = 'public/data/pangyo.bin';
const buf = encodeDemPatches([{ x0, z0, n, cell, name: 'Pangyo', h }, terraces()]);
writeFileSync(file, new Uint8Array(buf));
console.log(file, buf.byteLength, 'bytes');
