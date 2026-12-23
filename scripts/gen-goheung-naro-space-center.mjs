// Space Science Museum of the Naro Space Center, Goheung. Plan read by eye from
// aerial pictures: two curved wings round a circular plaza, a straight hall
// between them, a glazed gallery along the inner edge, a sloping glass skin at
// the back, a metal and glass dome joined by a tube, a second long curved white
// hall to the south-east, and the full size KSLV-I (33 m) on its own round pad
// across the road. The plaza front follows what a visitor photograph shows: a tall dark
// glass slab in a white frame over the doors with the name on it, a ramp and steps side by
// side, pale teal glass wings of equal height on both sides and a lower blue glass wing to
// the north. Heights scaled by eye from that view, the back and the rocket stands are estimated.
// Authored in map axes from the plaza centre (x east, z south), turned at the end.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, finishModel, jitter, panel, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(330, [.56, .54, .46]), id = 'goheung-naro-space-center', RY = 2.477, L = 2; // L: plaza ground in the model
const WHITE = 0xc3c4bf, SAND = 0xa3967f, GLASS = 0x3c5566, TEAL = 0x3d5255, STEEL = 0x7f878c, STONE = 0x928c81, BRICK = 0x8d5745;
const mix = (a, c, t) => a + (c - a) * t, TAU = Math.PI * 2;
// Curved wall frame: u in metres along the arc from angle a0 (0 = south, + = east).
const arc = (cx, cz, R, a0 = 0) => { const r = typeof R === 'function' ? R : () => R, k = typeof R === 'function' ? R(0) : R; return (u, y, d = 0) => { const a = a0 + u / k, q = r(y) + d; return [cx + Math.sin(a) * q, y, cz + Math.cos(a) * q]; }; };
// Turned surface through profile points [radius, height, colour, bucket].
function lathe(cx, cz, prof, n, pick) { for (let j = 1; j < prof.length; j++) { const [r0, y0] = prof[j - 1], [r1, y1, hex, k = 0] = prof[j]; for (let i = 0; i < n; i++) { const p = (r, y, m) => [cx + Math.sin(m / n * TAU) * r, y, cz + Math.cos(m / n * TAU) * r], h = pick ? pick(j, i, hex) : hex; if (h == null) continue; if (r1 < .01) addTri(b, p(r0, y0, i), p(r0, y0, i + 1), p(0, y1, 0), h, k); else if (r0 < .01) addTri(b, p(0, y0, 0), p(r1, y1, i + 1), p(r1, y1, i), h, k); else addQuad(b, p(r0, y0, i), p(r0, y0, i + 1), p(r1, y1, i + 1), p(r1, y1, i), h, k); } } }
const edge = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), ux = (q[0] - p[0]) / l, uz = (q[1] - p[1]) / l; return Object.assign((u, y, d = 0) => [p[0] + ux * u - uz * d, y, p[1] + uz * u + ux * d], { l }); };

