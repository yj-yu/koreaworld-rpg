// Samgwangsa temple on Baegyangsan: great hall, main hall on its terrace, stone pagoda in its walled round
// court, bell pavilion and the U-shaped hall, all in their true places around the car park.
// Published: octagonal pagoda of nine storeys, 1997, base 14.55 m wide, 30 m high. Outlines and angle from OSM
// footprints (ODbL); roof forms, pagoda place and court from aerial views; storeys, balconies, bracket bands, gables,
// porch and colours from visitor photos (Korea Tourism Organization), looked at only.
// Estimated: heights of the halls, bay counts, terrace levels.
import { createLeveled, GLOW, addBox, addPolyFrustum, lathe, ribbon, slab, surface } from '../leveled-kit.mjs';
import { rect, tone, steps } from './kit.mjs';
import { giwaRoof, part, place, post, range, tent, prism, TILE, TILE_ROW } from './shared.mjs';
import { balcony, box4, brackets, storey, GREEN, RED, STONE, STONE2, OCHRE } from './temple.mjs';

const A = -12.6 * Math.PI / 180, PU = 36, PV = -14; // site axes about the main hall, pivot in the car park
const at = (u, v) => [u - PU, v - PV];

/** Tiled slope between two edges given as [x, z] pairs, sagging a little, with lifted ends at the eave. */
function slope({ b, d }, p0, p1, q0, q1, y0, y1, { lift = 0, n = 8, rows = 2.9, sag = .35 } = {}) {
  const f = (u, v) => { const t = u * 2 - 1, g = i => (p0[i] + (p1[i] - p0[i]) * u) * (1 - v) + (q0[i] + (q1[i] - q0[i]) * u) * v; return [g(0), y0 + (y1 - y0) * v - sag * Math.sin(v * Math.PI) + lift * Math.abs(t) ** 5 * (1 - v) ** 2, g(1)]; };
  surface(b, f, n, sag ? 2 : 1, TILE);
  const len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), m = Math.floor(len / rows), ax = [(p1[0] - p0[0]) / len, 0, (p1[1] - p0[1]) / len], up = p => [p[0], p[1] + .1, p[2]];
  const lq = Math.hypot(q1[0] - q0[0], q1[1] - q0[1]), k0 = ((q0[0] - p0[0]) * ax[0] + (q0[1] - p0[1]) * ax[2]);
  for (let i = 1; i < m; i++) { const s = i * len / m, v1 = s < k0 ? s / k0 : s > k0 + lq ? (len - s) / (len - k0 - lq) : 1, P = v => { const l = len + (lq - len) * v; return up(f((s - k0 * v) / l, v)); }; if (v1 > .1) ribbon(d, [P(0), P(v1)], .42, TILE_ROW, { across: ax }); }
  return f;
}

/** Eave edge and painted soffit around a hipped skirt. */
function eave({ b, d }, f, n, wall, y, out) {
  const e = range(n + 1).map(i => f(i / n, 0)), dn = (p, k) => [p[0], p[1] - k, p[2]];
  for (let i = 0; i < n; i++) {
    const [p, q] = [e[i], e[i + 1]], w = k => [wall[0][0] + (wall[1][0] - wall[0][0]) * k / n, y, wall[0][1] + (wall[1][1] - wall[0][1]) * k / n];
    b.pushQuad(0, dn(p, .45), dn(q, .45), q, p, 0x7d5a4a, out);
    b.pushQuad(0, dn(p, .45), dn(q, .45), w(i + 1), w(i), 0x54796b, [0, -1, 0]);
    for (const k of (n > 2 ? [.25, .75] : [])) { const g = p.map((v, j) => v + (q[j] - v) * k), h = w(i + k); ribbon(d, [dn(g, .5), [h[0], h[1] - .06, h[2]]], .26, 0x86594a, { across: out[0] ? [0, 0, 1] : [1, 0, 0] }); }
  }
}

