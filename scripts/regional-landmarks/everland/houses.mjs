// Houses of a theme park on any footprint: shop fronts in bays with awnings, a cornice, and a roof that suits the quarter.
import { WALL, GLASS, LIT, V, PI, max, min, floor, round, hypot, bar, flat, prism, lathe } from './kit.mjs';
import { outward } from '../../lib/modern-kit.mjs';

// walls, roofs, awnings, trim and storey height of each quarter
export const STYLES = {
  fair: { walls: ['#ead9bd', '#e7c9ad', '#dfe0d2', '#efe4cf', '#d9c3b0'], roofs: ['#e6e3da', '#dcdacf'], tiles: ['#7f9a92', '#6f8b84'], awnings: ['#b9473d', '#3f7f78', '#c98a35', '#5b6f9c'], trim: '#f6efe0', bay: 5.2 },
  village: { walls: ['#efdcb6', '#e4c7a0', '#d8d9b8', '#ecd0c0'], roofs: ['#c9b48a', '#b9a57f'], tiles: ['#b0563f', '#9c6a3f', '#7c8f52'], awnings: ['#4f9160', '#d9a23a', '#c8574a'], trim: '#7d5a3c', bay: 3.6 },
  holland: { walls: ['#b5533f', '#e8d9b8', '#6f8fa8', '#d99a4f', '#8f4a3c', '#efe6d2', '#7f9a72'], roofs: ['#8f7f70', '#7f7266'], tiles: ['#a84f3a', '#7a4438'], awnings: ['#3f6f9c', '#d9d0b8', '#c8483c'], trim: '#f7f1e3', bay: 6 },
  hall: { walls: ['#d8c6a6', '#c9a98a', '#b98d6c', '#d5cbb4'], roofs: ['#b8b4aa', '#a9a69d'], tiles: ['#8f5a42', '#7a4f3e'], awnings: ['#8f3f2f', '#c98a35', '#4f6a7a'], trim: '#6b4a34', bay: 6.4 },
};
const area = P => Math.abs(P.reduce((s, [x, z], i) => { const [u, w] = P[(i + 1) % P.length]; return s + x * w - u * z; }, 0)) / 2;
/** storeys and height that a footprint of this size gets */
export const heightOf = P => { const a = area(P); return a > 1500 ? 9 : a > 380 ? 6.8 : a > 140 ? 4.8 : 3.8; };

/** A sloping roof over four corners: the ridge joins the middles of the two shorter sides, drawn in a little for a hip. */
function hipped(b, P, y, rise, tile, trim) {
  const long = hypot(P[1][0] - P[0][0], P[1][1] - P[0][1]) + hypot(P[3][0] - P[2][0], P[3][1] - P[2][1]) >= hypot(P[2][0] - P[1][0], P[2][1] - P[1][1]) + hypot(P[0][0] - P[3][0], P[0][1] - P[3][1]);
  const Q = long ? P : [P[1], P[2], P[3], P[0]], mid = (a, c) => [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2], m = mid(Q[1], Q[2]), n = mid(Q[3], Q[0]), into = .16, A = [n[0] + (m[0] - n[0]) * into, n[1] + (m[1] - n[1]) * into], B = [m[0] + (n[0] - m[0]) * into, m[1] + (n[1] - m[1]) * into];
  const C = [0, 1].map(k => Q.reduce((s, p) => s + p[k], 0) / 4), eave = Q.map(p => { const l = hypot(p[0] - C[0], p[1] - C[1]); return [p[0] + (p[0] - C[0]) / l * .9, p[1] + (p[1] - C[1]) / l * .9]; }), e = i => [eave[i][0], y - .15, eave[i][1]], a = [A[0], y + rise, A[1]], c = [B[0], y + rise, B[1]];
  const up = (...f) => { const [p, q, r] = f.map(V), s = q.clone().sub(p).cross(r.clone().sub(p)); if (s.y < 0) f.reverse(); f.length === 4 ? b.pushQuad(WALL, ...f, tile) : b.pushTri(WALL, ...f, tile); };
  up(e(0), e(1), c, a); up(e(2), e(3), a, c); up(e(1), e(2), c); up(e(3), e(0), a); flat(b, eave, y - .16, trim, { up: false }); bar(b, a, c, .13, trim, { caps: true });
}

/**
 * One house. P: outline in local metres, y: floor, below: how far its walls go down.
 * Shop fronts stand in every bay of the walls, awnings over every other one.
 */
