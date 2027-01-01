// Guide centre of the Jangseong Healing Forest on Chukryeongsan, Chuam-ro 716:
// the start of the walks through the planted cypress forest. The building tile
// has one 25 x 17 m outline on the published point. From the air it is a low
// house with a flat pale roof, a slightly higher flat block over the entrance in
// the middle of the south front, a dark porch roof before it and a narrow path
// down to the yard. Heights, cypress boarding, windows, porch posts and signs are
// estimated.
import { signText } from './lib/hangul-mesh.mjs';
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, finishModel, jitter, panel, shade, startModel } from './lib/honam-kit.mjs';

const b = startModel(716, [.66, .5, .28]), id = 'forest-jangseong-chukryeong', G = 3.2;
const board = 0x8c6a4d, beam = 0x7d5638, dark = 0x4a3a2f, seam = 0x51524f, stone = 0x85807a, glass = 0x4c6266, plank = 0x8c735a;
const DEM = `-.8 -.4 .2 .9 1.1 .9 .4 0 -.4 -.6 -.5 -.1 .4 .9 .9 .6 0 -.4 -.7 -.9 -.3 .1 .4 .6 .5 .1 -.5 -.9 -1.1 -1.3 -.2 .1 .2 .2 0 -.5 -1 -1.3 -1.5 -1.5 -.2 -.1 -.1 -.2 -.6 -1.1 -1.5 -1.7 -1.8 -1.8
-.3 -.3 -.4 -.8 -1.3 -1.8 -2.1 -2.2 -2.3 -2.1 -.3 -.3 -.6 -1.1 -1.6 -2.1 -2.3 -2.4 -2.5 -2.4 -.3 -.4 -.7 -1.3 -1.9 -2.3 -2.6 -2.7 -2.8 -2.8 -.3 -.4 -.8 -1.5 -2.1 -2.5 -2.8 -3 -3.1 -3.2 -.2 -.4 -.9 -1.7 -2.4 -2.7 -3 -3.3 -3.5 -3.7`.split(/\s+/).map(Number);
const GX = [-20, -16, -12, -6, 0, 6, 12, 16, 20, 26], GZ = [-14, -9, -4, 0, 4, 9, 12, 15, 18, 22];
const spot = (A, v) => { let i = 0; while (i < 8 && A[i + 1] < v) i++; return [i, Math.max(0, Math.min(1, (v - A[i]) / (A[i + 1] - A[i])))]; };
const ground = (x, z) => { const [i, u] = spot(GX, x + 3.6), [j, v] = spot(GZ, z), at = (m, n) => DEM[n * 10 + m]; return G - .27 + (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v; };
const edge = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), tx = (q[0] - p[0]) / l, tz = (q[1] - p[1]) / l; return [l, (u, y, d = 0) => [p[0] + tx * u - tz * d, y, p[1] + tz * u + tx * d]]; };
const post = (f, u0, u1, y0, y1, d0, d1, hex) => { panel(b, f, u0, u1, y0, y1, d1, hex); addQuad(b, f(u0, y0, d0), f(u0, y0, d1), f(u0, y1, d1), f(u0, y1, d0), shade(hex, .86)); addQuad(b, f(u1, y0, d1), f(u1, y0, d0), f(u1, y1, d0), f(u1, y1, d1), shade(hex, .86)); };

