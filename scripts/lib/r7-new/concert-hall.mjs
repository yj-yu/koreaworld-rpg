// Tongyeong International Concert Hall on its hill by the sea: two halls under folded metal roofs, banded pale stone walls.
// Roof corners, folds, decks and wall lines read off an aerial view (moved back for its lean); prows, glass end, ribbon
// windows and the link read off public tourism photographs. Estimated: all heights, the sea side and the rear openings.
import { ShapeUtils, Vector2 } from 'three';
import { addBox, addPolyFrustum, createLeveled, GLASS, GLOW } from '../leveled-kit.mjs';
import { plane, lamp } from './parts.mjs';
import { tone } from './hanok.mjs';

export const SITE = { lat: 34.8260, lon: 128.4402, near: 1800, dem: 27.5, name: '통영국제음악당', nameEn: 'Tongyeong International Concert Hall', gu: '경남 통영시',
  notes: 'Roof corners, fold lines, decks and wall lines follow an aerial view corrected for its lean; prows, glass end, ribbon windows and the glazed link were compared with public tourism photographs. Heights, the sea side and rear openings are estimated.',
  note: '통영 바닷가 언덕에 선 통영국제음악당의 날개처럼 접힌 금속 지붕 두 채와 띠창을 두른 밝은 돌벽, 유리 연결 다리를 옮겼습니다.' };
export const POLY = [[-66.5, 55], [-18, 69.5], [42.5, 9.5], [40, -8], [27, -34], [30.5, -82], [27, -88], [3.5, -94], [-11, -91], [-24.5, -35], [-31, -4], [-53, 21], [-61, 30]];

const STONE = 0xd2cbbd, STONE2 = 0xbdb5a5, HALL = 0xb5aa95, ROOF = 0x9aa19f, ROOF2 = 0x8b9391, UNDER = 0xa6a59c, GL = 0x64838f, MUL = 0x6d787b, DECK = 0xa9a08d, DARK = 0x3a4447;
const flat = (B, poly, y, hex, up = 1) => { const V = poly.map(p => new Vector2(...p)); for (const t of ShapeUtils.triangulateShape(V, [])) { const [a, b, c] = t.map(i => [poly[i][0], typeof y === 'function' ? y(poly[i]) : y, poly[i][1]]); B.pushTri(0, a, b, c, hex, [0, up, 0]); } };
const nrm = (a, b, c) => { const u = b.map((x, i) => x - a[i]), v = c.map((x, i) => x - a[i]); let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; if (n[1] < 0) n = n.map(x => -x); const l = Math.hypot(...n); return n.map(x => x / l); };
const mix = (p, q, t) => p.map((x, i) => x + (q[i] - x) * t);

