// Seonbichon, Yeongju (opened 2004): rebuilt houses of the area, from straw roofed farm houses along
// the sandy lane to the large tiled houses on the slope behind. Middle part of the village.
// Place, outlines, roof kinds: aerial view and OpenStreetMap. Looks: photograph on
// korean.visitkorea.or.kr. Estimated: heights (from the photograph), backs, which bays are doors or
// windows, floor heights (public elevation data). Houses further north and east stay as map boxes.
import { createLeveled } from '../leveled-kit.mjs';
import { facing } from './frame.mjs';
import { hall, tileWall, shade } from './hall.mjs';

// Ground every 10 m, x -40..60, z -30..60.
const G = [
  [228.7, 228.7, 228.8, 229.1, 229.5, 230.5, 231.9, 233.6, 236, 238.6, 241.2],
  [228, 228.2, 228.5, 229.3, 230.4, 231.6, 233.3, 235.7, 238.3, 241, 243.7],
  [227.5, 227.9, 228.5, 229.3, 230.6, 232.2, 234.1, 236.7, 239.5, 242.6, 245.6],
  [227.2, 227.8, 228.5, 229.3, 230.6, 232.2, 234.2, 236.8, 239.8, 243.1, 246.4],
  [227.2, 227.8, 228.5, 229.3, 230.5, 231.9, 233.5, 236.1, 239.2, 242.5, 245.8],
  [227.2, 227.8, 228.5, 229.2, 230.1, 231.3, 232.9, 235.5, 238.5, 241.8, 245.1],
  [227.4, 227.7, 228.2, 228.9, 229.8, 230.9, 232.5, 235.1, 238.1, 241.4, 244.7],
  [227.7, 227.4, 227.6, 228.3, 229.5, 230.9, 232.5, 235.1, 238.1, 241.5, 244.8],
  [227.8, 227.2, 227.2, 227.8, 229, 230.6, 232.5, 235.1, 238.3, 241.9, 245.2],
  [227.8, 227.2, 227, 227.4, 228.7, 230.3, 232.5, 235.3, 238.7, 242.6, 245.8],
];
const at = (x, z) => { const u = (x + 40) / 10, v = (z + 30) / 10, i = Math.max(0, Math.min(9, Math.floor(u))), j = Math.max(0, Math.min(8, Math.floor(v))), f = u - i, g = v - j; return (G[j][i] * (1 - f) + G[j][i + 1] * f) * (1 - g) + (G[j + 1][i] * (1 - f) + G[j + 1][i + 1] * f) * g; };
const OX = 0, OZ = 17, Y0 = at(OX, OZ);
export const ground = (x, z) => at(x, z) - Y0;

const STONE = 0x85786a, WOOD = 0x4a382b, STRAW = 0x776a56;
const farm = { post: WOOD, wall: 0xb0834f, door: 0x5b4431, paper: 0x7f6a4e, lattice: 0x4a3829, board: 0x5e4734, base: 0xb09a72, w2: 1.1 };
const yang = { ...farm, wall: 0xb0834f, board: 0x54402f, paper: 0xa58f69 };

