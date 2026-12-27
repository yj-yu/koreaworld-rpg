// Parts of a two storey mission house: sash windows under low brick arches with iron bars, brick corner strips, verandah railings
// and flights of iron stairs, and an old street tree drawn from forking limbs.
import { addBox, addStrut, bar, jitter, panel, shade } from '../../../lib/honam-kit.mjs';
import { addBlob } from '../../../lib/heritage-park-kit.mjs';

const { cos, sin } = Math;

/** Opening with a low segmental arch of brick, for walls drawn with an opening list. */
export const lowArch = (u, y, w, h, { brick, frame, cols = 2, rows = 3, door = null, depth = .22 }) => ({ u, y, w, h, kind: 'arch', cols, rows, frame, depth, trim: brick, arch: { rise: .2, seg: 4, band: .24, proud: .03, sill: !door, lite: true, door } });
/** Upright iron bars before a window with two flat ties. */
export function ironBars(b, f, { u, y, w, h }, { n = 7, hex = 0x6e7a7c, d = -.04 } = {}) {
  for (let i = 1; i < n; i++) panel(b, f, u - w / 2 + w * i / n - .013, u - w / 2 + w * i / n + .013, y, y + h - .08, d, hex);
  for (const t of [.25, .72]) panel(b, f, u - w / 2, u + w / 2, y + h * t - .015, y + h * t + .015, d + .005, hex);
}
/** Strip of brick at the corner of a stone wall, its edge toothed course by course. dir: +1 teeth to the right, -1 to the left. */
export function brickStrip(b, f, u0, u1, y0, y1, hex, dir, { h = .26, tooth = .14, d = .03 } = {}) {
  const n = Math.round((y1 - y0) / h), s = (y1 - y0) / n;
  for (let i = 0; i < n; i++) { const t = i % 2 ? tooth : 0; panel(b, f, dir < 0 ? u0 - t : u0, dir > 0 ? u1 + t : u1, y0 + i * s, y0 + (i + 1) * s, d, jitter(b, hex, .08)); }
}
/** Square brick pier in courses of slightly different tone. */
export function brickPier(b, x, z, w, d, y0, y1, hex, { course = .8 } = {}) {
  const n = Math.max(1, Math.round((y1 - y0) / course)); for (let i = 0; i < n; i++) addBox(b, x - w / 2, x + w / 2, y0 + (y1 - y0) * i / n, y0 + (y1 - y0) * (i + 1) / n, z - d / 2, z + d / 2, jitter(b, hex, .06), 0, { top: i === n - 1 });
}
/** Railing of thin square bars between two points, seen from both sides. */
export function barRailing(b, p, q, { h = .95, step = .2, hex = 0xb9b2aa, post = 1.6, r = .028 } = {}) {
  const L = Math.hypot(q[0] - p[0], q[2] - p[2]), at = (t, y) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t + y, p[2] + (q[2] - p[2]) * t], n = Math.round(L / step), m = Math.max(1, Math.round(L / post)), w = .012 / L;
  for (const y of [.1, h]) addStrut(b, at(0, y), at(1, y), y > .5 ? r : r * .7, hex); for (let i = 0; i <= m; i++) addStrut(b, at(i / m, 0), at(i / m, h), r, hex);
  for (let i = 1; i < n; i++) { const t = i / n, P = [at(t - w, .1), at(t + w, .1), at(t + w, h), at(t - w, h)]; b.pushQuad(0, ...P, hex); b.pushQuad(0, ...P.reverse(), shade(hex, .85)); }
}
/** Iron flight along x from (x0, y0) up to (x1, y1), treads between two flat strings. */
export function ironFlight(b, x0, x1, y0, y1, z0, z1, hex, { n = 17 } = {}) {
  const dx = (x1 - x0) / n, dy = (y1 - y0) / n, s = Math.sign(dx);
  for (let i = 0; i < n; i++) { const a = x0 + dx * i, y = y0 + dy * (i + 1); addBox(b, a, a + dx * 1.05, y - .05, y, z0 + .04, z1 - .04, shade(hex, .8), 0, { bottom: true }); }
  for (const z of [z0, z1]) for (const o of [0, .04]) { const P = [[x0, y0 - .1, z + o], [x1, y1 - .1, z + o], [x1, y1 + .16, z + o], [x0, y0 + .16, z + o]]; b.pushQuad(0, ...((o > 0) === (s > 0) ? P : P.reverse()), hex); }
}
/** Old tree with two or three heavy limbs: limbs = [[lean angle, reach, height], ...]. */
export function forkedTree(b, x, y, z, limbs, { r = .3, bark = 0x5d5248, leaf = 0x8aa23f, crown = 1.6, seed = 1, fork = 1.2 } = {}) {
  addStrut(b, [x, y - 1.5, z], [x, y + fork, z], r, bark);
  limbs.forEach(([a, reach, h], i) => {
    const m = [x + cos(a) * reach * .4, y + h * .55, z + sin(a) * reach * .4], t = [x + cos(a) * reach, y + h, z + sin(a) * reach];
    addStrut(b, [x, y + fork - .15, z], m, r * .72, bark); addStrut(b, m, t, r * .42, bark);
    [[0, 0, 0, 1], [.9, -.5, .7, .72], [-.8, -.2, -.8, .66]].forEach(([dx, dy, dz, s], j) => { const c = [t[0] + dx * crown, t[1] + dy * crown, t[2] + dz * crown]; if (j) addStrut(b, m, c, r * .18, bark); addBlob(b, { x: c[0], y: c[1], z: c[2], rx: crown * s, ry: crown * s * .62, rz: crown * s, hex: leaf, sub: 1, jit: .2, seed: seed * 9 + i * 3 + j }); });
  });
}
export const ledge = (b, f, u0, u1, y, hex) => bar(b, f, u0, u1, y - .1, y, 0, .09, hex);
