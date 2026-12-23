// Textures of the near street trees (public/props-ext/street-trees.js).
//   street_twigs.webp  2048 x 2048 RGBA, 4 x 4 cells of 512 px: twig sprays, stem at the bottom of each cell.
//                      0, 1 bare zelkova, 2 bare ginkgo with short shoots (drawn); 3, 4 ginkgo, 5 to 7 zelkova and cherry, 8 to 10 plane in autumn colour, 11 red pine (drawn),
//                      12, 13 zelkova and 14, 15 plane in winter: bare twigs with a few dry, curled leaves.
//   bark_gink.webp, bark_zelk.webp, bark_plan.webp, bark_pine.webp and *_n.webp  512 px, tiling: ridged ginkgo, smooth grey zelkova (cherry too) and
//                      flaking plane bark (less green than the source, an estimate by eye), plated pine bark, colour and normals.
// The other sprays and the barks are photographs from ambientCG by Lennart Demes (CC0 1.0), cut out and laid along twigs for bikenyc
// (https://bikenyc.netlify.app), whose author published them for reuse. Colour spread under the cut-outs keeps edges clean in mips.
// Use: node scripts/textures/build-street-trees.mjs <directory with the files below>
import path from 'node:path';
import sharp from 'sharp';

const dir = process.argv[2], out = new URL('../../public/textures/', import.meta.url).pathname;
const SPRAYS = 'green__sprays-d0edd0cba3.avif', BARK = 'crate1.avif', BARK_N = 'crate0.avif';
const CELLS = [0, 1, 4, 13, 14, 19, 20, 21, 5, 6, 7, 23], LAYERS = { gink: 2, zelk: 5, plan: 0, pine: 3 };

const src = path.join(dir, SPRAYS);
const cells = await Promise.all(CELLS.map((c, i) => sharp(src).extract({ left: c % 4 * 512, top: (c >> 2) * 512, width: 512, height: 512 }).png().toBuffer()
  .then(input => ({ input, left: i % 4 * 512, top: (i >> 2) * 512 }))));

// The last few leaves of winter: single leaves from the photographed sheet (cell 2), dulled to tan, narrowed as if curled, hanging from a twig.
let seed = 7;
const chance = () => (seed = Math.imul(seed ^ seed >>> 15, 1 | seed) + 0x6d2b79f5 | 0, ((seed ^ seed >>> 14) >>> 0) / 4294967296);
const LEAF = { zelk: [[0, 3], [3, 3]], plan: [[0, 1], [1, 1], [2, 1]] }, WINTER = [['zelk', 0, 6, 46], ['zelk', 1, 5, 46], ['plan', 1, 4, 84], ['plan', 0, 3, 84]];

