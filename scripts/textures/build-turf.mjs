// Generate a seamless 2 m turf tile. G carries value, RB carry the two surface
// slopes. Keep value in the channel least affected by WebP chroma subsampling.
import sharp from 'sharp';

const size = 512, pixels = size * size;
const height = new Float32Array(pixels), light = new Float32Array(pixels);
let seed = 24917;
const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
const index = (x, y) => (x & 511) + (y & 511) * size;
for (let i = 0; i < 6300; i++) {
  const x = rand() * size, y = rand() * size, direction = rand() * Math.PI * 2;
  for (let j = 0; j < 6; j++) {
    const angle = direction + (rand() - .5) * 3.4, bend = rand() - .5;
    const length = 7 + rand() * 16, width = 1 + rand() * .95, tone = .28 + rand() * .64;
    const dx = Math.cos(angle), dy = Math.sin(angle);
    for (let step = 0; step < length; step++) {
      const t = step / length, arc = step * t * bend;
      const u = x + step * dx - arc * dy, v = y + step * dy + arc * dx;
      const r = width * (1 - t * .74);
      for (let py = Math.floor(v - r); py <= v + r; py++) for (let px = Math.floor(u - r); px <= u + r; px++) {
        const w = Math.min(1, r + .35 - Math.hypot(px - u, py - v));
        if (w <= 0) continue;
        const p = index(px, py);
        height[p] += (.12 + t * .65 - height[p]) * w;
        light[p] += (tone * (.48 + t * .78) - light[p]) * w;
      }
    }
  }
}
const mean = light.reduce((sum, x) => sum + x, 0) / pixels;
const rgb = new Uint8ClampedArray(pixels * 3);
for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
  const i = index(x, y);
  rgb[i * 3] = 128 + 168 * (height[index(x - 1, y)] - height[index(x + 1, y)]);
  rgb[i * 3 + 1] = 128 + 228 * (light[i] - mean);
  rgb[i * 3 + 2] = 128 + 168 * (height[index(x, y - 1)] - height[index(x, y + 1)]);
}
// The encoder filters interior block boundaries but has no neighbors at
// the image border. Prefilter across that one missing boundary in both axes.
function blendEdge(a, b) {
  for (let k = 0; k < 3; k++) {
    const i = a * 3 + k, j = b * 3 + k, delta = (rgb[i] - rgb[j]) * .13;
    rgb[i] -= delta;
    rgb[j] += delta;
  }
}
for (let i = 0; i < size; i++) {
  blendEdge(index(i, 0), index(i, -1));
  blendEdge(index(0, i), index(-1, i));
}
await sharp(Buffer.from(rgb), { raw: { width: size, height: size, channels: 3 } })
  .webp({ quality: 64, effort: 6 }).toFile('public/textures/turf.webp');