// Arc through three points, n equal parts.
function arc3([a, c], [d, e], [f, g], n) {
  const D = 2 * (a * (e - g) + d * (g - c) + f * (c - e)), A = a * a + c * c, B = d * d + e * e, C = f * f + g * g;
  const x = (A * (e - g) + B * (g - c) + C * (c - e)) / D, z = (A * (f - d) + B * (a - f) + C * (d - a)) / D, r = Math.hypot(a - x, c - z);
  const t0 = Math.atan2(c - z, a - x), un = t => t0 + ((t - t0 + 3 * Math.PI) % TAU) - Math.PI, t1 = un(Math.atan2(g - z, f - x));
  return Array.from({ length: n + 1 }, (_, i) => { const t = mix(t0, t1, i / n); return [x + Math.cos(t) * r, z + Math.sin(t) * r]; });
}
const at = (p, y) => [p[0], y, p[1]], walk = (P, fn) => { for (let i = 1; i < P.length; i++) fn(edge(P[i - 1], P[i]), i - 1); };
// Roof between two lines that run the same way; west or north line first.
const strip = (P, Q, yp, yq, hex, pick) => { for (let i = 1; i < P.length; i++) { const v = [at(P[i - 1], yp), at(P[i], yp), at(Q[i], yq), at(Q[i - 1], yq)], up = (v[1][2] - v[0][2]) * (v[3][0] - v[0][0]) - (v[1][0] - v[0][0]) * (v[3][2] - v[0][2]) > 0; addQuad(b, ...(up ? v : v.reverse()), pick ? pick(i) : jitter(b, hex, .03)); } };
const parapet = (P, y, h = .8) => walk(P, f => { bar(b, f, 0, f.l, y - .5, y + h, -.45, 0, WHITE); panel(b, (u, v, d) => f(f.l - u, v, d), 0, f.l, y, y + h, -.45, shade(WHITE, .85)); });
const solid = (P, y0, y1, hex) => walk(P, f => panel(b, f, 0, f.l, y0, y1, 0, jitter(b, hex, .04)));
// Pale teal curtain wall in three bands: frosted head, clear middle, frosted lower part, slim posts.
const PALE = 0x93adad, CLEAR = 0x5f7f89, MULL = 0xb4bcba;
function glazed(P, y0, y1, w = 2.2, foot = y0) { walk(P, f => { const n = Math.max(1, Math.round(f.l / w)), a = mix(y0, y1, .44), c = mix(y0, y1, .8); if (foot < y0) panel(b, f, 0, f.l, foot, y0, .02, WHITE);
  panel(b, f, 0, f.l, y0, a, 0, jitter(b, PALE, .05)); panel(b, f, 0, f.l, c, y1, 0, jitter(b, PALE, .05)); for (let i = 0; i < n; i++) panel(b, f, i * f.l / n, (i + 1) * f.l / n, a, c, 0, jitter(b, CLEAR, .09), b.rng() < .4 ? GLOW : 0);
  for (const y of [mix(y0, a, .5), a, mix(a, c, .5), c]) panel(b, f, 0, f.l, y - .05, y + .05, .03, MULL); for (let i = 0; i < n; i++) panel(b, f, i * f.l / n - .05, i * f.l / n + .05, y0, y1, .04, MULL); }); }
// Deep blue glass behind flat horizontal blades, over a white panelled base.
function blue(P, y0, y1, foot) { walk(P, f => { const n = 6, m = Math.round(f.l / 2.4); panel(b, f, 0, f.l, foot, y0, .02, WHITE); for (let j = 0; j < n; j++) { const lo = mix(y0, y1, j / n), hi = mix(y0, y1, (j + 1) / n); panel(b, f, 0, f.l, lo, hi, 0, jitter(b, j % 3 === 1 ? 0x4d7d9a : 0x3f6a87, .07), j % 3 === 1 ? GLOW : 0); bar(b, f, 0, f.l, hi - .1, hi, 0, .22, 0x7d929c); } for (let i = 0; i < m; i++) panel(b, f, i * f.l / m - .04, i * f.l / m + .04, y0, y1, .03, 0x6d8490); }); }
// Sloping glass skin at the back: P top line (outward to the right), falls `out` metres outwards.
function skin(P, y1, y0, out, hex = TEAL) { walk(P, f => { const n = Math.max(1, Math.round(f.l / 2.4)); for (let i = 0; i < n; i++) { const u = i * f.l / n, e = (i + 1) * f.l / n; for (const [s, t] of [[0, .5], [.5, 1]]) addQuad(b, f(u, mix(y1, y0, t), out * Math.sqrt(t)), f(e, mix(y1, y0, t), out * Math.sqrt(t)), f(e, mix(y1, y0, s), out * Math.sqrt(s)), f(u, mix(y1, y0, s), out * Math.sqrt(s)), jitter(b, hex, .12)); addStrut(b, f(u, y1, .06), f(u, mix(y1, y0, .5), out * .71 + .06), .07, STEEL); } });
  for (const [p, q, s] of [[P[0], P[1], 0], [P.at(-2), P.at(-1), 1]]) { const f = edge(p, q), u = s ? f.l : 0, v = [f(u, y0, 0), f(u, y0, out), f(u, mix(y1, y0, .5), out * .71), f(u, y1, 0)]; addQuad(b, ...(s ? v.reverse() : v), shade(WHITE, .9)); } }

