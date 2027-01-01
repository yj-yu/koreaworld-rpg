// Tomb of King Wonseong (Gwaereung): mound 23 m across and 6 m high, guard slabs 95 cm
// high with a zodiac figure every second bay, 25 railing posts 1.7 m high. The guardian
// row starts about 80 m south of the mound centre, 25 m apart east to west: two pairs of
// lions, civil officials, foreign-looking warriors, octagonal pillars. Sizes of the
// figures, their spacing along the row and the ground steps are estimated.
import { addBox, mulberry32 } from '../leveled-kit.mjs';
import { altar, block, both, guardStones, kit, railRing, ring, shades, turfMound } from './parts.mjs';
import { lion, pillar, standing } from './figures.mjs';

// Ground height below the mound at each pair (from the terrain model).
// [z, west side, east side], for the mound centre seen in the 2026 aerial view.
export const ROW = [[79, -8.2, -8.8], [86, -9.1, -9.8], [95, -10.3, -11.3], [103, -11.5, -12.9], [113, -13.2, -14.8]];

export function build() {
  const L = kit({ matte: { rough: .94, metal: 0 }, seed: 9 }), { b, d } = L, S = shades(91), q = mulberry32(5);
  const R = 11.2, from = Math.PI / 2 - Math.PI / 25;
  const top = guardStones(L, { r: R, h: .95, bays: 24, seed: 17 });
  turfMound(b, R + .12, top - .02, 6 - top, { nu: 44, nv: 10, pow: 2.2, seed: 8 });
  ring(b, R + .3, 13.6, -4.5, .1, 50, () => S.stone(), { inner: false });
  ring(d, 12.45, 12.48, .1, .112, 50, 0x787266, { inner: false });
  railRing(L, { r: 13.25, n: 25, h: 1.7, y: .06, seed: 13, from, gap: i => i === 0 });
  altar(L, 1.1, 15.6, 0, S);
  const hex = [0xa9a293, 0xb0a899, 0xa29b8c], dark = 0x857e70;
  ROW.forEach(([z, yw, ye], i) => {
    for (const s of [-1, 1]) {
      const y = s < 0 ? yw : ye;
      const P = both(L, { x: s * 12.5, z, y, ry: s > 0 ? -Math.PI / 2 : Math.PI / 2 }), h = hex[(i + (s > 0 ? 1 : 0)) % 3], st = S.stone();
      if (i < 2) { lion(P, h, [[.7, 0], [0, -.7]][i][s > 0 ? 1 : 0], dark, st); continue; }
      if (i === 4) { pillar(P, h, st, 3.05); continue; }
      block(P.b, 0, -.9, 0, 1.35, 1.12, 1.15, st);
      standing(both(P, { y: .22 }), i === 2 ? 2.55 : 2.6, h, { kind: i === 2 ? 'civil' : 'warrior', dark });
    }
  });
  return L;
}
