// What small railway stations have in common: gables that cross a long roof, posts with struts under a platform roof, fences of
// upright slats, station name boards, a stretch of track. Frames are Kit frames, front +z.
import { letters } from '../../../lib/modern-kit.mjs';
import { slope } from '../modern-east/parts-roofs.mjs';
import { range } from './parts-site.mjs';

const { ceil, hypot, atan2, max, round } = Math;

/** Gable roof with its ridge along z that runs back into a slope of the main roof. depth(y) is the z at which the main slope is y high. */
export function crossGable(k, { x, w, zf, eave, ridge, depth, cover, barge, board = .24, over = .3 }) {
  const f = k.at(x, 0), p = (ridge - eave) / w, X = w + over, y = eave - p * over;
  for (const s of [1, -1]) {
    const F = [s * X, y, zf], B = [s * X, y, depth(y)], R = [0, ridge, zf], Q = [0, ridge, depth(ridge)];
    if (s > 0) slope(f, Q, R, B, F, cover, { t: .12 }); else slope(f, R, Q, F, B, cover, { t: .12 }); // laid from the ridge, which is the longer edge
    f.beam([s * X, y - .06, zf], [s * X, y - .06, depth(y)], .05, .13, cover.edge, { ends: '' });
    f.beam([0, ridge - board * .4, zf + .03], [s * X, y - board * .4, zf + .03], .07, board, barge, { ends: 'q' });
  }
  f.beam([0, ridge + .05, zf + .05], [0, ridge + .05, depth(ridge)], cover.rw, cover.rh, cover.ridge, { ends: 'both', under: false });
}
/** Triangle of upright boards with cover strips. */
export function boardedGable(f, w, y0, y1, { hex = '#ece6d2', step = .42, strip = hex } = {}) {
  f.poly([[-w, y0, 0], [w, y0, 0], [0, y1, 0]], f.v(hex, .02));
  const n = ceil(w / step);
  for (let i = -n + 1; i < n; i++) { const u = i * step, h = (y1 - y0) * (1 - Math.abs(u) / w); if (h > .15) f.box(u - .03, u + .03, y0, y0 + h - .04, 0, .035, strip, { skip: 'nbt', low: .85 }); }
}
/** Timber post on a stone foot with two curved struts along x and one back to the wall. */
export function strutPost(k, x, z, y0, top, { w = .16, hex = '#4a4038', foot = '#8d877a', reach = .8, back = .8, sides = [-1, 1] } = {}) {
  k.box(x - w, x + w, y0 - 1, y0 + .3, z - w, z + w, foot); k.box(x - w / 2, x + w / 2, y0 + .3, top, z - w / 2, z + w / 2, hex, { skip: 'bt' });
  const bow = (dx, dz) => { const a = [x, top - reach * 1.05, z], m = [x + dx * .32, top - reach * .42, z + dz * .32], e = [x + dx, top - .04, z + dz]; k.beam(a, m, .09, .1, hex, { ends: '' }); k.beam(m, e, .09, .1, hex, { ends: '' }); };
  for (const s of sides) bow(s * reach, 0); if (back) bow(0, -back);
}
/** Fence of upright slats along [x, z] points, y the ground. cap: pointed slats. */
export function slatFence(k, line, y, { h = 1.1, step = .2, w = .1, hex = '#6fd052', rails = [.22, .8], post = 0, point = .06 } = {}) {
  for (let i = 0; i + 1 < line.length; i++) {
    const [[a, b], [c, d]] = [line[i], line[i + 1]], L = hypot(c - a, d - b), f = k.at(a, b, atan2(-(d - b), c - a), y), n = max(1, round(L / step));
    for (const r of rails) f.box(0, L, h * r - .035, h * r + .035, -.02, .02, hex, { skip: 'ew' });
    range(n, j => { const u = (j + .5) * L / n, q = f.v(hex, .07); for (const [z, s] of [[.035, 1], [-.035, -1]]) { const P = [[u - w / 2, .04, z], [u + w / 2, .04, z], [u + w / 2, h - point, z], [u, h, z], [u - w / 2, h - point, z]]; f.poly(s > 0 ? P : P.reverse(), q); } });
    if (post) for (let j = 0, m = max(1, round(L / post)); j <= m; j++) { const u = L * j / m; f.box(u - .06, u + .06, -.6, h + .12, -.06, .06, hex, { skip: 'b' }); }
  }
}
/** White name board with coloured ends and the name in Hangul on both sides, centre x, foot y. */
export function nameBoard(k, x, y, z, name, { w = 2.6, h = 1.05, size = .42, end = '#2c9a72', face = '#eeeee8', ink = '#23282b', faces = [1, -1] } = {}) {
  k.box(x - w / 2, x + w / 2, y, y + h, z - .07, z + .07, face, { skip: '' });
  for (const s of faces) {
    const f = k.at(x, z, s > 0 ? 0 : Math.PI, y), ry = f.m[3], [X, Y, Z] = f.w([-w * .06, h * .4, .085]);
    f.poly([[w / 2 - w * .13, .02, .08], [w / 2 - .02, .02, .08], [w / 2 - .02, h - .02, .08], [w / 2 - w * .13, h - .02, .08]], end);
    letters(k.b, name, { x: X, y: Y, z: Z, h: size, hex: ink, dir: [Math.cos(ry), -Math.sin(ry)], depth: .02, weight: .13 });
    for (const [a, b, v] of [[-.24, .14, .24], [-.3, .2, .12]]) f.poly([[w * a, h * v - .03, .083], [w * b, h * v - .03, .083], [w * b, h * v + .03, .083], [w * a, h * v + .03, .083]], '#7b8183'); // small print, not legible
  }
}
/** Track along z: a bed of ballast, sleepers, two rails. */
export function track(k, x, z0, z1, y, { bed = '#7d756b', wood = '#5a4d42', steel = '#7c5a45', step = .75 } = {}) {
  const B = [[x - 1.7, y - .2], [x - 1.25, y + .02], [x + 1.25, y + .02], [x + 1.7, y - .2]];
  range(3, i => k.poly([[...B[i], z1], [...B[i + 1], z1], [...B[i + 1], z0], [...B[i], z0]], k.v(bed, .05)));
  for (const s of [-1, 1]) k.poly((s > 0 ? [[x + 1.7, y - .2, z1], [x + 1.7, y - 2, z1], [x + 1.7, y - 2, z0], [x + 1.7, y - .2, z0]] : [[x - 1.7, y - .2, z0], [x - 1.7, y - 2, z0], [x - 1.7, y - 2, z1], [x - 1.7, y - .2, z1]]), bed);
  range(round((z1 - z0) / step), i => { const z = z0 + (i + .5) * step; k.box(x - 1.2, x + 1.2, y, y + .09, z - .11, z + .11, wood, { amt: .16 }); });
  for (const s of [-.75, .75]) k.box(x + s - .035, x + s + .035, y + .09, y + .23, z0, z1, steel, { skip: 'b' });
}
