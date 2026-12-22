// Single leaves on the ground under street trees (public/props-ext/fallen-leaves.js).
//   fallen_leaves.webp  1024 x 128 RGBA, 8 cells of 128 px, tip up, stalk down: 0, 1 ginkgo, 2, 3 plane (photographed maple leaves, the
//                       closest shape in the source), 4, 5 zelkova, 6, 7 cherry. Pale: the game tints them from fresh to dry.
// The leaves are photographs from ambientCG by Lennart Demes (CC0 1.0), laid out on one sheet for bikenyc (https://bikenyc.netlify.app),
// whose author published them for reuse.
// Use: node scripts/textures/build-fallen-leaves.mjs <directory with green__sprays-d0edd0cba3.avif>
import path from 'node:path';
import sharp from 'sharp';

const src = path.join(process.argv[2], 'green__sprays-d0edd0cba3.avif'), S = 128;
const LEAVES = [[0, 0], [2, 0], [0, 1], [2, 1], [0, 3], [3, 3], [1, 3], [2, 3]]; // column and row on the sheet
const PALE = 205, HUE = .35; // mean brightness, and the share of the photographed colour that stays

const cells = [];
for (const [i, [x, y]] of LEAVES.entries()) {
  const d = await sharp(src).extract({ left: 1024 + x * S, top: y * S, width: S, height: S }).ensureAlpha().raw().toBuffer();
  const light = o => d[o] * .4 + d[o + 1] * .5 + d[o + 2] * .1, sum = [0, 0, 0, 0];
  for (let o = 0; o < d.length; o += 4) { const a = d[o + 3]; for (let k = 0; k < 3; k++) sum[k] += d[o + k] * a; sum[3] += a; }
  const mean = sum.slice(0, 3).map(v => v / sum[3]), grey = mean[0] * .4 + mean[1] * .5 + mean[2] * .1;
  for (let o = 0; o < d.length; o += 4) {
    // Veins, spots and shading come from the photo; empty texels take the mean, so mips keep a clean edge.
    const a = d[o + 3] / 255, l = light(o) / grey;
    for (let k = 0; k < 3; k++) {
      const own = PALE * l * (1 + HUE * (d[o + k] / Math.max(1, light(o)) - mean[k] / grey));
      d[o + k] = Math.max(0, Math.min(255, Math.round(own * a + PALE * (1 - a))));
    }
  }
  cells.push({ input: d, raw: { width: S, height: S, channels: 4 }, left: i * S, top: 0 });
}
const all = Buffer.alloc(S * S * 8 * 4);
for (const c of cells) for (let y = 0; y < S; y++) c.input.copy(all, (y * S * 8 + c.left) * 4, y * S * 4, (y + 1) * S * 4);
await sharp(all, { raw: { width: S * 8, height: S, channels: 4 } }).webp({ quality: 82, alphaQuality: 90, exact: true, effort: 6 })
  .toFile(new URL('../../public/textures/fallen_leaves.webp', import.meta.url).pathname);
