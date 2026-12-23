// Yeongdeok county hall, main building. Plan 50 by 20.7 m with a 10.5 by 4.9 m centre projection on the south
// side, its angle, and about 26 m of height: OpenStreetMap / open building data (ODbL).
// Estimated: six storeys, storey heights, stone colour, windows, glass centre, canopy, roof rooms, lettering.
// World axes, x along the front, z toward the forecourt; origin at the middle of the building.
import { createLeveled, addBox, ribbon } from '../leveled-kit.mjs';
import { faces, rect, tone, rows, curtain, parapet, solid, plant, units, doors, steps, letters, flags, joints, rail, apron } from './kit.mjs';

export const RY = .0137;
export const POLY = [[-26, -11.5], [26, -11.5], [26, 11.5], [8, 11.5], [8, 21.5], [-9, 21.5], [-9, 11.5], [-26, 11.5]];
export const COLL = [[-25, 25, -10.4, 10.3, 24.4], [-5.9, 4.6, 10.3, 15.2, 25]];
export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .66, metal: .04 }, emissive: [1, .87, .64], seed: 5 }), { b, d } = L;
  const ST = 0xcbc4b5, S2 = 0xa39a8b, BA = 0x7f7a72, FR = 0xb4babb, GL = 0x587079;
  const Y = [.6, 4.9, 8.7, 12.5, 16.3, 20.1, 24], F = faces(-25, 25, -10.4, 10.3), lit = (c, r) => (c * 7 + r * 5) % 17 < 2;
  // Main block: dark stone ground floor, pale storeys, broad piers at the corners.
  const g = { wall: S2, band: tone(S2, .95), sill: .7, head: .8, frame: FR, glass: GL, depth: .3 }, u = { wall: ST, sill: .95, head: .75, frame: FR, glass: GL, depth: .22, lit };
  const wing = (s0, s1, cols) => { rows(L, F.f, s0, s1, [Y[0], Y[1]], { ...g, cols, pier: .9, end: 1, lit: (c) => c % 4 === 1 }); rows(L, F.f, s0, s1, Y.slice(1), { ...u, cols, pier: .9, end: 1 }); };
  wing(0, 19.1, 6); wing(29.6, 50, 6);
  rows(L, F.k, 0, 50, [Y[0], Y[1]], { ...g, cols: 14, pier: 1.7 }); rows(L, F.k, 0, 50, Y.slice(1), { ...u, cols: 14, pier: 1.4, sill: 1.1 });
  for (const e of [F.l, F.r]) { rows(L, e, 0, 20.7, [Y[0], Y[1]], { ...g, cols: 3, pier: 3.6, end: 3 }); rows(L, e, 0, 20.7, Y.slice(1), { ...u, cols: 3, pier: 3.6, end: 3 }); }
  for (const k in F) { const e = F[k]; e.quad(b, 0, e.len, -4, .62, .06, BA); if (k !== 'f') e.bar(b, 0, e.len, 4.75, 5.05, 0, .14, tone(ST, 1.04)); }
  for (const [p, q] of [[0, 19.1], [29.6, 50]]) F.f.bar(b, p, q, 4.75, 5.05, 0, .14, tone(ST, 1.04));
  // Upright ribs between the windows of the front, all the way up, and a deep cornice.
  for (const [s0, s1] of [[0, 19.1], [29.6, 50]]) { const w = (s1 - s0 - 2 + .9) / 6; for (let i = 1; i < 6; i++) { const s = s0 + 1 + i * w - .45; F.f.bar(b, s - .2, s + .2, 5.05, 23.2, 0, .32, tone(ST, 1.05)); } F.f.bar(b, s0, s1, 23.2, 23.8, 0, .5, tone(ST, 1.05)); }
  for (const e of [F.l, F.r, F.k]) e.bar(b, 0, e.len, 23.2, 23.8, 0, .3, tone(ST, 1.05));
  parapet(b, rect(-25, 25, -10.4, 10.3), 24, 1, ST);
  for (const e of [F.l, F.r]) joints(d, e, .1, 20.6, [5.05, 8.7, 12.5, 16.3, 20.1, 23.2], [2.9, 17.8], 0xa49c8d); joints(d, F.k, 0, 50, [8.7, 12.5, 16.3, 20.1], [], 0xa49c8d); for (const e of [F.l, F.r]) joints(d, e, .1, 20.6, [1.4, 2.6, 3.8], [2.9, 6.4, 9, 11.8, 14.4, 17.8], 0x8a8175);
  // Glass centre between two stone piers, with the county name on its head.
  const C = faces(-5.9, 4.6, 10.3, 15.2);
  for (const e of [C.l, C.r]) { e.quad(b, 0, e.len, -3, .6, .04, BA); rows(L, e, 0, 4.9, Y.slice(0, 7), { ...u, wall: ST, cols: 1, pier: 2.4, lit: null, mull: 0 }); }
  C.f.quad(b, 0, 10.5, -3, .6, .02, BA); C.f.quad(b, 0, 1.1, .6, 26, 0, ST); C.f.quad(b, 9.4, 10.5, .6, 26, 0, ST); C.f.quad(b, 1.1, 9.4, 21.9, 26, 0, ST);
  curtain(L, C.f, 1.1, 9.4, 5, 21.9, { cols: 6, levels: [6, 7.9, 9.5, 11.7, 13.3, 15.5, 17.1, 19.3, 20.7], slabs: [8.7, 12.5, 16.3, 20.1], glass: 0x5f7f8b, frame: 0xc3c8c8, depth: .3, lit: (c, r) => (r === 1 || r === 5) && c > 1 && c < 5 });
  curtain(L, C.f, 1.1, 9.4, .6, 4.4, { cols: 5, levels: [3.1], glass: 0x5d717a, depth: .35, lit: (c, r) => r === 0 && c !== 2 }); C.f.quad(b, 1.1, 9.4, 4.4, 5, 0, tone(ST, .9)); doors(L, C.f, 5.25, .6, { w: 1.6, o: -.26 });
  letters(b, C.f, '영덕군청', 1.75, 23.1, 1.65, .05, 0x36526a, { weight: .13 }); joints(d, C.f, 0, 10.5, [22.4], [], 0xa49c8d);
  for (const e of [C.l, C.r]) e.quad(b, 0, e.len, 24, 26, 0, ST); parapet(b, rect(-5.9, 4.6, 7.4, 15.2), 25.1, .9, ST); { const H = faces(-5.9, 4.6, 7.4, 10.3); for (const k of ['k', 'l', 'r']) H[k].quad(b, 0, H[k].len, 24, 25.1, 0, ST); }
  // Drop-off canopy on two pairs of round-cornered posts, steps and ramp.
  addBox(b, -8, 6.7, 4.35, 4.95, 15.2, 20.6, 0xd2cec4, 0, { bottom: true }); addBox(d, -8.05, 6.75, 4.95, 5.05, 15.2, 20.65, 0x8c9294);
  for (const x of [-6.9, 5.6]) { addBox(b, x - .38, x + .38, .3, 4.35, 19.3, 20.06, ST); addBox(d, x - .5, x + .5, .3, .7, 19.18, 20.18, S2); }
  for (const x of [-4.5, -.65, 3.2]) d.pushQuad(0, [x - .4, 4.34, 17.5], [x + .4, 4.34, 17.5], [x + .4, 4.34, 18.3], [x - .4, 4.34, 18.3], 0xe8e4d8, [0, -1, 0]);
  apron(b, -8.2, 6.9, 15.2, 20.8, .15); addBox(b, -4.4, 3.1, .15, .6, 15.2, 16.6, 0xb0aba0); steps(b, -4.4, 3.1, 16.6, .15, .6, 3, 0xb0aba0, .34); b.pushQuad(0, [3.1, .6, 15.4], [3.1, .6, 16.6], [6.8, .16, 16.6], [6.8, .16, 15.4], 0xa8a398, [0, 1, 0]); b.pushQuad(0, [3.1, .1, 16.6], [3.1, .6, 16.6], [6.8, .16, 16.6], [6.8, .1, 16.6], 0x8e8a80, [0, 0, 1]); rail(d, [[3.1, 16.55], [6.8, 16.55]], .4);
  // Roof rooms, machines, tank, mast; service door and cooling units behind.
  solid(b, -8, 6, -7.5, 1.5, 24, 27.6, tone(ST, .97)); solid(b, 17, 22, -8, -3, 24, 27, tone(ST, .97)); plant(L, -15, -3, 24, 5, 2.6, 2); plant(L, 11.6, -4, 24, 3, 2.4, 2); units(d, [[-21, 4], [-19.6, 4], [-18.2, 4], [-21, 1], [-19.6, 1], [12, 5], [13.4, 5]], 24);
  for (const a of [[1, 0, 0], [0, 0, 1]]) ribbon(b, [[19.5, 27, -5.5], [19.5, 34, -5.5]], .16, 0xa5aaab, { across: a }); for (const y of [31, 32.6]) ribbon(d, [[18.6, y, -5.5], [20.4, y, -5.5]], .06, 0xa5aaab);
  for (const s of [.35, 16.6, 33.2, 49.6]) ribbon(d, [F.k.p(s, .6, .1), F.k.p(s, 23.2, .1)], .12, 0x8d9190, { across: [1, 0, 0] }); doors(L, F.k, 25, .6, { w: 1.6, o: .05, h: 2.1 });
  flags(L, 12.2, 12.6, 0, { h: 11 });
  return L;
}
