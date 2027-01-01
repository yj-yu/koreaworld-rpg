// node scripts/textures/build-road-age.mjs [directory with the two cached 2K JPEGs]
// Three photographs of real asphalt become one linear map, public/textures/road_age.webp:
//   R  thirty metres of road seen from above: tyre arcs, long cracks, stains (relative luminance, mean 128)
//   G  open cracks running along V, three metres square (0 intact, 255 open)
//   B  ravelled and filled spots, a little over two metres square (relative luminance, mean 128)
// Broad light and dark areas are taken out so that a repeat does not show from a distance.
import sharp from 'sharp';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

const SIZE = 1024;
const sources = {
  aerial_asphalt_01: 'a85ce28b8e6ed90acb0234832969b27f5b73fe055a0d5b94f34fc2943d319fb5',
  asphalt_02: '28f5ba8690553f192c0e5e1a5ff40f34765b4b93f4cc7059b1a3e9c795b6c28c',
  road_damaged: '07e5d5424365d512a297a0610cb53d1a4ab0b66b1accfd027076baa570b72dd3',
};
const clamp = v => Math.max(0, Math.min(255, Math.round(v)));

async function grey(name) {
  const file = name + '_diff_2k.jpg';
  let bytes;
  if (process.argv[2]) bytes = await readFile(join(process.argv[2], file));
  else {
    const response = await fetch('https://dl.polyhaven.org/file/ph-assets/Textures/jpg/2k/' + name + '/' + file);
    if (!response.ok) throw Error(file + ' ' + response.status);
    bytes = Buffer.from(await response.arrayBuffer());
  }
  if (createHash('sha256').update(bytes).digest('hex') !== sources[name]) throw Error(file + ' changed');
  return Float32Array.from(await sharp(bytes).resize(SIZE, SIZE).greyscale().raw().toBuffer());
}

// Three box passes with wrapped edges, close to a Gaussian.
function blur(src, r) {
  let a = src;
  const n = SIZE, w = 2 * r + 1;
  for (let pass = 0; pass < 3; pass++) for (const [step, line] of [[1, n], [n, 1]]) {
    const b = new Float32Array(a.length);
    for (let l = 0; l < n; l++) {
      const at = i => a[l * line + ((i + n) % n) * step];
      let sum = 0;
      for (let i = -r; i <= r; i++) sum += at(i);
      for (let i = 0; i < n; i++) { b[l * line + i * step] = sum / w; sum += at(i + r + 1) - at(i - r); }
    }
    a = b;
  }
  return a;
}
function relative(src, r, spread) {
  const base = blur(src, r), rel = src.map((v, i) => v / base[i] - 1);
  const mean = rel.reduce((s, v) => s + v, 0) / rel.length;
  const sigma = Math.sqrt(rel.reduce((s, v) => s + (v - mean) ** 2, 0) / rel.length);
  return rel.map(v => 128 + (v - mean) * spread / sigma);
}

const above = await grey('aerial_asphalt_01');
const fissures = await grey('asphalt_02');
const ravelled = await grey('road_damaged');
const red = relative(blur(above, 1), 150, 30);
// The stones are as dark as a crack in places. Average along the crack before thresholding.
const soft = blur(fissures, 2), around = blur(fissures, 40);
const green = soft.map((v, i) => (1 - v / around[i] - .15) * 620);
const blue = relative(blur(ravelled, 1), 220, 34);

const pixels = Buffer.alloc(SIZE * SIZE * 3);
for (let i = 0; i < SIZE * SIZE; i++) {
  pixels[3 * i] = clamp(red[i]);
  pixels[3 * i + 1] = clamp(green[i]);
  pixels[3 * i + 2] = clamp(blue[i]);
}
const info = await sharp(pixels, { raw: { width: SIZE, height: SIZE, channels: 3 } })
  .webp({ quality: 72, smartSubsample: true, effort: 6 }).toFile('public/textures/road_age.webp');
console.log('road_age', info.size);
