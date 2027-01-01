// node scripts/textures/build-prop-wear.mjs [directory with the cached 1K JPEGs]
// Photographs of old painted steel and concrete become one linear map, public/textures/prop_wear.webp:
//   R  where paint gives way first, as a rank: a share c of the surface has values above 1 - sqrt(c), so a shader picks its own
//      amount. The square root leaves more steps for small shares, which are the usual ones
//   G  streaks that run down along V (0 clean, 255 dark)
//   B  uneven grime and fine scratches (relative luminance, mean 128)
// Used by public/app-ext/prop-wear.js on street furniture. All sources are Poly Haven, CC0.
import sharp from 'sharp';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

const SIZE = 512;
const sources = {
  rusty_metal_04: '37c6757c5b6b2229f61423c7e5013f970e4dafb48070d35f53ed6d08958ed288',
  rusty_painted_metal: 'b086937b45c3628116a838363364a29bd3c5d2542cff906ec1d92d681ee80e15',
  painted_concrete: 'eac7181921fdafb99aa46be75b664b32387c203e11e11b69ef352ad2aaae1203',
};
const clamp = v => Math.max(0, Math.min(255, Math.round(v)));

async function pixels(name) {
  const file = name + '_diff_1k.jpg';
  let bytes;
  if (process.argv[2]) bytes = await readFile(join(process.argv[2], file));
  else {
    const response = await fetch('https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/' + name + '/' + file);
    if (!response.ok) throw Error(file + ' ' + response.status);
    bytes = Buffer.from(await response.arrayBuffer());
  }
  const hash = createHash('sha256').update(bytes).digest('hex');
  if (hash !== sources[name]) throw Error(file + ' changed: ' + hash);
  return sharp(bytes).resize(SIZE, SIZE).removeAlpha().raw().toBuffer();
}
const map = (rgb, f) => Float32Array.from({ length: SIZE * SIZE }, (_, i) => f(rgb[i * 3], rgb[i * 3 + 1], rgb[i * 3 + 2]));
const grey = rgb => map(rgb, (r, g, b) => .3 * r + .59 * g + .11 * b);

// Three box passes with wrapped edges, close to a Gaussian.
function blur(src, ru, rv = ru) {
  let a = src;
  const n = SIZE;
  for (let pass = 0; pass < 3; pass++) for (const [step, line, r] of [[1, n, ru], [n, 1, rv]]) {
    if (!r) continue;
    const b = new Float32Array(a.length), w = 2 * r + 1;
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

// Rust against paint. The blurred copies turn the hard mask into a height that shrinks to the heart of each rusty patch.
const rust = map(await pixels('rusty_metal_04'), (r, g, b) => (r - b) / (r + g + b + 1));
const soft = blur(rust, 2), wide = blur(rust, 9), far = blur(rust, 60);
const height = rust.map((v, i) => .35 * v + soft[i] + 1.1 * wide[i] - 1.6 * far[i]);
const red = new Float32Array(height.length);
[...height.keys()].sort((a, b) => height[a] - height[b]).forEach((at, rank) => { red[at] = (1 - Math.sqrt(1 - rank / height.length)) * 255; });

// Narrow dark runs, freed of the broad shade of the corrugated sheet and drawn out along V so that the tile has no ends.
const sheet = grey(await pixels('rusty_painted_metal')), runs = blur(sheet, 2, 14), ground = blur(runs, 26);
const green = runs.map((v, i) => Math.max(0, 1 - v / ground[i] - .02) * 620);

const wall = grey(await pixels('painted_concrete')), base = blur(wall, 70), rel = wall.map((v, i) => v / base[i] - 1);
const mean = rel.reduce((s, v) => s + v, 0) / rel.length, sigma = Math.sqrt(rel.reduce((s, v) => s + (v - mean) ** 2, 0) / rel.length);
const blue = rel.map(v => 128 + (v - mean) / sigma * 38);

const out = Buffer.alloc(SIZE * SIZE * 3);
for (let i = 0; i < SIZE * SIZE; i++) { out[i * 3] = clamp(red[i]); out[i * 3 + 1] = clamp(green[i]); out[i * 3 + 2] = clamp(blue[i]); }
await sharp(out, { raw: { width: SIZE, height: SIZE, channels: 3 } }).webp({ quality: 82, smartSubsample: true, effort: 6 }).toFile('public/textures/prop_wear.webp');