// Upright cypress boards between openings, on a dark ground.
function boards(f, u0, u1, y0, y1, w = .42) {
  if (u1 - u0 < .05) return; const n = Math.max(1, Math.round((u1 - u0) / w)), s = (u1 - u0) / n;
  panel(b, f, u0, u1, y0, y1, 0, 0x5b412f); for (let i = 0; i < n; i++) panel(b, f, u0 + i * s + .012, u0 + (i + 1) * s - .012, y0 + .01, y1 - .01, .03, jitter(b, board, .11));
}
function window(f, u0, u1, y0, y1, cols, rows = 1, lit = .5) {
  const w = (u1 - u0) / cols, h = (y1 - y0) / rows, d = -.16;
  addQuad(b, f(u0, y0, .03), f(u0, y0, d), f(u0, y1, d), f(u0, y1, .03), dark); addQuad(b, f(u1, y0, d), f(u1, y0, .03), f(u1, y1, .03), f(u1, y1, d), dark); addQuad(b, f(u0, y1, d), f(u1, y1, d), f(u1, y1, .03), f(u0, y1, .03), dark);
  for (let i = 0; i < cols; i++) for (let k = 0; k < rows; k++) { const on = b.rng() < lit; panel(b, f, u0 + i * w, u0 + (i + 1) * w, y0 + k * h, y0 + (k + 1) * h, d, on ? shade(0x7d8a80, .8 + b.rng() * .3) : jitter(b, glass, .16), on ? GLOW : 0); }
  for (let i = 0; i <= cols; i++) post(f, u0 + i * w - .045, u0 + i * w + .045, y0, y1, d, d + .1, beam);
  for (let k = 1; k < rows; k++) bar(b, f, u0, u1, y0 + k * h - .035, y0 + k * h + .035, d, d + .08, beam);
  bar(b, f, u0 - .08, u1 + .08, y0 - .1, y0, 0, .12, beam); bar(b, f, u0 - .08, u1 + .08, y1, y1 + .1, 0, .08, beam);
}
const turn = (a, p, c) => (p[0] - a[0]) * (c[1] - a[1]) - (p[1] - a[1]) * (c[0] - a[0]);
const inside = (P, x, z) => { let r = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > z !== P[j][1] > z && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) r = !r; return r; };
// Any flat or sloping roof over a polygon, y a number or y(x, z).
function lid(P, y, hex) {
  const Y = typeof y === 'function' ? y : () => y, v = [...P];
  while (v.length > 2) {
    let k = v.findIndex((p, i) => { const a = v[(i + v.length - 1) % v.length], c = v[(i + 1) % v.length]; return turn(a, p, c) < -1e-6 && !v.some(q => q !== a && q !== p && q !== c && turn(a, p, q) < 0 && turn(p, c, q) < 0 && turn(c, a, q) < 0); }); if (k < 0) k = 0;
    const [a, p, c] = [v[(k + v.length - 1) % v.length], v[k], v[(k + 1) % v.length]]; addTri(b, [a[0], Y(...a), a[1]], [p[0], Y(...p), p[1]], [c[0], Y(...c), c[1]], hex); v.splice(k, 1);
  }
}
const inset = (P, w) => P.map((p, i) => { const a = P[(i + P.length - 1) % P.length], c = P[(i + 1) % P.length], n = (s, e) => { const l = Math.hypot(e[0] - s[0], e[1] - s[1]); return [(e[1] - s[1]) / l, -(e[0] - s[0]) / l]; }, u = n(a, p), v = n(p, c), k = w / Math.max(.3, 1 + u[0] * v[0] + u[1] * v[1]); return [p[0] + (u[0] + v[0]) * k, p[1] + (u[1] + v[1]) * k]; });
// Roof edge: coping on the wall line and the inner face down to the roof.
function rim(P, y0, y1, w, hex, open = []) { const Q = inset(P, w); P.forEach((p, i) => { if (open.includes(i)) return; const j = (i + 1) % P.length, q = P[j], r = Q[j], s = Q[i]; addQuad(b, [p[0], y1, p[1]], [q[0], y1, q[1]], [r[0], y1, r[1]], [s[0], y1, s[1]], hex); addQuad(b, [r[0], y0, r[1]], [s[0], y0, s[1]], [s[0], y1, s[1]], [r[0], y1, r[1]], shade(hex, .8)); }); }
function patches(P, y, s, hex, a = .1) { const X = P.map(p => p[0]), Z = P.map(p => p[1]); for (let x = Math.min(...X); x < Math.max(...X); x += s) for (let z = Math.min(...Z); z < Math.max(...Z); z += s) if ([[0, 0], [s, 0], [0, s], [s, s]].every(c => inside(P, x + c[0], z + c[1]))) addQuad(b, [x, y, z + s], [x + s, y, z + s], [x + s, y, z], [x, y, z], jitter(b, hex, a)); }
const wall = (f, l, holes, y1 = H) => { let u = 0; for (const o of [...holes, null]) { const e = o ? o[0] : l; boards(f, u, e, F + .02, y1); if (o) { const [a, c, lo, hi, n, r, k] = o; boards(f, a, c, F + .02, F + lo - .08); boards(f, a, c, F + hi + .08, y1); window(f, a, c, F + lo, F + hi, n, r, k); u = c; } } bar(b, f, -.03, l + .03, F - .06, F + .14, -.05, .09, dark); };
const rail = (p, q, h = 1.1) => { const l = Math.hypot(q[0] - p[0], q[2] - p[2]), n = Math.max(1, Math.round(l / 1.7)), up = (v, d) => [v[0], v[1] + d, v[2]]; addStrut(b, up(p, h), up(q, h), .055, beam); for (const k of [.35, .68]) addStrut(b, up(p, h * k), up(q, h * k), .028, plank); for (let i = 0; i <= n; i++) { const v = p.map((a, m) => a + (q[m] - a) * i / n); addBox(b, v[0] - .05, v[0] + .05, v[1] - .05, v[1] + h, v[2] - .05, v[2] + .05, beam); } };

