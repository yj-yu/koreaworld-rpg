// Taken from scripts/lib/r5-villages/parts.mjs (same repository, same licence): tiled mud and stone walls, straw roof,
// house wings, name boards and a height lookup over a small terrain table.
import { addBox, addTri, surface, ribbon } from '../leveled-kit.mjs';
import { C, place, giwaRoof, body, tone, noise, outEdges } from './timber.mjs';

/** Bilinear height over rows of h (first row at b0, first column at a0, given step). */
export const heights = (a0, b0, step, rows) => (a, b) => {
  const u = Math.max(0, Math.min(rows[0].length - 1.001, (a - a0) / step)), v = Math.max(0, Math.min(rows.length - 1.001, (b - b0) / step));
  const i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j;
  return (rows[j][i] * (1 - f) + rows[j][i + 1] * f) * (1 - g) + (rows[j + 1][i] * (1 - f) + rows[j + 1][i + 1] * f) * g;
};
/** Mud and stone wall with a tiled cap, stepped down the slope. pts [[x, z], ...]; ground(x, z). */
export function tileWall({ b, d }, pts, ground, { h = 1.6, w = .42, len = 6.5, hex = 0x9f917a, stone = 0x8a8274, seed = 1, deep = .9 } = {}) {
  const n = noise(seed);
  for (let i = 0; i + 1 < pts.length; i++) {
    const [p, q] = [pts[i], pts[i + 1]], L = Math.hypot(q[0] - p[0], q[1] - p[1]), k = Math.max(1, Math.round(L / len)), ux = (q[0] - p[0]) / L, uz = (q[1] - p[1]) / L;
    for (let s = 0; s < k; s++) {
      const s0 = L * s / k - (s ? 0 : w / 2), s1 = L * (s + 1) / k + (s + 1 < k ? 0 : w / 2), P = (t, y, o) => [p[0] + ux * t - uz * o, y, p[1] + uz * t + ux * o];
      const ga = ground(...[0, 2].map(c => P(s0, 0, 0)[c])), gb = ground(...[0, 2].map(c => P(s1, 0, 0)[c])), lo = Math.min(ga, gb), y = Math.max(ga, gb) + h, c = tone(hex, 1 + .05 * n(i * 3.1, s * 1.7));
      for (const o of [-1, 1]) {
        const m = [-uz * o, 0, ux * o];
        const a0 = ga + h * .42, a1 = gb + h * .42; b.pushQuad(0, P(s0, lo - deep, o * w / 2), P(s1, lo - deep, o * w / 2), P(s1, a1, o * w / 2), P(s0, a0, o * w / 2), tone(stone, 1 + .06 * n(s, i * 2.3)), m); b.pushQuad(0, P(s0, a0, o * w / 2), P(s1, a1, o * w / 2), P(s1, y, o * w / 2), P(s0, y, o * w / 2), c, m);
        b.pushQuad(0, P(s0, y - .06, o * (w / 2 + .2)), P(s1, y - .06, o * (w / 2 + .2)), P(s1, y + .3, 0), P(s0, y + .3, 0), C.tile, [m[0], 1.4, m[2]]);
        d.pushQuad(0, P(s0, y - .06, o * (w / 2 + .2)), P(s1, y - .06, o * (w / 2 + .2)), P(s1, y - .02, o * w / 2), P(s0, y - .02, o * w / 2), C.tileDark, [0, -1, 0]);
        for (let t = s0 + .3, r = 0; t < s1 - .7; t += 4.2, r = 1 - r) { const z = y - h + .4 + r * .5, e = .36 + .1 * n(t * 3, r); d.pushQuad(0, P(t, z, o * (w / 2 + .012)), P(t + e * 2, z + .02, o * (w / 2 + .012)), P(t + e * 1.8, z + .2, o * (w / 2 + .012)), P(t + .05, z + .18, o * (w / 2 + .012)), tone(stone, 1 + .16 * n(t, r * 2.3)), m); }
      }
      for (const t of [s0, s1]) { b.pushQuad(0, P(t, lo - deep, -w / 2), P(t, lo - deep, w / 2), P(t, y, w / 2), P(t, y, -w / 2), c, [t === s0 ? -ux : ux, 0, t === s0 ? -uz : uz]); addTri(b, P(t, y - .06, -w / 2 - .2), P(t, y - .06, w / 2 + .2), P(t, y + .3, 0), C.tileDark); }
      ribbon(b, [P(s0, y + .33, 0), P(s1, y + .33, 0)], .16, C.tileDark);
    }
  }
}
/** Rounded straw roof with a ridge roll and ropes. */
export function thatch({ b, d }, { X, Z, y, h, ridge = .56, seed = 1 }) {
  const n = noise(seed), S = 0x9a8a68, N = 16, q = v => Math.sign(v) * Math.abs(v) ** .55, P = (a, t) => [q(Math.cos(a)) * (X + (X * ridge - X) * t), y + h * (.55 * t + .45 * (1 - (1 - t) ** 2)), q(Math.sin(a)) * Z * (1 - t * .97)];
  surface(b, (u, v) => P(-u * Math.PI * 2, v), N, 4, (u, v) => tone(S, .93 + .16 * v + .12 * n(u * 40, v * 5)));
  for (let i = 0; i < N; i++) { const [p, r] = [i, i + 1].map(k => P(-k / N * Math.PI * 2, 0)), w = v => [v[0], y - .3, v[2]], f = v => [v[0] * .78, y - .1, v[2] * .7]; b.pushQuad(0, w(p), w(r), r, p, tone(S, .8 + .08 * (i % 2)), [p[0] + r[0], 0, p[2] + r[2]]); b.pushQuad(0, w(p), w(r), f(r), f(p), 0x6d5d45, [0, -1, 0]); }
  const R = X * ridge + .15; for (const s of [-1, 1]) b.pushQuad(0, [-R, y + h - .12, s * .34], [R, y + h - .12, s * .34], [R - .1, y + h + .2, 0], [-R + .1, y + h + .2, 0], tone(S, .86), [0, 1, s]);
  for (let i = 0; i < 7; i++) { const x = X * (-.75 + i * .25); for (const s of [-1, 1]) { const pts = []; for (let k = 0; k <= 3; k++) { const t = k / 3, p = P(s * Math.acos(Math.sign(x) * Math.min(1, Math.abs(x) / (X + (X * ridge - X) * t)) ** (1 / .55)), t); pts.push([p[0], p[1] + .05, p[2]]); } ribbon(d, pts, .05, 0x75644a, { across: [1, 0, 0] }); } }
}
/** n equal column lines over width w. */
export const line = (n, w) => Array.from({ length: n + 1 }, (_, i) => -w / 2 + w * i / n);
/** Tiled roof with the light settings used for the many wings of a house. */
export const wing = (L, X, Z, y, h, r) => giwaRoof(L, { X, Z, y, h, nu: 4, gap: .88, ribW: .13, flat: true, rafters: 0, rafterR: .06, ornament: 0, ridgeH: .34, ridgeW: .32, lift: .22, ridgeLift: .12, ...r });
/** Rectangular body on posts with a plinth under it down to `deep`. */
export function room(L, { bays, w, z, y, h = 2.4, sides, r = .13, plinth = .5, deep = -2, out = [.5, .6], wood = tone(C.wood, .94), opt = {}, stone = 0xa39b8c, zs, lite = true, front = 0 }) {
  const { b } = L; zs = zs ?? [-z / 2, z / 2];
  for (const e of outEdges(-w / 2 - out[0], w / 2 + out[0], zs[0] - .4, zs.at(-1) + out[1])) { e.quad(b, 0, e.len, deep, y - .3, 0, tone(stone, .9)); e.quad(b, 0, e.len, y - .46, y - .3, .02, tone(stone, 1.1)); for (const v of [y - .84, y - 1.24]) if (v > deep) e.quad(L.d, 0, e.len, v, v + .025, .01, 0x6d675d); for (let k = 1; k < e.len / 2.4; k++) e.quad(L.d, k * 2.4, k * 2.4 + .025, y - .84, y - .46, .01, 0x6d675d); }
  b.pushQuad(0, [-w / 2 - out[0], y - .3, zs[0] - .4], [-w / 2 - out[0], y - .3, zs.at(-1) + out[1]], [w / 2 + out[0], y - .3, zs.at(-1) + out[1]], [w / 2 + out[0], y - .3, zs[0] - .4], tone(stone, 1.08), [0, 1, 0]);
  addBox(b, -w / 2, w / 2, y - .3, y, zs[0], zs.at(-1) + front, tone(wood, .82), 0, { bottom: true });
  body(L, { xs: line(bays, w), zs, y0: y, y1: y + h, r, round: 4, lite, wood, base: .02, head: .24, sides, opt: { bars: 4, ...opt } });
}
/** Blank dark name board on a front, three pale marks up close. */
export function board({ b, d }, x, y, z, w = 1.3, h = .5) {
  addBox(b, x - w / 2, x + w / 2, y - h / 2, y + h / 2, z, z + .06, 0x33302c, 0, { bottom: true });
  for (let i = -1; i <= 1; i++) for (const [a, c, u, v] of [[-.12, .12, .07, .1], [-.02, .02, -.14, .15], [-.12, .12, -.1, -.07]]) d.pushQuad(0, [x + i * w * .3 + a, y + u, z + .068], [x + i * w * .3 + c, y + u, z + .068], [x + i * w * .3 + c, y + v, z + .068], [x + i * w * .3 + a, y + v, z + .068], 0xcfc8b6, [0, 0, 1]);
}
export { place };
