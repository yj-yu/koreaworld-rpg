// Football ground in Goseong-dong. Own frame: u across the pitch (east), v along it (south).
import { createLeveled, slab, edge, ribbon, tube, addBox } from '../leveled-kit.mjs';
import { turn, even, lerp } from './util.mjs';

export const ANGLE = 13.5 * Math.PI / 180;
const CV = 6, ROOF = [0xc3cccf, 0x98a4a9, 0xadb8bc], CLEAR = 0x6d9db2, SUN = 0x2b3038, WHITE = 0xd3d5d3, CONC = 0xa3a39e, SEAT = 0x68a3b8, NAVY = 0x343d58, TURF = 0x6c7a45;

/** Rounded rectangle, clockwise from the middle of the south side; n points a corner. */
function round(hu, hv, r, n) {
  const p = []; for (const [cu, cv, a] of [[-hu + r, hv - r, 90], [-hu + r, -hv + r, 180], [hu - r, -hv + r, 270], [hu - r, hv - r, 0]]) for (let i = 0; i <= n; i++) { const t = (a + 90 * i / n) * Math.PI / 180; p.push([cu + Math.cos(t) * r, CV + cv + Math.sin(t) * r]); }
  return p;
}
const loop = (pts, n) => even([...pts, pts[0]], n);

