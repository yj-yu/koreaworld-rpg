// The two Metapolis blocks have their own lights. Both shorter
// sites fit their floors and lobby into a pair of 256 square maps.
import { GLOW, GLASS, mulberry32 } from '../leveled-kit.mjs';
import { leveledGlass, paint } from '../leveled-glass.mjs';

export const ash = 0x606c77, oak = 0xc8a075, stone = 0xe7e3d8, metal = 0xa5b3b7;
export const shadow = 0x23313e, blue = 0x264675, bronze = 0x876e5c;
export const panel = ({ p }, s, t, lo, hi, off = 0) => [
  p(s, lo, off), p(s, hi, off), p(t, hi, off), p(t, lo, off),
];

export function glass(type, seed) {
  const meta = type === 'metapolis', office = type === 'station';
  const height = meta ? 512 : 256, rows = meta ? 61 : office ? 30 : 46;
  const pixels = meta ? 7 : office ? 6 : 5;
  const L = leveledGlass({ rows, height, pixels, nightWidth: meta ? 512 : 256 });
  const { day, night } = L, rand = mulberry32(seed);
  const base = meta ? [90, 118, 137] : office ? [103, 122, 130] : [127, 145, 153];
  const sill = meta ? [228, 227, 218] : office ? [199, 194, 181] : [233, 227, 216];
  for (let row = 0; row < rows; row++) {
    const service = meta && (row === 26 || row >= rows - 2) || office && row === 14;
    let lit, tint;
    for (let i = 0; i < 64; i++) {
      if (i % 3 === 0 || i === 32) {
        lit = rand() < (office ? .21 : .155) && !service;
        tint = rand() < .38 ? [182, 210, 231] : [243, 188, 128];
      }
      const on = lit && rand() < .74;
      const blind = rand() < .22;
      const v = rand() * 19 - 16 + row * .39 + (blind ? 33 : 0);
      for (let k = 0; k < pixels; k++) {
        const y = height - 1 - row * pixels - k, slab = (k < 2 || (meta && k === pixels - 1)) && !service;
        for (let u = 0; u < 4; u++) {
          const bar = u === 0;
          const rgb = slab ? sill.map(c => c - (k ? 0 : 28)) :
            bar ? (meta ? [121, 129, 130] : office ? [188, 181, 166] : [211, 209, 200]) :
            base.map(c => c + v + k * 2 - (service ? 19 : 0));
          paint(day, i * 4 + u, y, rgb);
        }
        const w = night.width / 64;
        for (let u = 0; u < w; u++) {
          const litPane = on && !slab && u;
          const gain = (k >= (meta ? 5 : pixels - 2) ? 1 : .58) * (blind ? .57 : 1);
          const bulb = litPane ? tint.map(c => c * gain) : slab ? [8, 9, 12] : [3, 6, 10];
          paint(night, i * w + u, y, bulb);
        }
      }
    }
  }
  // Frosted shafts behind the oval crowns. The lamps wash the mesh from the sill.
  const spare = height - pixels * rows;
  if (meta) for (const map of [day, night]) {
    for (let y = 24; y < spare; y++) for (let x = 0; x < map.width; x++) {
      const u = x / map.width, v = (spare - y) / (spare - 24);
      const gap = x % (map.width / 16) === 0;
      const wave = .5 + .5 * Math.cos(u * Math.PI * 12 + v * 4);
      const lamp = (gap ? .35 : 1) * (.53 + .47 * wave) * (1 - .51 * v);
      const c = map === day ? (gap ? [146, 149, 149] : [224, 221, 208]) :
        [238, 202, 176].map(k => k * lamp);
      paint(map, x, y, c);
    }
  }
  // Keep two isolated lamp swatches for the obstruction lights and
  // copper handrail. The drum uses only rows below them in the image.
  if (meta) for (let y = 36; y < 47; y++) {
    for (const x of [128, 384]) for (let dx = -12; dx <= 12; dx++) {
      paint(night, x + dx, y, x === 128 ? [255, 20, 9] : [249, 176, 81]);
      paint(day, (x + dx) >> 1, y, x === 128 ? [248, 79, 45] : [207, 189, 144]);
    }
  }
  if (meta) for (let i = 0; i < 512; i++) {
    const t = i / 512, rim = Math.max(0, Math.abs(t - .5) * 16 - 6);
    const w = Math.min(1, .48 + .34 * rim + .33 * Math.cos(Math.PI * t) ** 4);
    for (let y = 24; y < 36; y++) {
      paint(day, i >> 1, y, i % 128 < 4 ? [154, 166, 170] : [210, 209, 214]);
      paint(night, i, y, [199, 209, 255].map(k => k * w));
    }
  }
  function silver(b, pts) {
    if (!meta || !b.pushQuad(GLASS, ...pts, 0xffffff)) throw Error('Bad ring');
    const v = 29.5 / 512;
    (b.buckets[GLASS].uv ??= []).push(.01, v, .99, v, .99, v, .01, v);
  }
  function lamp(b, points, amber) {
    if (!meta || !b.pushQuad(GLOW, ...points, 0xffffff)) throw Error('Bad lamp');
    for (let i = 0; i < 4; i++) (b.buckets[GLOW].uv ??= []).push(amber ? .75 : .25, 41.5 / 512);
  }
  return { ...L, lamp, silver };
}