/** Four-sided hip roof (samo) on a rectangle. */
function samo(L, x0, x1, z0, z1, wx, wz, y, top) {
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, c = [[x0, z1], [x1, z1], [x1, z0], [x0, z0]], a = [cx, cz], w = [[cx - wx, cz + wz], [cx + wx, cz + wz], [cx + wx, cz - wz], [cx - wx, cz - wz]], N = [[0, 0, 1], [1, 0, 0], [0, 0, -1], [-1, 0, 0]];
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, f = slope(L, c[i], c[j], a, a, y, top, { lift: .7, n: 2, sag: .5 }); eave(L, f, 2, [w[i], w[j]], y + .7, N[i]); tent(L.b, [0, .4, 1].map(v => { const p = f(0, v); return [p[0], p[1] + .02, p[2]]; }), .55, .35, TILE_ROW); }
  addPolyFrustum(L.b, { cx, cz, y0: top - .1, y1: top + .9, r0: .5, r1: .2, sides: 6, hex: STONE });
}

function pavilion(L, x0, x1, z0, z1, y0, y1, floors, o = 1.6, low = -8, open = [0, 1, 2, 3]) {
  const h = (y1 - 1.1 - y0) / floors, F = box4(x0 + o, x1 - o, z0 + o, z1 - o);
  prism(L.b, rect(x0 + o - .1, x1 - o + .1, z0 + o - .1, z1 - o + .1), low, y0, STONE2);
  for (const [i, e] of F.entries()) { if (!open.includes(i)) continue; for (let k = 0; k < floors; k++) { storey(L, e, 0, e.len, y0 + k * h, y0 + (k + 1) * h, 2, { mural: k > 0, fine: false }); if (k) balcony(L, e, -.9, e.len + .9, y0 + k * h, .95, 5); } brackets(L, e, y1 - 1.1, y1 + .3, 2.4); }
  samo(L, x0, x1, z0, z1, (x1 - x0) / 2 - o, (z1 - z0) / 2 - o, y1, y1 + (x1 - x0) * .36);
}

