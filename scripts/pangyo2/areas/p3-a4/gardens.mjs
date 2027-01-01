// Ground between the towers of A-4: paved courts, lawns, playground, community building, gates and trees. All of it is an estimate.
import { offset, along, fin } from '../../site.mjs';
import { prism, shopfront, rail, stairs } from '../../facades.mjs';
import { box } from './tower.mjs';
import { COURT, EAST, NORTH } from './site-plan.mjs';

const PAVE = 0xb9b3a7, EDGE = 0xa19c92, LAWN = 0x6f8450, RUBBER = 0xa8674a, WALK = 0xd2cdbf, WHITE = 0xe0dfda, DARK = 0x4d5257;
const courts = [
  [[[9264, 17743], [9319, 17719], [9368, 17679], [9402, 17651], [9454, 17647], [9459, 17676], [9418, 17695], [9397, 17727], [9381, 17789], [9365, 17848], [9351, 17868], [9291, 17840], [9238, 17803]], COURT],
  [[[9477, 17631], [9547, 17631], [9542, 17657], [9500, 17661], [9477, 17666]], EAST],
  [[[9491, 17531], [9553, 17531], [9549, 17607], [9511, 17607], [9511, 17577], [9491, 17559]], NORTH],
];
const lawns = [
  [box(9296, 9318, 17764, 17785), COURT], [box(9324, 9345, 17741, 17781), COURT], [box(9350, 9371, 17756, 17782), COURT], [box(9326, 9346, 17805, 17840), COURT],
  [[[9250, 17806], [9284, 17806], [9284, 17831]], COURT], [box(9384, 9402, 17702, 17712), COURT], [box(9407, 9435, 17672, 17688), COURT], [box(9372, 9400, 17671, 17681), COURT],
  [box(9501, 9539, 17652, 17657), EAST], [box(9513, 9549, 17555, 17573), NORTH], [box(9531, 9547, 17596, 17605), NORTH],
];
const PLAY = box(9292, 9321, 17791, 17815), CLUB = box(9351, 9371, 17808, 17824);

export const trees = [];
for (const [ring, y] of lawns) { // round the edge of each lawn, 9 m apart
  const r = offset(ring, -1.6);
  r.forEach((p, i) => { const q = r[(i + 1) % r.length], n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 9)); for (let k = 0; k < n; k++) { const [x, z] = along(p, q, k / n); trees.push([+x.toFixed(1), +z.toFixed(1), 5 + trees.length * 7 % 4, 'zelk', y]); } });
}

