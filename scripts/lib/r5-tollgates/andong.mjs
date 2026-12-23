// Seoandong toll plaza: one tiled hip-and-gable roof on plain timber coloured posts, 29.6 x 12 m
// and about 8 m tall (OpenStreetMap outline and height). Estimated: roof curve, posts, islands.
import { createLeveled } from '../leveled-kit.mjs';
import { C, ground, paving, island, letters, signal, lamps, finish, addBox } from './common.mjs';
import { tiled, frieze, post } from './hanok.mjs';

export const base = 149.9, angle = 1.373;
const gy = ground([[157.5, 156.6, 155, 152.9, 151.2, 149.9, 149.4, 149.2, 149.4, 149.5, 149.2, 148.7, 148.2], [159, 157.8, 156.2, 153.9, 152, 150.7, 150, 149.8, 149.9, 150.1, 150.1, 149.8, 149.5], [160.1, 158.5, 156.7, 154.8, 152.9, 151.2, 150.3, 150, 150.1, 150.4, 150.8, 150.8, 150.6]], base);
export const isles = [-13.1, -4.9, -1.6, 1.7, 9.7, 13.2];
const WOOD = 0x80593d;

export function build() {
  const L = createLeveled({ flat: true, emissive: [1, .86, .62], seed: 5105 }), { b, d } = L;
  for (const [x0, x1] of [[-14.6, -12.5], [-5.4, 2.2], [9.1, 14.6]]) paving(L, gy, x0, x1, 11);
  tiled(L, { x0: -14.8, x1: 14.8, half: 6, eave: 6.75, ridge: 9.7, segs: 8, rib: .55, split: .5, timber: WOOD, ceil: 0x94745a });
  isles.forEach((x, i) => island(L, gy, x, { w: 1, half: 7, lit: i !== 2, wall: 0xcfc8b8, roof: 0x565c61, closed: true }));
  const cols = [-13.1, -4.9, 1.7, 9.7, 13.2];
  for (const x of cols) for (const z of [-4, 4]) {
    post(b, x, z, gy(x, z) + .25, 6.2, .28, WOOD);
    // Curved bracket arms on each side of the post head.
    for (const k of [-1, 1]) { b.pushTri(0, [x + k * .2, 5.2, z], [x + k * 1.2, 5.95, z], [x + k * .2, 5.95, z], 0x6d4a33, [0, 0, 1]); }
  }
  for (const s of [-1, 1]) {
    const z = s * 4;
    frieze(L, -13.9, 13.9, z, 5.85, 6.55, { low: WOOD, mid: 0x6d4a33, top: 0xcfc8b8, block: WOOD, step: 1.4 });
    addBox(b, -3.3, 3.3, 5.75, 7.2, z + s * 2 - .1, z + s * 2 + .1, 0x6d4a33, 0, { bottom: true });
    b.pushQuad(0, [-3.1, 5.9, z + s * 2.12], [3.1, 5.9, z + s * 2.12], [3.1, 7.05, z + s * 2.12], [-3.1, 7.05, z + s * 2.12], 0x30302e, [0, 0, s]);
    letters(b, '서안동', 0, 6.0, z + s * 2.14, .95, s, 0xe0dccf, { gap: .5 });
    for (const k of [-2.8, 2.8]) addBox(b, k - .07, k + .07, 6.3, 6.45, Math.min(z, z + s * 2), Math.max(z, z + s * 2), 0x6d4a33, 0, { bottom: true });
  }
  for (const x of cols) addBox(b, x - .14, x + .14, 5.9, 6.3, -4, 4, WOOD, 0, { bottom: true });
  const over = [-8.9, -3.2, 0, 5.7, 11.4];
  over.forEach((x, i) => { for (const s of [-1, 1]) signal(L, x, 5.3, s * 4.3, s, { w: 1.3, h: .5, open: i !== 2 }); });
  lamps(b, [-11.3, -8.9, -6.5, -3.2, 0, 3.6, 5.7, 7.8, 11.4], 6.5, [-1.8, 1.8]);
  return finish(L, angle);
}
