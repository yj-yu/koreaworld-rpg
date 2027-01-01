// Software Dream Center, 20 Changeop-ro 40beon-gil. No picture and no storey count was found: the plan is the block on the official layout map,
// moved 8 m toward the road, and the front is a plain banded office front. Everything but the address and the plan is estimated.
import { parapet, offset, fin } from '../../site.mjs';
import { finned, shopfront, plant, planter } from '../../facades.mjs';

const BASE = 101.4, H = 4.2, FLOORS = 7, ROOF = BASE + 5 + FLOORS * H, WHITE = 0xd9dcdb;
const R = [[10222.3, 17041.7], [10261.2, 17031], [10254.7, 17009.9], [10214.8, 17020.9]];
export const lot = [[10218, 17056], [10268, 17042], [10258, 17007], [10209, 17019]];

export function build(a) {
  a.walls(R, (e, i) => {
    shopfront(a, e, { low: BASE - 5, top: BASE + 5, o: -1.2, lit: .5, bay: 3.2, head: .8 });
    finned(a, e, { y0: BASE + 5, floors: FLOORS, h: H, bay: 1.55, band: 1.05, proud: .2, wall: WHITE, dark: 0x7c878c, every: i % 2 ? 3 : 2 });
    fin(a.b, e, 0, e.len, a.up(ROOF) - .5, a.up(ROOF) + 1.1, 0, .4, WHITE);
    for (let s = .3; s < e.len; s += 7.6) fin(a.b, e, s, s + .7, a.up(BASE - 5), a.up(BASE + 5), -1.2, 0, 0xb9bdbd);
  });
  a.slab(R, BASE + 5, 0xb5b8b6, { down: true });
  parapet(a.b, a.ring(offset(R, .1)), a.up(ROOF), 1.1, WHITE);
  for (const [x, z, w, l, h] of [[10232, 17029, 9, 6, 3], [10247, 17021, 7, 7, 2.4]]) { const [u, v] = a.at([x, z]); plant(a.L, u, v, a.up(ROOF), w, l, h); }
  for (const [p, q] of [[[10221, 17051], [10236, 17047]], [[10247, 17044], [10261, 17040]]]) planter(a, p, q, a.ground(...p), { w: 2 });
  a.mass(R, BASE - 5, ROOF + 1.1, 0x9fabb0);
  return { h: ROOF + 1.1 - BASE };
}