/** Great hall. Own axes: ridge ends run north-south at both sides, a low roof between them. */
function greatHall(L) {
  const { b, d } = L, E = 16.6, x0 = -31, x1 = 25, z0 = -23, z1 = 30, i = 4, S = E + 2.2, wx0 = -28.2, wx1 = 22.2, wz0 = -20.2, wz1 = 27.2, G = 2.3;
  prism(b, rect(wx0, wx1, wz0, wz1), -8, G, STONE2, { top: null });
  const F = box4(wx0, wx1, wz0, wz1);
  F.forEach((e, k) => {
    const north = k === 2, n = k % 2 ? 10 : 12;
    storey(L, e, 0, e.len, G, 5.1, n, { mural: false, sill: .4, head: .5, fine: false }); storey(L, e, 0, e.len, 5.1, 10, n, { sill: 2.2, fine: north }); storey(L, e, 0, e.len, 10, 14.4, n, { sill: .7, fine: k !== 3 }); brackets(k === 3 ? { b, d: { quad() {}, pushQuad() {} } } : L, e, 14.4, 17.3, 2.7);
    if (k !== 3) for (const c of [2, 3, 6, 9]) { const w = e.len / n; if (c < n) e.quad(b, c * w + .35, c * w + w - .35, 10.8, 13.5, .02, 0xd8c79c, GLOW); }
    if (!north) { balcony(L, e, -1.3, e.len + 1.3, 5.1); balcony(L, e, -1.3, e.len + 1.3, 10); }
  });
  // Skirt with lifted corners, then the ridges behind it.
  const O = [[x0, z1], [x1, z1], [x1, z0], [x0, z0]], I = [[x0 + i, z1 - i], [x1 - i, z1 - i], [x1 - i, z0 + i], [x0 + i, z0 + i]], W = [[wx0, wz1], [wx1, wz1], [wx1, wz0], [wx0, wz0]], N = [[0, 0, 1], [1, 0, 0], [0, 0, -1], [-1, 0, 0]];
  for (let k = 0; k < 4; k++) { const j = (k + 1) % 4, f = slope(L, O[k], O[j], I[k], I[j], E, S, { lift: 1.5, n: 8, sag: .2 }); eave(L, f, 8, [W[k], W[j]], E + .7, N[k]); tent(b, [0, .5, 1].map(v => { const p = f(0, v); return [p[0], p[1] + .02, p[2]]; }), .8, .55, TILE_ROW); }
  slope(L, [13, z0 + i], [-21, z0 + i], [11, -12.5], [-19.5, -12.5], S, E + 5.4, { n: 2, sag: .25 });
  slope(L, [-21, z1 - i], [13, z1 - i], [-19.5, 24.2], [11, 24.2], S, E + 3.3, { n: 2, sag: 0 });
  for (const [z, y] of [[-12.5, E + 5.4], [24.2, E + 3.3]]) tent(b, [[-20, y, z], [11.5, y, z]], .5, .55, 0xaeb0ac);
  const M = 0x55585a, y0 = E + 3.2; for (const s of [-1, 1]) { const z = s < 0 ? -12.4 : 24.1; b.pushQuad(0, [-20, y0, z], [11.5, y0, z], [11.5, y0 + 1.6, 6.5], [-20, y0 + 1.6, 6.5], M, [0, 1, s * .1]); }
  b.pushQuad(0, [-20, y0, -12.4], [11.5, y0, -12.4], [11.5, E + 5.4, -12.4], [-20, E + 5.4, -12.4], 0x8a8c88, [0, 0, 1]);
  for (let x = -18; x < 11; x += 4.6) for (const s of [-1, 1]) ribbon(d, [[x, y0 + .04, s < 0 ? -12.2 : 24], [x, y0 + 1.64, 6.5]], .1, 0x46494b, { across: [1, 0, 0] });
  for (const [r, a, c] of [[-24, x0 + i, -19], [15.6, 10.6, x1 - i]]) {
    const R = E + 6.6, za = z0 + i - .6, zb = z1 - i + .6;
    slope(L, [a - .4, za], [a - .4, zb], [r, za], [r, zb], S - .1, R, { n: 2, sag: .4 }); slope(L, [c + .4, zb], [c + .4, za], [r, zb], [r, za], S - .1, R, { n: 2, sag: .4 });
    tent(b, [[r, R + .4, za - .1], [r, R, za + 5], [r, R, zb - 5], [r, R + .4, zb + .1]], .5, .7, TILE_ROW);
    for (const [z, s] of [[za, -1], [zb, 1]]) {
      b.pushTri(0, [a, S - .1, z - s * .7], [c, S - .1, z - s * .7], [r, R - .3, z - s * .7], 0x96452f, [0, 0, s]);
      for (const q of [a - .4, c + .4]) { b.pushQuad(0, [q, S - .5, z], [q, S, z], [r, R, z], [r, R - .6, z], 0x5d7f70, [0, 0, s]); tent(b, [[q, S + .05, z - s * .25], [(q + r) / 2, (S + R) / 2 - .35, z - s * .25], [r, R + .1, z - s * .25]], .42, .4, TILE_ROW); }
      for (const [rr, hex] of [[1.15, 0xd8d2c0], [.8, OCHRE]]) b.pushQuad(0, [r - rr, S + 1.75, z - s * (rr > 1 ? .66 : .62)], [r, S + 1.75 - rr, z - s * (rr > 1 ? .66 : .62)], [r + rr, S + 1.75, z - s * (rr > 1 ? .66 : .62)], [r, S + 1.75 + rr, z - s * (rr > 1 ? .66 : .62)], hex, [0, 0, s]);
    }
  }
  // Lower aisles and the four corner pavilions.
  for (const [a, c, za, zb] of [[-39, wx0, -9, 16], [wx1, 34.6, -8, 21.5]]) {
    prism(b, rect(a, c, za, zb), -9, 2.3, STONE2, { top: null }); const e = box4(a, c, za, zb)[a < 0 ? 3 : 1]; for (const y of [2.3, 6]) storey(L, e, 0, e.len, y, y + 3.7, 6, { sill: .9 }); balcony(L, e, 0, e.len, 6, 1.2); brackets(L, e, 9.7, 10.6, 2);
    const o = a < 0 ? a - 1.6 : c + 1.6, w = a < 0 ? a + 3.2 : c - 3.2; slope(L, a < 0 ? [o, za] : [o, zb], a < 0 ? [o, zb] : [o, za], a < 0 ? [w, za] : [w, zb], a < 0 ? [w, zb] : [w, za], 10.4, 12.6, { n: 2 }); slab(b, rect(a < 0 ? w : c * 0 + wx1, a < 0 ? wx0 : w, za, zb), 12.5, 0x77787a);
  }
  pavilion(L, -41.4, -30.8, -19.5, -8.9, 2.3, 12.4, 2, 1.6, -8, [2, 3]); pavilion(L, 25.4, 37.6, -20, -8, 2.3, 12.4, 2, 1.8, -9.5, [1, 2]);
  pavilion(L, 26.5, 37.5, 21.5, 32.5, 2.3, 12.4, 2, 1.6, -9.5, [0, 1]); pavilion(L, -40, -30.6, 16.4, 26, 2.3, 12.4, 2, 1.6, -8, [0, 3]);
  // North porch over the wide stair.
  const pz = -28.4; for (const x of range(6).map(k => -15.5 + k * 5)) { post(b, x, pz, 1.6, 6.9, .34, RED, 6); addPolyFrustum(b, { cx: x, cz: pz, y0: .6, y1: 1.7, r0: .6, r1: .45, sides: 5, hex: STONE }); }
  addBox(b, -16, 10, 6.2, 7, pz - .2, pz + .2, GREEN); addBox(b, -17.4, 11.4, 2, 2.3, pz - .8, wz0, STONE, 0, {});
  part(L, l => giwaRoof(l, { ex: 16, ez: 5.6, rx: 12.6, hx: 13.2, hz: 3.6, eave: 7.2, ridge: 10.4, lift: .7, nx: 6, rows: 1.8, rowW: .34, rise: .3, plain: true, seg: 2 }), 0, -3, -25.2);
  part(L, l => steps(l.b, -13, 13, 0, -.4, 2.3, 9, STONE, .36), Math.PI, -3, pz - .8);
}