// West wing: beige roof with a white parapet, glass roofed gallery inside, glass skin outside.
const N = 7, r = P => [...P].reverse();
{ const F = L + 2, T = F + 11, O = arc3([-38.1, -50.1], [-56.3, -22.9], [-59.8, 6.6], N), M = arc3([-29.8, -42.3], [-40.5, -13.5], [-40.9, 5.4], N), I = arc3([-20.4, -33.6], [-34.3, -13.5], [-36.2, 5.4], N);
  strip(O, M, T, T, SAND); strip(M, I, T - 2.6, T - 2.9, TEAL, i => jitter(b, 0x5d6a6c, .1));
  parapet(O, T); parapet(r(M), T); parapet([M[0], O[0]], T); parapet([O[N], M[N]], T); solid(r(M), T - 3, T, WHITE);
  for (let i = 0; i <= N; i += 1) { const k = Math.floor(i), p = i % 1 ? M[k].map((v, j) => (v + M[k + 1][j]) / 2) : M[k], q = i % 1 ? I[k].map((v, j) => (v + I[k + 1][j]) / 2) : I[k]; const f = edge(p, q); bar(b, f, 0, f.l, T - 2.9, T - 2.2, -.2, .2, WHITE); panel(b, (u, y, d) => f(f.l - u, y, -d), 0, f.l, T - 2.9, T - 2.2, .2, WHITE); }
  walk(r(I), f => bar(b, f, 0, f.l, T - 3.3, T - 2.2, -.4, .15, WHITE)); blue(r(I), F + .6, T - 3.3, L - 1.2);
  solid([I[0], O[0]], L - 1.2, T, 0xaaa79f); solid([O[N], I[N]], L - 1.2, T - 2, 0xaaa79f); solid(O, L - 1, T, 0x9d9b94);
  skin(O.slice(0, 5), T - .6, L + 1.2, 6.5); skin(O.slice(4), T - 2.8, L + 1.2, 6.5);
  // White framed terrace on the skin, and the roof plant room.
  { const f = edge(O[4], O[7]); for (const [u0, u1, d0, d1] of [[-1, f.l + 1, 6.3, 7], [-1, -.4, 0, 6.6], [f.l + .4, f.l + 1, 0, 6.6]]) bar(b, f, u0, u1, L - 1, T - 2.2, d0, d1, WHITE); bar(b, f, 0, f.l, T - 5, T - 4.6, 1, 6.5, SAND); }
  { const f = edge(I[0], O[0]); for (let i = 0; i < 4; i++) for (const y of [1.2, 5.8]) panel(b, f, 1.6 + i * 4.6, 4.6 + i * 4.6, F + y, F + y + 2.6, .04, jitter(b, GLASS, .15)); }
  { const f = edge([-50, -28], [-43, -25.5]); bar(b, f, 0, f.l, T, T + 2.2, -4, 0, WHITE); for (const s of [0, 1]) panel(b, f, s * f.l / 2 + .4, (s + 1) * f.l / 2 - .4, T + .7, T + 1.7, .03, 0x55595a); panel(b, (u, y, d) => f(f.l - u, y, d - 4), 0, f.l, T, T + 2.2, 0, WHITE); }
}
// Lower second part of the wing, then the straight hall that points at the plaza.
{ const F = L + 1.2, T = L + 14.8, O = arc3([-57.1, 8.2], [-54, 25.5], [-48.7, 35], 4), I = arc3([-38, 5.4], [-36.3, 13.5], [-32.6, 20.7], 4), J = I.map(p => [p[0] + 3, p[1] - .4]);
  strip(O, I, T, T, SAND); parapet(O, T); parapet(r(I), T); parapet([I[0], O[0]], T); strip(I, J, T - .7, T - .8, TEAL); walk(r(J), f => bar(b, f, 0, f.l, T - 1.4, T - .7, -.35, .15, WHITE)); solid(r(I), T - 2, T, WHITE); glazed(r(J), F, T - 1.4, 2, L); solid(O, L, T, 0x9d9b94); skin(O, T - 1.4, L + 2.5, 5.5); }
