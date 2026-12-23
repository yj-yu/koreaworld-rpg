// Miryang police station. Plan 40.5 by 17.9 m, angle and place: OpenStreetMap outline (ODbL).
// Estimated: four storeys and all heights, strip windows, glass stair end, entrance, colours, roof and lettering.
// Local x along the front, z toward the main road in the south-east; turned by RY into world axes.
import { createLeveled, addBox, ribbon } from '../leveled-kit.mjs';
import { faces, rect, tone, rows, curtain, parapet, solid, plant, units, doors, steps, letters, flags, joints, rail, apron, turn, fin } from './kit.mjs';

export const RY = .9225;
export const POLY = [[-21.4, -10.2], [21.4, -10.2], [21.4, 10.2], [13.6, 10.2], [13.6, 14.6], [-5, 14.6], [-5, 10.2], [-21.4, 10.2]];
export const COLL = [[-20.25, 20.25, -8.95, 8.95, 16.8]];
export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .5, metal: .1 }, emissive: [1, .9, .7], seed: 33 }), { b, d } = L;
  const WH = 0xd2d3cf, GR = 0x777d80, NV = 0x344863, FR = 0xaeb5b8, GL = 0x4f6672, ST = 0x918b81;
  const Y = [.45, 4.6, 8.3, 12, 15.7], F = faces(-20.25, 20.25, -8.95, 8.95), lit = (c, r) => (c * 4 + r * 7) % 13 === 2;
  const lo = { wall: ST, band: tone(ST, .96), sill: .85, head: .8, frame: FR, glass: GL, depth: .25 }, up = { wall: GR, band: WH, sill: 1.05, head: .75, frame: FR, glass: GL, depth: .22, lit };
  // Upper storeys: white panel bands with near continuous windows between slim grey piers.
  rows(L, F.f, 0, 15.6, [Y[0], Y[1]], { ...lo, cols: 5, pier: .7, end: .6, lit: c => c < 3 }); rows(L, F.f, 0, 15.6, Y.slice(1), { ...up, cols: 7, pier: .28, end: .5 });
  rows(L, F.f, 23.4, 36.2, [Y[0], Y[1]], { ...lo, cols: 4, pier: .7, end: .6 }); rows(L, F.f, 23.4, 36.2, Y.slice(1), { ...up, cols: 6, pier: .28, end: .5 });
  rows(L, F.k, 0, 40.5, [Y[0], Y[1]], { ...lo, cols: 11, pier: 1.7 }); rows(L, F.k, 0, 40.5, Y.slice(1), { ...up, cols: 14, pier: .6 });
  rows(L, F.l, 0, 17.9, [Y[0], Y[1]], { ...lo, cols: 3, pier: 3 }); rows(L, F.l, 0, 17.9, Y.slice(1), { ...up, wall: WH, cols: 2, pier: 5 }); rows(L, F.r, 4.4, 17.9, [Y[0], Y[1]], { ...lo, cols: 3, pier: 2 }); rows(L, F.r, 4.4, 17.9, Y.slice(1), { ...up, wall: WH, cols: 3, pier: 2.2 });
  for (const k in F) F[k].quad(b, 0, F[k].len, -3, .47, .05, 0x6f6c67);
  for (const e of [F.l, F.k]) joints(d, e, 0, e.len, [4.6, 8.3, 12, 15.7], [], 0xa3a5a3); for (const [p, q] of [[0, 15.6], [23.4, 36.2]]) { joints(d, F.f, p, q, [6.05 - .5, 9.3, 13, 15.7], [], 0xa3a5a3); fin(b, F.f, p, q, 4.4, 4.62, 0, .6, WH); }
  // Glass stair corner at the right-hand end.
  curtain(L, F.f, 36.2, 40.5, .45, 15, { cols: 3, levels: [2.5, 6.4, 10.1, 13.6], slabs: [4.6, 8.3, 12], glass: 0x54717f, depth: .02, frame: 0xc0c6c7, lit: (c, r) => r === 2 }); curtain(L, F.r, 0, 4.4, .45, 15, { cols: 3, levels: [2.5, 6.4, 10.1, 13.6], slabs: [4.6, 8.3, 12], glass: 0x54717f, depth: .02, frame: 0xc0c6c7 }); F.f.quad(b, 36.2, 40.5, 15, 15.7, 0, WH); F.r.quad(b, 0, 4.4, 15, 15.7, 0, WH);
  parapet(b, rect(-20.25, 20.25, -8.95, 8.95), 15.7, 1.1, WH);
  // Entrance bay: a dark blue portal frame standing out of the front, taller than the roof.
  const P = faces(-4.65, 3.15, 8.95, 10.6), T = 18.4;
  for (const e of [P.l, P.r]) e.quad(b, 0, e.len, -3, T, 0, NV); addBox(b, -4.65, 3.15, T, T + .02, 6.6, 10.6, NV); faces(-4.65, 3.15, 6.6, 10.6).k.quad(b, 0, 7.8, 15.7, T, 0, NV); for (const e of [faces(-4.65, 3.15, 6.6, 8.95)]) { e.l.quad(b, 0, 2.35, 15.7, T, 0, NV); e.r.quad(b, 0, 2.35, 15.7, T, 0, NV); }
  P.f.quad(b, 0, .9, -3, T, 0, NV); P.f.quad(b, 6.9, 7.8, -3, T, 0, NV); P.f.quad(b, .9, 6.9, 14.9, T, 0, NV); P.f.quad(b, .9, 6.9, -3, .45, 0, 0x6f6c67);
  curtain(L, P.f, .9, 6.9, 4.8, 14.9, { cols: 4, levels: [6.2, 9.7, 11, 13.4], slabs: [8.3, 12], glass: 0x5b7b8a, depth: .6, frame: 0xc0c6c7, lit: (c, r) => r === 1 && c > 1 }); P.f.quad(b, .9, 6.9, 4.1, 4.8, -.02, WH); curtain(L, P.f, .9, 6.9, .45, 4.1, { cols: 3, levels: [2.95], glass: 0x5a6e78, depth: .6, lit: (c, r) => r === 0 && c !== 1 }); doors(L, P.f, 3.9, .45, { w: 1.7, o: -.52 });
  letters(b, P.f, '밀양경찰서', .68, 16, 1.12, .05, 0xe0dfd9, { weight: .12, gap: 1.2 });
  // Long canopy reaching along the front, on slanting steel posts.
  addBox(b, -3.9, 12.6, 3.6, 3.95, 10.6, 13.8, WH, 0, { bottom: true }); addBox(d, -3.95, 12.65, 3.5, 3.62, 13.7, 13.86, NV); b.pushQuad(0, [3.15, 3.95, 8.95], [12.6, 3.95, 8.95], [12.6, 3.95, 10.6], [3.15, 3.95, 10.6], WH, [0, 1, 0]); b.pushQuad(0, [3.15, 3.6, 8.95], [12.6, 3.6, 8.95], [12.6, 3.6, 10.6], [3.15, 3.6, 10.6], tone(WH, .9), [0, -1, 0]);
  for (const x of [-3.3, 4.4, 12]) for (const a of [[1, 0, 0], [0, 0, 1]]) ribbon(b, [[x, .12, 13.3], [x, 3.6, 12.7]], .2, 0x73797c, { across: a });
  apron(b, -4.4, 12.9, 10.6, 14, .12); addBox(b, -3.6, 2.1, .12, .45, 10.6, 11.9, 0xb0aca3); steps(b, -3.6, 2.1, 11.9, .12, .45, 2, 0xb0aca3); b.pushQuad(0, [2.1, .45, 10.7], [2.1, .45, 11.9], [6, .13, 11.9], [6, .13, 10.7], 0xa5a198, [0, 1, 0]); rail(d, [[2.1, 11.9], [6, 11.9]], .28);
  // Roof rooms, solar racks, mast, back door and pipes.
  solid(b, 13.4, 19, -7.6, 1, 15.7, 19, WH); solid(b, -16, -11, -7, -2.6, 15.7, 18.4, WH); plant(L, -5.4, -4, 15.7, 4, 2.4, 1.9); plant(L, 1, -4, 15.7, 3, 2.2, 1.7); for (const z of [2.4, 5]) b.pushQuad(0, [-17, 16.2, z + 1.8], [-7, 16.2, z + 1.8], [-7, 17.2, z], [-17, 17.2, z], 0x3b4a5d, [0, 1.6, 1]);
  for (const z of [2.4, 5]) for (let i = 1; i < 6; i++) d.pushQuad(0, [-17 + i * 1.67 - .03, 16.22, z + 1.8], [-17 + i * 1.67 + .03, 16.22, z + 1.8], [-17 + i * 1.67 + .03, 17.22, z], [-17 + i * 1.67 - .03, 17.22, z], 0xb0b6b8, [0, 1.6, 1]);
  units(d, [[7, -6], [8.4, -6], [9.8, -6], [7, -4.4], [8.4, -4.4]], 15.7); for (const a of [[1, 0, 0], [0, 0, 1]]) ribbon(b, [[16.2, 19, -4], [16.2, 28, -4]], .18, 0xaab0b1, { across: a }); for (const y of [23, 25, 27]) ribbon(d, [[15.3, y, -4], [17.1, y, -4]], .06, 0xaab0b1);
  for (const s of [.3, 13.5, 27, 40.2]) ribbon(d, [F.k.p(s, .5, .1), F.k.p(s, 15.7, .1)], .12, 0x8d9190, { across: [1, 0, 0] }); doors(L, F.k, 20.25, .45, { w: 1.6, h: 2, o: .05 }); addBox(b, -1.5, 1.5, 2.9, 3.05, -10, -8.95, WH, 0, { bottom: true });
  flags(L, -11.5, 9.7, 0, { h: 9, gap: 1.8 });
  return turn(L, RY);
}