/** Main hall: own axes with the long front facing +z. */
function mainHall(L) {
  const { b, d } = L, hx = 13.2, hz = 6.7, f = 2.3, cap = 8;
  prism(b, rect(-hx - 1.8, hx + 1.8, -hz - 1.6, hz + 1.8), -3, f, STONE);
  for (const e of box4(-hx - 1.8, hx + 1.8, -hz - 1.6, hz + 1.8)) { e.bar(b, 0, e.len, f - .3, f + .02, 0, .16, 0xc4c0b6); for (let s = 1.6; s < e.len; s += 3.8) e.quad(d, s, s + .05, .2, f - .35, .012, 0x86827a); for (let k = 0; k <= 3; k++) { const s = k * e.len / 3, p = e.p(s, 0, -.2); addPolyFrustum(d, { cx: p[0], cz: p[2], y0: f, y1: f + 1.05, r0: .2, r1: .16, sides: 4, hex: STONE }); } ribbon(b, [e.p(0, f + .78, -.2), e.p(e.len, f + .78, -.2)], .2, STONE); ribbon(d, [e.p(0, f + .3, -.2), e.p(e.len, f + .3, -.2)], .16, STONE2); }
  steps(b, -3.2, 3.2, hz + 1.8, 0, f, 11, STONE, .34);
  for (const e of box4(-hx, hx, -hz, hz)) {
    const n = e.len > 20 ? 7 : 3, w = e.len / n; e.quad(b, 0, e.len, f, cap, -.1, 0x5f7f72);
    for (let i = 0; i <= n; i++) { const p = e.p(i * w, 0, 0); if (i < n) post(b, p[0], p[2], f, cap, .3, RED, 6); if (i === n) continue;
      e.quad(b, i * w + .5, i * w + w - .5, f + .1, cap - 1.5, -.05, 0x8d4b3c); for (let k = 0; k < 2; k++) { const s = i * w + .6 + k * (w - 1.2) / 2; e.quad(b, s + .06, s + (w - 1.2) / 2 - .06, f + 1.1, cap - 1.65, -.02, 0xc4b48f, i > 1 && i < 5 ? GLOW : 0); e.quad(d, s + (w - 1.2) / 4 - .05, s + (w - 1.2) / 4 + .05, f + 1.1, cap - 1.65, 0, RED); for (const y of [1.8, 2.7]) e.quad(d, s + .06, s + (w - 1.2) / 2 - .06, f + y, f + y + .07, 0, RED); } }
    e.bar(b, -.3, e.len + .3, cap - .9, cap - .3, -.1, .14, GREEN); brackets(L, e, cap - .3, cap + 1.7, 1.9); 
  }
  addBox(b, -1.9, 1.9, cap - .4, cap + .8, hz + 1, hz + 1.12, 0x26302e, 0, { bottom: true }); for (let k = 0; k < 3; k++) addBox(d, -1.35 + k * .95, -.6 + k * .95, cap - .1, cap + .5, hz + 1.12, hz + 1.15, OCHRE);
  giwaRoof(L, { ex: 16.6, ez: 10, rx: 11.2, hx, hz, eave: cap + 1.3, ridge: cap + 8, lift: 1.1, nx: 8, rows: 1.25, gap: 1.6, rowW: .32, rise: .8, ridgeH: .8, soffit: 0x5a8070, rafter: 0x86594a, gable: 0x96452f });
}