// Red pine: long needles stand in brushes at the ends of short twigs. Drawn here, about .6 m of branch to a cell, needles 9 to 13 cm.
// Strokes are wider than a needle: they stand for a pair, and keep the brush spiky in the smaller mips.
function pineSpray() {
  const back = [], front = [], twigs = [], S = 512, UP = -Math.PI / 2;
  // A needle is dark and wide at its foot and fades to a thin, light tip. warm turns a brush towards last year's brown.
  const needle = (x, y, a, len, shade, warm) => {
    const droop = (chance() - .5) * .3, mx = x + Math.cos(a) * len * .5, my = y + Math.sin(a) * len * .5;
    const g = 34 + shade * 48 + chance() * 16, rgb = k => `rgb(${[g * k * (.62 + warm * .34 + chance() * .16), g * k, g * k * (.46 - warm * .12 + chance() * .14)].map(Math.round)})`;
    const line = (x0, y0, x1, y1, width, k) => `<path d="M${x0.toFixed(1)} ${y0.toFixed(1)}L${x1.toFixed(1)} ${y1.toFixed(1)}" stroke="${rgb(k)}" stroke-width="${width.toFixed(2)}"/>`;
    return line(mx, my, mx + Math.cos(a + droop) * len * .5, my + Math.sin(a + droop) * len * .5, 1.15 + chance() * .5, 1.75) + line(x, y, mx, my, 1.9 + chance() * .6, .95);
  };
  // Needles sweep forward along the last hand's breadth of the twig, so that brushes run into each other instead of ending as round leaves.
  const brush = (x, y, a, big) => {
    const warm = chance() ** 2;
    for (let i = 0; i < 84; i++) {
      const along = chance() ** 1.3 * 88 * big, off = (chance() < .5 ? -1 : 1) * (.12 + chance() * (.75 + along / 110)), shade = chance();
      (shade < .45 ? back : front).push(needle(x - Math.cos(a) * along, y - Math.sin(a) * along, a + off, (62 + chance() * 46) * big, shade, along > 55 ? Math.min(1, warm + .45) : warm * .6));
    }
  };
  const twig = (x, y, x1, y1, width) => twigs.push(`<path d="M${x} ${y}Q${(x + x1) / 2} ${(y + y1) / 2 + 9} ${x1} ${y1}" stroke="rgb(116,80,52)" stroke-width="${width}"/>`);
  twig(S / 2, S, S / 2 + 6, 105, 7);
  brush(S / 2 + 6, 105, UP, 1);
  for (const [from, x, y, a, big] of [[430, 118, 330, -2.75, .95], [400, 398, 318, -.42, .95], [330, 122, 196, -2.4, .95], [300, 392, 178, -.72, .95], [215, 186, 104, -2.0, .85], [205, 338, 98, -1.1, .85], [360, 214, 262, -1.9, .8], [345, 312, 250, -1.2, .8]]) {
    twig(S / 2 + (S - from) * .012, from, x, y, 4);
    brush(x, y, a + (chance() - .5) * .2, big);
  }
  return sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" fill="none" stroke-linecap="round">${back.join('')}${twigs.join('')}${front.join('')}</svg>`)).png().toBuffer();
}

// Bare ginkgo: long straight shoots that taper to a bud, few forks, and a stubby short shoot every few centimetres. Drawn here,
// because the source spray has blunt ends and only five side shoots. Spacing and lengths are by eye.
function ginkgoSpray() {
  const lines = [], S = 512;
  const line = (x, y, x1, y1, width, tone) => lines.push(`<path d="M${x.toFixed(1)} ${y.toFixed(1)}L${x1.toFixed(1)} ${y1.toFixed(1)}" stroke="rgb(${[104, 92, 78].map(v => Math.round(v * tone))})" stroke-width="${width.toFixed(2)}"/>`);
  const shoot = (x, y, a, len, width, depth) => {
    const n = Math.round(len / 13), lean = (chance() - .5) * .02;
    for (let i = 0; i < n; i++) {
      const t = i / n, w = Math.max(1.1, width * (1 - .8 * t)), x1 = x + Math.cos(a) * len / n, y1 = y + Math.sin(a) * len / n;
      line(x, y, x1, y1, w, .85 + chance() * .25);
      const side = i % 2 ? 1 : -1, forks = depth === 0 ? i > 4 && i < n - 5 && i % 3 === 0 : depth === 1 && i > 3 && i < n - 4 && i % 5 === 0;
      if (forks && chance() < (depth ? .4 : .85)) shoot(x1, y1, a + (chance() < .8 ? side : -side) * (.62 + chance() * .3), len * (depth ? .4 : .5 - .3 * t) * (.8 + chance() * .4), w * .62, depth + 1);
      else if (i > 1 && chance() < .7) { // short shoot with its bud
        const b = a + side * (1.1 + chance() * .35), r = 3 + chance() * 4;
        line(x1, y1, x1 + Math.cos(b) * r, y1 + Math.sin(b) * r, 1.9, .8);
      }
      x = x1; y = y1;
      a += lean + (chance() - .5) * .07 + (-Math.PI / 2 - a) * .035;
    }
    line(x, y, x + Math.cos(a) * 4, y + Math.sin(a) * 4, 1.8, .75);
  };
  shoot(S / 2, S, -Math.PI / 2, S * .93, 5.4, 0);
  return sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" fill="none" stroke-linecap="round">${lines.join('')}</svg>`)).png().toBuffer();
}