// Its end wall is the entrance: a tall dark glass slab in a white frame, the name over the canopy, doors, a ramp on the left and steps on the right.
{ const T = L + 18.6, Q = [[-24.2, 17.8], [-18.4, 27.3], [-50, 45.3], [-53.3, 39.8]], f = edge(Q[1], Q[0]), D = L + 1.2, W = f.l;
  addQuad(b, ...r(Q).map(p => at(p, T)), SAND); for (const [i, j] of [[1, 0], [0, 3], [3, 2], [2, 1]]) { parapet([Q[i], Q[j]], T, .9); if (i !== 1) solid([Q[i], Q[j]], L, T, 0xb9bbb7); }
  for (const s of [0, 1]) bar(b, f, s * (W - .6), s * (W - .6) + .6, L, T + .9, 0, .45, WHITE); bar(b, f, 0, W, T + .35, T + .9, 0, .5, WHITE);
  const y0 = D + 3.9, y1 = T + .35, nc = 9, nr = 9, tone = [0x5d6468, 0x474f58, 0x2b3540, 0x1f2b38, 0x20303f, 0x24384a, 0x2a4256, 0x2d485d, 0x2f4b60]; // grey at the foot, night blue above
  for (let j = 0; j < nr; j++) { for (let i = 0; i < nc; i++) panel(b, f, .6 + i * (W - 1.2) / nc, .6 + (i + 1) * (W - 1.2) / nc, mix(y0, y1, j / nr), mix(y0, y1, (j + 1) / nr), .1, jitter(b, tone[j], .1)); panel(b, f, .6, W - .6, mix(y0, y1, j / nr) - .035, mix(y0, y1, j / nr) + .035, .13, 0x55626b); } for (let i = 1; i < nc; i++) panel(b, f, .6 + i * (W - 1.2) / nc - .035, .6 + i * (W - 1.2) / nc + .035, y0, y1, .13, 0x55626b);
  signText(b, f, '나로우주센터', W / 2, D + 5.35, 1, { d: .2, hex: 0x9fc6d6, bucket: GLOW, gap: .26, w: .13 }); signText(b, f, '우주과학관', W / 2, D + 4.05, 1, { d: .2, hex: 0x9fc6d6, bucket: GLOW, gap: .5, w: .13 });
  bar(b, f, -.6, W + 1.6, D + 3.15, D + 3.75, 0, 2.2, WHITE); panel(b, f, .6, W - .6, D + 2.45, D + 3.15, .1, 0x35304f); for (let i = 0; i < 10; i++) { const u = .8 + i * (W - 1.6) / 10; panel(b, f, u + .06, u + (W - 1.6) / 10 - .06, D + .05, D + 2.4, .12, jitter(b, 0x4f7f80, .12), GLOW); panel(b, f, u - .06, u + .06, D, D + 2.45, .14, 0xaab0ae); }
  bar(b, f, 0, W, L - .6, D, 0, 2.4, STONE); // landing
  const w0 = .3, w1 = W * .57, v0 = w1 + .35, v1 = W - .3, E = 9.4; for (let i = 0; i < 6; i++) { const d0 = 2.4 + i * (E - 2.4) / 6, d1 = 2.4 + (i + 1) * (E - 2.4) / 6, ya = mix(D, L + .3, i / 6), yb = mix(D, L + .3, (i + 1) / 6); addQuad(b, f(w0, yb, d1), f(w1, yb, d1), f(w1, ya, d0), f(w0, ya, d0), jitter(b, 0xa39d92, .04)); if (i % 2) addQuad(b, f(2.3, yb + .01, d1 - .25), f(4.1, yb + .01, d1 - .25), f(4.1, ya + .01, d0 + .25), f(2.3, ya + .01, d0 + .25), 0x6f6d69); }
  for (const [u, k] of [[w0, -1], [w1, 1]]) { const q = [f(u, L - .6, 2.4), f(u, L - .6, E), f(u, L + .3, E), f(u, D, 2.4)]; addQuad(b, ...(k > 0 ? q.reverse() : q), STONE); }
  for (let i = 0; i < 6; i++) bar(b, f, v0, v1, L - .6, D - (i + 1) * .15, 2.4 + i * 1.1, 2.4 + (i + 1) * 1.1, jitter(b, 0x9d978c, .06));
  for (const u of [w0, w1 + .17, v1 + .1]) { addStrut(b, f(u, D + 1, 2.4), f(u, L + 1.2, E), .045, 0xb0b5b6); addStrut(b, f(u, D + .55, 2.4), f(u, L + .75, E), .03, 0xb0b5b6); for (let i = 0; i < 5; i++) { const d = mix(2.5, E - .1, i / 4), y = mix(D, L + .2, i / 4); addStrut(b, f(u, y - .1, d), f(u, y + 1, d), .035, 0xb0b5b6); } bar(b, f, u - .12, u + .12, L - .5, L + 1.25, E, E + .24, 0x9fa4a5); }
  bar(b, f, 0, W, L - .6, L + .33, E, 17.6, 0xa09a8e); // level paving to the round plaza
  for (const [u0, u1] of [[-8.5, -.5], [W + .5, W + 6]]) bar(b, f, u0, u1, L - .3, L + .75, 6.6, 7.8, 0x4a5a3a); }
