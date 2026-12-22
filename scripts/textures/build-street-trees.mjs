// Textures of the near street trees (public/props-ext/street-trees.js).
//   street_twigs.webp  2048 x 1536 RGBA, 4 x 3 cells of 512 px: twig sprays, stem at the bottom of each cell.
//                      0, 1 bare zelkova and 2 bare ginkgo (short shoots); 3, 4 ginkgo, 5 to 7 zelkova and cherry, 8 to 10 plane in autumn colour.
//   bark_gink.webp, bark_zelk.webp, bark_plan.webp and *_n.webp  512 px, tiling: ridged ginkgo, smooth zelkova (cherry too) and
//                      flaking plane bark (less green than the source, an estimate by eye), colour and normals.
// The sprays and barks are photographs from ambientCG by Lennart Demes (CC0 1.0), cut out and laid along twigs for bikenyc
// (https://bikenyc.netlify.app), whose author published them for reuse. Colour spread under the cut-outs keeps edges clean in mips.
// Use: node scripts/textures/build-street-trees.mjs <directory with the files below>
import path from 'node:path';
import sharp from 'sharp';

const dir = process.argv[2], out = new URL('../../public/textures/', import.meta.url).pathname;
const SPRAYS = 'green__sprays-d0edd0cba3.avif', BARK = 'crate1.avif', BARK_N = 'crate0.avif';
const CELLS = [0, 1, 4, 13, 14, 19, 20, 21, 5, 6, 7], LAYERS = { gink: 2, zelk: 5, plan: 0 };

const src = path.join(dir, SPRAYS);
const cells = await Promise.all(CELLS.map((c, i) => sharp(src).extract({ left: c % 4 * 512, top: (c >> 2) * 512, width: 512, height: 512 }).png().toBuffer()
  .then(input => ({ input, left: i % 4 * 512, top: (i >> 2) * 512 }))));
const { data, info } = await sharp({ create: { width: 2048, height: 1536, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
  .composite(cells).raw().toBuffer({ resolveWithObject: true });

// Fill the empty texels of each cell with its mean colour: a mip or a half covered edge must not turn black.
for (let c = 0; c < CELLS.length; c++) {
  const x0 = c % 4 * 512, y0 = (c >> 2) * 512, sum = [0, 0, 0, 0];
  const each = f => { for (let y = y0; y < y0 + 512; y++) for (let x = x0; x < x0 + 512; x++) f((y * info.width + x) * 4); };
  each(o => { const a = data[o + 3]; for (let k = 0; k < 3; k++) sum[k] += data[o + k] * a; sum[3] += a; });
  each(o => { const a = data[o + 3] / 255; for (let k = 0; k < 3; k++) data[o + k] = Math.round(data[o + k] * a + sum[k] / sum[3] * (1 - a)); });
}
await sharp(data, { raw: { width: 2048, height: 1536, channels: 4 } }).webp({ quality: 82, alphaQuality: 90, exact: true, effort: 6 }).toFile(out + 'street_twigs.webp');

for (const [file, end, quality] of [[BARK, '', 84], [BARK_N, '_n', 86]]) for (const [name, layer] of Object.entries(LAYERS))
  await sharp(path.join(dir, file)).extract({ left: 0, top: layer * 512, width: 512, height: 512 })
    .modulate(name === 'plan' && !end ? { saturation: .55 } : {}).webp({ quality, effort: 6 }).toFile(`${out}bark_${name}${end}.webp`);