export function footballGround() {
  const L = createLeveled({ flat: 'all', matte: { rough: .62, metal: .08 } }), { b, d } = L;
  // Folded metal roof: fourteen inner corners, each with a ridge out to the eaves, valleys between.
  const K = 14, S = 10, outer = loop(round(67, 88, 36, 14), K * S);
  let from = 0, best = 1e9; outer.forEach((p, i) => { const q = Math.hypot(p[0] + 6.7, p[1] - 92); if (i < K * S && q < best) { best = q; from = i; } });
  const eave = i => { const k = ((i - from) % (K * S) + K * S) % (K * S) % S, t = k < S * .62 ? k / (S * .62) : (S - k) / (S * .38), p = outer[((i % (K * S)) + K * S) % (K * S)]; return [p[0], 17.2 + 1.9 * t, p[1]]; };
  const oval = a => { const c = Math.cos(a), s = Math.sin(a), r = (Math.abs(c / 52.5) ** 2.45 + Math.abs(s / 68.5) ** 2.45) ** (-1 / 2.45); return [c * r, CV + s * r]; };
  const inn = Array.from({ length: K }, (_, k) => { const p = outer[(from + k * S + Math.round(S * .62)) % (K * S)], [u, v] = oval(Math.atan2((p[1] - CV) / 1.31, p[0]) ); return [u, 23, v]; });
  const rim = []; // eaves of the opaque part along the clear band
  for (let k = 0; k < K; k++) {
    const I = inn[k], J = inn[(k + 1) % K], a = from + k * S, m = a + Math.round(S * .62), z = a + S;
    for (let i = a; i < z; i++) b.pushTri(0, eave(i), eave(i + 1), I, ROOF[i < m ? 0 : 1]);
    const E = eave(z); let prev = I; const a0 = Math.atan2(I[2] - CV, I[0]); let a1 = Math.atan2(J[2] - CV, J[0]); while (a1 < a0 - Math.PI) a1 += 2 * Math.PI; while (a1 > a0 + Math.PI) a1 -= 2 * Math.PI;
    for (let q = 1; q <= 4; q++) { const [u, v] = q < 4 ? oval(lerp(a0, a1, q / 4)) : [J[0], J[2]], P = [u, 23, v]; b.pushTri(0, prev, P, E, ROOF[2]); rim.push(prev); prev = P; }
    // Solar panels on the five folds round the south end.
    if (k >= K - 3 || k <= 1) {
      const c = [0, 1, 2].map(n => (I[n] + J[n] + E[n]) / 3), sh = p => p.map((x, n) => lerp(c[n], x, .8) + (n === 1 ? .35 : 0)), fan = [...rim.slice(-4), J].map(sh), e = sh(E), mid = (p, t) => p.map((x, n) => lerp(x, e[n], t) + (n === 1 ? .04 : 0));
      for (let q = 0; q < 4; q++) b.pushTri(0, fan[q], fan[q + 1], e, SUN);
      for (let q = 1; q < 7; q++) ribbon(d, fan.map(p => mid(p, q / 7)), .14, 0x7d858c, { across: [0, 0, 1] });
      for (let q = 0; q < 5; q++) ribbon(d, [mid(fan[q], 0), mid(fan[q], .97)], .14, 0x7d858c, { across: [1, 0, 0] });
    }
  }
  for (let i = 0; i < K * S; i += 2) { const p = eave(i), q = eave(i + 2); b.pushQuad(0, [p[0], p[1] - .9, p[2]], [q[0], q[1] - .9, q[2]], q, p, 0x8f999d); }
  // Clear sheets from the opaque edge in to the straight sided opening.
  const open = p => { const a = Math.atan2((p[2] - CV) / 60, (p[0] - 3) / 44), c = Math.cos(a), s = Math.sin(a), r = (Math.abs(c) ** 7 + Math.abs(s) ** 7) ** (-1 / 7); return [3 + 44 * c * r, 23.9, CV + 60.5 * s * r]; };
  for (let i = 0; i < rim.length; i++) { const p = rim[i], q = rim[(i + 1) % rim.length], a = open(p), c = open(q); b.pushQuad(0, p, q, c, a, CLEAR); b.pushQuad(0, [a[0], 23.2, a[2]], [c[0], 23.2, c[2]], c, a, WHITE); ribbon(b, [p, a].map(t => [t[0], t[1] + .06, t[2]]), .18, WHITE, { across: [.7, 0, .7] }); }
  // Bowl: two raked decks in rings round the pitch.
  const N = 3, ring = t => round(36 + t, 57 + t, 1.5 + t, N), rake = (t0, t1, y0, y1, rows, tone) => {
    for (let r = 0; r < rows; r++) { const A = ring(lerp(t0, t1, r / rows)), B = ring(lerp(t0, t1, (r + .72) / rows)), C = ring(lerp(t0, t1, (r + 1) / rows)), y = lerp(y0, y1, r / rows), z = lerp(y0, y1, (r + 1) / rows);
      for (let i = 0; i < A.length; i++) { const j = (i + 1) % A.length, c = tone((A[i][0] + A[j][0]) / 2, (A[i][1] + A[j][1]) / 2);
        b.pushQuad(0, [A[i][0], y, A[i][1]], [A[j][0], y, A[j][1]], [B[j][0], z - .12, B[j][1]], [B[i][0], z - .12, B[i][1]], c); b.pushQuad(0, [B[i][0], z - .12, B[i][1]], [B[j][0], z - .12, B[j][1]], [C[j][0], z, C[j][1]], [C[i][0], z, C[i][1]], 0xb6b9b8); } } };
  const wall = (t, y0, y1, hex) => { const A = ring(t); A.forEach((p, i) => { const q = A[(i + 1) % A.length]; b.pushQuad(0, [p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]], hex); }); };
  const flat = (t0, t1, y, hex) => { const A = ring(t0), B = ring(t1); A.forEach((p, i) => { const j = (i + 1) % A.length; b.pushQuad(0, [p[0], y, p[1]], [A[j][0], y, A[j][1]], [B[j][0], y, B[j][1]], [B[i][0], y, B[i][1]], hex, [0, 1, 0]); }); };
  wall(0, 1, 3, WHITE); rake(.3, 10, 3, 7, 5, () => SEAT); flat(10, 12, 7, CONC); wall(12, 7, 9.4, WHITE); rake(12, 24.5, 9.4, 16.6, 7, u => u > 40 ? NAVY : SEAT); wall(24.5, 15.6, 17.6, WHITE);
  // Aisles and the openings in the upper deck.
  const side = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  for (const [su, sv] of side) { const h = su ? 37.5 : 28, n = su ? 6 : 5; for (let i = 0; i < n; i++) { const s = lerp(-h, h, i / (n - 1)), at = (t, y) => su ? [su * (36 + t), y, CV + s] : [s, y, CV + sv * (57 + t)], ac = su ? [0, 0, 1] : [1, 0, 0];
    ribbon(b, [at(.3, 3.2), at(10, 7.2)], 1.1, 0xbdbfbc, { across: ac }); ribbon(b, [at(12, 9.6), at(24.5, 16.8)], 1.1, 0xbdbfbc, { across: ac });
    const f = (t, y, w) => { const p = at(t, y); return su ? [p[0], p[1], p[2] + w] : [p[0] + w, p[1], p[2]]; }, w = 1.7, y = 12.7; // doorway with white cheeks
    b.pushQuad(0, f(13.2, 9.5, -w), f(13.2, 9.5, w), f(13.2, 12.4, w), f(13.2, 12.4, -w), 0x39404a); b.pushQuad(0, f(13.2, y, -w - .2), f(13.2, y, w + .2), f(17.8, y, w + .2), f(17.8, y, -w - .2), WHITE);
    for (const k of [-1, 1]) b.pushTri(0, f(12.5, 9.8, k * (w + .2)), f(17.8, y, k * (w + .2)), f(13.2, y, k * (w + .2)), WHITE); } }
  // City name in white seats on the east deck.
  const GL = { D: [[0, 0, 1, 5], [1, 0, 1, 1], [1, 4, 1, 1], [2, 1, 1, 3]], A: [[0, 0, 1, 4], [2, 0, 1, 4], [0, 4, 3, 1], [1, 2, 1, 1]], E: [[0, 0, 1, 5], [1, 0, 2, 1], [1, 2, 1, 1], [1, 4, 2, 1]], G: [[0, 0, 1, 5], [1, 0, 2, 1], [1, 4, 2, 1], [2, 1, 1, 1.5]], U: [[0, 0, 1, 5], [1, 0, 1, 1], [2, 0, 1, 5]] };
  [...'DAEGU'].forEach((c, i) => { for (const [x, y, w, h] of GL[c]) { const v0 = CV - 37.5 + i * 15 + 4.4 + x * 2, t = q => 14.6 + q * 1.8, e = q => 9.4 + (t(q) - 12) / 12.5 * 7.2 + .42; b.pushQuad(0, [36 + t(y), e(y), v0], [36 + t(y), e(y), v0 + w * 2], [36 + t(y + h), e(y + h), v0 + w * 2], [36 + t(y + h), e(y + h), v0], 0xd0d3d3); } });
  // West stand: press and guest box in the middle.
  addBox(b, -54, -48, 9, 11.4, CV - 12, CV + 12, WHITE);
  // Pitch, a little above the highest ground inside, with its marking.
  slab(b, ring(0), 1.15, TURF); const Y = 1.2, ln = (...p) => ribbon(b, p.map(([u, v]) => [u, Y, CV + v]), .16, WHITE, { across: [.7, 0, .7] }), bx = (a, c, e, f) => ln([a, c], [e, c], [e, f], [a, f], [a, c]);
  for (let k = 0; k < 10; k += 2) b.pushQuad(0, [-34, 1.17, CV - 52.5 + k * 10.5], [34, 1.17, CV - 52.5 + k * 10.5], [34, 1.17, CV - 42 + k * 10.5], [-34, 1.17, CV - 42 + k * 10.5], 0x647240, [0, 1, 0]);
  bx(-34, -52.5, 34, 52.5); ln([-34, 0], [34, 0]); ln(...Array.from({ length: 25 }, (_, i) => [9.15 * Math.cos(i * Math.PI / 12), 9.15 * Math.sin(i * Math.PI / 12)]));
  for (const s of [-1, 1]) { bx(-20.2, s * 52.5, 20.2, s * 36); bx(-9.2, s * 52.5, 9.2, s * 47); tube(d, [[-3.66, 1.15, CV + s * 52.5], [-3.66, 3.6, CV + s * 52.5], [3.66, 3.6, CV + s * 52.5], [3.66, 1.15, CV + s * 52.5]], .07, WHITE, { sides: 3 }); }
  // Outside: leaning tree-like props in pairs, open walkways, the raked underside behind.
  const P = 66, foot = loop(round(63.5, 84.5, 33, 10), P), head = loop(round(65.6, 86.6, 35, 10), P), back = loop(round(60, 81, 29, 5), 44), low = loop(round(50, 71, 19, 5), 44);
  for (let i = 0; i < P; i++) { const f = [foot[i][0], -.2, foot[i][1]], at = k => { const p = head[(i + k + P) % P]; return p; }, p = at(0), q = at(1);
    tube(b, [f, [lerp(p[0], q[0], -.25), 17.2, lerp(p[1], q[1], -.25)]], .27, WHITE, { sides: 3 }); tube(b, [f, [lerp(p[0], q[0], .62), 17.4, lerp(p[1], q[1], .62)]], .24, WHITE, { sides: 3 });
    const m = [lerp(f[0], p[0], .45), 7.6, lerp(f[2], p[1], .45)]; tube(d, [m, [lerp(p[0], q[0], .22), 17.2, lerp(p[1], q[1], .22)]], .16, WHITE, { sides: 3 }); }
  for (let i = 0; i < 44; i++) { const p = back[i], q = back[i + 1], a = low[i], c = low[i + 1], e = edge(p, q, 1), l = edge(a, c, 1);
    b.pushQuad(0, [p[0], 15.6, p[1]], [q[0], 15.6, q[1]], [c[0], 6.4, c[1]], [a[0], 6.4, a[1]], 0x7f8485);                // underside of the upper deck
    e.quad(b, 0, e.len, 15.5, 17.6, 0, WHITE); l.quad(b, 0, l.len, 6.4, 9, 0, i % 2 ? 0x5b6469 : CONC);
    b.pushQuad(0, [p[0], 6.4, p[1]], [q[0], 6.4, q[1]], [c[0], 6.4, c[1]], [a[0], 6.4, a[1]], CONC, [0, 1, 0]); e.quad(b, 0, e.len, 5.8, 6.4, 0, WHITE);
    for (const y of [7.4, 6.9]) ribbon(y > 7 ? b : d, [e.p(0, y), e.p(e.len, y)], .1, WHITE);
    const shop = i % 4 === 1; e.quad(b, 0, e.len, shop ? 3.4 : -2.5, 5.8, -3, i % 4 === 3 ? 0x8a8c88 : CONC); if (shop) { e.quad(b, 0, e.len, -2.5, 3.4, -3.2, 0x3d474d); e.bar(d, e.len / 2 - .1, e.len / 2 + .1, 0, 3.4, -3.2, -3, WHITE); }
    if (i % 2) ribbon(b, [e.p(0, .2, -2.455), e.p(0, 5.8, -2.455)], .5, WHITE, { across: [e.dx, 0, e.dz] }); }
  // Low white buildings on the west side.
  for (const [v0, v1, u] of [[-18, -2, -73], [-1, 14, -71.5], [15, 29, -73]]) { addBox(b, u, -58, 0, 5, v0, v1, WHITE); b.pushQuad(0, [u - .04, .1, v0 + 1.5], [u - .04, .1, v1 - 1.5], [u - .04, 3.4, v1 - 1.5], [u - .04, 3.4, v0 + 1.5], 0x46535a, [-1, 0, 0]); for (let v = v0 + 3.5; v < v1 - 2; v += 2.2) ribbon(d, [[u - .08, .1, v], [u - .08, 3.4, v]], .1, WHITE, { across: [0, 0, 1] }); }
  turn(L, ANGLE); return L;
}
