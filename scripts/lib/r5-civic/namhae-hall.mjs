// Namhae county hall, the old complex still in use. Published: a two storey building of 1959, enlarged and
// remodelled over the years (https://www.kpinews.kr/newsView/179548220617516), to be pulled down in 2028 once
// the new hall being built on the same grounds opens (https://view.asiae.co.kr/en/article/2026040610493785913).
// Plan: L shaped OpenStreetMap outline (ODbL), squared up; the front hall, its brown and orange gable roofs, the pale
// east block, the low rear rooms and the green flat roof from an aerial view (viewed only). Estimated: heights, windows,
// porch, colours, roof fittings and the lettering. The unfinished new hall is not shown.
// World axes, y = 0 at the yard.
import { createLeveled, addBox, ribbon, slab } from '../leveled-kit.mjs';
import { placedL } from '../r7-a0/kit.mjs';
import { faces, rect, tone, rows, curtain, parapet, solid, plant, units, doors, steps, letters, flags, joints, rail, apron, GLASS } from './kit.mjs';

export const RY = 0;
export const POLY = [[-13, -1.2], [7, -1.2], [7, -8], [45.6, -8], [45.6, -11.2], [60.4, -11.2], [60.4, 8.4], [47.2, 10.4], [17, 10.4], [17, 14.8], [-1, 14.8], [-1, 42], [6.6, 42], [6.6, 67], [-16.6, 67]];
export const COLL = [[-2.2, 46, 0, 9, 9.5], [46, 59.2, -10, 7.2, 9.2], [8, 46, -6.8, 0, 4.4], [-11.8, -2.2, 0, 43, 12.4], [-15.3, 5.2, 43, 65.5, 9.4]];
export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .78, metal: .02 }, emissive: [1, .86, .62], seed: 11 }), { b, d } = L;
  const W = 0xd3cdbf, W2 = 0xc9c4b8, BASE = 0x8d877c, TR = 0x7f8b8a, T = [.6, 4.4, 8];
  const base = (e, s0 = 0, s1 = e.len) => e.quad(b, s0, s1, -3, .62, .05, BASE);
  // Older front hall: two storeys, long rows of windows under thin eave slabs, two gabled roofs.
  const A = faces(-2.2, 46, 0, 9), E = faces(46, 59.2, -10, 7.2), N = faces(8, 46, -6.8, 0);
  const o = { wall: W, sill: .95, head: .75, frame: 0xd8dad6, depth: .2 };
  const lit = (c, r) => (c * 5 + r * 7) % 11 === 0;
  rows(L, A.f, 0, 5.2, T, { ...o, cols: 2, pier: .7, lit }); rows(L, A.f, 16.2, 48.2, T, { ...o, cols: 11, pier: .7, lit });
  rows(L, A.k, 38, 48.2, T, { ...o, cols: 3, pier: 1.3, sill: 1.3 }); A.k.quad(b, 0, 38, 3.6, 8, 0, W); for (let k = 0; k < 10; k++) { A.k.quad(b, 1.4 + k * 3.7, 3.4 + k * 3.7, 5.5, 7.1, .03, 0x5b6d77, GLASS); A.k.bar(d, 1.3 + k * 3.7, 3.5 + k * 3.7, 5.38, 5.5, 0, .1, TR); }
  rows(L, N.k, 0, 38, [.4, 3.8], { ...o, cols: 11, pier: 1.2, sill: 1.1, head: .6 }); for (const e of [N.l, N.r]) { e.quad(b, 0, e.len, -3, 3.8, 0, W); } N.k.quad(b, 0, N.k.len, -3, .42, .05, BASE); slab(b, rect(8, 46, -6.8, 0), 3.8, 0x9dacb0); addBox(b, 7.7, 46, 3.8, 3.98, -7.1, 0, 0xa3b1b5, 0, { bottom: true });
  rows(L, E.f, 0, 13.2, T, { ...o, cols: 4, pier: 1, lit }); rows(L, E.k, 0, 13.2, T, { ...o, cols: 4, pier: 1.1 }); rows(L, E.r, 0, 17.2, T, { ...o, cols: 5, pier: 1.2 }); E.l.quad(b, 0, E.l.len, -3, 8, 0, W);
  for (const e of [A.f, E.f, E.k, E.r]) base(e);
  parapet(b, rect(46, 59.2, -10, 7.2), 8, .8, W, 0xb4c0c4); for (let k = 1; k < 9; k++) addBox(d, 46.4 + k * 1.4, 46.46 + k * 1.4, 8.02, 8.07, -9.6, 6.8, 0x97a4a8);
  const roof = (x0, x1, z0, z1, y, h, hex, seam, ends) => { const zc = (z0 + z1) / 2, n = Math.round((x1 - x0) / 1.05); for (const [z, k] of [[z0, -1], [z1, 1]]) { b.pushQuad(0, [x0, y, z], [x1, y, z], [x1, y + h, zc], [x0, y + h, zc], hex, [0, 1, k * h / (z1 - zc)]); b.pushQuad(0, [x0, y - .3, z], [x1, y - .3, z], [x1, y, z], [x0, y, z], seam, [0, 0, k]); b.pushQuad(0, [x0, y - .3, z], [x1, y - .3, z], [x1, y - .3, z - k * .8], [x0, y - .3, z - k * .8], W, [0, -1, 0]); for (let i = 1; i < n; i++) { const x = x0 + (x1 - x0) * i / n; ribbon(d, [[x, y + .03, z], [x, y + h + .03, zc]], .09, seam, { across: [1, 0, 0] }); } } addBox(b, x0, x1, y + h - .05, y + h + .12, zc - .16, zc + .16, seam); for (const [x, k] of ends) { b.pushTri(0, [x, y - .3, z0], [x, y - .3, z1], [x, y + h, zc], W2, [k, 0, 0]); } };
  roof(-2.2, 23, -.8, 9.8, 8.15, 2.7, 0x5d4b43, 0x4a3b35, []); roof(23, 46.6, -1, 10, 8.35, 3, 0xc88f5e, 0xa87449, [[23, -1], [46.6, 1]]);
  // Thin sun slabs over the windows on the yard side.
  for (const [y, k] of [[3.95, .9]]) for (const [x0, x1] of [[-2.2, 3], [14, 46]]) addBox(b, x0, x1, y, y + .16, 9, 9 + k, tone(W, 1.02), 0, { bottom: true });
  for (const x of [2.8, 14.4, 24.8, 35.6, 45.7]) ribbon(d, [[x, .2, 9.08], [x, 7.8, 9.08]], .1, TR, { across: [1, 0, 0] });
  // Entrance bay with a porch on four square posts and the name above, at the head of the paved walk.
  { const K = placedL(L, { x: -12.9, z: 3.6 }); { const L = K, { b, d } = K, C = faces(15.9, 26.9, 3, 6.4); C.f.quad(b, 0, 11, -3, .62, .02, BASE);
  curtain(L, C.f, 1, 10, .6, 3.5, { cols: 5, levels: [2.7], glass: 0x5f737c, depth: .25, lit: (c, r) => r === 0 && c !== 2 });
  curtain(L, C.f, 1, 10, 4.7, 8.2, { cols: 6, levels: [7], glass: 0x5b6d77, depth: .25 });
  for (const [s0, s1, y0, y1] of [[0, 1, .6, 11], [10, 11, .6, 11], [1, 10, 3.5, 4.7], [1, 10, 8.2, 11]]) C.f.quad(b, s0, s1, y0, y1, 0, 0xd8d5cc);
  for (const e of [C.l, C.r]) e.quad(b, 0, e.len, -3, 11, 0, 0xd8d5cc); C.k.quad(b, 0, C.k.len, 8, 11, 0, 0xd8d5cc); slab(b, rect(15.9, 26.9, 3, 6.4), 11, 0x8f918c);
  joints(d, C.f, 0, 11, [.6, 3.5, 4.7, 8.2, 8.9], [], 0xa9a599); doors(L, C.f, 5.5, .6, { w: 1.7, o: -.17 });
  letters(b, C.f, '남해군청', 2.65, 9.15, 1.35, .04, 0x2f4d63, { weight: .13 });
  addBox(b, 15.2, 27.6, 3.75, 4.3, 6.4, 11, 0xcfcbc0, 0, { bottom: true }); addBox(d, 15.15, 27.65, 4.3, 4.38, 6.4, 11.05, TR);
  for (const x of [15.9, 26.9]) for (const z of [10.4]) addBox(b, x - .28, x + .28, .3, 3.75, z - .28, z + .28, 0xcfcbc0); for (const x of [19.4, 23.4]) addBox(b, x - .28, x + .28, .3, 3.75, 10.12, 10.68, 0xcfcbc0);
  addBox(b, 15, 27.8, -2.6, .3, 6.4, 11.2, 0xa29e93); steps(b, 17.4, 25.4, 7.4, .3, .6, 2, 0xb1ada2); addBox(b, 17.4, 25.4, .3, .6, 6.4, 7.4, 0xb1ada2); steps(b, 15, 27.8, 11.2, 0, .3, 2, 0xb1ada2);
  for (const x of [18, 21.4, 24.8]) d.pushQuad(0, [x - .3, 3.74, 8.4], [x + .3, 3.74, 8.4], [x + .3, 3.74, 9], [x - .3, 3.74, 9], 0xe6e2d4, [0, -1, 0]);
  } }
  // Later west wing: three storeys, one room deep.
  const Q = faces(-11.8, -2.2, 0, 43), t3 = [.6, 4.4, 7.9, 11.4];
  rows(L, Q.r, 0, 34, t3, { ...o, wall: W2, band: tone(W2, .96), cols: 11, pier: .9, skip: (c, r) => c === 5 && r === 0, lit: (c, r) => (c * 3 + r * 4) % 10 === 0 }); rows(L, Q.l, 0, 43, t3, { ...o, wall: W2, cols: 11, pier: 1.5, sill: 1.2 });
  for (const e of [Q.r, Q.l]) base(e); rows(L, Q.k, 0, 9.6, t3, { ...o, wall: W2, cols: 2, pier: 2.4 }); base(Q.k); Q.f.quad(b, 0, 9.6, 8, 11.4, 0, W2);
  parapet(b, rect(-11.8, -2.2, 0, 43), 11.4, 1, W2, 0x86a07a);
  for (const s of [.45, 13.2, 27.3]) ribbon(d, [Q.r.p(s, .3, .08), Q.r.p(s, 11.3, .08)], .1, TR, { across: [0, 0, 1] });
  doors(L, Q.r, 18.9, .6, { w: 1.6, o: .06 }); addBox(b, -2.2, -.5, 3, 3.15, 22, 25.6, 0xcfcbc0, 0, { bottom: true }); addBox(b, -2.2, -.9, -2.6, .58, 22.6, 25, 0xa8a499);
  // South block: assembly hall with tall windows and its own door.
  const S = faces(-15.3, 5.2, 43, 65.5), ts = [.6, 4.2, 8.5];
  rows(L, S.f, 0, 20.5, ts, { ...o, wall: 0xb9a48e, band: 0xb09b86, cols: 5, pier: 1.5 }); rows(L, S.r, 0, 22.5, ts, { ...o, wall: 0xb9a48e, band: 0xb09b86, cols: 6, pier: 1.4, skip: (c, r) => c === 2 && r === 0, lit: (c, r) => r === 1 && c > 2 && c < 5 });
  rows(L, S.l, 0, 22.5, ts, { ...o, wall: 0xb9a48e, band: 0xb09b86, cols: 6, pier: 1.8 }); S.k.quad(b, 0, 20.5, .6, 8.5, 0, 0xb09b86);
  for (const e of [S.f, S.r, S.l, S.k]) base(e); parapet(b, rect(-15.3, 5.2, 43, 65.5), 8.5, .9, 0xb9a48e, 0x4f7d72);
  doors(L, S.r, 9.3, .6, { w: 2.2, o: .06 }); addBox(b, 5.2, 7.2, 3.1, 3.3, 53.8, 58.6, 0xcfcbc0, 0, { bottom: true }); addBox(b, 5.2, 6.6, -2.6, .58, 54.4, 58, 0xa8a499); for (const z of [54.1, 58.3]) addBox(b, 6.8, 7, -.5, 3.1, z - .1, z + .1, 0x8b9091);
  joints(d, S.f, 0, 20.5, [1.4, 2.8, 4.1, 5.6, 7, 8.4], [], 0x95816d); joints(d, S.r, 0, 22.5, [1.4, 4.1, 8.4], [], 0x95816d);
  // Roofs: stair heads, a yellow water tank, machines and a mast.
  solid(b, -10.8, -6.2, 20, 26, 11.4, 14, W2); solid(b, 55, 57.6, -8.6, -6, 8, 10.2, 0xb9a85c, 0xc4b468); Q.r.quad(b, 34, 43, 7.6, 11.4, 0, W2);
  plant(L, 51, 1, 8, 3.2, 1.8, 1.7); plant(L, -7, 36, 11.4, 2.4, 1.6, 1.5); plant(L, -5, 55, 8.5, 4, 2, 1.6); units(d, [[50, -7.6], [51.4, -7.6]], 8); units(d, [[2, -.8], [3.4, -.8], [-12.4, 15, 1], [-12.4, 16.3, 1]], .1);
  for (const v of [[1, 0, 0], [0, 0, 1]]) ribbon(b, [[-8.5, 14, 23], [-8.5, 21, 23]], .16, 0x9da2a3, { across: v }); for (const y of [18, 19.4]) ribbon(d, [[-9.5, y, 23], [-7.5, y, 23]], .06, 0x9da2a3);
  // Ramp, flags and a stone name block at the porch.
  { const { b, d } = placedL(L, { x: -12.9, z: 3.6 });
  b.pushQuad(0, [27.8, .3, 6.6], [27.8, .3, 8], [33.4, .02, 8], [33.4, .02, 6.6], 0xaaa69b, [0, 1, 0]); b.pushQuad(0, [27.8, -.4, 8], [27.8, .3, 8], [33.4, .02, 8], [33.4, -.4, 8], 0x918d83, [0, 0, 1]); rail(d, [[27.8, 8], [33.4, 8]], .1);
  }
  flags(L, 24.5, 13, 0);
  return L;
}
