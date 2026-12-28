// Three-bay gates of the shrines and schools (sammun): one roof, or a middle roof raised over the two others; door leaves of boards, the red and
// blue emblem on the middle pair.
import { range } from '../houses/parts-range.mjs';
import { column } from '../halls-south/parts-hall.mjs';
import { plankDoor } from '../halls-south/parts-doors.mjs';
import { C, quad } from './parts-site.mjs';

const { PI, cos, sin } = Math;

/** Disc parted by an S line, red above and blue below, on the plane z of frame f. */
export function taegeuk(f, x, y, r, z, { red = '#b03a35', blue = '#2f5591', n = 16 } = {}) {
  const arc = (cx, cy, R, a0, a1, m) => Array.from({ length: m + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / m; return [cx + R * cos(a), cy + R * sin(a), 0]; });
  const at = (P, d) => P.map(([u, v]) => [x + u, y + v, z + d]);
  f.poly(at(arc(0, 0, r, 0, PI, n / 2), 0), red); f.poly(at(arc(0, 0, r, PI, 2 * PI, n / 2), 0), blue);
  f.poly(at(arc(-r / 2, 0, r / 2, PI, 2 * PI, n / 2), 0.004), red); f.poly(at(arc(r / 2, 0, r / 2, 0, PI, n / 2), 0.004), blue);
}

/**
 * Gate on the frame k (front +z, floor y 0). w: middle bay, s: side bays, D: depth, H: column height of the sides, up: how much higher the middle stands.
 * doorZ: plane of the leaves. open: numbers of the bays whose leaves stand open inwards. rearDoors: false leaves out the boards on the back of the leaves and the stones under the rear posts. Returns the half width and the collision in the frame of k.
 */
export function gate3(k, { w = 2.4, s = 2, D = 2.4, H = 2.3, up = 0, r = 0.14, wood = C.timber, leaf = C.board, beam = wood, over = 0.75, out = 0.55, rise = 1.15, emblem = false, open = [], doorZ = 0, square = false, course = 0.42, wall = null, lift = 0.22, rails = [0.14, 0.86], rafterCol = wood, tip = C.greenHi, gable = C.board, rafters = 0.5, lod = 1, rearDoors = true } = {}) {
  const X = w / 2 + s, z = D / 2, xs = [-X, -w / 2, w / 2, X], tall = x => (Math.abs(x) < X ? H + up : H);
  for (const x of xs) for (const q of [-z, z]) column(k, x, q, 0, tall(x), { r, c: wood, square, n: 6, foot: 0.18, stone: q > 0 || rearDoors ? C.stoneHi : null });
  const top = (a, b, h, ends, lo) => {
    const plate = h + 0.12, eave = plate + 0.4 - over * 0.12;
    for (const q of [-z, z]) { k.beam([a, h - 0.14, q], [b, h - 0.14, q], 0.15, 0.26, beam, { ends: 'both' }); k.beam([a - 0.1, h + 0.12, q], [b + 0.1, h + 0.12, q], 0.17, 0.2, beam, { ends: 'both' }); }
    range(k, { a: a - (ends[0] === 'gable' ? out : 0.1), b: b + (ends[1] === 'gable' ? out : 0.1), ends, Z: z, over, end: out, plate, eave, rise, lift: lo ? 0 : lift, course, rows: 2, lod, rafters, rafterCol, tip, gable, plain: { side: -1, course: course * 1.45, rafters: rafters * 1.4 } });
    return eave + rise;
  };
  let ridge;
  if (up) { top(-X, -w / 2, H, ['gable', 'joint'], true); top(w / 2, X, H, ['joint', 'gable'], true); ridge = top(-w / 2, w / 2, H + up, ['gable', 'gable']); } else ridge = top(-X, X, H, ['gable', 'gable']);
  for (const x of xs) k.beam([x, tall(x) - 0.05, -z - 0.25], [x, tall(x) - 0.05, z + 0.25], 0.16, 0.24, beam, { ends: 'both' });
  const coll = [];
  xs.slice(1).forEach((b, i) => {
    const a = xs[i], mid = i === 1, hi = (mid ? H + up : H) - 0.42, ajar = open.includes(i), p = a + r + 0.12, q = b - r - 0.12;
    for (const [f, d] of [[k, doorZ], [k.at(0, 0, PI), -doorZ]]) {
      const [l, m] = d === doorZ && f === k ? [a, b] : [-b, -a];
      f.box(l, m, hi, hi + 0.16, d - 0.06, d + 0.06, beam, { skip: 'new', low: 0.7 }); f.box(l, m, 0, 0.16, d - 0.06, d + 0.07, wood, { skip: 'newb', low: 0.7 });
      quad(f, l, m, hi + 0.14, (mid ? H + up : H) - 0.02, d, f.v(wood, 0.06).map(v => v * 0.7));
      for (const [x, y] of [[l + 0.03, l + r + 0.12], [m - r - 0.12, m - 0.03]]) f.box(x, y, 0.1, hi, d - 0.05, d + 0.07, wood, { skip: 'ntb' });
      if (!ajar) quad(f, l + r + 0.1, m - r - 0.1, 0.16, hi, d + 0.005, '#241612');
      if (!ajar && (f === k || rearDoors)) plankDoor(f, l + r + 0.12, m - r - 0.12, 0.16, hi, { n: 2, wood: leaf, z: d + 0.02, rails: f === k && emblem && mid ? [] : rails });
    }
    if (ajar) for (const e of [1, -1]) { const x = e > 0 ? q : p, f = k.at(x, doorZ - 0.05, e * 1.35); f.box(e > 0 ? -(q - p) / 2 : 0, e > 0 ? 0 : (q - p) / 2, 0.18, hi - 0.02, -0.03, 0.03, leaf, { skip: '' }); coll.push([x - 0.12, x + 0.12, doorZ - (q - p) / 2, doorZ, hi]); }
    else { if (emblem && mid) taegeuk(k, 0, 0.16 + (hi - 0.16) * 0.52, Math.min(w * 0.27, hi * 0.36), doorZ + 0.045); coll.push([a, b, doorZ - 0.1, doorZ + 0.1, hi + 0.3]); }
  });
  if (wall) for (const e of [1, -1]) { const f = k.at(e * X, 0, e * PI / 2); quad(f, -z, z, 0, H - 0.2, 0, f.v(wall, 0.04)); quad(f.at(0, -0.06, PI), -z, z, 0, H - 0.2, 0, f.v(wall, 0.04)); f.box(-z, z, H * 0.42, H * 0.42 + 0.12, -0.08, 0.06, wood, { skip: 'ew' }); coll.push([e * X - 0.12, e * X + 0.12, -z, z, H]); }
  for (const x of xs) for (const q of [-z, z]) coll.push([x - r - 0.05, x + r + 0.05, q - r - 0.05, q + r + 0.05, tall(x)]);
  return { X, z, ridge, coll };
}
