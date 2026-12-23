// Wibongsanseong, Wanju: the west gate on the road from Jeonju. An arch in a
// dry stone wall behind a half-round outer wall, with the low flat-stone parapet
// the encyclopedia measures (70 to 80 cm high, 60 to 70 cm thick). The three-bay gate
// tower has fallen and is left out; the arch is about 3 m high and 3 m wide and
// the wall was 3 m thick and 4 to 5 m high (Kyunghyang press).
// An aerial view shows the plan: the wall bends down the ridge to the road, and two
// arms enclose a round court before the gate, a broad curving outer wall on the
// south and a lower retaining wall on the north, open to the path in the north-west.
// Heights of the walls, stone sizes and the exact arch position are estimated.
import { BOTH, GLOW, addBox, addQuad, addTri, finishModel, jitter, panel, shade, startModel } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(1675), id = 'fort-wanju-wibong', G = 8, mix = (a, c, t) => a + (c - a) * t;
const stone = 0x8f8778, dressed = 0xa1998a, turf = 0x82754f, earth = 0x7a6a50;
// Ground from public elevation tiles, 4 m grid in model axes, metres from the pivot.
const DEM = `3.9 3.3 2.8 2.1 1.6 1 .5 -.1 -.7 -1.5 -2.3 -3.2 -4.2 -5 4 3.4 2.8 2.2 1.6 1.1 .6 0 -.6 -1.4 -2.2 -3.1 -4.1 -5.1 4.1 3.4 2.7 2.2 1.7 1.1 .6 0 -.6 -1.3 -2.2 -3 -4 -5.1 4.2 3.5 2.8 2.2 1.7 1.1 .6 0 -.7 -1.4 -2.2 -3.1 -4.1 -5.1 4.5 3.7 3 2.3 1.7 1.1 .5 -.2 -.9 -1.6 -2.4 -3.3 -4.2 -5.3 4.9 4 3.2 2.5 1.8 1.1 .3 -.4 -1.1 -1.9 -2.7 -3.5 -4.5 -5.5 5.3 4.4 3.5 2.7 1.9 1.2 .4 -.5 -1.3 -2.1 -2.9 -3.8 -4.8 -5.8 5.8 4.8 3.8 2.9 2.1 1.3 .4 -.5 -1.4 -2.2 -3.1 -4.1 -5 -6 6.3 5 4 3.1 2.2 1.3 .5 -.5 -1.4 -2.3 -3.2 -4.2 -5.2 -6.2`.split(/\s+/).map(Number);
const ground = (x, z) => {
  const p = Math.max(0, Math.min(12.999, (x + 28) / 4)), q = Math.max(0, Math.min(7.999, (z + 12) / 4)), i = Math.floor(p), j = Math.floor(q), u = p - i, v = q - j, a = (m, n) => DEM[n * 14 + m];
  return G + (a(i, j) * (1 - u) + a(i + 1, j) * u) * (1 - v) + (a(i, j + 1) * (1 - u) + a(i + 1, j + 1) * u) * v;
};
// A curve as cut points with normals; at(u, d) gives [x, z].
function track(path, n) {
  const cut = []; let L = 0;
  for (let i = 0; i <= n; i++) { const p = path(i / n), a = path(i / n - .002), c = path(i / n + .002), l = Math.hypot(c[0] - a[0], c[1] - a[1]); if (i) L += Math.hypot(p[0] - cut[i - 1].p[0], p[1] - cut[i - 1].p[1]); cut.push({ p, L, n: [-(c[1] - a[1]) / l, (c[0] - a[0]) / l] }); }
  const at = (u, d) => { let i = 1; while (i < n && cut[i].L < u) i++; const A = cut[i - 1], B = cut[i], t = (u - A.L) / (B.L - A.L), m = [0, 1].map(e => mix(A.n[e], B.n[e], t)); return [mix(A.p[0], B.p[0], t) + m[0] * d, mix(A.p[1], B.p[1], t) + m[1] * d]; };
  return { L, at };
}
function block(f, u0, u1, y0, y1, hex, deep) {
  const j = () => (b.rng() - .5) * .06, d = .04 + b.rng() * .07, c = jitter(b, hex, .17), e = deep ? .05 : .015;
  const F = [f(u0 + e + j() * .5, y0 + e, d), f(u1 - e, y0 + e + j() * .4, d + j()), f(u1 - e - j() * .5, y1 - e, d), f(u0 + e, y1 - e + j() * .4, d + j())];
  addQuad(b, ...F, c); if (!deep) return;
  const B = [f(u0, y0, 0), f(u1, y0, 0), f(u1, y1, 0), f(u0, y1, 0)]; for (const k of [1, 2, 3]) if (k !== 3 || b.rng() < .5) { const m = (k + 1) % 4; addQuad(b, B[k], B[m], F[m], F[k], shade(c, [.6, .82, 1.14, .82][k])); }
}
// Coursed rubble: large stones low down, smaller towards the top. skip(u) leaves the gate free.
function rubble(f, L, lo, hi, { size = 1, deep = () => true, skip = () => false, free = null } = {}) {
  const N = Math.ceil(L / 1.5); for (let i = 0; i < N; i++) { const A = L * i / N, C = L * (i + 1) / N; for (const [a, c] of free ? [[A, Math.min(C, free[0] + .1)], [Math.max(A, free[1] - .1), C]] : [[A, C]]) if (c > a) addQuad(b, f(a, lo(a), -.02), f(c, lo(c), -.02), f(c, hi(c), -.02), f(a, hi(a), -.02), 0x5f584d); }
  let y = 1e9, T = -1e9; for (let u = 0; u <= L; u += 1) { y = Math.min(y, lo(u)); T = Math.max(T, hi(u)); }
  while (y < T) { let u = -b.rng() * size * .6; const h = .42 * size * (.8 + b.rng() * .45);
    while (u < L - .1) { const w = size * (.45 + b.rng() * 1.05); let a = Math.max(0, u), c = Math.min(L, u + w); u += w; if (skip(a, c)) { if (free && a < free[0]) c = free[0]; else if (free && c > free[1]) a = free[1]; else continue; } else if (free) { if (a < free[0] && c > free[0]) c = free[0]; if (a < free[1] && c > free[1]) a = free[1]; }
      const m = (a + c) / 2, y0 = Math.max(y, lo(m) - .1), y1 = Math.min(y + h, hi(m)); if (c - a < .15 || y1 - y0 < .1) continue; const col = b.rng() < .12 ? 0x7c7768 : b.rng() < .2 ? 0xa0927a : stone;
      if (b.rng() < .16 && y1 - y0 > .34 && deep(m)) { const v = mix(y0, y1, .4 + b.rng() * .2); block(f, a + .012, c - .012, y0 + .008, v - .008, col, false); block(f, a + .012, c - .012, v + .008, y1 - .008, stone, false); } else block(f, a + .012, c - .012, y0 + .008, y1 - .008, col, deep(m)); }
    y += h; }
}
const W = 1.5, J = 1.5, RO = 2.05, T = 1.75, half = 3.4; // opening 3 m by 3 m, wall 3.5 m thick at the gate
const S0 = G - .3, S1 = G + .35, top = x => G + 4.35 + (x < -half ? (-x - half) * .15 : 0) - (x > half ? (x - half) * .2 : 0) - (x > 12 ? (x - 12) * .16 : 0);
// Smooth line through given plan points.
const spline = P => t => { const n = P.length - 1, q = Math.max(0, Math.min(n - 1e-6, t * n)), i = Math.floor(q), f = q - i, g = k => P[Math.max(0, Math.min(n, k))], o = t < 0 ? t * n : t > 1 ? (t - 1) * n : 0; return [0, 1].map(e => { const [a, c, d, h] = [g(i - 1)[e], g(i)[e], g(i + 1)[e], g(i + 2)[e]]; return .5 * (2 * c + (d - a) * f + (2 * a - 5 * c + 4 * d - h) * f * f + (3 * c - a - 3 * d + h) * f ** 3) + o * (d - c); }); };
const main = track(spline([[-26, -7.2], [-19.5, -3.9], [-12, -.9], [-6, 0], [-3, 0], [0, 0], [3, 0], [6, 0], [11, 1.1], [16, 2.9], [21, 4.7]]), 50), X = u => main.at(u, 0)[0], gr = (u, d) => ground(...main.at(u, d));
const front = (u, y, d = 0) => { const [x, z] = main.at(u, T + d - (y - G) * .06); return [x, y, z]; }, back = (u, y, d = 0) => { const [x, z] = main.at(main.L - u, -T - d); return [x, y, z]; };
const uAt = x => { let u = 0; while (X(u) < x) u += .005; return u; }, UA = uAt(-half), UB = uAt(half), mid = (a, c, p, q) => (a + c) / 2 > p && (a + c) / 2 < q, cutAt = (p, q) => ({ skip: (a, c) => mid(a, c, p, q), free: [p, q] });
rubble(front, main.L, u => gr(u, 3) - .5, u => top(X(u)), { size: 1, deep: u => Math.abs(X(u)) < 7.5, ...cutAt(UA, UB) });
rubble(back, main.L, u => Math.min(gr(main.L - u, -3) - .4, top(X(main.L - u)) - .6), u => top(X(main.L - u)) - .15, { size: 1.45, deep: () => false, ...cutAt(main.L - UB, main.L - UA) });
{ const end = (s, u0) => (u, y, d = 0) => { const [x, z] = main.at(u0, s * (u - T)); return [x + (s > 0 ? d : -d) * -1, y, z]; }; // both cut ends of the length shown
  rubble(end(1, 0), T * 2, () => ground(-26, -7) - .5, () => top(-26) - .02, { deep: () => false, size: 1.1 }); rubble(end(-1, main.L), T * 2, () => ground(21, 5) - .6, () => top(21) - .02, { deep: () => false, size: 1.1 }); }