// Main floor, roof, raised hall; the front wall steps back at the west end.
const F = 3.9, H = F + 3.3, T = H + .42, HB = H + 1.5, TB = HB + .4, roofC = 0x8d8268, conc = 0xa39d90, coping = 0xb4ac9a;
const P = [[-9.9, 5.4], [-5.8, 5.4], [-5.8, 8.2], [7.6, 8.2], [7.6, 7.6], [14.6, 7.6], [14.6, -7.6], [-9.9, -7.4]];
const C = [[-5.8, 8.2], [7.6, 8.2], [7.6, -.6], [-5.8, -.6]];

// Footing of rough stone, stepping down with the slope.
for (let i = 0; i < 8; i++) { const [l, f] = edge(P[i], P[(i + 1) % 8]); if (l < 1) continue; panel(b, f, 0, l, 0, F, -.02, shade(stone, .5)); for (let r = 0; r < 5; r++) { const n = Math.max(1, Math.round(l / 1.3)), w = l / n; for (let k = 0; k < n + r % 2; k++) { const u0 = Math.max(0, (k - (r % 2) / 2) * w), u1 = Math.min(l, u0 + w * (r % 2 && !k ? .5 : 1)), y = F - (r + 1) * .55; if (u1 > u0 + .1) panel(b, f, u0 + .02, u1 - .02, y + .02, y + .53, .01, jitter(b, stone, .13)); } } }
// Walls: cypress boards between wide windows, concrete posts at the corners.
const W = [[[.8, 3.4, .8, 2.7, 2, 1, .4]], [], null, [], [[.8, 3.2, .7, 2.7, 2, 1, .5], [3.8, 6.2, .7, 2.7, 2, 1, .4]], [[1.4, 4.6, .8, 2.6, 3, 1, .4], [6.4, 8.6, .8, 2.6, 2, 1, .2], [10.6, 13.8, .8, 2.6, 3, 1, .5]], [[2, 4.6, 1.4, 2.6, 2, 1, .3], [7, 9.6, 1.4, 2.6, 2, 1, .3], [14.6, 17.2, 1.4, 2.6, 2, 1, .3], [19.4, 22, 1.4, 2.6, 2, 1, .3]], [[1.6, 4.4, .8, 2.6, 2, 1, .4], [7, 10.6, .8, 2.6, 3, 1, .5]]];
W.forEach((h, i) => { if (!h) return; const [l, f] = edge(P[i], P[(i + 1) % 8]); wall(f, l, h); for (const u of l > 3 ? [0, l - .34] : []) bar(b, f, u, u + .34, F, H, 0, .1, conc); bar(b, f, 0, l, H - .02, T, -.02, .14, conc); });
// Entrance hall: tall glass between concrete fins, a bright band with the name.
{ const [l, f] = edge(P[2], P[3]), y1 = F + 2.75; wall(f, l, [[.7, 3.3, .3, 2.75, 2, 1, .7], [3.9, 9.5, .02, 2.75, 6, 1, .85], [10.1, 12.7, .3, 2.75, 2, 1, .7]], y1 + .1);
  for (const u of [4.83, 6.7]) for (const s of BOTH) bar(b, f, u + s * .14 - .02, u + s * .14 + .02, F + .85, F + 1.6, -.1, .02, 0x8f9493);
  bar(b, f, 0, l, y1 + .05, HB, -.02, .06, 0xc2bcae); bar(b, f, 0, l, HB, TB, -.02, .16, coping); for (const u of [0, 3.4, 9.6, l - .4]) bar(b, f, u, u + .4, F, u && u < 10 ? y1 + .1 : HB, 0, .28, conc);
  signText(b, f, '치유의숲 안내센터', 9.75, y1 + .8, .66, { d: .08, hex: 0x4a3a2f, gap: .16, w: .13 }); }