export function gardens(a) {
  for (const [ring, y] of courts) {
    a.slab(ring, y, PAVE); a.floor(ring, y);
    a.walls(ring, e => { e.quad(a.b, 0, e.len, a.up(y - 3), a.up(y), 0, EDGE); });
  }
  for (const [ring, y] of lawns) { a.slab(ring, y + .07, LAWN); a.walls(ring, e => fin(a.d, e, 0, e.len, a.up(y), a.up(y) + .16, -.15, 0, 0xcfccc3)); }
  // Lighter walks from the gate through the courts, and the stair up to the north court.
  for (const [ring, y] of [[box(9285, 9379, 17817, 17820.4), COURT], [box(9346.4, 9349.4, 17756, 17786), COURT], [box(9319.6, 9323, 17742, 17817), COURT], [box(9242, 9322, 17782.6, 17785.8), COURT], [box(9362.5, 9365.5, 17700, 17755), COURT], [box(9408, 9450, 17651.8, 17654.4), COURT], [box(9500, 9545, 17632, 17634.4), EAST], [box(9508, 9511.4, 17562, 17606), NORTH]]) a.slab(ring, y + .04, WALK);
  stairs(a, [9524, 17630.8], [9524, 17606.8], EAST, NORTH, 4, 0xc9c6bd);
  // Playground: soft floor, climbing tower with a slide, swing frame.
  a.slab(PLAY, COURT + .05, RUBBER); a.slab(box(9296, 9306, 17795, 17805), COURT + .08, 0x5f8f97);
  const post = (x, z, h, hex) => prism(a, box(x - .08, x + .08, z - .08, z + .08), COURT, COURT + h, hex);
  for (const [x, z] of [[9299, 17798], [9302, 17798], [9302, 17801], [9299, 17801]]) post(x, z, 3.2, 0xd8a63c);
  prism(a, box(9298.8, 9302.2, 17797.8, 17801.2), COURT + 1.4, COURT + 1.55, 0x8a6b45); prism(a, box(9298.6, 9302.4, 17797.6, 17801.4), COURT + 3.2, COURT + 3.4, 0x5b7f8f);
  { const [x, z] = a.at([9302.2, 17799]), y = a.up(COURT); a.b.pushQuad(0, [x, y + 1.5, z], [x, y + 1.5, z + 1.1], [x + 3.2, y + .2, z + 1.1], [x + 3.2, y + .2, z], 0xc0622f, [.4, .9, 0]); }
  for (const x of [9311, 9317]) post(x, 17800, 2.4, 0x5b7f8f);
  prism(a, box(9311, 9317, 17799.9, 17800.1), COURT + 2.3, COURT + 2.4, 0x5b7f8f);
  for (const x of [9312.6, 9315.4]) { prism(a, box(x - .25, x + .25, 17799.8, 17800.2), COURT + .5, COURT + .56, DARK, { detail: true }); for (const s of [-.22, .22]) prism(a, box(x + s - .02, x + s + .02, 17799.98, 17800.02), COURT + .5, COURT + 2.3, 0x9aa3a8, { detail: true }); }
  // Community building: one glazed storey under a thick roof with a garden.
  shopfrontRound(a, CLUB, COURT, COURT + 4.4); prism(a, offset(CLUB, .9), COURT + 4.4, COURT + 5.1, WHITE); a.slab(offset(CLUB, .9), COURT + 4.4, 0xc4c1b8, { down: true }); a.slab(offset(CLUB, -1.5), COURT + 5.14, LAWN);
  a.mass(CLUB, COURT - 3, COURT + 5.1, WHITE);
  // Gate frame on the road along the east side, with a guard booth.
  for (const z of [17813, 17823]) prism(a, box(9378.4, 9379.4, z - .5, z + .5), COURT - 2, COURT + 5.4, DARK);
  prism(a, box(9377.6, 9380.2, 17811.5, 17824.5), COURT + 5.4, COURT + 6.1, WHITE); a.slab(box(9377.6, 9380.2, 17811.5, 17824.5), COURT + 5.4, 0xb8b5ac, { down: true });
  // Sheltered benches in the courts.
  for (const [x, z, y] of [[9307, 17775, COURT], [9334, 17760, COURT], [9336, 17822, COURT], [9420, 17680, COURT], [9531, 17564, NORTH]]) {
    for (const [i, j] of [[-1.8, -1.2], [1.8, -1.2], [1.8, 1.2], [-1.8, 1.2]]) prism(a, box(x + i - .08, x + i + .08, z + j - .08, z + j + .08), y, y + 2.6, 0x7a6248);
    prism(a, box(x - 2.4, x + 2.4, z - 1.7, z + 1.7), y + 2.6, y + 2.75, 0x6a5844); prism(a, box(x - 1.5, x + 1.5, z + .5, z + .95), y + .4, y + .48, 0x9a7b55, { detail: true });
  }
  // Fence on the retaining edge below the hill.
  for (const [ring, y] of courts) { const p = i => { const [x, z] = a.at(ring[i]); return [x, a.up(y), z]; }; if (y !== EAST) rail(a, [p(0), p(1)], { gap: 3 }); else for (const [x0, x1] of [[9477, 9521.8], [9526.2, 9547]]) rail(a, [x0, x1].map(x => { const [u, v] = a.at([x, 17631]); return [u, a.up(y), v]; }), { gap: 3 }); } // open at the stair
}
function shopfrontRound(a, ring, y, top) { a.walls(ring, e => shopfront(a, e, { low: y - 1, top, bay: 2.6, wall: WHITE, lit: .5 })); }