// South wing.
const SF = L + 5, ST = SF + 10.8;
{ const O = arc3([-44.6, 42], [-30.4, 56.7], [4, 68.2], N), M = arc3([-24.9, 32.7], [-12.9, 44.2], [3.4, 49.1], N), I = arc3([-23.4, 29.6], [-10.6, 41], [2.6, 45.8], N);
  strip(O, M, ST, ST, SAND); strip(M, I, ST - 2.4, ST - 2.7, TEAL, i => jitter(b, 0x5d6a6c, .1)); parapet(r(I).map((_, i) => M[N - i]), ST); parapet(O, ST); parapet([M[0], O[0]], ST); parapet([O[N], M[N]], ST); solid(r(M), ST - 3, ST, WHITE);
  for (let i = 0; i <= N; i++) { const f = edge(M[i], I[i]); bar(b, f, 0, f.l, ST - 2.7, ST - 2, -.18, .18, WHITE); } walk(r(I), f => bar(b, f, 0, f.l, ST - 3.1, ST - 2, -.35, .15, WHITE)); glazed(r(I), L + 1.2, ST - 3.1, 2.4, L - .4);
  solid(O, L + 3, ST, 0xaaa79f); solid([O[N], I[N]], L + 3, ST, 0xaaa79f); solid([I[0], O[0]], L + 2, ST - 2, 0xaaa79f); skin(O.slice(1, 6), ST - .8, L + 7.4, 5, 0x77807f); }
{ // White canopy of the side entrance, doors, forecourt; the long link hall beside it.
  const y = SF + 5.2, f = edge([10.3, 39.8], [-3.1, 38.2]), Q = [[-3.1, 38.2], [10.3, 39.8], [10, 45.8], [-5.3, 44.7]]; bar(b, f, 0, f.l, y, y + 1.5, -6.5, 0, WHITE); for (const s of [.4, f.l / 2, f.l - .4]) addStrut(b, f(s, L + 3, -.5), f(s, y, -.5), .16, STEEL);
  bar(b, f, -.5, f.l + .5, L + 1, SF, -7, 1.2, STONE); for (let i = 0; i < 6; i++) bar(b, f, 0, f.l, L + 1, SF - (i + 1) * .3, 1.2 + i * .4, 1.6 + i * .4, jitter(b, 0x9d978c, .06)); panel(b, f, .3, f.l - .3, SF + .1, SF + 4.2, -5.6, 0x6f8c98, GLOW); for (let i = 0; i <= 6; i++) bar(b, f, .3 + i * (f.l - .6) / 6 - .06, .3 + i * (f.l - .6) / 6 + .06, SF, SF + 4.2, -5.6, -5.45, STEEL);
  const H = [[8.9, 46.3], [13, 46.3], [11.6, 76.9], [4.7, 76.9]], T = ST - 1; addQuad(b, at(H[0], T), at(H[3], T), at(H[2], T), at(H[1], T), SAND); for (const [i, j] of [[1, 0], [0, 3], [3, 2], [2, 1]]) { parapet([H[i], H[j]], T); solid([H[i], H[j]], L + 3, T, 0xb3b0a8); const g = edge(H[i], H[j]); if (g.l > 9) for (let k = 0; k < 5; k++) panel(b, g, k * g.l / 5 + .5, (k + 1) * g.l / 5 - .5, T - 3.4, T - 1.4, .04, jitter(b, GLASS, .15)); } }
{ // Dome of metal and glass on a low drum, joined by a silver tube.
  const c = [36.7, 42.3], y = L + 5, R = 12.6, prof = [[R + .9, L + 1], [R + .9, y, STONE], [R, y, 0x6d6a64], [R, y + 1.2, 0x49555a]]; for (let i = 1; i <= 8; i++) { const t = i / 8 * Math.PI / 2; prof.push([i === 8 ? 0 : Math.cos(t) * R, y + 1.2 + Math.sin(t) * 11.6, 0x6f7d7e]); } const n = 20;
  const p = (R0, h, i) => [c[0] + Math.sin(i / n * TAU) * R0, h, c[1] + Math.cos(i / n * TAU) * R0]; for (let j = 1; j < prof.length; j++) for (let i = 0; i < n; i++) { const [r0, y0] = prof[j - 1], [r1, y1, h] = prof[j], hex = j > 3 ? shade(h, ((i + j) % 2 ? .93 : 1.05) * (.96 + b.rng() * .08)) : h; if (r1) addQuad(b, p(r0, y0, i), p(r0, y0, i + 1), p(r1, y1, i + 1), p(r1, y1, i), hex); else addTri(b, p(r0, y0, i), p(r0, y0, i + 1), p(0, y1, 0), hex); }
  for (let i = 0; i < n; i += 2) for (let k = 0; k < 6; k++) { const q = t => p(Math.cos(t) * R + .05, y + 1.2 + Math.sin(t) * 11.6 + .05, i); addStrut(b, q(k / 8 * Math.PI / 2), q((k + 1) / 8 * Math.PI / 2), .07, 0x99a1a2); }
  const A = [12.5, 47.1], B = [26, 43.6], m = 12, q = (P, i, s) => { const a = i / m * TAU, d = Math.hypot(B[0] - A[0], B[1] - A[1]), nx = -(B[1] - A[1]) / d, nz = (B[0] - A[0]) / d; return [P[0] + nx * Math.cos(a) * 2.7, y + 3 + Math.sin(a) * 2.7, P[1] + nz * Math.cos(a) * 2.7]; }; for (let i = 0; i < m; i++) for (let k = 0; k < 5; k++) { const P = [0, 1].map(j => A.map((v, w) => mix(v, B[w], (k + j) / 5))); addQuad(b, q(P[0], i + 1), q(P[0], i), q(P[1], i), q(P[1], i + 1), shade(0x9ea4a5, k % 2 ? 1 : .92)); } for (const t of [.3, .75]) { const x = mix(A[0], B[0], t), z = mix(A[1], B[1], t); addPolyFrustum(b, { cx: x, cz: z, y0: L + 1, y1: y + .5, r0: .5, r1: .5, sides: 8, hex: WHITE }); } }