// main roof: W and E corners are the high prows, the middle folds down; small hall the same with a single valley
const P1 = [-47, 30.5, 37], P2 = [-26, 21.8, 57], P3 = [36, 29, -2.6], P4 = [14, 21.8, -23.6], F1 = [-20.5, 19.8, 10.6], F2 = [15, 20, 17.6], F3 = [-4, 20.6, 36.5];
const N1 = [-10, 15.5, -36.5], N2 = [13.5, 19, -34], N3 = [20, 12.6, -65.5], N4 = [26, 15.8, -86.5], N5 = [4, 18.6, -91.5], N6 = [-2.8, 12.2, -68.5];
const MAIN = [[P4, P3, F2], [P4, F2, F1], [F1, F2, F3], [F1, F3, P2], [F1, P2, P1]], NORTH = [[N1, N2, N3], [N1, N3, N6], [N6, N3, N4], [N6, N4, N5]];
/** Height of a folded roof above a plan point. */
const over = (T, [x, z]) => { let best = null, far = 1e9; for (const [a, b, c] of T) { const D = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]), u = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / D, v = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / D, w = 1 - u - v, m = Math.max(0, -u, -v, -w); if (m < far) far = m, best = u * a[1] + v * b[1] + w * c[1]; } return best; };
/** Folded metal roof: sheets with standing seams, thick pale fascia, sheeted underside. */
function folded(L, T, rim, seamDir) {
  const th = 1.05, dn = (p, k = th) => [p[0], p[1] - k, p[2]];
  T.forEach(([a, b, c], i) => { const n = nrm(a, b, c); L.b.pushTri(0, a, b, c, tone(ROOF, [1.04, .95, 1.02, .97, 1.06][i]), n); const cx = [0, 1, 2].map(j => (a[j] + b[j] + c[j]) / 3); L.b.pushTri(0, dn(a), dn(b), dn(c), tone(UNDER, [1.03, .94, 1, .96, 1.05][i]), n.map(x => -x));
    // seams: parallel lines across each sheet
    const [dx, dz] = seamDir, pr = p => p[0] * -dz + p[2] * dx, vs = [a, b, c], q = vs.map(pr), lo = Math.min(...q), hi = Math.max(...q);
    for (let v = Math.ceil(lo / 1.5) * 1.5; v < hi; v += 1.5) { const h = []; for (let k = 0; k < 3; k++) { const A = vs[k], B = vs[(k + 1) % 3], u = q[k], w = q[(k + 1) % 3]; if ((u - v) * (w - v) < 0) h.push(mix(A, B, (v - u) / (w - u))); } if (h.length < 2) continue;
      for (const [y, s, hex] of [[.03, 1, ROOF2], ...(Math.round(v / 1.5) % 2 ? [] : [[-th - .03, -1, tone(UNDER, .86)]])]) { const o = (p, k) => [p[0] - dz * k, p[1] + y, p[2] + dx * k]; L.d.pushQuad(0, o(h[0], -.07), o(h[0], .07), o(h[1], .07), o(h[1], -.07), hex, n.map(x => x * s)); } } });
  rim.forEach((a, i) => { const b = rim[(i + 1) % rim.length], e = plane([a[0], a[2]], [b[0], b[2]]); L.b.pushQuad(0, dn(a), dn(b), b, a, 0xb4b9b6, e.n); L.d.pushQuad(0, e.P(0, a[1] - .32, .02), e.P(e.len, b[1] - .32, .02), e.P(e.len, b[1] - .22, .02), e.P(0, a[1] - .22, .02), ROOF2, e.n); });
}
/** Walls of the inner hall, reaching up to the folded roof. */
function drum(L, T, poly, y0, hex) {
  poly.forEach((p, i) => { const q = poly[(i + 1) % poly.length], e = plane(p, q), m = Math.ceil(e.len / 4), at = s => { const r = e.P(s, 0); return over(T, [r[0], r[2]]) - 1; };
    for (let k = 0; k < m; k++) { const s = e.len * k / m, t = e.len * (k + 1) / m; L.b.pushQuad(0, e.P(s, y0), e.P(t, y0), e.P(t, at(t)), e.P(s, at(s)), hex, e.n); L.d.pushQuad(0, e.P(s, y0, .02), e.P(s + .05, y0, .02), e.P(s + .05, at(s), .02), e.P(s, at(s), .02), tone(hex, .84), e.n); }
    for (let y = y0 + 1.6; y < at(0) && y < at(e.len) && y < at(e.len / 2); y += 1.6) e.quad(L.d, 0, e.len, y, y + .05, .02, tone(hex, .84)); });
}
/** Ribbon window that steps up or down along the wall. pts: [s, y] of its sill. */
function ribbon(L, e, pts, h, lit = false) {
  for (let i = 0; i + 1 < pts.length; i++) { const [s0, y0] = pts[i], [s1, y1] = pts[i + 1], Q = (o, a, b, hex, k) => L.b.pushQuad(k, e.P(s0, y0 + a, o), e.P(s1, y1 + a, o), e.P(s1, y1 + b, o), e.P(s0, y0 + b, o), hex, e.n);
    Q(.03, 0, h, GL, GLASS); if (lit) Q(.045, h - .28, h - .06, 0xf3e0b4, GLOW); Q(.2, -.18, 0, 0xe3ddd0, 0); Q(.2, h, h + .16, STONE2, 0);
    const sl = (y1 - y0) / (s1 - s0), m = Math.max(1, Math.round((s1 - s0) / 1.7)); for (let k = 0; k <= m; k++) { const s = s0 + (s1 - s0) * k / m, y = y0 + sl * (s - s0); e.quad(L.d, s - .05, s + .05, y, y + h, .06, k % 4 ? MUL : 0xc4beb0); } }
}
/** Tall glazing with a grid. */
function curtain(L, e, s0, s1, y0, y1, { dx = 2, dy = 1.75, lit = 0 } = {}) {
  e.quad(L.b, s0, s1, y0, y1, .03, GL, GLASS); if (lit) e.quad(L.b, s0, s1, y0 + lit, y0 + lit + .4, .05, 0xf0dcae, GLOW);
  const n = Math.round((s1 - s0) / dx), m = Math.round((y1 - y0) / dy); for (let i = 0; i <= n; i++) { const s = s0 + (s1 - s0) * i / n; e.quad(i % 3 ? L.d : L.b, s - .05, s + .05, y0, y1, .1, MUL); } for (let i = 1; i < m; i++) { const y = y0 + (y1 - y0) * i / m; e.quad(L.d, s0, s1, y - .04, y + .04, .09, MUL); }
}
const joints = (L, e, y0, y1, s0 = 0, s1 = e.len) => { for (let y = y0; y < y1; y += 1.25) e.quad(L.d, s0, s1, y, y + .035, .015, STONE2); for (let s = s0 + 2.5; s < s1; s += 2.5) e.quad(L.d, s, s + .035, y0, y1, .014, STONE2); };
const rail = (L, p, q, y) => { const e = plane(p, q); for (const h of [.55, 1.1]) e.quad(L.d, 0, e.len, y + h - .05, y + h, 0, 0x7d8688), plane(q, p).quad(L.d, 0, e.len, y + h - .05, y + h, 0, 0x7d8688); for (let s = 0; s <= e.len; s += 2.4) e.quad(L.d, s, s + .06, y, y + 1.1, 0, 0x7d8688); };

