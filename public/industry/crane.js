// Shipyard cranes. Goliath gantry: two box girders on one stiff and one slender hinged leg, two trolleys, running on rails along the dock.
//   goliath [span between the legs, overall height, capacity in t, colour 0..3]. Jib crane: portal, tower, slewing house, lattice jib [height to the pivot, reach, colour].
//   Rails run along local z. ESTIMATED: the parts that are not in the three numbers of a crane, and all colours but the yellow of Okpo.
import { C, beam, drum, lattice, lights, sides } from './kit.js';
const { max, min } = Math;
export const SILL = 0.3; // half length of the sill beam on the rail as a share of the height
const PAINT = [C.orange, C.yellow, C.red, C.sky];
export function goliath(S, [span, h, cap, paint = 0], lod) {
  const col = PAINT[paint],
    g = max(6, h * 0.085),
    y = h - g - 4,
    a = span / 2,
    wide = cap > 1200 ? 9 : 7,
    gap = wide * 0.75;
  for (const s of [-1, 1]) S.box(0, y, s * gap, span + 14, g, wide * 0.5, col, { bottom: true });
  // stiff leg: two inclined box columns on a sill; slender leg: one tapering frame, hinged under the girder
  const sill = h * SILL;
  for (const s of [-1, 1]) {
    const P = [
      [-a - 3, 3, s * sill],
      [-a - 3, y, s * gap],
    ];
    lod ? S.bar(...P, 3.2, 4.2, 4, col) : beam(S, ...P, 5, col);
    const Q = [
      [a + 2, 3, s * sill * 0.8],
      [a + 2, y, s * (lod ? 1.5 : gap)],
    ];
    lod ? S.bar(...Q, 1.6, 1.3, sides(lod, 4, 6, 10), col) : beam(S, ...Q, 3, col);
  }
  for (const [x, l] of [
    [-a - 3, sill],
    [a + 2, sill * 0.8],
  ]) {
    S.box(x, 1.6, 0, 3, 2.6, l * 2 + 8, col);
    if (lod) {
      S.box(x, y * 0.45, 0, 2, 2.4, l * 1.15, col, { bottom: true });
      const n = lod > 1 ? 8 : 4;
      for (const s of [-1, 1]) for (let i = 0; i < n; i++) S.box(x, 0, s * (l + 2 - i * (lod > 1 ? 2.2 : 4.4)), 1.6, 1.7, 1.7, C.dark);
    }
  }
  if (lod) {
    S.box(-a - 3, y + g, 0, 7, 3.5, 9, C.pale);
    S.box(a - 8, y + g, 0, 5, 3, 8, C.pale);
  }
  // End frames tie each pair of legs to both girders.
  if (lod) for (const x of [-a - 3, a + 2]) S.box(x, y, 0, 4, g, gap * 2, col, { bottom: true });
  // upper and lower trolley with their ropes and hooks
  S.move(1);
  // The upper carriage spans the girders. Its two falls straddle the lower hoist
  // so the two machines can travel past each other without sharing a track.
  trolley(S, -span * 0.16, y + g, gap, wide, cap, lod, y * 0.46, true);
  S.move(2);
  trolley(S, span * 0.2, y - 3, gap, wide, cap / 2, lod, y * 0.57, false);
  S.move(0);
  if (lod > 1) {
    for (const s of [-1, 1])
      for (const e of [-1, 1]) {
        const z = s * gap + e * wide * 0.25;
        for (const u of [0.6, 1.2]) S.box(0, y + g + u, z, span + 14, 0.08, 0.08, C.yellow);
        for (let i = -10; i <= 10; i++) {
          const x = (i * span) / 21;
          beam(S, [x, y + g, z], [x, y + g + 1.2, z], 0.08, C.yellow);
        }
      }
    for (let i = 0; i < 14; i++) {
      const t = i / 14,
        z0 = -sill + (sill - gap) * t + 3;
      S.box(-a - 5.5, 3 + (y - 3) * t, z0 + (i % 2 ? 1 : -1), 1, 0.2, 3.4, C.steel);
    }
  }
  if (lod)
    lights(
      S,
      [-0.42, -0.2, 0, 0.2, 0.42].flatMap(t => [
        [t * span, y - 0.4, gap],
        [t * span, y - 0.4, -gap],
      ]),
      0.9,
    );
  return S;
}
function trolley(S, x, y, gap, wide, cap, lod, drop, upper) {
  S.box(x, y, 0, wide * (upper ? 1.3 : 0.9), 3, upper ? gap * 2 + wide * 1.1 : wide * 1.25, C.pale, { bottom: !upper });
  if (!lod) return;
  const w = max(1.5, min(3.4, cap / 450));
  for (const z of upper ? [-wide * 1.18, wide * 1.18] : [0]) {
    for (const s of [-1, 1]) S.bar([x + s * w * 0.6, y, z], [x + s * w * 0.5, drop + 3, z], 0.14, 0.14, 3, C.black);
    S.box(x, drop, z, w * 1.6, 3, w, C.yellow, { bottom: true, taper: 0.8 });
    if (lod > 1) S.bar([x, drop, z], [x, drop - 2.4, z], 0.5, 0.3, 8, C.dark, 1);
  }
}
export function jib(S, [h, reach, paint = 0], lod) {
  const col = PAINT[paint],
    f = 5.5;
  for (const i of [-1, 1]) for (const j of [-1, 1]) beam(S, [i * f, -1, j * f], [i * f * 0.55, h * 0.32, j * f * 0.55], lod ? 1.1 : 1.6, col);
  if (lod) for (const i of [-1, 1]) S.box(i * f, 0, 0, 1.4, 1.5, f * 2 + 5, C.dark);
  S.box(0, h * 0.3, 0, 7, 1.4, 7, col, { bottom: true });
  drum(S, 0, 0, 2.3, 1.9, h * 0.3, h, sides(lod, 5, 8, 14), col);
  S.move(1);
  S.box(0, h, -2.5, 5.5, 4.2, 11, C.pale, { bottom: true });
  S.box(0, h - 0.6, -9, 5, 3, 3.4, C.dark, { bottom: true });
  if (lod) S.box(2.2, h + 0.5, 3.8, 1.8, 2.2, 2, C.black, { bottom: true });
  const rise = reach * 0.62,
    top = [0, h + 17, -4];
  // Keep the boom on its pivot and the stay at its tip even in the harbour skyline.
  const pivot = [0, h + 2, 3],
    tip = [0, h + rise, reach * 0.78];
  if (lod) lattice(S, pivot, tip, 2.4, 2.2, col, lod, 10);
  else beam(S, pivot, tip, 2.4, col);
  for (const i of [-1, 1]) {
    beam(S, [i * 1.8, h + 4, 1], top, 0.5, col);
    if (lod) beam(S, [i * 1.8, h + 4, -8], top, 0.4, col);
  }
  S.bar(top, tip, 0.16, 0.16, 3, C.black);
  if (lod) {
    S.bar([0, h + rise, reach * 0.78], [0, h * 0.3, reach * 0.78], 0.1, 0.1, 3, C.black);
    S.box(0, h * 0.3 - 1.5, reach * 0.78, 1, 1.6, 0.7, C.yellow, { bottom: true });
    lights(
      S,
      [
        [0, h + 2, reach * 0.1],
        [0, h + rise * 0.5, reach * 0.4],
        [0, h + rise, reach * 0.77],
      ],
      0.7,
    );
  }
  S.move(0);
  return S;
}
