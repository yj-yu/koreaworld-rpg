// Run from the repo root with the directory of original CC0 PNGs (docs/ASSETS.md).
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';

async function png(name, hash) {
  const bytes = await readFile(join(process.argv[2], name + '.png'));
  if (createHash('sha256').update(bytes).digest('hex') !== hash) throw Error(name);
  return sharp(bytes);
}

// These are independent *linear* masks. No sRGB conversion or alpha premultiplication.
const byte = x => Math.min(255, Math.max(0, Math.round(x)));
async function pack(name, size, channels, quality) {
  const pixels = Buffer.alloc(size * size * 3);
  for (let c = 0; c < 3; c++) {
    if (channels[c].length !== size * size) throw Error('Unexpected channel size');
    for (let i = 0; i < size * size; i++) pixels[3 * i + c] = channels[c][i];
  }
  await sharp(pixels, { raw: { width: size, height: size, channels: 3 } })
    .webp({ quality, effort: 6, smartSubsample: true }).toFile('public/textures/' + name + '.webp');
}

const asphalt = 'asphalt-weathered-neutral';
const grain = [];
for (const [slug, hash] of [
  [asphalt, 'ee844ecab7b9e04cf70d74f274a12893045a3f08ed1c256a5110312c5b4a9655'],
  ['ground-interlocking-paver', '077a2916d9fe0c63e2b380714f5020084b132adfb9f1f9838fdb981f3bdcdd1d'],
  ['ground-concrete-broom-finish', 'd21733177fa1cc19638f5c644ce88d9a27e25c2b53f04ffc677684efc3e03d57']
]) {
  const image = await png(slug + '_basecolor', hash);
  const raw = await image.removeAlpha().resize(512).greyscale().raw().toBuffer();
  const mean = raw.reduce((a, x) => a + x, 0) / raw.length;
  const sigma = Math.sqrt(raw.reduce((a, x) => a + (x - mean) ** 2, 0) / raw.length);
  grain.push(raw.map(x => byte(128 + (x - mean) * 36 / sigma)));
}
await pack('street_grain', 512, grain, 86);

// Preserve fine relief after downsampling. XY slopes and roughness residual from 0.918.
const normal = await png(asphalt + '_normal', '55f376a0e2daa862a4bfb679d1048e632c225644f25967948e81dc4401a9809a');
const rough = await png(asphalt + '_roughness', 'e482f538d39250c00d4eeb46cbec76a3513813484e5077ecd8cb876f02b2320e');
const pbr = [];
for (const [image, channel, center, gain] of [[normal, 0, 127, 5], [normal, 1, 129, 5], [rough, 0, 234, 13]]) {
  const values = await image.clone().resize(256).extractChannel(channel).raw().toBuffer();
  pbr.push(values.map(x => byte(128 + (x - center) * gain)));
}
await pack('street_pbr', 256, pbr, 88);

// Decal alpha carries the footprint. Retain dark fissures rather than flattening the wear to a blob.
const marks = [];
for (const [slug, hash] of [
  ['asphalt-crack-sealant-patch', 'acea480c2df1296e79e143be50fad2f3ad373c51ffd81c6dc589855de7f13788'],
  ['asphalt-wear-crack-oil', '490b8597a0c4146c4c04e113c89b2e10ee6e852c32c82e1a10b59eda977d0db7'],
  ['concrete-wall-aged-combo-moss-crack-waterstain-restaurant-overlay-114022', 'e04a21571ca16cbd86fe0ae934d25b50207cfa2fabcb8d7048c15f053aad0be8']
]) {
  const image = await png(slug, hash);
  const rgba = await image.resize(512).ensureAlpha().raw().toBuffer();
  const mask = Buffer.alloc(512 * 512);
  for (let i = 0; i < mask.length; i++) {
    const a = rgba[i * 4 + 3] / 255;
    mask[i] = byte(a * (marks.length === 0 ? 255 : 265 - rgba[i * 4 + 1] * 1.45));
  }
  marks.push(mask);
}
await pack('street_wear', 512, marks, 91);