// Dressed stone round the arch, laid in level courses on both faces.
const arc = (r, k, s) => { const a = Math.PI * (1 - k / 11); return [Math.cos(a) * r, s + J + Math.sin(a) * r]; };
for (const [f0, s, yt] of [[(u, y, d = 0) => [u, y, T + d - (y - G) * .06], S0, top(0)], [(u, y, d = 0) => [-u, y, -T - d], S1, top(0) - .15]]) {
  const f = f0, over = u => Math.abs(u) < RO ? s + J + Math.sqrt(Math.max(0, (RO - .05) ** 2 - u * u)) : s - .6;
  for (let i = 0; i < 17; i++) { const a = -half + i * .4, c = a + .4; addQuad(b, f(a, over(a), -.03), f(c, over(c), -.03), f(c, yt, -.03), f(a, yt, -.03), 0x6a6356); }
  const n = 9; for (let k = 0; k < n; k++) { const m = s + J, lay = q => q <= 4 ? s - .5 + q * (J + .5) / 4 : m + (q - 4) * (yt - m) / 5, y0 = lay(k), y1 = lay(k + 1), w = k < 4 ? W : Math.abs(y0 - m) < RO ? Math.sqrt(Math.max(0, (RO - .06) ** 2 - Math.max(0, y0 - m) ** 2)) : 0;
    for (const [a, c] of w > .2 ? [[-half, -w], [w, half]] : [[-half, half]]) { const q = Math.max(1, Math.round((c - a) / 1.05)); let u = a; for (let i = 0; i < q; i++) { const v = i === q - 1 ? c : a + (c - a) * (i + 1 + (b.rng() - .5) * .35) / q; if (v - u > .08) block(f, u + .01, v - .01, y0 + .01, y1 - .01, dressed, true); u = v; } }
    if (w > .2 && k > 4 && y1 > m + RO + .12) block(f, -w + .01, w - .01, m + RO + .02, y1 - .01, dressed, true); }
  for (let i = 0; i < 11; i++) { const A = (r, t, d) => { const [u, y] = arc(r, t, s); return f(u, y, d); }, g = .03, c = jitter(b, 0xaaa293, .11), p = [A(W, i + g, .15), A(RO, i + g, .15), A(RO, i + 1 - g, .15), A(W, i + 1 - g, .15)], q = [A(W, i + g, -.25), A(RO, i + g, -.05), A(RO, i + 1 - g, -.05), A(W, i + 1 - g, -.25)];
    addQuad(b, p[3], p[2], p[1], p[0], c); addQuad(b, p[1], p[2], q[2], q[1], shade(c, 1.1)); addQuad(b, q[0], q[3], p[3], p[0], shade(c, .72)); addQuad(b, p[0], p[1], q[1], q[0], shade(c, .75)); addQuad(b, q[3], q[2], p[2], p[3], shade(c, .75)); }
}
{ const n = 4, z = k => mix(T - .05, -T + .05, k / n), l = k => mix(S0, S1, k / n); // vault and passage
  for (let k = 0; k < n; k++) { for (let i = 0; i < 11; i++) { const [a, y] = arc(W + .01, i, l(k)), [c, w] = arc(W + .01, i + 1, l(k)); addQuad(b, [a, y, z(k) - .012], [c, w, z(k) - .012], [c, w + l(k + 1) - l(k), z(k + 1) + .012], [a, y + l(k + 1) - l(k), z(k + 1) + .012], jitter(b, 0x857e70, .15)); }
    for (const s of BOTH) for (let i = 0; i < 3; i++) { const y0 = l(k) - (i ? 0 : .4) + i * J / 3, y1 = l(k) + (i + 1) * J / 3 - .015, e = l(k + 1) - l(k), q = [[s * W, y0, z(k) - .012], [s * W, y0 + e, z(k + 1) + .012], [s * W, y1 + e, z(k + 1) + .012], [s * W, y1, z(k) - .012]]; addQuad(b, ...(s > 0 ? q : q.reverse()), jitter(b, 0x8d8576, .15)); } }
  for (let k = 0; k < 8; k++) { const z1 = T + .8 - k * .8, y = mix(S0, S1 + .1, k / 7) + .05; for (const [a, c] of [[-W, -.45], [-.45, .6], [.6, W]]) addBox(b, a + .01, c - .01, y - .8, y + b.rng() * .02, z1 - .79, z1, jitter(b, 0x857d6e, .13)); } }
