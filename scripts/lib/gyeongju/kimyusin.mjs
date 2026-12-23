// Tomb of General Kim Yusin: round mound 30 m across, guard stones 95 cm high that
// alternate plain and zodiac figures in plain robes, paved ring and stone railing.
// Mound height (7.5 m), railing, steles and facing are estimated.
import { addBox, GLOW } from '../leveled-kit.mjs';
import { altar, block, both, guardStones, kit, railRing, ring, shades, stele, turfMound } from './parts.mjs';

export function build() {
  const L = kit({ matte: { rough: .94, metal: 0 }, emissive: [1, .85, .6], seed: 6 }), { b, d } = L, S = shades(61);
  const R = 14.6, from = Math.PI / 2 - Math.PI / 32;
  const top = guardStones(L, { r: R, h: 1.02, bays: 24, seed: 7 });
  turfMound(b, R + .12, top - .02, 6.3, { nu: 48, nv: 11, pow: 2.2 });
  // Paved walk of wedge stones between wall and railing.
  ring(b, R + .3, 17.7, -3, .1, 48, () => S.stone(), { inner: false });
  ring(d, 16.2, 16.23, .1, .112, 48, 0x787266, { inner: false });
  ring(b, 17.25, 17.85, -3, .2, 48, () => S.stone());
  railRing(L, { r: 17.55, n: 32, h: 1.55, y: .1, seed: 31, from, gap: i => i === 0 });
  altar(L, 0, 20.2, 0, S);
  stele(L, 5.6, 21.4, 0, 1.9, S, { w: .78, t: .3 });
  stele(L, -5.6, 21.4, 0, 2.1, S, { w: .82, t: .32, dark: 0x5e5d59 });
  // Low stone steps and path up to the altar.
  for (let i = 0; i < 9; i++) addBox(i % 2 ? d : b, -1.5, 1.5, -2.5, .06, 21.6 + i * .95, 22.45 + i * .95, S.stone());
  for (const s of [-1, 1]) { block(b, s * 2.2, -2.5, 22.5, .34, 3.7, .34, S.stone()); block(d, s * 2.2, 1.2, 22.5, .5, .16, .5, S.stone()); }
  // Small ground lights at the railing entrance.
  for (const s of [-1, 1]) { block(d, s * 3.1, -.4, 19, .22, .68, .22, 0x4b4e50); addBox(b, s * 3.1 - .09, s * 3.1 + .09, .28, .4, 18.88, 18.9, 0xb9b6a8, GLOW); }
  return L;
}