export function build() {
  const L = createLeveled({ flat: 'all', seed: 7, matte: { rough: .85, metal: 0 } });
  const put = (x, z, fx, fz, floor, o) => hall(L, facing(x - OX, z - OZ, fx, fz, ground(x, z) + floor), { fine: 0, stone: STONE, base: .5, ...o });
  const straw = (x, z, fx, fz, o) => { const U = o.u + .95, V = o.v + .95; const r = put(x, z, fx, fz, .5, { h: 2.35, over: .95, rise: V * .58, kind: 'hip', deep: 1.6, colours: farm, ...o, roof: { thatch: true, tile: STRAW, rim: 0x5f5444, under: 0x5a4a3a, ru: Math.max(.6, U - V * .85), split: 1, sag: -.22, lift: -.12, fascia: .32, rows: 0, rafters: 0, S: [-1, 1], T: [0, .6, 1], ...o.roof } });
    // Courses of straw: darker lines along each slope.
    for (const k of [1, -1]) for (const [t, c] of [[.18, .86], [.38, 1.1], [.6, .86], [.8, 1.1]]) for (const f of [r.at, r.side]) L.d.pushQuad(0, ...[[-1, t], [1, t], [1, t + .035], [-1, t + .035]].map(([s, h]) => { const q = f(s, h, k); return [q[0], q[1] + .05, q[2]]; }), shade(STRAW, c));
  };
  const tiled = (x, z, fx, fz, floor, o) => put(x, z, fx, fz, floor, { h: 2.6, over: 1.05, overU: o.kind === 'hip' ? 1.05 : .7, rise: (o.v + 1.05) * .58, deep: 2.6, colours: yang, ...o, roof: { tile: 0x4b5057, rowTone: 1.2, under: 0x54402f, gable: 0xb79f72, lift: .5, rows: 1.2, backRows: true, ...o.roof } });

  // Straw roofs along the lane.
  straw(-26.9, 22.8, 1, 0, { u: 5.3, v: 2.2, front: 'pdop', back: 'pwpp' });
  straw(-21.5, 31.5, .15, -1, { u: 4.6, v: 2.4, front: 'pdw', back: 'pwp' });
  straw(-12.4, 25, -1, .14, { u: 6.6, v: 2.4, front: 'bodwp', back: 'pwpwb' });
  straw(-12.2, 43.9, -1, .14, { u: 6.8, v: 3.7, h: 2.6, front: 'pbodwp', back: 'pwpwp', left: 'pdw', right: 'dbw', fine: 1, base: .7 });
  straw(-23.9, 47.1, -1, 0, { u: 3, v: 2.4, front: 'dpdp', back: 'pbp', h: 2.1 });

  // Gate house with a raised middle and lower wings, open passage.
  tiled(-.4, 22, -1, .1, .45, { u: 2, v: 1.7, h: 3.2, front: 'b', back: 'b', rise: 1.7 });
  for (const s of [-1, 1]) tiled(-.4 - s * .3, 22 + s * 3.1, -1, .1, .45, { u: 1.3, v: 1.6, h: 2.4, front: 'p', back: 'w', rise: 1.4, over: .8 });
  // Study house and the large house round a court.
  tiled(15.4, 17.1, -1, .1, 1.1, { u: 4.9, v: 3.2, front: 'bbdw', back: 'pwpp', left: 'wd', right: 'od', kind: 'hip', split: .5, fine: 1 });
  tiled(18.6, 29.6, .13, 1, 1.4, { u: 8.4, v: 2.7, front: 'xxxxx', back: 'pwpwb', kind: 'hip', split: .5 });
  tiled(12, 35, -1, .13, 1.6, { u: 6.2, v: 2.6, front: 'bodwp', back: 'xxxx', rise: 2 });
  tiled(26.2, 35.4, 1, -.13, .8, { u: 6.6, v: 2.6, front: 'pwpw', back: 'xxxx', rise: 2 });
  tiled(20.2, 41.6, .13, 1, 1.5, { u: 9.4, v: 2.6, front: 'bdobdw', back: 'xxxxxx', kind: 'hip', split: .5, fine: 1 });
  tiled(7.4, 50.4, -1, .14, .9, { u: 5.4, v: 2.3, front: 'pdbbp', back: 'pwpb', rise: 2 });

  // House with a wall on the west side of the lane.
  tiled(-11.6, .8, -1, -.36, 1, { u: 7.8, v: 4, front: 'pdoodw', back: 'pwpbp', left: 'ww', right: 'db', kind: 'hip', split: .5, fine: 1 });
  tiled(-24.8, 2.4, 1, .28, .5, { u: 4.4, v: 2.2, front: 'dpob', back: 'pwpp', rise: 1.9 });
  // House on the slope: long outer wing, then the wings round a small court.
  tiled(15.2, -9.4, 1, .43, 1, { u: 6.6, v: 2.3, front: 'pdobw', back: 'bpwpb', rise: 2 });
  tiled(34, -12, -.87, -.5, 1, { u: 5, v: 3.3, front: 'bdow', back: 'pwp', kind: 'hip', split: .5 });
  tiled(31.2, -1.5, -.87, -.5, 1.2, { u: 5.8, v: 2.8, front: 'bodwp', back: 'xxxx', kind: 'hip', split: .5 });
  tiled(40.2, -2.2, .87, .5, .7, { u: 5.8, v: 2.8, front: 'pwpp', back: 'xxxx' });

  const wall = (h, ...p) => tileWall(L, p.map(([x, z]) => [x - OX, z - OZ, ground(x, z)]), { h, hex: 0x94794f, gap: 1.6, w: .22 });
  wall(1.5, [-24, -14.5], [1, -8.5], [-6, 13.5], [-28, 13.5]);
  wall(1.5, [9.5, -4], [1.5, 11], [-1.5, 17]);
  wall(1.4, [-28.6, 35.6], [-6.8, 35.6], [-5.6, 50.5]);
  wall(1.5, [2, 27.5], [3.4, 58.5], [24, 57.5]);
  return L;
}