export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .8, metal: .05 }, glass: { color: 0x64838f, rough: .16, metal: .15 }, emissive: [1, .84, .56] }), { b, d } = L, DN = -9;
  // ---- main hall
  const A = [-64.5, 53.5], B = [-18.5, 67], C = [40, 9], D = [36, -4.5], E = [15, -21], G = [-12, -21], H = [-28.5, -3.5], I = [-51.5, 23], J = [-59.5, 31], S1 = [-4.5, 53.1], S2 = [-10.5, 45], S3 = [33, 2.5], T = 15.5, TS = 11;
  const w = (p, q, y1, y0 = DN, hex = STONE) => { const e = plane(p, q); e.quad(b, 0, e.len, y0, y1, 0, hex); return e; };
  const cope = (p, q, y) => { const e = plane(p, q); e.bar(b, 0, e.len, y - .05, y + .3, -.5, .06, 0xe0dace); e.quad(b, 0, e.len, y - .6, y + .3, -.5, STONE2); };
  // south-west front: ground floor glazing between piers, two stepped ribbons, high parapet
  let e = w(A, B, T); joints(L, e, -2, T - .4); for (let i = 0; i < 6; i++) { const s = 2.5 + i * 7.4; curtain(L, e, s, s + 5.6, -2.6, 1.5, { dx: 1.4, dy: 2, lit: 0 }); e.bar(b, s - .3, s + 5.9, 1.5, 1.8, 0, .3, 0xe3ddd0); }
  e.bar(b, 0, e.len, 2.6, 2.8, 0, .14, 0xe3ddd0, { ends: false }); ribbon(L, e, [[1, 4.4], [18, 4.4], [20.5, 5.6], [30, 5.6], [32, 4.6], [47.9, 4.6]], 1.5); ribbon(L, e, [[1, 9], [22, 9], [24.5, 10.2], [36, 10.2], [38, 9.4], [47.9, 9.4]], 1.5, true);
  // sea side
  e = w(B, S1, T); joints(L, e, -2, T - .4); ribbon(L, e, [[0, 4.6], [19.4, 4.6]], 1.5); ribbon(L, e, [[0, 9.4], [19.4, 9.4]], 1.5, true);
  e = w(S1, C, TS); joints(L, e, -3, TS - .4); ribbon(L, e, [[0, 4.6], [24, 4.6], [26, 3.2], [58, 3.2]], 1.5); ribbon(L, e, [[2, 7.9], [30, 7.9], [32, 7], [58, 7]], 1.4); 
  w(S1, S2, T, TS - .5); e = w(S2, S3, T, TS - .5, HALL); curtain(L, e, 4, 54, TS + .3, T - .7, { dx: 2.2, dy: 1.8 });
  flat(b, [S2, S1, C, D, S3], TS, 0x8a9088); cope(S1, C, TS); cope(C, D, TS); for (const [p, q] of [[[5, 41], [2, 37]], [[13, 33], [10, 29]]]) { const f = plane(p, q); f.bar(b, 0, f.len, TS, TS + 1, -.3, .3, 0xd9d2c4); }
  // east end over the upper court: stone base, tall glass, stone band
  const CY = 4.2; e = w(C, D, TS); joints(L, e, -3, TS - .3); w(D, S3, T, TS - .5);
  e = w(D, E, T); curtain(L, e, 1.2, e.len - .2, CY + .1, CY + 3.2, { dx: 1.8, lit: 2.6 }); e.bar(b, 0, e.len, CY + 3.2, CY + 4.5, 0, .7, STONE); curtain(L, e, .4, e.len, CY + 4.5, T - 1.4, { dx: 1.8 }); e.bar(b, 0, e.len, T - 1.4, T, 0, .5, STONE); for (const s of [6, 13, 20]) e.bar(b, s, s + 1.2, CY, CY + 3.2, 0, .5, STONE);
  e = w(E, G, T); curtain(L, e, 0, e.len - 1, CY + .1, CY + 3.2, { dx: 1.8, lit: 2.6 }); e.bar(b, 0, e.len, CY + 3.2, CY + 4.5, 0, .7, STONE); curtain(L, e, 0, e.len - 1, CY + 4.5, T - 1.4, { dx: 1.8 }); e.bar(b, 0, e.len, T - 1.4, T, 0, .5, STONE);
  // road side: glass box in a stone frame, then the blank stone flank
  e = w(G, H, T); curtain(L, e, 1.4, e.len - 1.4, .5, T - 1.6, { dx: 1.9, lit: 0 }); for (const [a, c] of [[0, 1.4], [e.len - 1.4, e.len]]) e.bar(b, a, c, DN, T, 0, .5, STONE); e.bar(b, 0, e.len, T - 1.6, T, 0, .5, STONE); e.bar(b, 1.4, e.len - 1.4, 5.2, 5.9, 0, .3, STONE);
  e = w(H, I, T); joints(L, e, -3, T - .4); ribbon(L, e, [[3, 4.4], [14, 4.4], [16, 5.4], [32, 5.4]], 1.5); ribbon(L, e, [[3, 9], [20, 9], [22, 10], [32, 10]], 1.5, true); e = w(I, J, T); joints(L, e, -3, T - .4); e = w(J, A, T); joints(L, e, -3, T - .4); ribbon(L, e, [[3, 4.4], [22, 4.4]], 1.5); ribbon(L, e, [[3, 9], [22, 9]], 1.5, true);
  flat(b, [A, B, S1, S2, S3, D, E, G, H, I, J], T - .3, DECK); for (const [p, q] of [[A, B], [B, S1], [H, I], [I, J], [J, A], [G, H]]) cope(p, q, T);
  rail(L, D, E, T); rail(L, E, G, T); rail(L, S1, S2, T); rail(L, S2, S3, T);
  drum(L, MAIN, [[-37, 34], [-24, 47.5], [24, 1], [11, -11.5]], T - .3, HALL);
  for (const [x, z] of [[17, -16], [23, -11], [29, -6.5], [-41, 38], [-34, 45], [-28, 51.5]]) addPolyFrustum(b, { cx: x, cz: z, y0: T - .3, y1: over(MAIN, [x, z]) - .9, r0: .42, r1: .42, sides: 7, hex: 0xb9bab4, capTop: false });
  addBox(b, -19, -10, T - .3, T + 5.2, -11, -4, HALL); addBox(d, -19.1, -9.9, T + 5.2, T + 5.4, -11.1, -3.9, 0xd9d2c4);
  folded(L, MAIN, [P1, P2, F3, F2, P3, P4, F1], [.72, -.69]);
  // dark latticed panel in the south fold
  { const O = p => { const y = over(MAIN, p); return [p[0], y + .09, p[1]]; }, q = [[-39.5, 36.8], [-26.2, 53.2], [-13, 39.6]], c = q.map(O); b.pushTri(0, ...c, DARK, nrm(...c)); for (let i = 1; i < 9; i++) { const t = i / 9; for (const [m, n, k] of [[0, 1, 2], [2, 1, 0]]) { const p = mix(q[m], q[n], t), r = mix(q[m], q[k], t), u = O(p), v = O(r); u[1] += .03; v[1] += .03; const e2 = plane(p, r), f = x => [x[0] + e2.n[0] * .1, x[1], x[2] + e2.n[2] * .1]; d.pushQuad(0, u, v, f(v), f(u), 0x8d9695, [0, 1, 0]); } } }
  // ---- small hall
  const a1 = [-22.5, -35], a2 = [-13, -33.5], a3 = [-10, -38], a4 = [14, -36.5], a5 = [21, -34], a6 = [28.5, -80], a7 = [24, -84.5], a8 = [4, -89.5], a9 = [-9.5, -88.5], TN = 10;
  e = w(a9, a1, TN); joints(L, e, -5, TN - .4); ribbon(L, e, [[2, .6], [20, .6], [22, 1.6], [53, 1.6]], 1.5); ribbon(L, e, [[2, 5.4], [30, 5.4], [32, 6.3], [53, 6.3]], 1.5, true);
  e = w(a1, a2, TN); joints(L, e, -3, TN - .4); w(a2, a3, TN); e = w(a3, a4, TN); curtain(L, e, .5, e.len - .5, CY + .1, CY + 3, { dx: 1.8, lit: 2.5 }); e.bar(b, 0, e.len, CY + 3, TN, 0, .6, STONE); for (const s of [6, 13, 19]) e.bar(b, s, s + 1, CY, CY + 3, 0, .5, STONE);
  e = w(a4, a5, TN); joints(L, e, -3, TN - .4); e = w(a5, a6, TN); joints(L, e, -5, TN - .4); ribbon(L, e, [[3, 5], [22, 5], [24, 4], [44, 4]], 1.5); w(a6, a7, TN); e = w(a7, a8, TN); joints(L, e, -5, TN - .4); w(a8, a9, TN);
  const NP = [a1, a2, a3, a4, a5, a6, a7, a8, a9]; flat(b, NP, TN - .25, DECK); NP.forEach((p, i) => cope(p, NP[(i + 1) % 9], TN));
  drum(L, NORTH, [[-4, -45], [10.5, -43], [20, -80], [6.5, -83.5]], TN - .25, HALL); addBox(b, -19.5, -11.5, TN - .3, TN + 1.6, -48, -39, STONE); for (const [x, z] of [[-6, -39.5], [2, -38.5], [10, -38]]) addPolyFrustum(b, { cx: x, cz: z, y0: TN - .3, y1: over(NORTH, [x, z]) - .9, r0: .35, r1: .35, sides: 7, hex: 0xb9bab4, capTop: false });
  folded(L, NORTH, [N1, N2, N3, N4, N5, N6], [.24, -.97]);
  // ---- upper court between the halls, glazed link, sea-side retaining wall
  const ct = [[-13, -33.5], [-8, -21], [15, -21], [36, -4.5], [38.5, -9], [27, -26], [21, -34], [14, -36.5], [-10, -38]]; flat(b, ct, CY, 0xb7ae9d); for (const [p, q] of [[[38.5, -9], [27, -26]], [[27, -26], [21, -34]], [[36, -4.5], [38.5, -9]]]) { e = w(p, q, CY + .4, DN); joints(L, e, -4, CY); plane(q, p).quad(b, 0, e.len, CY, CY + .4, 0, STONE); }
  for (let x = -6; x < 24; x += 3) d.pushQuad(0, [x, CY + .02, -23], [x + .08, CY + .02, -23], [x + .08, CY + .02, -34], [x, CY + .02, -34], 0x978f80, [0, 1, 0]);
  const l1 = [-22, -34.6], l2 = [-15, -17.8], l3 = [-10, -21], l4 = [-15.5, -34], ly = CY + .2, lt = 9.2; for (const [p, q] of [[l1, l2], [l3, l4]]) { e = plane(p, q); e.quad(b, 0, e.len, ly - .9, ly, .05, STONE); curtain(L, e, 0, e.len, ly, lt - .6, { dx: 1.5, dy: 1.6, lit: 1.4 }); e.bar(b, 0, e.len, lt - .6, lt, 0, .3, 0xcfd2cd); } flat(b, [l1, l2, l3, l4], lt, 0x7d8a8d); flat(b, [l1, l2, l3, l4], ly - .9, STONE2, -1);
  for (const [x, z] of [[-16.5, -23], [-18.5, -29]]) addPolyFrustum(b, { cx: x, cz: z, y0: DN, y1: ly - .9, r0: .4, r1: .4, sides: 7, hex: 0xb9bab4, capTop: false });
  for (const [x, z] of [[4, -29], [20, -25]]) lamp(L, x, z, 4, CY);
  return L;
}
export const COLL = () => [{ pts: [[-64.5, 53.5], [-18.5, 67], [40, 9], [36, -4.5], [15, -21], [-12, -21], [-28.5, -3.5], [-51.5, 23], [-59.5, 31]], h: 15 }, { pts: [[-22.5, -35], [21, -34], [28.5, -80], [24, -84.5], [4, -89.5], [-9.5, -88.5]], h: 10 }];
