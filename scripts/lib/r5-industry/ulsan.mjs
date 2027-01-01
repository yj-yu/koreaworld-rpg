// Research campus building in the Ulsan Techno industrial complex. Place: OpenStreetMap (ODbL).
// Compared by eye with public aerial imagery (nothing stored): long high bar with a square roof court, lower east
// wing with a pale roof, low west block and a separate south hall joined to it, forecourt open to the south-east.
// Every floor count, height, facade, entrance and colour is estimated.
import { createLeveled, mulberry32, slab, walls, GLASS } from '../leveled-kit.mjs';
import { block, entrance, roofGear } from './block.mjs';
import { lamp } from './parts.mjs';

const U = [.891, -.454], V = [.454, .891], at = (u, v) => [u * U[0] + v * V[0], u * U[1] + v * V[1]], box = (u0, u1, v0, v1) => [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)];
export const BAR = box(-20, 51.5, -26.5, -8), WING = [at(39.5, -8), at(51.5, -8), at(56.5, 19.5), at(42.5, 19.5)], WEST = box(-38.5, -20, -17.5, 4), HALL = [at(-21, 4), at(-9.5, 4), at(-8.8, 10.5), at(-2.5, 11), at(-1.5, 27.5), at(-39, 27.5), at(-39.5, 11.5), at(-21, 11)];

export function ulsan() {
  const L = createLeveled({ flat: true, emissive: [1, .85, .6], matte: { rough: .7, metal: .05 } }), { b, d } = L, rng = mulberry32(71);
  const WHITE = 0xd5d3cc, GREY = 0x8d9498, CLAY = 0x966a56, PALE = 0xc4c6c4, a = Math.atan2(U[1], U[0]);
  // Rings run back, right, front, left.
  const top = block(L, BAR, { rng, floors: 5, fh: 4, down: -11, wall: WHITE, base: 0x8c8a84, mod: 3.4, roof: PALE, pick: i => i === 2 ? { band: WHITE, sill: .9, pier: .7 } : i === 0 ? { band: GREY, sill: .8 } : { wall: CLAY, band: CLAY, pier: 1.1 } });
  // Lower level opens to the street on the downhill north side; clay coloured sun fins above.
  walls(BAR, (e, i) => { if (i) return; for (let s = 24; s + 4.2 < e.len - 2; s += 5) { e.quad(b, s, s + 3.8, -3.1, -.7, .03, 0x43545f, GLASS); e.bar(d, s, s + 3.8, -.7, -.58, .02, .12, 0xc9ccca); e.quad(d, s + 1.85, s + 1.95, -3.1, -.7, .05, 0xc9ccca); } for (let c = 1; c < 24; c++) { const s = .7 + (e.len - 1.4) * c / 24; if (c % 3) e.bar(c % 3 === 1 ? b : d, s - .06, s + .06, 4, 19.8, 0, .42, CLAY); } });
  walls(BAR, (e, i) => { if (i !== 2) return; entrance(L, e, e.len * .5, 11, { down: -5 }); e.bar(b, e.len * .5 + 8, e.len - 14, 4.1, 4.6, 0, 4.2, 0xb9bbb8); for (let s = e.len * .5 + 9; s < e.len - 14; s += 4.6) e.bar(b, s - .15, s + .15, -4, 4.1, 3.6, 3.9, WHITE); });
  // Square court on the roof with a walled rim, and the small stair head at the west end.
  const court = box(24, 39.5, -28, -17.5), hole = box(27, 36.5, -25.5, -19.5); walls(court, (e, i) => { e.quad(b, 0, e.len, i === 0 ? top - 4 : top, top + 4.2, 0, 0xb4b7b1); for (let k = 1; k < 8; k++) e.quad(d, k * e.len / 8 - .06, k * e.len / 8 + .06, top + .4, top + 3.8, .03, GREY); });
  slab(b, court, top + 4.2, 0xa9ada8, { holes: [hole] }); slab(b, hole, top + 1.4, 0x5c7274); walls(hole, e => e.quad(b, 0, e.len, top + 1.4, top + 4.2, 0, 0xc3c5c0));
  block(L, WING, { rng, floors: 3, fh: 4.2, down: -8, wall: WHITE, base: 0x8c8a84, mod: 3.6, roof: PALE, pick: i => i === 0 ? { blank: true } : i === 2 ? { wall: CLAY, band: CLAY, pier: 1 } : { band: GREY } });
  const low = block(L, WEST, { rng, floors: 2, fh: 4.1, down: -10, wall: WHITE, base: 0x8c8a84, mod: 3.8, roof: PALE, pick: i => i === 1 ? { blank: true } : i === 3 ? { band: CLAY } : {} });
  // Paved yard between the west block and the south hall.
  const yard = box(-38.5, -21, 4, 11.4); slab(b, yard, .4, 0x7f8784); walls(yard, e => e.quad(b, 0, e.len, -10, .4, 0, 0x8c8a84));
  const hall = block(L, HALL, { rng, floors: 3, fh: 4.4, down: -9, wall: WHITE, base: 0x8c8a84, mod: 3.6, roof: PALE, pick: i => i === 4 ? { wall: WHITE, band: 0x4f6470, sill: 1.6, pier: 1.2 } : i === 3 ? { blank: true, wall: CLAY } : i === 5 ? { blank: true } : { band: GREY } });
  walls(HALL, (e, i) => { if (i === 4) { e.bar(b, 2, e.len - 8, 5, 5.5, 0, 2.6, 0xb9bbb8); for (let s = 3; s < e.len - 8; s += 5.6) e.bar(b, s - .14, s + .14, -6, 5, 2.1, 2.4, WHITE); } if (i === 3) for (const [k, s] of [2, 4.4, 9, 11.4].entries()) { e.quad(b, s, s + 1.1, k % 3 ? 2 : 3.6, 11, .03, 0x46586a, GLASS); e.bar(d, s - .12, s, k % 3 ? 1.9 : 3.5, 11.1, 0, .22, 0xd5d3cc); } });
  const gear = (list, y) => roofGear(L, list.map(([k, u, v, ...r]) => [k, ...at(u, v), ...r]), y + .1, a);
  gear([['house', -15, -24, 5, 4], ['ac', -4, -12, 5], ['ac', 10, -12, 4]], top); gear([['ac', -19, 6.5, 3], ['house', -14, 9, 4, 3]], hall); gear([['ac', -34, -13, 3]], low);
  // Low kerbs across the main roof, as seen from above.
  for (let k = 0; k < 7; k++) slab(d, box(-6 + k * 3.6, -5.6 + k * 3.6, -24, -16), top + .16, 0xa9ada8);
  for (const [u, v, r] of [[4, 0, 2], [24, 6, 3.6], [36, 12, 4]]) { const [x, z] = at(u, v); lamp(b, d, x, z, 4.6, { a: r }); }
  return { L };
}
