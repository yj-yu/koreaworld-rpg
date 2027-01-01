// node scripts/textures/build-scan-start.mjs
// The two 2048 px ground scans (4.2 MB) as they look two mip levels down, for the first minutes of play: public/textures/scan_start.webp.
// Each of the six channels is a grey 512 px picture of its own (tint left, relief right, red to blue downwards), because
// lossy WebP halves colour and the relief channels have nothing in common. src/pbr-textures.js puts them together again.
// Run it again after build-surface-scans.mjs.
import sharp from 'sharp';

const S = 512, K = 4, out = Buffer.alloc(S * 2 * S * 3);
for (const [t, name] of ['scan_tint', 'scan_relief'].entries()) {
  const { data, info } = await sharp('public/textures/' + name + '.webp').raw().toBuffer({ resolveWithObject: true });
  if (info.width !== S * K || info.channels !== 3) throw Error(name + ': unexpected size');
  for (let c = 0; c < 3; c++) for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    let sum = 0;
    for (let j = 0; j < K; j++) for (let i = 0; i < K; i++) sum += data[((y * K + j) * S * K + x * K + i) * 3 + c];
    out[(c * S + y) * S * 2 + t * S + x] = Math.round(sum / K / K);
  }
}
const info = await sharp(out, { raw: { width: S * 2, height: S * 3, channels: 1 } }).webp({ quality: 75, effort: 6 }).toFile('public/textures/scan_start.webp');
console.log('scan_start', info.size);