function pagoda({ b, d }) {
  const K = 1 / Math.cos(Math.PI / 8), P = (r, i, y) => { const a = Math.PI / 8 + i * Math.PI / 4; return [Math.cos(a) * r * K, y, Math.sin(a) * r * K]; };
  const ring = (r0, y0, r1, y1, hex, to = b) => { for (let i = 0; i < 8; i++) { const a = (i + 1) * Math.PI / 4; to.pushQuad(0, P(r0, i, y0), P(r0, i + 1, y0), P(r1, i + 1, y1), P(r1, i, y1), hex, [Math.cos(a), r0 > r1 + .3 ? 3 : r1 > r0 + .3 ? -3 : 0, Math.sin(a)]); } };
  const S = 0xc9c6bd, D = 0xaaa69b, X = 0x8e8a80;
  const panel = (i, r, f, y0, y1, hex, to = b, o = .03) => { const p = P(r, i, 0), q = P(r, i + 1, 0), a = (i + 1) * Math.PI / 4, n = [Math.cos(a) * o, 0, Math.sin(a) * o], m = t => p.map((v, k) => v + (q[k] - v) * t + n[k]); const [l, h] = [m(.5 - f), m(.5 + f)]; to.pushQuad(0, [l[0], y0, l[2]], [h[0], y0, h[2]], [h[0], y1, h[2]], [l[0], y1, l[2]], hex, n); };
  ring(7.27, -1, 7.27, 2, D); ring(7.27, 2, 7.45, 2.15, S); ring(7.45, 2.15, 4.4, 2.16, S);
  for (let i = 0; i < 8; i++) { for (const s of [0]) panel(i, 7.27, .4, .35, 1.7, 0x989489); const p = P(7.1, i, 0), q = P(7.1, i + 1, 0); addPolyFrustum(b, { cx: p[0], cz: p[2], y0: 2.1, y1: 3.4, r0: .22, r1: .18, sides: 6, hex: S }); if (i % 2) for (const h of [2.5, 3.05]) ribbon(b, [[p[0], h, p[2]], [q[0], h, q[2]]], .2, S); else for (const [u, v] of [[0, .28], [.72, 1]]) ribbon(b, [[p[0] + (q[0] - p[0]) * u, 3, p[2] + (q[2] - p[2]) * u], [p[0] + (q[0] - p[0]) * v, 3, p[2] + (q[2] - p[2]) * v]], .3, S); }
  ring(4.4, 2.1, 4.4, 3.9, S); for (let i = 0; i < 8; i++) for (const o of [.03]) { panel(i, 4.4, .42, 2.5, 3.6, X, b, o); panel(i, 4.4, .12, 2.6, 3.5, S, d, .1); }
  ring(4.4, 3.9, 4.75, 4.15, D); ring(4.75, 4.15, 4.75, 4.4, S); ring(4.75, 4.4, 3.1, 4.7, S);
  let y = 4.6, r = 2.75; const H = [4.1, 3, 2.7, 2.45, 2.25, 2.1, 1.95, 1.8, 1.65];
  H.forEach((h, k) => {
    const body = y + h * .66, e = r + .95 - k * .04, up = .3;
    ring(r, y, r, body, S); ring(r, body, r + .5, body + .22, D);
    for (let i = 0; i < 8; i++) {
      if (k < 7) { panel(i, r, .34, y + .28, body - .22, X, d); if (k < 5) { panel(i, r, .15, y + .4, body - .5, S, d, .1); panel(i, r, .07, body - .62, body - .36, S, d, .12); } }
      const c0 = P(e, i, body + .4), c1 = P(e, i + 1, body + .4), a0 = P(r + .5, i, body + .22), a1 = P(r + .5, i + 1, body + .22), hi = p => [p[0], p[1] + .24, p[2]], z0 = P(r - .1, i, y + h), z1 = P(r - .1, i + 1, y + h), n = [c0[0] + c1[0], 0, c0[2] + c1[2]];
      b.pushQuad(0, a0, a1, c1, c0, D, [0, -1, 0]); b.pushQuad(0, c0, c1, hi(c1), hi(c0), 0xd2cfc6, n); b.pushQuad(0, hi(c0), hi(c1), z1, z0, S);
      if (k < 6) for (const p of [c0]) { const q = 1.06; d.pushTri(0, hi(p), [p[0] * q, p[1] + .5, p[2] * q], [p[0] * .8, p[1] + .5, p[2] * .8], S); }
    }
    y += h; r -= .2;
  });
  lathe(b, 0, 0, [[1, y], [.9, y + .4], [.45, y + .6]], S, { sides: 8 }); lathe(b, 0, 0, [[.4, y + .6], [.5, y + .9], [.25, y + 1.2], [.38, y + 1.6], [.15, y + 2.1], [0, 30]], 0xb39243, { sides: 6 });
}