// Wall walk of earth and winter grass; parapet of six courses of flat stones on its outer edge.
for (let i = 0; i < 24; i++) { const a = main.L * i / 24, c = main.L * (i + 1) / 24, V = (u, d, h) => { const [x, z] = main.at(u, d); return [x, top(x) + h, z]; }; for (const [d0, d1, h0, h1, k] of [[T, .7, .02, .02, 0], [.7, -.8, .02, .05, 1], [-.8, -T, .05, -.15, 0]]) addQuad(b, V(a, d0, h0), V(c, d0, h0), V(c, d1, h1), V(a, d1, h1), jitter(b, k ? earth : turf, .08)); }
function parapet(P, L, y, { gap = 4.6, open = .28, thick = .64, high = .76, inside = true } = {}) { // P(u, d) to [x, z]
  const m = Math.round(L / gap); for (let i = 0; i < m; i++) { const a = L * i / m + (i ? open / 2 : 0), c = L * (i + 1) / m - (i < m - 1 ? open / 2 : 0), V = (u, d, h) => { const [x, z] = P(u, d); return [x, y(u) + h, z]; };
    const Q = Math.ceil((c - a) / 2.3); for (let q = 0; q < Q; q++) { const A = mix(a, c, q / Q), C = mix(a, c, (q + 1) / Q);
      for (const [d, s] of inside ? [[.04, 1], [-thick, -1]] : [[.04, 1]]) for (let k = 0; k < 6; k++) { const n = 1 + (s > 0 && b.rng() < .7), h0 = k * high / 6, h1 = (k + 1) * high / 6, cut = mix(A, C, .3 + b.rng() * .4), e = b.rng() * .05 * s; for (const [r, t] of n > 1 ? [[A, cut - .012], [cut, C - .012]] : [[A, C - .012]]) { const v = [V(r, d + e, h0), V(t, d + e, h0), V(t, d + e, h1), V(r, d + e, h1)]; addQuad(b, ...(s > 0 ? v : v.reverse()), jitter(b, k % 2 ? 0x7d7667 : 0x9a9181, .17)); } }
      addQuad(b, V(A, .1, high), V(C - .015, .1, high), V(C - .015, -thick - .05, high + .03), V(A, -thick - .05, high + .03), jitter(b, 0x9b9384, .1)); }
    for (const [u, s] of [[a, 1], [c, -1]]) { const v = [V(u, -thick, 0), V(u, .04, 0), V(u, .04, high), V(u, -thick, high)]; addQuad(b, ...(s > 0 ? v : v.reverse()), shade(stone, .8)); } } }
