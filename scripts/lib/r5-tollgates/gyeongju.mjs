// Gyeongju toll plaza: hanok gate in three tiled roofs, the middle one raised. 63 x 11 m on
// the OpenStreetMap outline. It moved about 170 m toward the city around 2017 and was
// repainted in 2025. Estimated: roof heights and split, paint, posts and islands.
import { createLeveled } from '../leveled-kit.mjs';
import { C, ground, paving, island, letters, signal, lamps, finish, addBox } from './common.mjs';
import { tiled, frieze, post } from './hanok.mjs';

export const base = 41.6, angle = -1.067;
const gy = ground([[41.2, 41.8, 42, 42, 42, 42, 41.6, 41, 41, 40.9, 40.3, 40, 40], [41.2, 41.8, 42, 42, 42, 42, 41.8, 41.2, 41, 40.5, 40, 39.9, 40.1], [41, 41.4, 42, 42, 42, 42, 41.9, 41.2, 40.8, 40.3, 40, 40, 39.9]], base);
export const isles = [-30, -26.1, -22.2, -18.3, -7.3, -3.5, .4, 4.2, 15.2, 19, 22.8, 26.5, 30.1];
const RED = 0x874334;

export function build() {
  const L = createLeveled({ flat: true, emissive: [1, .86, .62], seed: 5104 }), { b, d } = L;
  for (const [x0, x1] of [[-31.2, -17.7], [-7.9, 4.7], [14.6, 31.2]]) paving(L, gy, x0, x1, 11);
  tiled(L, { x0: -31.6, x1: -11, half: 5.5, eave: 6.7, ridge: 9.1, segs: 5 });
  tiled(L, { x0: 11, x1: 31.6, half: 5.5, eave: 6.7, ridge: 9.1, segs: 5 });
  tiled(L, { x0: -13.6, x1: 13.6, half: 5.9, eave: 8.35, ridge: 11.7, segs: 6 });
  const cols = [-30, -22.2, -18.3, -7.3, 4.2, 15.2, 22.8, 30.1];
  isles.forEach((x, i) => island(L, gy, x, { w: 1, half: 6.6, lit: i % 3 !== 2, wall: 0xcfc8b8, roof: 0x565c61, closed: true }));
  for (const x of cols) for (const z of [-3.7, 3.7]) post(b, x, z, gy(x, z) + .25, 6.1, .27, RED);
  for (const s of [-1, 1]) {
    const z = s * 3.7;
    frieze(L, -30.6, -12, z, 5.75, 6.5, { low: RED }); frieze(L, 12, 30.6, z, 5.75, 6.5, { low: RED });
    // Raised middle: deeper beam, plaster bays, painted frieze.
    addBox(b, -12.2, 12.2, 5.75, 6.15, z - .2, z + .2, RED, 0, { bottom: true });
    addBox(b, -12.1, 12.1, 6.15, 7.35, z - .08, z + .08, 0xcfc8b8, 0, { top: false });
    for (let k = -6; k <= 6; k++) if (k) addBox(k % 2 ? d : b, k * 2 - .11, k * 2 + .11, 6.15, 7.35, z - .14, z + .14, RED, 0, { top: false });
    frieze(L, -12.2, 12.2, z, 7.35, 8.15, { low: RED });
    // Name board under the middle eave.
    addBox(b, -2.7, 2.7, 5.95, 7.75, z + s * .3 - .09, z + s * .3 + .09, 0x6e4a33, 0, { bottom: true });
    b.pushQuad(0, [-2.5, 6.12, z + s * .4], [2.5, 6.12, z + s * .4], [2.5, 7.58, z + s * .4], [-2.5, 7.58, z + s * .4], 0x30302e, [0, 0, s]);
    letters(b, '경주', 0, 6.27, z + s * .42, 1.15, s, 0xe0dccf, { gap: .5 });
  }
  for (const x of [-12.1, 12.1]) addBox(b, x - .1, x + .1, 5.75, 8.15, -3.7, 3.7, 0xcfc8b8, 0, { bottom: true });
  for (const x of cols) addBox(b, x - .14, x + .14, 5.8, 6.2, -3.7, 3.7, RED, 0, { bottom: true });
  const over = [-28, -24.1, -20.2, -15, -11, -5.4, -1.5, 2.3, 7.6, 11.4, 17.1, 20.9, 24.7, 28.3];
  over.forEach((x, i) => { for (const s of [-1, 1]) signal(L, x, 5.22, s * 4, s, { w: 1.3, h: .5, open: ![5, 6, 7, 12].includes(i) }); });
  lamps(b, over.filter(x => Math.abs(x) > 13), 6.44, [-1.6, 1.6]); lamps(b, over.filter(x => Math.abs(x) < 13), 8.1, [-1.6, 1.6]);
  return finish(L, angle);
}