// Long white hall: one arched shell between two arcs, high windows and porches on the inner side.
{ const F = L + 10, n = 9, I = arc3([22.4, 82.3], [53.7, 69.3], [76.1, 42.1], n), O = arc3([24.8, 113.5], [73.7, 90.5], [102.1, 57.4], n), S = [[0, 8.6], [.08, 9.6], [.3, 11.2], [.6, 11.4], [.85, 10], [1, 7.6]], P = (i, k) => { const [t, h] = S[k]; return [mix(I[i][0], O[i][0], t), F + h, mix(I[i][1], O[i][1], t)]; };
  for (let i = 0; i < n; i++) for (let k = 0; k < 5; k++) addQuad(b, P(i, k + 1), P(i + 1, k + 1), P(i + 1, k), P(i, k), shade(0xc6c8c6, i % 2 ? 1 : .97)); 
  solid(r(I), L + 4, F + 8.6, 0xadafac); solid(O, L + 6, F + 7.6, 0xadafac); for (const [i, s] of [[0, 0], [n, 1]]) { const g = s ? edge(O[n], I[n]) : edge(I[0], O[0]); const top = S.map(([t, h]) => [g.l * t, F + h]); for (let k = 0; k < 5; k++) { const [u, y] = s ? [g.l - top[k + 1][0], top[k + 1][1]] : top[k], [v, z] = s ? [g.l - top[k][0], top[k][1]] : top[k + 1]; addQuad(b, g(u, L + 4), g(v, L + 4), g(v, z), g(u, y), 0xadafac); } }
  walk(r(I), (f, i) => { bar(b, f, 0, f.l, F + 8.2, F + 8.9, 0, .5, WHITE); bar(b, f, .5, f.l - .5, F + 5, F + 7, 0, .08, STEEL); panel(b, f, .62, f.l - .62, F + 5.1, F + 6.9, .09, jitter(b, GLASS, .15)); bar(b, f, -.15, .15, L + 4, F + 8.2, 0, .25, 0x9b9e9c); if (i % 4 === 1) { bar(b, f, .3, f.l - .3, F + 3.6, F + 4.1, 0, 3, WHITE); panel(b, f, 1, f.l - 1, F, F + 3.2, .05, 0x6f8c98, GLOW); for (const u of [.6, f.l - .6]) addStrut(b, f(u, F - 3, 2.7), f(u, F + 3.6, 2.7), .1, STEEL); } }); }
{ // Annex under two low metal gables with solar panels.
  const F = L + 11, x = [-12.3, 4.4, 20.4], z0 = 84, z1 = 107; for (let k = 0; k < 2; k++) { const a = x[k], c = x[k + 1] - .5, m = (a + c) / 2, e = F + 5, t = F + 6.8; addBox(b, a, c, L + 5, e, z0, z1, 0xa9aaa6, 0, { top: false }); addQuad(b, [a - .3, e, z1 + .4], [m, t, z1 + .4], [m, t, z0 - .4], [a - .3, e, z0 - .4], 0x969b9d); addQuad(b, [m, t, z1 + .4], [c + .3, e, z1 + .4], [c + .3, e, z0 - .4], [m, t, z0 - .4], 0xa1a5a6); addTri(b, [a, e, z1], [c, e, z1], [m, t, z1], 0xa9aaa6); addTri(b, [c, e, z0], [a, e, z0], [m, t, z0], 0xa9aaa6);
    for (const s of BOTH) for (let j = 0; j < 4; j++) { const u = s < 0 ? a + 1.4 : m + .8, v = s < 0 ? m - .8 : c - 1.4, h = X => mix(e, t, 1 - Math.abs(X - m) / (m - a)) + .14, q = z0 + 1 + j * 5.2; addQuad(b, [u, h(u), q + 4.9], [v, h(v), q + 4.9], [v, h(v), q], [u, h(u), q], jitter(b, 0x2e3a4c, .1)); } for (let j = 0; j < 3; j++) { const w = (c - a) / 3; panel(b, wallFrame('back', -z0, 0), -(a + (j + 1) * w) + .8, -(a + j * w) - .8, F + 1.2, F + 3.2, .04, GLASS); } } }