export function build() {
  const L = createLeveled({ flat: true, seed: 63, emissive: [1, .76, .45], matte: { rough: .82, metal: 0 } }), { b, d } = L, T = 7.2;
  // Terrace of the main hall and the pagoda court with its curved wall of panels under a tiled cap.
  const ring = [[-13, 18], [14, 18], [14, -14], [16, -16], [16, -40], [10, -48], [-2, -51], [-13, -46], [-17, -36], [-17, -26], [-13, -17]].map(p => at(...p));
  prism(b, ring, -3, T, STONE2, { top: 0xaba79c });
  const c = at(4, -31.5), R = 17.5, W = 10, aw = i => Math.PI * (.72 + 1.02 * i / W);
  for (let i = 0; i < W; i++) { const [p, q] = [i, i + 1].map(k => [c[0] + Math.cos(aw(k)) * R, c[1] + Math.sin(aw(k)) * R]), m = [c[0] - p[0], 0, c[1] - p[1]], k = (v, s) => [c[0] + (v[0] - c[0]) * s, c[1] + (v[1] - c[1]) * s], V = (v, y) => [v[0], y, v[1]];
    b.pushQuad(0, V(p, T), V(q, T), V(q, T + 3.2), V(p, T + 3.2), 0xb3a9a4, m); b.pushQuad(0, V(k(p, 1.05), T - 4), V(k(q, 1.05), T - 4), V(k(q, 1.05), T + 3.2), V(k(p, 1.05), T + 3.2), STONE2, m.map(v => -v));
    b.pushQuad(0, V(k(p, .955), T + 3.1), V(k(q, .955), T + 3.1), V(k(q, 1.02), T + 3.8), V(k(p, 1.02), T + 3.8), TILE, [m[0], 9, m[2]]); b.pushQuad(0, V(k(p, 1.09), T + 3.1), V(k(q, 1.09), T + 3.1), V(k(q, 1.02), T + 3.8), V(k(p, 1.02), T + 3.8), TILE, [-m[0], 9, -m[2]]);
    const [g, h] = [k(p, .99), k(q, .99)]; b.pushQuad(0, V([g[0] + (h[0] - g[0]) * .1, g[1] + (h[1] - g[1]) * .1], T + .7), V([g[0] + (h[0] - g[0]) * .9, g[1] + (h[1] - g[1]) * .9], T + .7), V([g[0] + (h[0] - g[0]) * .9, g[1] + (h[1] - g[1]) * .9], T + 2.7), V([g[0] + (h[0] - g[0]) * .1, g[1] + (h[1] - g[1]) * .1], T + 2.7), 0x958b86, m); }
  part(L, pagoda, 0, ...c, T);
  part(L, mainHall, -Math.PI / 2, ...at(-.8, 0), T);
  // Stone rail at the terrace edge and the stair down to the car park.
  part(L, l => { steps(l.b, -4, 4, 0, 1.5, T, 17, STONE, .6); for (const s of [-1, 1]) { ribbon(l.b, [[s * 4.3, T + .9, 0], [s * 4.3, 2.4, 10.4]], .25, STONE); for (const t of range(4)) addBox(l.d, s * 4.3 - .16, s * 4.3 + .16, T - t * 1.7 - 1, T + 1.1 - t * 1.7, t * 3.1 - .16, t * 3.1 + .16, STONE); } }, -Math.PI / 2, ...at(16, -24));
  for (const [p, q] of [[[14, 18], [14, -14]], [[16, -29], [16, -40]]]) { const [g, h] = [at(...p), at(...q)], n = Math.round(Math.hypot(h[0] - g[0], h[1] - g[1]) / 4); for (const y of [.45, .9]) ribbon(b, [[g[0], T + y, g[1]], [h[0], T + y, h[1]]], .2, STONE); for (const i of range(n + 1)) { const x = g[0] + (h[0] - g[0]) * i / n, z = g[1] + (h[1] - g[1]) * i / n; addBox(d, x - .14, x + .14, T, T + 1.15, z - .14, z + .14, STONE); } }
  for (const [u, v] of [[12.5, -20], [12.5, -28.5]]) { const [x, z] = at(u, v); lathe(b, x, z, [[.9, T], [.9, T + .4], [.5, T + .6], [.4, T + 1.5], [.75, T + 1.8], [.75, T + 2], [.5, T + 2.05], [.5, T + 2.7], [1, T + 2.8], [.3, T + 3.3], [0, T + 3.7]], 0xcac7be, { sides: 6, hard: true }); }
  part(L, greatHall, 0, ...at(42.4, 48.1));
  { const [x, z] = at(30.5, -32); pavilion(L, x - 7, x + 7, z - 7.6, z + 7.6, 2, 11.6, 2); }
  // U-shaped hall: two wings and the bar between them.
  const y = 5.2, h = 3.7, wing = (len, hw, side) => l => { const F = box4(-len / 2 + 2, len / 2 - 2, -hw + 1.8, hw - 1.8); prism(l.b, rect(-len / 2 + 1.9, len / 2 - 1.9, -hw + 1.7, hw - 1.7), -9, y, STONE2, { top: null }); F.forEach((e, k) => { if (!side.includes(k)) return; const n = Math.round(e.len / 5.6); for (const f of range(3)) { storey(l, e, 0, e.len, y + f * h, y + f * h + h, n, { mural: f > 0, fine: f === 2 && k !== 2 }); if (f && k === 1 || f === 2 && k !== 2) balcony(k === 1 ? l : { b: l.b, d: { buckets: 0, pushQuad() {} } }, e, k ? 0 : .5, e.len - .5, y + f * h, 1.2); } brackets(k === 2 ? { b: l.b, d: { pushQuad() {} } } : l, e, y + 3 * h, y + 3 * h + 1.3, 4); }); giwaRoof(l, { ex: len / 2, ez: hw, rx: len / 2 - 4.5, hx: len / 2 - 2, hz: hw - 1.8, eave: y + 3 * h + .7, ridge: y + 3 * h + 6, lift: .8, nx: 4, rows: 3.4, rowW: .55, gap: 1e3, rise: .5, plain: true, seg: 2, gable: 0x96452f }); };
  part(L, wing(46, 8, [0, 1, 2]), Math.PI / 2, ...at(33.2, -70)); part(L, wing(46, 8, [0, 1, 2]), Math.PI / 2, ...at(61.8, -70));
  part(L, wing(45, 8, [0, 1, 2, 3]), 0, ...at(47.5, -91.5));
  place(L, A);
  return L;
}
export const PARTS = { greatHall, mainHall, pagoda, pav: L => pavilion(L, 0, 12, 0, 12, 0, 10, 2) };
