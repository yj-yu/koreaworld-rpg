// Where the small buildings of Seoul stand, for the far town of the terrain shader
// (data/shaders/streamer-shaders/terrain.*.glsl, fcTown). Alpha = share of the ground under
// footprints that have no block of their own in hlod.bin, 255 = half the ground or more.
// Same 40 m grid as textures/seoul-night.webp. The single houses drawn from it are an estimate.
// Run after refreshing public/chunks, never during a game frame.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { decodeChunk, decodeHLOD } from '../src/chunk-format.js';

const path = file => fileURLToPath(new URL('../public/' + file, import.meta.url));
const buffer = file => { const b = readFileSync(path(file)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
const { chunks, hlod } = JSON.parse(readFileSync(path('chunks/manifest.json')));
const width = 1024, height = 1024, cell = 40, sub = 8, step = cell / sub, n = width * sub;
const fine = new Uint8Array(n * n);
// Sample centres every 5 m. Even-odd fill of one ring.
function fill(pts, value) {
  let z0 = Infinity, z1 = -Infinity;
  for (let i = 1; i < pts.length; i += 2) { z0 = Math.min(z0, pts[i]); z1 = Math.max(z1, pts[i]); }
  const j0 = Math.max(0, Math.ceil((z0 + 19968) / step - .5)), j1 = Math.min(n - 1, Math.floor((z1 + 19968) / step - .5));
  for (let j = j0; j <= j1; j++) {
    const z = (j + .5) * step - 19968, xs = [];
    for (let a = 0, b = pts.length - 2; a < pts.length; b = a, a += 2) {
      const za = pts[a + 1], zb = pts[b + 1];
      if ((za > z) !== (zb > z)) xs.push(pts[a] + (z - za) / (zb - za) * (pts[b] - pts[a]));
    }
    xs.sort((p, q) => p - q);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      const i0 = Math.max(0, Math.ceil((xs[k] + 20992) / step - .5)), i1 = Math.min(n - 1, Math.floor((xs[k + 1] + 20992) / step - .5));
      if (i1 >= i0) fine.fill(value, j * n + i0, j * n + i1 + 1);
    }
  }
}
let houses = 0;
for (const c of Object.values(chunks)) {
  if (!c.b) continue;
  for (const b of decodeChunk(buffer('chunks/' + c.file)).buildings) { fill(b.pts, 1); houses++; }
}
// A block of the skyline stands there already.
const blocks = decodeHLOD(buffer(hlod.file));
for (const b of blocks) {
  const c = Math.cos(b.yaw || 0), s = Math.sin(b.yaw || 0), w = b.w / 2 + 2, d = b.d / 2 + 2;
  fill([[-w, -d], [w, -d], [w, d], [-w, d]].flatMap(([x, z]) => [b.cx + c * x - s * z, b.cz + s * x + c * z]), 0);
}
const data = Buffer.alloc(width * height);
let built = 0;
for (let j = 0; j < height; j++) for (let i = 0; i < width; i++) {
  let count = 0;
  for (let v = 0; v < sub; v++) for (let u = 0; u < sub; u++) count += fine[(j * sub + v) * n + i * sub + u];
  built += count;
  data[j * width + i] = Math.min(255, Math.round(count / (sub * sub) * 510));
}
await sharp(data, { raw: { width, height, channels: 1 } }).webp({ lossless: true, effort: 6 }).toFile(path('textures/seoul-town.webp'));
console.log('Seoul far town', houses, 'footprints,', blocks.length, 'skyline blocks,', (built * step * step / 1e6).toFixed(1), 'km2 of small roofs');