// Round plaza, its three paved arms, the dark round stage with a white screen wall.
const G = L + .35; { const n = 20; for (const [r0, r1, h] of [[0, 3.6, 0x99948a], [3.6, 4.1, 0x6b7378], [4.1, 8.6, 0xa39d91], [8.6, 9.1, 0x7b7c78], [9.1, 12.4, 0x9a958a], [12.4, 15, 0xa9a397]]) for (let i = 0; i < n; i++) { const p = (q, k) => [Math.sin(k / n * TAU) * q, G, Math.cos(k / n * TAU) * q]; if (r0) addQuad(b, p(r0, i), p(r1, i), p(r1, i + 1), p(r0, i + 1), jitter(b, h, .05)); else addTri(b, [0, G, 0], p(r1, i), p(r1, i + 1), h); } lathe(0, 0, [[15, L - .6], [15, G, STONE]], n);
  for (const [a, y1] of [[.63, 2.4], [-2.35, .5]]) { const f = edge([Math.sin(a) * 14.5 + Math.cos(a) * 3.2, Math.cos(a) * 14.5 - Math.sin(a) * 3.2], [Math.sin(a) * 14.5 - Math.cos(a) * 3.2, Math.cos(a) * 14.5 + Math.sin(a) * 3.2]); for (let i = 0; i < 6; i++) bar(b, f, 0, f.l, L - .6, G + y1 * i / 6, -(i + 1) * 2.6, -i * 2.6, jitter(b, 0xa09a8e, .06)); }
  const s = [14.1, -9.9]; addPolyFrustum(b, { cx: s[0], cz: s[1], y0: L - .5, y1: G + .35, r0: 5.4, r1: 5.4, sides: 20, hex: 0x55585a }); const f = arc(...s, 6.6, 1.2); for (let i = 0; i < 7; i++) { const u = i * 1.75; bar(b, f, u, u + 1.75, L - .5, G + 1.5 + Math.sin(i / 6 * Math.PI) * 1.2, -.3, 0, WHITE); } }
