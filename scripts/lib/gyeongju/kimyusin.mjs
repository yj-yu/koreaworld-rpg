// Tomb of General Kim Yusin: round mound with guard stones 95 cm high that alternate plain
// and zodiac figures in plain robes, paved ring and stone railing. Place, size over the
// railing (about 27 m) and the approach from the south-east were read from an aerial view;
// published sizes speak of 30 m. Mound height and its pointed outline are scaled from a visitor
// photo (viewed only). Railing sizes and steles are estimated.
import { addBox, GLOW } from '../leveled-kit.mjs';
import { altar, block, both, guardStones, kit, railRing, ring, shades, stele, turfMound } from './parts.mjs';

export const FACE = .6;
export function build() {
  const W = kit({ flat: true, matte: { rough: .94, metal: 0 }, emissive: [1, .85, .6], seed: 6 }), L = both(W, { ry: FACE }), { b, d } = L, S = shades(61);
  const R = 10.9, from = Math.PI / 2 - Math.PI / 28;
  const top = guardStones(L, { r: R, h: 1.02, bays: 24, seed: 7 });
  turfMound(b, R + .12, top - .02, 6.1, { nu: 48, nv: 11, pow: 1.7 });
  // Paved walk of wedge stones between wall and railing.
  ring(b, R + .3, 13.5, -3, .1, 48, () => S.stone(), { inner: false });
  ring(d, 12.3, 12.33, .1, .112, 48, 0x787266, { inner: false });
  ring(b, 13.1, 13.7, -3, .2, 48, () => S.stone());
  railRing(L, { r: 13.4, n: 28, h: 1.55, y: .1, seed: 31, from, gap: i => i === 0 });
  altar(L, 0, 15.6, 0, S);
  stele(L, 4.6, 16.8, 0, 1.9, S, { w: .78, t: .3 });
  stele(L, -4.6, 16.8, 0, 2.1, S, { w: .82, t: .32, dark: 0x5e5d59 });
  // Low stone steps and path up to the altar.
  for (let i = 0; i < 9; i++) addBox(i % 2 ? d : b, -1.5, 1.5, -2.5, .06, 17 + i * .95, 17.85 + i * .95, S.stone());
  for (const s of [-1, 1]) { block(b, s * 2.2, -2.5, 18.2, .34, 3.7, .34, S.stone()); block(d, s * 2.2, 1.2, 18.2, .5, .16, .5, S.stone()); }
  // Small ground lights at the railing entrance.
  for (const s of [-1, 1]) { block(d, s * 3.1, -.4, 14.6, .22, .68, .22, 0x4b4e50); addBox(b, s * 3.1 - .09, s * 3.1 + .09, .28, .4, 14.48, 14.5, 0xb9b6a8, GLOW); }
  return W;
}