parapet((u, d) => main.at(u, T - .32 + d), main.L, u => top(X(u)));
// The two arms of the outwork: plan points from the main wall to the free end, half
// thickness, crest at both ends, a side that is outward (1: to the right of travel).
for (const [P, t, c0, c1, wayOut, para] of [[[[13.6, 2.6], [15, 5], [14.3, 8.6], [12, 12], [10.9, 15], [10.2, 17.3]], 1.75, G + 1.9, G + .75, 1, true], [[[-5.6, 1], [-5.9, 4.5], [-6.7, 8.5], [-8.2, 12.6]], .95, G + 3.7, G + 3.2, -1, false]]) { const o = track(spline(P), 24), L = o.L;
  const crest = u => mix(c0, c1, u / L), g = (u, d) => { const [x, z] = o.at(u, d); return ground(x, z); };
  const side = -wayOut; // track normals point left of travel
  const out = (u, y, d = 0) => { const w = side < 0 ? L - u : u, [x, z] = o.at(w, side * (t + d - (y - crest(w)) * .05)); return [x, y, z]; }, inn = (u, y, d = 0) => { const w = side < 0 ? u : L - u, [x, z] = o.at(w, -side * (t + d)); return [x, y, z]; }, ow = u => side < 0 ? L - u : u;
  rubble(out, L, u => g(ow(u), side * 1.5) - .5, u => crest(ow(u)), { size: 1 }); rubble(inn, L, u => g(L - ow(u), -side * 1.5) - .4, u => crest(L - ow(u)), { size: .95, deep: () => para });
  const P0 = o.at(L, 0), n = o.at(L, 1).map((v, i) => v - P0[i]), dir = [n[1] * -1, n[0]], sg = Math.sign(dir[0] * (P0[0] - o.at(L - .5, 0)[0]) + dir[1] * (P0[1] - o.at(L - .5, 0)[1])), D = dir.map(v => v * sg), q = [D[1], -D[0]]; // the free end by the way in
  rubble((u, y, d = 0) => [P0[0] + q[0] * (u - t) + D[0] * d, y, P0[1] + q[1] * (u - t) + D[1] * d], 2 * t, () => ground(...P0) - .6, () => crest(L), { size: .85 });
  for (let i = 0; i < 16; i++) { const a = L * i / 16, c = L * (i + 1) / 16, V = (u, d) => { const [x, z] = o.at(u, d * side); return [x, crest(u) + .02, z]; }, v = [V(a, t), V(c, t), V(c, -t), V(a, -t)]; addQuad(b, ...(side > 0 ? v : v.reverse()), jitter(b, turf, .09)); }
  if (para) parapet((u, d) => o.at(ow(u), side * (t - .3 + d)), L, u => crest(ow(u)), { gap: 4.2 }); }