for (const i of [1, 2, 3]) { const [l, f] = edge(C[i], C[(i + 1) % 4]); boards(f, 0, l, H, HB, .6); if (i === 2) for (let k = 0; k < 4; k++) window(f, 1.2 + k * 3, 3.6 + k * 3, H + .55, HB - .2, 3, 1, .3); bar(b, f, 0, l, HB, TB, -.02, .16, coping); }
// Flat roofs with upstands, joints in the pale deck, vents and a hatch.
lid(P, H + .05, shade(roofC, .9)); patches(inset(P, .5), H + .09, 2, roofC, .06); rim(P, H + .05, T, .32, coping, [2]);
lid(C, HB + .05, shade(roofC, .8)); patches(inset(C, .5), HB + .09, 2.05, 0x7d7558, .07); rim(C, HB + .05, TB, .32, coping);
for (const [x, z, h, r] of [[11.2, -4.2, .7, .3], [-7.6, -4.8, .6, .25], [3, -4.6, .5, .22]]) { addPolyFrustum(b, { cx: x, cz: z, y0: H, y1: H + h, r0: r, r1: r, sides: 8, hex: 0x8f9290, capTop: false }); addPolyFrustum(b, { cx: x, cz: z, y0: H + h, y1: H + h + .22, r0: r * 1.7, r1: r * .4, sides: 8, hex: 0x787c7a, capBot: true }); }
for (const z of [-3.6, -1.6]) { addBox(b, 11.6, 13, H + .15, H + 1.05, z, z + 1, 0xb0b1ab); addQuad(b, [11.72, H + .28, z + 1.01], [12.88, H + .28, z + 1.01], [12.88, H + .92, z + 1.01], [11.72, H + .92, z + 1.01], 0x5c605f); }

// Porch: dark ribbed roof on paired cypress posts, landing, steps to the yard.
{ const x0 = -6.2, x1 = 1.2, z0 = 8.2, z1 = 12.2, a = F + 3.05, c = F + 2.7, n = 9, w = (x1 - x0) / n, deck = F - .02;
  for (let i = 0; i < n; i++) { const p = x0 + i * w; addQuad(b, [p, c + .14, z1], [p + w, c + .14, z1], [p + w, a + .14, z0], [p, a + .14, z0], jitter(b, 0x4b544a, .07)); bar(b, (u, y, d) => [u, y, z1 + d], p - .03, p + .03, c + .1, c + .2, -.4, .02, 0x3f463f); }
  addQuad(b, [x1, c, z1], [x0, c, z1], [x0, a, z0], [x1, a, z0], 0xa07a57); addQuad(b, [x0, c - .1, z1], [x1, c - .1, z1], [x1, c + .15, z1], [x0, c + .15, z1], dark); for (const s of BOTH) { const x = s < 0 ? x0 : x1, v = [[x, c - .1, z1], [x, a - .1, z0], [x, a + .15, z0], [x, c + .15, z1]]; addQuad(b, ...(s > 0 ? v : v.reverse()), dark); }
  for (const x of [x0 + .35, -2.5, x1 - .35]) { addBox(b, x - .11, x + .11, F, c - .05, z1 - .5, z1 - .28, beam); addBox(b, x - .22, x + .22, F - .02, F + .18, z1 - .61, z1 - .17, stone); addStrut(b, [x, c - .75, z1 - .4], [x, c + .05, z1 - 1.35], .07, beam); } addBox(b, x0 + .1, x1 - .1, c - .18, c + .02, z1 - .5, z1 - .28, beam, 0, { bottom: true });
  addBox(b, x0, x1, 0, deck, z0, z1, conc); for (let i = 0; i < 10; i++) addQuad(b, [x0 + .02, F, z0 + (i + 1) * .4 - .01], [x1 - .02, F, z0 + (i + 1) * .4 - .01], [x1 - .02, F, z0 + i * .4 + .01], [x0 + .02, F, z0 + i * .4 + .01], jitter(b, plank, .1));
  const X = -2.5, g = ground(X, z1 + 4), m = Math.round((F - g) / .165); for (let i = 1; i < m; i++) addBox(b, X - 1.4, X + 1.4, Math.max(0, F - i * .165 - .3), F - i * .165, z1 + (i - 1) * .36, z1 + i * .36 + .03, i % 2 ? 0x9b958b : 0x8f897f);
  rail([x0 + .1, F, z1 - .1], [X - 1.5, F, z1 - .1]); rail([X + 1.5, F, z1 - .1], [x1 - .1, F, z1 - .1]); rail([x0 + .1, F, z0 + .3], [x0 + .1, F, z1 - .1]); rail([x1 - .1, F, z1 - .1], [x1 - .1, F, z0 + .3]);
  for (const s of BOTH) { const p = [X + s * 1.5, F, z1], q = [X + s * 1.5, g, z1 + m * .36]; for (const h of [.5, .95]) addStrut(b, [p[0], p[1] + h, p[2]], [q[0], q[1] + h, q[2]], .045, beam); for (const t of [.02, .5, .98]) { const v = p.map((e, k) => e + (q[k] - e) * t); addBox(b, v[0] - .05, v[0] + .05, Math.max(0, v[1] - .3), v[1] + .98, v[2] - .05, v[2] + .05, beam); } }
  for (const x of [x0 + .35, x1 - .35]) addBox(b, x - .09, x + .09, c - .5, c - .25, z1 - .27, z1 - .12, 0xd9c08a, GLOW); }
