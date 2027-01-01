// Original CC0 files and tile order are listed in docs/ASSETS.md.
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';

const sources = [
  ["building-brick-red","86271ccbe930e929eb354d4b736ff5ada048079ee7bac81a49e4cef2d4da0034","8cd6b936e3852ad38f87889a3a0fd9cbf09c78cc7673b1fc59f7815e192047a0"],
  ["wall-tile-nichokake-brown","30f2f4afb6e47a1dec580ce9f6b0e18fa00293de11f6187b45d375b9cd8f3d62","072b36899295f22e4c05cb8bd1fc82d0eec4af2f152ff0df21140e2c3ff0ef37"],
  ["wall-tile-gray-square-mosaic","abc531c59651645318559715f7baba359016b105bf096b0c581acbeee1a96d98","a0d56edc0a6eceef3e39d221332e28753c192bc164fd190a8b4f9ccc454d1665"],
  ["wall-siding-tile-pattern","8e89eafb10ec36257cddc791cd70208fed1b77010d7bf3f9cf74d839b883e119","32d367088d62014dcc974f680cf8a7023f2a1a1fa8698d8d163a980c6bc3418a"],
  ["stone-granite-flamed-slab","8d3e17f861dde0f8839b4c550a0788f0f4ca31a0b26c9d333998364a06661cc1","10f5f1eee1700288e3796c9f71395703a65ee7e8453f6c3d2a553b0dbeea8136"],
  ["masonry-split-face-block","dc3b3800ae562943406f652adfc95731b2e8970666419826d61927d492e0ad86","d13ef8394822da4107dd26b36df15c24e53a4b9f9127a3c22764ad4a51577d74"],
  ["rough-plaster-warm-gray","2d20a065a9427b29900d3a3346b215cfe261200d6dd26fbee771d31683851341","ee28ed8cfed03482d7a66eff2892e0b299b52abb15ce5f80fcee45cf721c2b42"],
  ["concrete-cast-pale","c47b6a9f2646ca6f4008a552dbb043949d7759e8ea031abfa3216933dbab5fc8","0a1bc78df60dfc148e364869f456731a6772b488822aabcd80d92720de162fc4"],
  ["wall-concrete-hatsuri-rib","13785e675ca74d03765718d4f43c7240085b064632aac0a436043e3dc871a61c","27e8950c842568634a312de68d8fa986fa2c3d526d1940efec7de91de2a79daa"],
  ["wall-spray-tile-headcut-beige","a47981375de6194903397c2708dd6077e86fb1240d2d49248103fcf0b9f30965","4e2a0ee53d2f1e0f3e70f4db828f42bc156bfebf287ab60791724fb01b7bc99c"],
  ["concrete-wall-aged-combo-moss-crack-waterstain-restaurant-overlay-114022","e04a21571ca16cbd86fe0ae934d25b50207cfa2fabcb8d7048c15f053aad0be8"],
  ["block-wall-efflorescence","85e931af07f54d894f0de02d851c0550f54bb984ed4be60daaa979c65c3d2cb2"],
  ["exterior-rain-streaks","f442d8df11b422502af8fd8190e0c0e6f6ae827eaf38160e76d02eca312e5a87"],
  ["concrete-wall-aged-combo-moss-peel-dark-streak-restaurant-overlay-114022","8db54dad3a47190ec9652207483bc66a365adb7ff513201a3a76959efc20d4be"],
  ["plaster-wall-crack-thin-branch-fine-restaurant-overlay-111053","246f2d1ec0d23d7da274d295a76b04955c91a0dbb40b7b2de764e32b104d4e07"],
  ["wall-air-conditioner-drip-stain-overlay-20261008","2c2c86dfa776e6154d982093dc40a9b4fca74db78decb1cde73dff0d0e9b0184"]
];

const size = 256, border = 4, inner = size - 2 * border, width = size * 4;
const atlas = Buffer.alloc(width * width * 3);
const byte = n => Math.round(Math.max(0, Math.min(255, n)));
async function load(name, hash) {
  const buf = await readFile(join(process.argv[2], name + '.png'));
  if (createHash('sha256').update(buf).digest('hex') !== hash) throw Error(name);
  return sharp(buf).resize(inner, inner);
}

for (const [cell, [name, hash, roughHash]] of sources.entries()) {
  const material = !!roughHash;
  const image = await load(name + (material ? '_basecolor' : ''), hash);
  const data = await (material ? image.removeAlpha().greyscale() : image.ensureAlpha()).raw().toBuffer();
  let mean, gain, rough;
  if (material) {
    rough = await (await load(name + '_roughness', roughHash)).extractChannel(0).raw().toBuffer();
    // Retain the building palette. A single neutral value represents the mean of each source.
    mean = data.reduce((a, v) => a + v, 0) / data.length;
    const sd = Math.sqrt(data.reduce((a, v) => a + (v - mean) ** 2, 0) / data.length);
    gain = Math.min(3, 25 / Math.max(1, sd));
  }
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const wrap = v => (v + inner - border) % inner;
    const src = wrap(y) * inner + wrap(x);
    const dst = ((Math.floor(cell / 4) * size + y) * width + cell % 4 * size + x) * 3;
    const v = material ? byte(128 + gain * (data[src] - mean))
      : byte(data[src * 4 + 3] * (cell === 11 ? 1 : 1.18 - data[src * 4 + 1] / 440));
    atlas[dst] = atlas[dst + 2] = v;
    atlas[dst + 1] = material ? rough[src] : v;
  }
}
await sharp(atlas, {raw: {width, height: width, channels: 3}})
  .webp({quality: 86, effort: 6, smartSubsample: true}).toFile('public/textures/exterior_finishes.webp');