export function house(b, P0, y, below, style, seed) {
  const S = STYLES[style], P = outward(P0), H = heightOf(P), top = y + H, pick = (list, k) => list[(seed * 7 + k * 3) % list.length], wall = pick(S.walls, 0), n = P.length, tile = pick(S.tiles, 1), roofed = n === 4 && area(P) < 1600;
  prism(b, P, y - below, top, wall, { top: !roofed, roofHex: pick(S.roofs, 0) });
  for (let i = 0; i < n; i++) {
    const p = P[i], q = P[(i + 1) % n], l = hypot(q[0] - p[0], q[1] - p[1]); if (l < 1.2) continue;
    const t = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], o = [t[1], -t[0]], at = (u, h, d) => [p[0] + t[0] * u + o[0] * d, h, p[1] + t[1] * u + o[1] * d], face = (u, v, h0, h1, d, hex, bucket = WALL) => b.pushQuad(bucket, at(v, h0, d), at(u, h0, d), at(u, h1, d), at(v, h1, d), hex);
    bar(b, at(0, top - .12, .06), at(l, top - .12, .06), .16, S.trim); face(0, l, y - .3, y + .55, .05, S.trim); if (!roofed) face(0, l, top, top + .55, 0, wall), b.pushQuad(WALL, at(0, top, -.25), at(l, top, -.25), at(l, top + .55, -.25), at(0, top + .55, -.25), wall), b.pushQuad(WALL, at(l, top + .55, 0), at(0, top + .55, 0), at(0, top + .55, -.25), at(l, top + .55, -.25), S.trim);
    const bays = max(1, floor(l / S.bay)); if (l < 2.6) continue;
    for (let k = 0; k < bays; k++) {
      const w = l / bays, m = w * (k + .5), hw = min(w * .34, 1.9), open = (seed + i + k) % 3 !== 0, hex = pick(S.awnings, k + i);
      if (style === 'holland') { // a row of narrow fronts, each with its own colour and a stepped gable
        const own = pick(S.walls, k + i + 1), G = [[.5, 0], [.5, .8], [.36, .8], [.36, 1.7], [.2, 1.7], [.2, 2.6]]; face(m - w / 2, m + w / 2, y + .55, top, .04, own);
        for (let j = 1; j < G.length; j += 2) { const [g] = G[j], h0 = top + G[j - 1][1], h1 = top + G[j][1]; face(m - w * g, m + w * g, h0, h1, .04, own); b.pushQuad(WALL, at(m - w * g, h0, -.3), at(m + w * g, h0, -.3), at(m + w * g, h1, -.3), at(m - w * g, h1, -.3), own); b.pushQuad(WALL, at(m + w * g, h1, .1), at(m - w * g, h1, .1), at(m - w * g, h1, -.3), at(m + w * g, h1, -.3), S.trim); }
        for (const s of [-1, 1]) face(m + s * w * .2 - .5, m + s * w * .2 + .5, y + 4.3, y + 6, .08, '#cfe0e6', GLASS);
      } else if (H > 6) for (const s of [-1, 1]) { face(m + s * w * .2 - .55, m + s * w * .2 + .55, y + 4.2, min(top - .7, y + 5.8), .05, '#c9d6d6', GLASS); bar(b, at(m + s * w * .2 - .65, y + 4.1, .1), at(m + s * w * .2 + .65, y + 4.1, .1), .07, S.trim); }
      face(m - hw, m + hw, y + (open ? .1 : .8), y + 2.6, .08, open ? '#ffe2ac' : '#bcd0d2', open ? LIT : GLASS); bar(b, at(m - hw - .1, y + 2.68, .1), at(m + hw + .1, y + 2.68, .1), .1, S.trim);
      if (open) for (let j = 0; j < 4; j++) { const u = m - hw - .3 + (2 * hw + .6) * j / 4, v = u + (2 * hw + .6) / 4, f = [at(v, y + 2.65, 1.3), at(u, y + 2.65, 1.3), at(u, y + 3.3, .06), at(v, y + 3.3, .06)]; b.pushQuad(WALL, ...f, '#8f8576'); b.pushQuad(WALL, ...f.reverse(), j % 2 ? '#f6efdf' : hex); }
    }
  }
  if (roofed) hipped(b, P, top, min(4.2, 1.4 + area(P) / 260), tile, S.trim);
  return { H, top, roofed };
}

/** A round lantern with a dome, as the houses of Global Fair carry them */
export function dome(b, x, z, y, r, hex, trim) {
  lathe(b, x, z, [[r, y - .5], [r, y + r * .7]], trim, { sides: 12 }); lathe(b, x, z, [[r * 1.12, y + r * .7], [r * 1.05, y + r * .95], [r * .8, y + r * 1.45], [r * .42, y + r * 1.8], [.12, y + r * 1.95], [.06, y + r * 2.6]], [hex, hex, hex, hex, '#d9b24c'], { sides: 14 });
  for (let i = 0; i < 6; i++) { const a = (i + .5) / 6 * 2 * PI, c = Math.cos(a), s = Math.sin(a), R = r * 1.005, t = r * .22, q = (k, h) => [x + c * R - s * k, h, z + s * R + c * k]; b.pushQuad(LIT, q(-t, y + r * .1), q(t, y + r * .1), q(t, y + r * .55), q(-t, y + r * .55), '#ffe2ac'); b.pushQuad(LIT, q(t, y + r * .1), q(-t, y + r * .1), q(-t, y + r * .55), q(t, y + r * .55), '#ffe2ac'); }
}