async function dryLeaf(kind, size) {
  const [x, y] = LEAF[kind][Math.floor(chance() * LEAF[kind].length)], tone = .8 + chance() * .4;
  const { data } = await sharp(src).extract({ left: 1024 + x * 128, top: y * 128, width: 128, height: 128 })
    .resize({ width: Math.round(size * (.4 + chance() * .4)), height: size, fit: 'fill' }).raw().toBuffer({ resolveWithObject: true }).then(async r => {
      for (let i = 0; i < r.data.length; i += 4) {
        const light = .55 + .75 * (r.data[i] * .4 + r.data[i + 1] * .5 + r.data[i + 2] * .1) / 255;
        [138, 108, 76].forEach((v, k) => { r.data[i + k] = Math.min(255, v * light * tone); });
      }
      return { data: await sharp(r.data, { raw: { width: r.info.width, height: r.info.height, channels: 4 } }).rotate(180 + (chance() - .5) * 110, { background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer({ resolveWithObject: true }) };
    });
  return data;
}
cells[11].input = await pineSpray();
seed = 21;
cells[2].input = await ginkgoSpray();
seed = 7;
for (const [i, [kind, twig, count, size]] of WINTER.entries()) {
  const alpha = await sharp(cells[twig].input).ensureAlpha().extractChannel(3).raw().toBuffer(), leaves = [];
  while (leaves.length < count) {
    const x = Math.floor(chance() * 512), y = Math.floor(chance() * 400);
    if (alpha[y * 512 + x] < 150) continue;
    const { data, info } = await dryLeaf(kind, size);
    const left = x - (info.width >> 1), top = y - 4;
    if (left < 0 || top < 0 || left + info.width > 512 || top + info.height > 512) continue;
    leaves.push({ input: data, left, top });
  }
  cells.push({ input: await sharp(cells[twig].input).composite(leaves).png().toBuffer(), left: i * 512, top: 1536 });
}
const { data, info } = await sharp({ create: { width: 2048, height: 2048, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
  .composite(cells).raw().toBuffer({ resolveWithObject: true });

// Fill the empty texels of each cell with its mean colour: a mip or a half covered edge must not turn black.
for (let c = 0; c < cells.length; c++) {
  const x0 = c % 4 * 512, y0 = (c >> 2) * 512, sum = [0, 0, 0, 0];
  const each = f => { for (let y = y0; y < y0 + 512; y++) for (let x = x0; x < x0 + 512; x++) f((y * info.width + x) * 4); };
  each(o => { const a = data[o + 3]; for (let k = 0; k < 3; k++) sum[k] += data[o + k] * a; sum[3] += a; });
  each(o => { const a = data[o + 3] / 255; for (let k = 0; k < 3; k++) data[o + k] = Math.round(data[o + k] * a + sum[k] / sum[3] * (1 - a)); });
}
await sharp(data, { raw: { width: 2048, height: 2048, channels: 4 } }).webp({ quality: 82, alphaQuality: 90, exact: true, effort: 6 }).toFile(out + 'street_twigs.webp');

for (const [file, end, quality] of [[BARK, '', 84], [BARK_N, '_n', 86]]) for (const [name, layer] of Object.entries(LAYERS))
  await sharp(path.join(dir, file)).extract({ left: 0, top: layer * 512, width: 512, height: 512 })
    .modulate(end ? {} : name === 'plan' ? { saturation: .55 } : name === 'zelk' ? { saturation: .5, brightness: .92 } : {}).webp({ quality: name === 'pine' ? quality - 10 : quality, effort: 6 }).toFile(`${out}bark_${name}${end}.webp`);
