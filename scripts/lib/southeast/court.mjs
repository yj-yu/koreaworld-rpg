// Post and beam walls, plain terraces and light gable roofs for the south-east set, light
// enough to stand ten at a time (from the outer Daegu and Gyeongju school sets).
import { addBox, addPolyFrustum } from '../leveled-kit.mjs';
import { C, tone, outEdges } from './hanok.mjs';

export const PL = 0xd3ccbb;
/** Plain stone base: faces and cap in the standard version, block joints up close. */
export function terrace({ b, d }, x0, x1, z0, z1, y0, y1) {
  addBox(b, x0, x1, y0, y1 - .16, z0, z1, 0xa8a297, 0, { top: false }); addBox(b, x0 - .06, x1 + .06, y1 - .16, y1, z0 - .06, z1 + .06, 0xb3ada2);
  outEdges(x0, x1, z0, z1).forEach((e, k) => {
    for (let r = 0, y = y1 - .16; r < 2 && y > y0; r++, y -= .5) { const n = Math.max(2, Math.round(e.len / 3.4)), lo = Math.max(y0, y - .5); if (r) e.quad(d, 0, e.len, y - .015, y + .015, .012, C.joint); for (let i = 1; i < n; i++) { const t = e.len * (i + (r ? .5 : 0)) / n; e.quad(d, t - .015, t + .015, lo, y, .012, C.joint); } }
  });
}
const null_ = { pushQuad() {} }; // the uphill back wall keeps no fine parts
/** Post and beam walls. Panels and posts always, lattice, studs and base stones up close. */
export function body({ b, d: near }, { xs, zs, y0, y1, r, wood, round = 4, inner = false, head = .3, sides, opt }) {
  const x0 = xs[0], x1 = xs.at(-1), z0 = zs[0], z1 = zs.at(-1), dark = tone(wood, .75), v0 = y0 + .22, v1 = y1 - head;
  for (const x of xs) for (const z of zs) {
    if (!inner && x > x0 && x < x1 && z > z0 && z < z1) continue;
    addPolyFrustum(b, { cx: x, cz: z, y0, y1, r0: r, r1: r * .9, sides: inner ? 4 : round, hex: wood, capTop: false }); if (z === z1) addPolyFrustum(near, { cx: x, cz: z, y0: y0 - .05, y1: y0 + .16, r0: r * 1.8, r1: r * 1.5, sides: 4, hex: C.granite });
  }
  outEdges(x0, x1, z0, z1).forEach((e, i) => {
    const d = i === 2 ? null_ : near, t = sides[['front', 'right', 'back', 'left'][i]], cut = i % 2 ? zs.slice().reverse() : i ? xs.slice().reverse() : xs;
    if (t !== 'none') e.bar(b, -.1, e.len + .1, v1, y1, -.1, .1, wood);
    for (let k = 0; k + 1 < cut.length; k++) {
      const s0 = Math.abs(cut[k] - cut[0]) + r * .7, s1 = Math.abs(cut[k + 1] - cut[0]) - r * .7, type = Array.isArray(t) ? t[k] : t, m = (s0 + s1) / 2, w = s1 - s0;
      if (type === 'open' || type === 'none') continue;
      e.quad(b, s0, s1, y0, v0, .05, wood);
      if (type === 'door') {
        const hip = v0 + (v1 - v0) * .22, n = opt.leaves ?? 2; e.quad(b, s0, s1, v0, hip, -.03, tone(wood, .9)); e.quad(b, s0, s1, hip, v1, -.05, opt.paper);
        for (let j = 0; j <= n; j++) { const a = s0 + w * j / n; e.quad(j === n / 2 ? b : d, Math.max(s0, a - .06), Math.min(s1, a + .06), v0, v1, 0, tone(wood, .85)); }
        for (let j = 0; j < n; j++) for (let q = 1; q < 4; q++) { const a = s0 + w * (j + q / 4) / n; e.quad(d, a - .015, a + .015, hip, v1, -.035, dark); }
        for (const q of [.3, .7]) { const v = hip + (v1 - hip) * q; e.quad(d, s0, s1, v - .03, v + .03, -.03, dark); }
      } else if (type === 'plank') {
        e.quad(b, s0, s1, v0, v1, -.05, wood); const n = Math.round(w / .5); for (let j = 1; j < n; j++) e.quad(d, s0 + w * j / n - .02, s0 + w * j / n + .02, v0, v1, -.035, tone(wood, .6));
      } else {
        e.quad(b, s0, s1, v0, v1, -.05, opt.plaster); const a = v0 + (v1 - v0) * .42; e.quad(b, s0, s1, a, a + .14, .02, wood);
        if (type === 'window') { e.quad(b, m - .6, m + .6, a + .14, v1 - .15, -.02, opt.paper); for (const u of [-.6, 0, .6]) e.quad(d, m + u - .04, m + u + .04, a + .14, v1 - .15, .01, wood); for (const u of [-.3, .3]) e.quad(d, m + u - .012, m + u + .012, a + .14, v1 - .15, 0, dark); } else e.quad(d, m - .07, m + .07, v0, v1, 0, wood);
      }
    }
  });
}
/** Light gable roof for the smaller buildings: curved slopes, soffit, boards, ridge. */
export function gable({ b, d }, { X, Z, y, h, wx, wz, nu = 2, gap = 1.5 }) {
  const N = 2, T = [0, .42, 1], f = t => .62 * t + .38 * t * t, Y = (x, t) => y + h * f(t) + .24 * Math.abs(x / X) ** 3 * (1 - t) + .12 * (x / X) ** 2 * t, xs = Array.from({ length: nu + 1 }, (_, i) => -X + 2 * X * i / nu);
  for (const s of [-1, 1]) {
    for (let i = 0; i < nu; i++) { const [a, c] = [xs[i], xs[i + 1]];
      for (let j = 0; j < N; j++) { const [p, q] = [T[j], T[j + 1]]; b.pushQuad(0, [a, Y(a, p), s * Z * (1 - p)], [c, Y(c, p), s * Z * (1 - p)], [c, Y(c, q), s * Z * (1 - q)], [a, Y(a, q), s * Z * (1 - q)], C.tile, [0, 1, s * h / Z]); }
      b.pushQuad(0, [a, Y(a, 0) - .24, s * Z], [c, Y(c, 0) - .24, s * Z], [c, Y(c, 0), s * Z], [a, Y(a, 0), s * Z], 0x5a554d, [0, 0, s]);
      b.pushQuad(0, [a, Y(a, 0) - .24, s * Z], [c, Y(c, 0) - .24, s * Z], [c, y + h * f(1 - wz / Z) - .1, s * wz], [a, y + h * f(1 - wz / Z) - .1, s * wz], 0x94816a, [0, -1, 0]); }
    const m = Math.round(2 * X / gap);
    for (let i = 0; i < m; i++) { const x = -X + (i + .5) * 2 * X / m; for (const [p, q] of [[0, .42], [.42, 1]]) { d.pushQuad(0, [x - .15, Y(x, p) + .1, s * Z * (1 - p)], [x + .13, Y(x, p) + .1, s * Z * (1 - p)], [x + .13, Y(x, q) + .1, s * Z * (1 - q)], [x - .13, Y(x, q) + .1, s * Z * (1 - q)], C.rib, [0, 1, s * h / Z]); } }
    for (let x = -X + .6; x < X; x += 2.2) d.pushQuad(0, [x - .09, Y(x, 0) - .3, s * (Z - .1)], [x + .09, Y(x, 0) - .3, s * (Z - .1)], [x + .09, y + h * f(1 - wz / Z) - .16, s * wz], [x - .09, y + h * f(1 - wz / Z) - .16, s * wz], 0x5f4c3a, [0, -1, 0]);
    // Gable wall, verge board and the short ridge down the verge.
    for (let j = 0; j < N; j++) { const [p, q] = [T[j], T[j + 1]], E = s * X; for (const k of [-1, 1]) { const P = (t, u) => [E, Y(X, t) + u, k * Z * (1 - t)], I = (t, u) => [E - s * .34, Y(X, t) + u, k * Z * (1 - t)]; b.pushQuad(0, P(p, -.36), P(q, -.36), P(q, .22), P(p, .22), 0x4a4a48, [s, 0, 0]); b.pushQuad(0, P(p, .22), P(q, .22), I(q, .22), I(p, .22), C.tileDark, [0, 1, 0]); if (j) b.pushQuad(0, I(p, 0), I(q, 0), I(q, .22), I(p, .22), C.tileDark, [-s, 0, 0]); } }
    const g = 1 - wz / Z; b.pushTri(0, [s * wx, y + h * f(g) - .2, -wz], [s * wx, y + h * f(g) - .2, wz], [s * wx, Y(0, 1) - .1, 0], PL, [s, 0, 0]); for (const k of [-1, 1]) b.pushQuad(0, [s * X, Y(X, g) - .34, k * wz], [s * X, Y(X, 1) - .34, 0], [s * wx, Y(X, 1) - .34, 0], [s * wx, Y(X, g) - .34, k * wz], 0x94816a, [0, -1, 0]);
  }
  addBox(b, -X, X, Y(0, 1) - .12, Y(X, 1) + .32, -.16, .16, C.tileDark);
  for (const s of [-1, 1]) addBox(b, s * X - .16, s * X + .16, Y(X, 1) + .3, Y(X, 1) + .55, -.2, .2, C.tileDark);
}