// Paved court west of the porch and clipped shrubs along the east front.
{ const y = (x, z) => ground(x, z) + .07; for (let i = 0; i < 2; i++) for (let j = 0; j < 4; j++) { const x = -10 + i * 1.8, z = 5.6 + j * 1.7; addQuad(b, [x, y(x, z + 1.66), z + 1.66], [x + 1.76, y(x + 1.76, z + 1.66), z + 1.66], [x + 1.76, y(x + 1.76, z), z], [x, y(x, z), z], jitter(b, 0x9a9384, .07)); }
  for (let i = 0; i < 18; i++) { const x = 2.6 + (i % 9) * 1.35 + b.rng() * .4, z = 9.6 + (i / 9 | 0) * 2 + b.rng() * .6, g = ground(x, z), r = .7 + b.rng() * .35, c = jitter(b, 0x3f4a30, .16); addPolyFrustum(b, { cx: x, cz: z, y0: Math.max(0, g - .2), y1: g + r * .8, r0: r * .9, r1: r, sides: 7, hex: c, capTop: false }); addPolyFrustum(b, { cx: x, cz: z, y0: g + r * .8, y1: g + r * 1.45, r0: r, r1: r * .45, sides: 7, hex: jitter(b, 0x4a5636, .14) }); } }
// Trail board: a cypress trunk pair with a carved name plank.
{
  const x = -7.4, z = 17, g = ground(x, z), f = (u, y, d = 0) => [x + u, g + y, z + d];
  for (const s of BOTH) { addPolyFrustum(b, { cx: x + s * 1.9, cz: z, y0: Math.max(0, g - .6), y1: g + 2.7, r0: .19, r1: .16, sides: 8, hex: 0x7b5038 }); addPolyFrustum(b, { cx: x + s * 1.9, cz: z, y0: g + 2.7, y1: g + 2.85, r0: .25, r1: .06, sides: 8, hex: dark }); }
  bar(b, f, -1.75, 1.75, 1.65, 2.45, -.07, .07, 0x9c7450); panel(b, (u, y, d) => f(-u, y, -d), -1.75, 1.75, 1.65, 2.45, .07, 0x7f5d40); signText(b, f, '축령산 편백숲', 0, 1.84, .44, { d: .085, hex: 0x3b2b20, gap: .1, w: .13 });
  bar(b, f, -1.75, 1.75, .7, 1.5, -.04, .04, 0x65705a); for (const [u, y, w, h, c] of [[-1.2, .8, .5, .6, 0x91a07c], [-.35, .8, .8, .6, 0xc9c1a4], [.95, .8, 1.1, .6, 0xc9c1a4], [-.35, .95, .6, .05, 0x9a6b45], [-.2, .95, .05, .35, 0x9a6b45], [.9, 1.1, .8, .05, 0x6f7d58], [.7, .9, .05, .25, 0x6f7d58]]) panel(b, f, u - w / 2, u + w / 2, y, y + h, .05 + (h < .4 ? .012 : 0), c);
}
await finishModel(b, id, { fine: .8 });
