// Local axes and roof helpers for the second set of Busan places.
// frame(): build in a turned local plan, x right and z toward the front.
import { edge, slab, surface, walls } from '../leveled-kit.mjs';
import { rect, turn } from './common.mjs';

export function frame(degrees, ox = 0, oz = 0) {
  const T = turn(degrees * Math.PI / 180, ox, oz);
  const P = (x, y, z) => { const [u, v] = T(x, z); return [u, y, v]; };
  const V = (x, y, z) => { const a = P(0, 0, 0), c = P(x, y, z); return c.map((v, k) => v - a[k]); };
  const ring = (x0, x1, z0, z1) => rect(x0, x1, z0, z1).map(p => T(...p));
  const poly = pts => pts.map(p => T(...p));
  // Sides of ring(): 0 back, 1 right, 2 front, 3 left.
  const box = (B, x0, x1, y0, y1, z0, z1, hex, { bucket = 0, bottom = false, top = true } = {}) => {
    const r = ring(x0, x1, z0, z1);
    walls(r, e => e.quad(B, 0, e.len, y0, y1, 0, hex, bucket));
    if (top) slab(B, r, y1, hex, { bucket });
    if (bottom) slab(B, r, y0, hex, { bucket, down: true });
  };
  // Edge in local plan whose outside is the side that (ox, oz) points to.
  const line = (a, c, out) => { const s = (c[0] - a[0]) * -out[1] + (c[1] - a[1]) * out[0]; return edge(T(...a), T(...c), s > 0 ? 1 : -1); };
  return { T, P, V, ring, poly, box, line };
}
/** surface() whose normal points along dir. */
export function skin(b, fn, nu, nv, hex, dir = [0, 1, 0], bucket = 0) {
  const e = .01, c = fn(.5, .5), p = fn(.5 + e, .5), q = fn(.5, .5 + e), u = p.map((x, k) => x - c[k]), v = q.map((x, k) => x - c[k]);
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const flip = n[0] * dir[0] + n[1] * dir[1] + n[2] * dir[2] < 0;
  return surface(b, flip ? (s, t) => fn(1 - s, t) : fn, nu, nv, hex, bucket);
}
/** Sloping tiled skirt around a rectangle: eaves out by `over`, top in by `inset`, lifted corners. */
export function skirtRoof({ b, d }, F, [x0, x1, z0, z1], { over = 2.6, inset = 3, eave, top, lift = .8, thick = .5, tile, edgeHex, soffit, rib = 1.1, ribHex, rafter = 0, rafterHex = 0xb9b4a8, n = 6, m = 3, sides = [0, 1, 2, 3], power = 1.35 }) {
  const O = [[x0 - over, z0 - over], [x1 + over, z0 - over], [x1 + over, z1 + over], [x0 - over, z1 + over]];
  const I = [[x0 + inset, z0 + inset], [x1 - inset, z0 + inset], [x1 - inset, z1 - inset], [x0 + inset, z1 - inset]];
  const W = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], lerp = (a, c, t) => a.map((v, k) => v + (c[k] - v) * t);
  const up = u => lift * Math.abs(2 * u - 1) ** 3.2;
  for (const i of sides) {
    const j = (i + 1) % 4, at = (u, t, y = 0) => { const p = lerp(lerp(O[i], O[j], u), lerp(I[i], I[j], u), t); return F.P(p[0], eave + up(u) * (1 - t) ** 2 + (top - eave) * t ** power + y, p[1]); };
    const wall = (u, y) => { const p = lerp(W[i], W[j], u); return F.P(p[0], y, p[1]); };
    const len = Math.hypot(O[j][0] - O[i][0], O[j][1] - O[i][1]), out = F.V([0, 1, 0, -1][i], 0, [-1, 0, 1, 0][i]);
    skin(b, at, n, m, (u, t) => tile, [0, 1, 0]);
    skin(b, (u, t) => at(u, 0, -thick * t), n, 1, edgeHex, out);
    skin(b, (u, t) => { const p = at(u, 0, -thick), q = wall(u, eave - thick); return p.map((v, k) => v + (q[k] - v) * t); }, n, 1, soffit, [0, -1, 0]);
    const cnt = Math.round(len / rib);
    for (let k = 1; k < cnt; k++) { const u = k / cnt; for (let r = 0; r < m; r++) { const p = at(u, r / m, .09), q = at(u, (r + 1) / m, .09), w = [(O[j][0] - O[i][0]) / len * .09, 0, (O[j][1] - O[i][1]) / len * .09], g = F.V(w[0], 0, w[2]); d.pushQuad(0, p.map((v, a) => v - g[a]), p.map((v, a) => v + g[a]), q.map((v, a) => v + g[a]), q.map((v, a) => v - g[a]), ribHex, [0, 1, 0]); } }
    if (rafter) { const c = Math.round(len / rafter); for (let k = 1; k < c; k++) { const u = k / c, p = at(u, 0, -thick - .02), q = wall(u, eave - thick - .02), g = F.V((O[j][0] - O[i][0]) / len * .2, 0, (O[j][1] - O[i][1]) / len * .2), dn = [0, -.12, 0]; const P4 = s => [p, q].map(a => a.map((v, h) => v + g[h] * s + dn[h]));
      const [a0, a1] = P4(-1), [c0, c1] = P4(1); d.pushQuad(0, a0, c0, c1, a1, rafterHex, [0, -1, 0]); } }
    // Hip ridge.
    for (let r = 0; r < m; r++) { const p = at(0, r / m, .05), q = at(0, (r + 1) / m, .05), g = F.V(.22, 0, i % 2 ? .22 : -.22); const hi = a => a.map((v, h) => h === 1 ? v + .28 : v); b.pushQuad(0, p.map((v, a) => v - g[a]), hi(p), hi(q), q.map((v, a) => v - g[a]), ribHex); b.pushQuad(0, hi(p), p.map((v, a) => v + g[a]), q.map((v, a) => v + g[a]), hi(q), ribHex); }
  }
  return I;
}
/** Shallow bar without its short ends: front, top and underside. */
export function lip(b, e, s0, s1, y0, y1, o, hex, o0 = 0) {
  e.quad(b, s0, s1, y0, y1, o, hex);
  for (const [y, k] of [[y1, 1], [y0, -1]]) b.pushQuad(0, e.p(s0, y, o0), e.p(s0, y, o), e.p(s1, y, o), e.p(s1, y, o0), hex, [0, k, 0]);
}
/** Front and top only, for small goods seen from the street. */
export function step(b, e, s0, s1, y0, y1, o, hex, o0 = 0) {
  e.quad(b, s0, s1, y0, y1, o, hex); b.pushQuad(0, e.p(s0, y1, o0), e.p(s0, y1, o), e.p(s1, y1, o), e.p(s1, y1, o0), hex, [0, 1, 0]);
}
