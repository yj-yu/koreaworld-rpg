// Geochang police station. Plan 39.5 by 16.5 m with a 12.3 by 5.4 m centre projection toward the street and a
// stair bay at the west end, angle and place: OpenStreetMap outline (ODbL).
// Estimated: four storeys and all heights, the panel and window pattern, porch, colours, roof and lettering.
// Local x along the front, z toward the street in the south; turned by RY into world axes.
import { createLeveled, addBox, ribbon } from '../leveled-kit.mjs';
import { faces, rect, tone, rows, curtain, parapet, solid, plant, units, doors, steps, letters, flags, joints, rail, apron, turn } from './kit.mjs';

export const RY = .4437;
export const POLY = [[-19.6, -12], [22, -12], [22, 7], [9.4, 7], [9.4, 15.2], [-5.4, 15.2], [-5.4, 7], [-19.4, 7], [-19.4, 2.3], [-22, 2.3], [-22, -5.9], [-19.6, -5.9]];
export const COLL = [[-18.6, 20.9, -10.9, 5.6, 16.6], [-4.2, 8.1, 5.6, 10.9, 17.9], [-21, -18.6, -4.8, 1.3, 18]];
export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .6, metal: .06 }, emissive: [1, .9, .7], seed: 21 }), { b, d } = L;
  const PA = 0xcfcfca, BR = 0x9a7f6b, NV = 0x33496b, FR = 0xb9bfc1, GL = 0x546975, J = 0xa6a7a3;
  const Y = [.45, 4.5, 8.2, 11.9, 15.6], F = faces(-18.6, 20.9, -10.9, 5.6), lit = (c, r) => (c * 5 + r * 3) % 9 === 1;
  const lo = { wall: BR, band: tone(BR, .95), sill: .8, head: .85, frame: FR, glass: GL, depth: .22 }, up = { wall: PA, band: PA, sill: 1, head: .8, frame: FR, glass: GL, depth: .2, lit };
  for (const [s0, s1, n] of [[0, 14.4, 5], [26.7, 39.5, 4]]) { rows(L, F.f, s0, s1, [Y[0], Y[1]], { ...lo, cols: n, pier: .8, end: .7, lit: c => c === 1 || c === 2 }); rows(L, F.f, s0, s1, Y.slice(1), { ...up, cols: n, pier: .8, end: .7 }); F.f.bar(b, s0, s1, 4.35, 4.6, 0, .1, NV); joints(d, F.f, s0, s1, [5.5, 7.4, 9.2, 11.1, 12.9, 14.8], [], J); }
  rows(L, F.k, 0, 39.5, [Y[0], Y[1]], { ...lo, cols: 11, pier: 1.6 }); rows(L, F.k, 0, 39.5, Y.slice(1), { ...up, cols: 11, pier: 1.5 });
  rows(L, F.r, 0, 16.5, [Y[0], Y[1]], { ...lo, cols: 3, pier: 3 }); rows(L, F.r, 0, 16.5, Y.slice(1), { ...up, cols: 3, pier: 3 });
  for (const [s0, s1] of [[0, 6.1], [12.2, 16.5]]) { rows(L, F.l, s0, s1, [Y[0], Y[1]], { ...lo, cols: 1, pier: 3 }); rows(L, F.l, s0, s1, Y.slice(1), { ...up, cols: 1, pier: 3 }); }
  for (const k in F) { F[k].quad(b, 0, F[k].len, -3, .47, .05, 0x7a766f); if (k === 'k' || k === 'r') { F[k].bar(b, 0, F[k].len, 4.35, 4.6, 0, .1, NV); joints(d, F[k], 0, F[k].len, [8.2, 11.9], [], J); } }
  parapet(b, rect(-18.6, 20.9, -10.9, 5.6), 15.6, 1, PA);
  // Centre: two brick piers holding a glass front, the station name in a dark blue head band.
  const C = faces(-4.2, 8.1, 5.6, 10.9); C.f.quad(b, 0, 12.3, -3, .45, .03, 0x7a766f);
  for (const e of [C.l, C.r]) { e.quad(b, 0, e.len, -3, .45, .03, 0x7a766f); rows(L, e, 0, 5.3, Y, { ...up, wall: BR, band: BR, cols: 1, pier: 2.9, mull: 0, lit: null }); e.quad(b, 0, e.len, 15.6, 17.9, 0, NV); }
  for (const [p, q] of [[0, 1.5], [10.8, 12.3]]) C.f.quad(b, p, q, .45, 15.6, 0, BR); C.f.quad(b, 0, 12.3, 15.6, 17.9, 0, NV); C.f.quad(b, 1.5, 10.8, 4.2, 4.9, 0, PA);
  curtain(L, C.f, 1.5, 10.8, 4.9, 15.6, { cols: 6, levels: [6.4, 9.4, 10.6, 13.1, 14.3], slabs: [8.2, 11.9], glass: 0x587686, depth: .3, lit: (c, r) => r === 1 && c < 3 }); curtain(L, C.f, 1.5, 10.8, .45, 4.2, { cols: 5, levels: [2.95], glass: 0x5a6e78, depth: .3, lit: (c, r) => r === 0 && c !== 2 }); doors(L, C.f, 6.15, .45, { w: 1.7, o: -.22 });
  for (const s of [0, 10.8]) joints(d, C.f, s + .01, s + 1.49, [1.4, 2.4, 3.4, 4.5, 5.5, 6.5, 7.5, 8.5, 9.5, 10.5, 11.5, 12.5, 13.5, 14.5], [], 0x836a58);
  letters(b, C.f, '거창경찰서', 1.45, 15.98, 1.5, .05, 0xe0dfd9, { weight: .12, gap: 1.28 }); parapet(b, rect(-4.2, 8.1, 3.4, 10.9), 17.2, .7, NV); { const H = faces(-4.2, 8.1, 3.4, 5.6); for (const k of ['k', 'l', 'r']) H[k].quad(b, 0, H[k].len, 15.6, 17.2, 0, NV); }
  // West stair bay, glazed up its street side.
  const S = faces(-21, -18.6, -4.8, 1.3); S.l.quad(b, 0, 6.1, -3, 18, 0, PA); S.k.quad(b, 0, 2.4, -3, 18, 0, PA); S.f.quad(b, 0, 2.4, -3, .45, .03, 0x7a766f); S.f.quad(b, 0, .4, .45, 18, 0, PA); S.f.quad(b, 2, 2.4, .45, 18, 0, PA); S.f.quad(b, .4, 2, 16.4, 18, 0, PA); curtain(L, S.f, .4, 2, .45, 16.4, { cols: 2, levels: [2.4, 4.4, 6.3, 8.2, 10.1, 12, 14], depth: .15, glass: GL }); joints(d, S.l, 0, 6.1, [2.4, 4.5, 6.3, 8.2, 10, 11.9, 13.7, 15.6], [2, 4.1], J);
  solid(b, -21, -15.4, -4.8, 1.3, 15.6, 18, PA);
  // Porch: thin slab on steel posts, steps, ramp, lit globe signs of a police office kept blank.
  addBox(b, -4.9, 8.8, 3.75, 4.15, 10.9, 14.4, 0xc7c9c6, 0, { bottom: true }); addBox(d, -4.95, 8.85, 3.68, 3.76, 14.3, 14.45, NV); for (const x of [-4.2, 8.1]) addBox(b, x - .16, x + .16, .12, 3.75, 13.7, 14.02, 0x7e8588);
  apron(b, -5, 8.9, 10.9, 14.6, .12); addBox(b, -.6, 4.5, .12, .45, 10.9, 12.2, 0xb0aca3); steps(b, -.6, 4.5, 12.2, .12, .45, 2, 0xb0aca3); b.pushQuad(0, [4.5, .45, 11], [4.5, .45, 12.2], [8.6, .13, 12.2], [8.6, .13, 11], 0xa5a198, [0, 1, 0]); rail(d, [[4.5, 12.2], [8.6, 12.2]], .28);
  for (const x of [-2.6, 6.5]) { addBox(b, x - .13, x + .13, .12, 2, 14, 14.26, 0x596064); addBox(b, x - .22, x + .22, 2, 2.44, 13.91, 14.35, 0xd9d3bd, 2); }
  // Roof fittings, rear door, outdoor units and pipes.
  solid(b, 11, 16.4, -9, -3.6, 15.6, 18.4, PA); plant(L, -7, -5, 15.6, 4.4, 2.4, 1.9); plant(L, 2, -5.6, 15.6, 3, 2.2, 1.8); units(d, [[-12.6, -8], [-11.2, -8], [-9.8, -8], [18.6, 1], [18.6, 2.4], [18.6, 3.8]], 15.6);
  for (const a of [[1, 0, 0], [0, 0, 1]]) ribbon(b, [[13.7, 18.4, -6.3], [13.7, 27, -6.3]], .18, 0xaab0b1, { across: a }); for (const y of [22, 24, 26]) ribbon(d, [[12.8, y, -6.3], [14.6, y, -6.3]], .06, 0xaab0b1);
  for (const s of [.3, 13.2, 26.4, 39.2]) ribbon(d, [F.k.p(s, .5, .1), F.k.p(s, 15.6, .1)], .12, 0x8d9190, { across: [1, 0, 0] }); doors(L, F.k, 19.9, .45, { w: 1.6, h: 2, o: .05 }); units(d, [[-14, -11.5], [-12.7, -11.5], [6, -11.5]], .1);
  flags(L, 14.6, 7.6, 0, { h: 9, gap: 1.8 });
  return turn(L, RY);
}
