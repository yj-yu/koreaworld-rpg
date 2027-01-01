// A local illumination estimate from the same projected major roads and building
// blocks as the renderer. Not satellite radiance or a survey of individual lamps.
// Run after refreshing public/chunks, never during a game frame.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { decodeHLOD } from '../src/chunk-format.js';

const path = file => fileURLToPath(new URL('../public/' + file, import.meta.url));
const { mapRoads, hlod } = JSON.parse(readFileSync(path('chunks/manifest.json')));
const blocks = decodeHLOD(new Uint8Array(readFileSync(path(hlod.file))).buffer);
// 40 m/texel, with a black border beyond the 39 x 33 km DEM. Z grows south.
// Image textures flip vertically on upload. See the UV in streamer-shaders.
const width = 1024, height = 1024, cell = 40;
const data = Buffer.alloc(width * height * 3);
function deposit(x, z, band, radius, power) {
  const u = (x + 20992) / cell - .5, v = (z + 19968) / cell - .5;
  const s = radius / cell;
  for (let j = Math.ceil(v - s); j <= v + s; j++) {
    if (j < 1 || j >= height - 1) continue;
    for (let i = Math.ceil(u - s); i <= u + s; i++) {
      if (i < 1 || i >= width - 1) continue;
      const fall = 1 - ((i-u)**2 + (j-v)**2) / (s*s);
      if (fall <= 0) continue;
      const k = 3 * (j * width + i) + band;
      data[k] = Math.max(data[k], Math.round(255 * power * fall * fall));
    }
  }
}
// Red is a continuous spine. Use max so a junction, split way or dual
// carriageway doesn't receive two or more layers of light.
for (const [kind, w, ...p] of mapRoads) {
  for (let i = 2; i < p.length; i += 2) {
    const dx = p[i] - p[i-2], dz = p[i+1] - p[i-1];
    const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 11));
    for (let j = 0; j <= n; j++) {
      deposit(p[i-2] + dx*j/n, p[i-1] + dz*j/n, 0, 31 + w, [1, .88, .58][kind]);
    }
  }
}
// Green and blue split the same estimated nonresidential and residential
// groups as the window shader, allowing each to follow its own clock.
for (const b of blocks) {
  const residential = b.kind === 1 || b.kind === 2;
  const radius = Math.min(105, 30 + Math.sqrt(b.w * b.d) * .52);
  deposit(b.cx, b.cz, residential ? 2 : 1, radius, Math.min(1, .26 + b.h / 80));
}
const out = path('textures/seoul-night.webp');
await sharp(data, { raw: { width, height, channels: 3 } }).webp({ lossless: true, effort: 6 }).toFile(out);
console.log('Seoul night field', mapRoads.length, 'roads,', blocks.length, 'blocks');