// Rocket pads across the road.
const RW = 0xc9cac6, DARK = 0x3a3e43; const rocket = (x, z, prof, n) => lathe(x, z, prof, n);
const fins = (x, z, y0, y1, r, w, sweep, hex, k = 4, off = .785) => { for (let i = 0; i < k; i++) { const a = off + i / k * TAU, p = (d, y, s) => [x + Math.sin(a) * d + Math.cos(a) * s, y, z + Math.cos(a) * d - Math.sin(a) * s]; for (const s of BOTH) { const v = [p(r - .03, y0, s * .04), p(r + w, y0 - sweep * .2, s * .02), p(r + w, y1 - sweep, s * .02), p(r - .03, y1, s * .04)]; addQuad(b, ...(s < 0 ? v : v.reverse()), hex); } } };
const base = (G, x, z, w, t, u = 1.4) => { addPolyFrustum(b, { cx: x, cz: z, y0: G - 1, y1: G + .45, r0: w, r1: w * .92, sides: 12, hex: 0x8e8a81 }); const f = wallFrame('front', z + w + .55, x); bar(b, f, -u, u, G + .5, G + 1.15, -.05, .05, 0x3b474e); for (const s of BOTH) addBox(b, x + s * (u - .3) - .05, x + s * (u - .3) + .05, G - 1, G + .5, z + w + .5, z + w + .6, STEEL); signText(b, f, t, 0, G + .66, .36, { d: .06, hex: 0xd8d5c8, gap: .18 }); };
const K = [63, -95.1], K2 = [32, -47.1]; const pad = ([x, z], q, y) => { addPolyFrustum(b, { cx: x, cz: z, y0: L - 2, y1: y - .1, r0: q * 1.7, r1: q * 1.7, sides: 24, hex: BRICK }); addPolyFrustum(b, { cx: x, cz: z, y0: L - 2, y1: y, r0: q, r1: q, sides: 20, hex: 0xa39d91 }); };
{ const G = L + .3; pad(K, 6, G); pad(K2, 4.6, L - .5);
{ // KSLV-I: 2.9 m first stage, taper, 2 m second stage and nose fairing, 33 m
  const [x, z] = K, y = G + 1.5, r = 1.45, k = v => y + v; addPolyFrustum(b, { cx: x, cz: z, y0: G - 1, y1: G + .5, r0: 3.2, r1: 3, sides: 16, hex: 0x8e8a81 }); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .785, s = Math.sin(a), c = Math.cos(a); addStrut(b, [x + s * 2.5, G + .5, z + c * 2.5], [x + s * 1.4, k(1.3), z + c * 1.4], .16, 0x9a4b2c); addBox(b, x + s * 2.5 - .35, x + s * 2.5 + .35, G + .4, G + .7, z + c * 2.5 - .35, z + c * 2.5 + .35, DARK); }
  rocket(x, z, [[.95, k(-1)], [.62, k(.1), 0x5e5a55], [.5, k(.35), DARK], [r, k(.35), DARK], [r, k(.6), 0x6d7378], [r, k(3.2), RW], [r + .02, k(3.2), DARK], [r + .02, k(3.5), 0x7b8287], [r, k(3.5), DARK], [r, k(9.6), RW], [r + .015, k(9.6), 0x8f969a], [r + .015, k(9.75), 0x8f969a], [r, k(9.75), RW], [r, k(17.2), RW], [r + .015, k(17.2), 0x8f969a], [r + .015, k(17.35), 0x8f969a], [r, k(17.35), RW], [r, k(23.6), RW], [r, k(24.2), 0x33506f], [1.0, k(25.9), RW], [1.0, k(27.6), RW], [1.01, k(27.6), 0x8f969a], [1.01, k(27.75), 0x33506f], [1, k(27.75), RW], [1, k(30), RW], [.9, k(31), RW], [.68, k(31.9), RW], [.38, k(32.6), RW], [0, k(33), 0x7b8287]], 16);
  for (const a of [.55, 3.7]) { const q = arc(x, z, r, a); [...'대한민국'].forEach((c, i) => signText(b, q, c, 0, k(21.2 - i * 1.55), 1.15, { d: .13, hex: 0x26456e, w: .13 })); [...'나로호'].forEach((c, i) => signText(b, q, c, 0, k(8.2 - i * 1.25), .95, { d: .1, hex: 0x3a3e43, w: .13 })); } for (const a of [1.7, 4.9]) { const q = arc(x, z, r, a); bar(b, q, -.12, .12, k(1), k(23), 0, .12, 0xa7acae); } }
base(G, ...K, 3.4, '나로호 모형', 1.8); }
{ const G = L - .5, [x, z] = K2, y = G + .8, r = .5; base(G, x, z, 1.5, '과학로켓'); lathe(x, z, [[.3, y - .3], [.24, y, DARK], [r, y, DARK], [r, y + 1.6, 0x7b8287], [r, y + 5.2, RW], [r, y + 5.4, 0x33506f], [r, y + 9.2, RW], [r, y + 9.5, 0x9a4b2c], [.4, y + 10.4, RW], [.4, y + 11.9, RW], [.27, y + 12.9, RW], [0, y + 13.9, 0x7b8287]], 14); fins(x, z, y + .1, y + 2, r, .95, .8, 0x33506f); }

// Map axes to model axes: the model front looks north-east, to the road.
{ const c = Math.cos(RY), s = Math.sin(RY); for (const k of b.buckets) for (const v of [k.pos, k.norm]) for (let i = 0; i < v.length; i += 3) { const x = v[i], z = v[i + 2]; v[i] = x * c - z * s; v[i + 2] = x * s + z * c; } }
await finishModel(b, id, { quantum: .004, fine: 1 });