// Way in: trodden earth from the road side to the arch, with a few flat stones.
{ const k = [[3.2, 20], [3.4, 17], [3, 13.5], [1.8, 9.5], [.4, 6], [0, 3.1]], V = (p, s) => { const [x, z] = [p[0] + s[0], p[1] + s[1]]; return [x, ground(x, z) + .07, z]; };
  for (let i = 0; i < 5; i++) { const p = k[i], q = k[i + 1], l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = [-(q[1] - p[1]) / l * 1.15, (q[0] - p[0]) / l * 1.15], m = n.map(v => -v), Q = [V(p, n), V(q, n), V(q, m), V(p, m)]; const up = (Q[1][2] - Q[0][2]) * (Q[2][0] - Q[0][0]) - (Q[1][0] - Q[0][0]) * (Q[2][2] - Q[0][2]); addQuad(b, ...(up > 0 ? Q : Q.reverse()), jitter(b, 0x8b7a5e, .05)); }
}
// Stone steps to the wall walk on the inside, north of the gate.
for (let i = 0; i < 9; i++) { const x = -4.5 - i * .5, y = mix(ground(-4, -3) + .15, top(-8.8) - .1, (i + 1) / 9); addBox(b, x - .51, x, y - 1.2, y, -T - 1.15, -T + .2, jitter(b, 0x90887a, .12)); }
// Loose stones at the foot of the walls.
for (let i = 0; i < 26; i++) { const w = 1 + b.rng() * 14, [x, z] = main.at(w, T + .6 + b.rng() ** 2 * 3); const r = .18 + b.rng() * .28, y = ground(x, z), s = b.rng() * 6, c = jitter(b, stone, .18), ring = (m, h) => Array.from({ length: 5 }, (_, k) => { const a = s + k * 1.2566; return [x + Math.cos(a) * r * m, y + h, z + Math.sin(a) * r * m]; }), A = ring(1.1, -.15), B = ring(.7, r * .7); for (let k = 0; k < 5; k++) { const j = (k + 1) % 5; addQuad(b, A[j], A[k], B[k], B[j], shade(c, .8 + .25 * (k % 2))); if (k > 0 && k < 4) addTri(b, B[0], B[j], B[k], shade(c, 1.1)); } }
// Name board and one lamp beside the way in.
{ const cx = -2.2, cz = 16.8, a = .25, c = Math.cos(a), s = Math.sin(a), f = (u, y, d = 0) => [cx + u * c + d * s, y, cz - u * s + d * c], y = ground(cx, cz);
  const slab = (u0, u1, y0, y1, d0, d1, hex) => { panel(b, f, u0, u1, y0, y1, d1, hex); addQuad(b, f(u1, y0, d0), f(u0, y0, d0), f(u0, y1, d0), f(u1, y1, d0), shade(hex, .8)); addQuad(b, f(u0, y0, d0), f(u0, y0, d1), f(u0, y1, d1), f(u0, y1, d0), shade(hex, .85)); addQuad(b, f(u1, y0, d1), f(u1, y0, d0), f(u1, y1, d0), f(u1, y1, d1), shade(hex, .9)); addQuad(b, f(u0, y1, d1), f(u1, y1, d1), f(u1, y1, d0), f(u0, y1, d0), shade(hex, 1.1)); };
  for (const k of BOTH) slab(k * 1.15 - .07, k * 1.15 + .07, y - .8, y + 2, -.07, .07, 0x5a4431); slab(-1.08, 1.08, y + .85, y + 1.8, -.04, .04, 0x6b4f37);
  signText(b, f, '위봉산성', 0, y + 1.32, .34, { d: .055, hex: 0xe0d8c4, w: .11 }); signText(b, f, '서문', 0, y + .95, .2, { d: .055, hex: 0xe0d8c4, w: .11, gap: .4 });
  for (const k of BOTH) { const q = [f(-1.35, y + 1.98, k * .28), f(1.35, y + 1.98, k * .28), f(1.35, y + 2.16, 0), f(-1.35, y + 2.16, 0)]; addQuad(b, ...(k > 0 ? q : q.reverse()), 0x4a3828); }
  const x = 6.2, z = 14.6, g = ground(x, z); addBox(b, x - .11, x + .11, g - .6, g + .8, z - .11, z + .11, 0x8f887a); addBox(b, x - .09, x + .09, g + .8, g + 1, z - .09, z + .09, 0xd6c79f, GLOW); addBox(b, x - .16, x + .16, g + 1, g + 1.1, z - .16, z + .16, 0x8f887a); }
addBox(b, 15, 15.6, 0, .8, 4, 4.6, 0x6b5f4c); // buried foot, marks y = 0
await finishModel(b, id, { fine: .8 });
