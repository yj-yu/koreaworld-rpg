// Seongpanak visitor center of Hallasan National Park at 33.38507 N, 126.61928 E.
// From the air it is a low flat building let into the slope: a brown planted
// roof bent round a narrow triangular court, a lawn on the uphill half, a broad
// stair from the lawn into the court and a small hall with a pitched roof on the
// north side. The ground falls about five metres to the car park, so the east
// front shows two storeys. Four basalt pillars and a rough name stone stand by
// the trail in a published photograph. Walls, windows, solar panels, the porch
// and all heights are estimated.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addTri, bar, curtainWall, finishModel, handrail, jitter, panel, shade, startModel, steps } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(750, [.62, .5, .32]), id = 'npark-hallasan-seongpanak', L = 4;   // y = 0 is 4 m below the pivot
const basalt = 0x5f5d58, pale = 0xa39f94, wood = 0x7a6351, woodD = 0x4a392c, zinc = 0x66756c, frame = 0x3f4547, glass = 0x465c64, sedum = 0x6b5c43, lawn = 0x6a6747, olive = 0x626a4c;
const DEM = `4.2 3.8 3.5 3.2 3.2 3.2 3.3 3.3 3 2.8 2.7 3.6 3.3 2.9 2.7 2.8 3 3 2.8 2.5 2.3 2.3 2.7 2.5 2.3 2.2 2.2 2.4 2.4 2.3 2.1 2 2 1.6 1.6 1.4 1.4 1.5 1.7 1.7 1.6 1.4 1.3 1.5
.4 .5 .4 .4 .6 .8 .8 .6 .5 .5 .8 -.8 -.6 -.6 -.4 -.2 0 .1 -.1 -.3 -.3 0 -1.6 -1.4 -1.3 -1.2 -.9 -.7 -.6 -.7 -.9 -1 -.8 -2.1 -1.9 -1.8 -1.8 -1.7 -1.5 -1.3 -1.2 -1.3 -1.6 -1.5
-2.3 -2.2 -2.2 -2.3 -2.4 -2.3 -2 -1.9 -1.9 -2.2 -2.2 -2.5 -2.5 -2.7 -2.9 -3.1 -3.2 -2.9 -2.7 -2.6 -2.7 -2.8 -2.8 -3 -3.1 -3.3 -3.5 -3.7 -3.6 -3.3 -3.2 -3.2 -3.3 -3.1 -3.3 -3.4 -3.4 -3.6 -3.8 -4 -3.9 -3.7 -3.7 -3.8`.split(/\s+/).map(Number);
const ground = (x, z) => { const p = Math.max(0, Math.min(9.99, (x + 30) / 6)), q = Math.max(0, Math.min(10.99, (z + 30) / 6)), i = p | 0, j = q | 0, u = p - i, v = q - j, a = (m, n) => DEM[n * 11 + m]; return (a(i, j) * (1 - u) + a(i + 1, j) * u) * (1 - v) + (a(i, j + 1) * (1 - u) + a(i + 1, j + 1) * u) * v + L; };
// Polygons run left to right along the front, then round: frames point outwards.
const run = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), t = [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; return [l, (u, y, d = 0) => [p[0] + t[0] * u - t[1] * d, y, p[1] + t[1] * u + t[0] * d]]; };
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
// Rough basalt laid in broken courses; a hole [u0, u1, y0, y1] leaves an opening.
function stone(f, u0, u1, y0, y1, { h = .55, w = 1.25, holes = [], hex = basalt } = {}) {
  panel(b, f, u0, u1, y0, y1, 0, shade(hex, .62));
  const n = Math.max(1, Math.round((y1 - y0) / h)), s = (y1 - y0) / n;
  for (let j = 0; j < n; j++) for (let u = u0; u < u1 - .05;) {
    let v = Math.min(u1, u + w * (.6 + b.rng() * .8)); if (u1 - v < .4) v = u1;
    const a = y0 + j * s + .025, c = y0 + (j + 1) * s - .025, hit = holes.some(o => v > o[0] && u < o[1] && c > o[2] && a < o[3]);
    if (!hit) panel(b, f, u + .025, v - .025, a, c, .04 + b.rng() * .03, jitter(b, hex, .22)); u = v;
  }
}
// Deep framed window with a stone sill.
function win(f, u0, u1, y0, y1, cols, rows = 1, lit = .4) { curtainWall(b, f, u0, u1, y0, y1, { cols, rows, glass, frame, lit, d: .08, bar: .07, depth: .08 }); bar(b, f, u0 - .15, u1 + .15, y0 - .16, y0, 0, .26, pale); }


const F = 2.5, U = 6, R = 9.2, T = 9.8, A = 7;   // front floor, upper floor, roof, roof edge, lawn
const P = [[-19.7, 11.6], [-16.3, 19.8], [8.2, 19.8], [8.2, 7.2], [4.6, 7.2], [4.6, -4.4], [-2.5, -4.4], [-6, 10.8], [-8.3, 10.5], [-10.2, 2.3], [-17.8, 4]];
const base = i => { const p = P[i], q = P[(i + 1) % P.length]; return Math.max(0, Math.min(ground(...p), ground(...q)) - .7); };

// Roof: planted beds inside a pale edge; the north-east bay is coated and carries plant.
lid(inset(P, .4), R, shade(sedum, .92)); patches(inset(P, .9).map(p => [Math.min(p[0], 4), p[1]]), R + .05, 1.9, sedum, .13); rim(P, R, T, .4, pale);
addQuad(b, [4.6, R + .06, 19.4], [7.8, R + .06, 19.4], [7.8, R + .06, 7.6], [4.6, R + .06, 7.6], olive); addBox(b, 4.35, 4.6, R, R + .3, 7.6, 19.4, pale);
for (const [x, z, w, d, h] of [[6.2, 14.4, 1.5, 1.1, 1.1], [6.3, 12.4, 1.1, .9, .9], [5.6, 10.2, .9, 1.3, .8]]) { addBox(b, x - w / 2, x + w / 2, R + .1, R + h, z - d / 2, z + d / 2, 0xb3b4ae); addPolyFrustum(b, { cx: x, cz: z, y0: R + h, y1: R + h + .06, r0: .36, r1: .36, sides: 8, hex: 0x54595a }); }

// East front: basalt, a glazed hall behind pale upright fins, ribbon windows.
{ const [l, f] = run(P[1], P[2]), c = 15.8, a = c - 4.6, e = c + 4.6;
  stone(f, 0, l, 0, T, { h: .62, w: 1.5, holes: [[a, e, F, T - .6], [1.4, a - 1.2, U + .9, U + 2.5], [1.4, 5.2, F + 1, F + 2.6], [e + .8, l - .8, U + .9, U + 2.5]] });
  win(f, 1.4, a - 1.2, U + .9, U + 2.5, 8); win(f, 1.4, 5.2, F + 1, F + 2.6, 4); win(f, e + .8, l - .8, U + .9, U + 2.5, 2);
  curtainWall(b, f, a, e, F, U - .5, { cols: 7, rows: 1, glass, frame, lit: .7, d: .06, depth: .12 }); curtainWall(b, f, a, e, U, T - .6, { cols: 7, rows: 1, glass, frame, lit: .5, d: .06, depth: .12 }); bar(b, f, a, e, U - .5, U, 0, .2, pale);
  for (const k of BOTH) { bar(b, f, c + k * .8 - .72, c + k * .8 + .72, F + .04, F + 2.5, .06, .2, frame); panel(b, f, c + k * .8 - .62, c + k * .8 + .62, F + .14, F + 2.4, .21, 0x84979b, GLOW); bar(b, f, c + k * .22 - .03, c + k * .22 + .03, F + .8, F + 1.7, .21, .3, 0xa9aeac); }
  for (let i = 0; i < 19; i++) { const u = a + .1 + i * (e - a - .2) / 18; bar(b, f, u - .05, u + .05, U + .05, T - .1, .75, 1.15, 0xb3ada0); } bar(b, f, a - .1, e + .1, T - .15, T + .1, 0, 1.3, pale);
  bar(b, f, a - .7, e + .7, U - .35, U, 0, 3, shade(zinc, .9)); bar(b, f, a - .6, e + .6, U - .43, U - .35, 0, 2.9, wood);
  for (const u of [a - .3, e + .3]) { const p = f(u, 0, 2.7); addPolyFrustum(b, { cx: p[0], cz: p[2], y0: F - .3, y1: U - .35, r0: .13, r1: .13, sides: 8, hex: woodD, capTop: false }); }
  bar(b, f, a - .4, e + .4, U + .02, U + 1, 2.72, 2.86, 0x3a332d); bar(b, (u, y, d) => f(a + e - u, y, -d), a - .4, e + .4, U + .02, U + 1, -2.72, -2.7, 0x3a332d); signText(b, f, '성판악탐방안내소', c, U + .18, .7, { d: 2.89, bucket: GLOW, hex: 0xe5dcc6, w: .11, gap: .22 }); }
// Other outer walls: basalt with a few openings; the court is glass on both legs.
for (const [i, H] of [[0, [[2, 6.6, U + .9, U + 2.5]]], [2, [[2, 5, U + .9, U + 2.5], [7, 10, U + .9, U + 2.5]]], [4, []], [10, [[1.6, 6, 5, 7.6]]]]) { const [l, f] = run(P[i], P[(i + 1) % P.length]); stone(f, 0, l, base(i), T, { h: .75, w: 1.9, holes: H }); for (const o of H) win(f, ...o, 3); }
for (const i of [6, 7, 8, 9]) { const [l, f] = run(P[i], P[(i + 1) % P.length]); if (i === 7) { stone(f, 0, l, L, T, { h: .75 }); continue; }
  panel(b, f, 0, l, L - .2, L + .35, 0, shade(basalt, .8)); curtainWall(b, f, .3, l - .3, L + .3, R - .5, { cols: Math.round(l / 1.7), rows: 2, glass, frame, lit: .4, d: .05, bar: .08, depth: .12 }); bar(b, f, 0, l, R - .5, T, 0, .18, pale); for (const u of [0, l - .3]) bar(b, f, u, u + .3, L - .2, R - .5, 0, .14, wood); }

// Lawn half: one storey let into the slope, level with the ground behind.
{ const Q = [[-15.4, -5], [6.6, -5], [7.4, -19.4], [-13, -21.2]];
  lid(Q, A, shade(lawn, .9)); patches(inset(Q, .5), A + .05, 2.6, lawn, .12); rim(Q, A, A + .3, .35, pale, [0]);
  for (const i of [1, 2, 3]) { const [l, f] = run(Q[i], Q[(i + 1) % 4]), y = Math.max(0, Math.min(ground(...Q[i]), ground(...Q[(i + 1) % 4])) - .8), H = i === 1 ? [[2, 5, A - 1.5, A - .6], [7, 10, A - 1.5, A - .6]] : []; stone(f, 0, l, y, A + .3, { h: .7, w: 1.8, holes: H }); for (const o of H) win(f, ...o, 3); }
  handrail(b, [[6.4, A + .3, -5.4], [7.2, A + .3, -19.2]], { hex: 0x8d9293, rails: 2, step: 2.4 });
  for (const [x, z, r] of [[-9.6, -18, .9], [-9, -7.6, .75], [1.8, -7.2, 1], [-12, -12, .6]]) for (const [y, a, c] of [[0, .7, 1], [.5, 1, .55]]) addPolyFrustum(b, { cx: x, cz: z, y0: A + y * r, y1: A + (y + .55) * r, r0: r * a, r1: r * c, sides: 7, hex: jitter(b, 0x4c5a35, .1) });
  const x0 = -3.9, x1 = -1.6, z0 = -19.2, z1 = -12.6; addBox(b, x0, x1, A, A + 1.7, z0, z1, 0x47544f); addBox(b, x0 - .25, x1 + .25, A + 1.7, A + 1.88, z0 - .25, z1 + .25, zinc); for (let i = 0; i < 5; i++) addQuad(b, [x0 - .02, A + .3, z0 + .2 + i * 1.28], [x0 - .02, A + .3, z0 + 1.28 + i * 1.28], [x0 - .02, A + 1.5, z0 + 1.28 + i * 1.28], [x0 - .02, A + 1.5, z0 + .2 + i * 1.28], jitter(b, glass, .1)); }
// Stair from the lawn down into the court, with seat blocks, and the court floor.
{ const n = 13, z0 = -5, t = .5, h = (A - L - .1) / n; for (let i = 0; i < n; i++) { const y = A - (i + 1) * h, z = z0 + i * t, x1 = Math.min(-2.6, -2.5 - (z + 4.4) * .23) - .05; addQuad(b, [-15.2, y, z + t], [x1, y, z + t], [x1, y, z], [-15.2, y, z], jitter(b, 0x86837a, .05)); addQuad(b, [-15.2, y, z], [x1, y, z], [x1, y + h, z], [-15.2, y + h, z], 0x64625c); }
  for (const x of [-12.4, -9.4, -6.6]) for (let i = 1; i < n - 1; i += 3) addBox(b, x - .5, x + .5, A - (i + 3) * h, A - i * h + .12, z0 + i * t, z0 + (i + 1.6) * t, 0x9b968a);
  addBox(b, -15.5, -15.1, 0, A + .15, -5, -2.4, basalt); addBox(b, -15.5, -15.1, 0, L + 1.6, -2.4, 1.6, basalt);
  const C = [[-17.8, 4], [-10.2, 2.3], [-8.3, 10.5], [-6, 10.8], [-3.9, 1.5], [-16.8, 1.5]]; lid(C, L + .1, 0x6f6d66); handrail(b, [[-15.3, A + .1, -5], [-15.3, L + 1.6, 1.5]], { hex: wood, rails: 2, step: 2 }); }

// North hall: ribbed roof to the north, solar panels on the south slope.
{ const x0 = 4.6, xr = 7.4, x1 = 13, z0 = -4.4, z1 = 7.2, e = 10.4, r = 12.4, n = 9.3, lo = 0, q = (...v) => addQuad(b, ...v);
  { const [l, f] = run([x1, z1], [x1, z0]); stone(f, 0, l, lo, n, { h: .75, w: 1.9, holes: [[1.6, 5, 5.6, 7.6], [6.6, 10, 5.6, 7.6]] }); win(f, 1.6, 5, 5.6, 7.6, 3); win(f, 6.6, 10, 5.6, 7.6, 3); }
  for (const [p, c, s] of [[[x0, z1], [x1, z1], 1], [[x1, z0], [x0, z0], -1]]) { const [l, f] = run(p, c), at = s > 0 ? [0, xr - x0, l] : [l, l - xr + x0, 0]; stone(f, 0, l, lo, n, { h: .75, w: 1.9 }); const v = [f(at[0], n), f(at[2], n), f(at[2], n), f(at[1], r), f(at[0], e)]; if (s > 0) { addTri(b, v[0], v[1], v[3], woodD); addTri(b, v[0], v[3], v[4], woodD); } else { addTri(b, v[1], v[0], v[3], woodD); addTri(b, v[3], v[0], v[4], woodD); } }
  const a = z0 - .4, c = z1 + .4; q([x0 - .3, e - .1, a], [x0 - .3, e - .1, c], [xr, r + .1, c], [xr, r + .1, a], zinc); q([xr, r + .1, a], [xr, r + .1, c], [x1 + .5, n + .05, c], [x1 + .5, n + .05, a], zinc);
  const S = (t, z, u) => [xr + (x1 + .5 - xr) * t, r + .1 + (n - r - .05) * t + u, z]; for (let i = 0; i <= 14; i++) { const z = a + (c - a) * i / 14; q(S(0, z + .05, .1), S(1, z + .05, .1), S(1, z - .05, .1), S(0, z - .05, .1), shade(zinc, 1.25)); if (i % 1 === 0) { q(S(0, z + .05, 0), S(1, z + .05, 0), S(1, z + .05, .1), S(0, z + .05, .1), shade(zinc, .8)); q(S(1, z - .05, 0), S(0, z - .05, 0), S(0, z - .05, .1), S(1, z - .05, .1), shade(zinc, .8)); } }
  const V = (t, z, u) => [xr + (x0 - .3 - xr) * t, r + .1 + (e - r - .2) * t + u, z]; for (let i = 0; i < 7; i++) for (const t of [.06, .53]) { const z = a + .2 + i * (c - a - .4) / 7, w = (c - a - .4) / 7 - .08; q(V(t + .43, z, .09), V(t + .43, z + w, .09), V(t, z + w, .09), V(t, z, .09), jitter(b, 0x2f3f4d, .08)); }
  addBox(b, xr - .22, xr + .22, r - .05, r + .26, a, c, 0xb5bcb4);
  for (const [z, s] of [[c, 1], [a, -1]]) for (const [p, w] of [[[x0 - .3, e - .1], [xr, r + .1]], [[xr, r + .1], [x1 + .5, n + .05]]]) { const v = [[p[0], p[1] - .3, z], [w[0], w[1] - .3, z], [w[0], w[1], z], [p[0], p[1], z]]; q(...(s > 0 ? v : v.reverse()), shade(zinc, .75)); } }

// Forecourt: basalt slabs, steps and rails.
{ const x0 = -6, x1 = 5.6, z0 = 19.8, z1 = 23.6; addBox(b, x0, x1, 0, F - .02, z0, z1, 0x4b4a47);
  for (let i = 0; i < 7; i++) for (let j = 0; j < 3; j++) { const w = (x1 - x0) / 7, d = (z1 - z0) / 3; addQuad(b, [x0 + i * w + .03, F, z0 + (j + 1) * d - .03], [x0 + (i + 1) * w - .03, F, z0 + (j + 1) * d - .03], [x0 + (i + 1) * w - .03, F, z0 + j * d + .03], [x0 + i * w + .03, F, z0 + j * d + .03], jitter(b, 0x6f6d68, .1)); }
  steps(b, { u: -.2, w: 9, edge: z1, y0: .9, y1: F, n: 7, tread: .34, base: 0, hex: 0x716f6a }); for (const s of [x0 + .2, x1 - .2]) handrail(b, [[s, F, 20], [s, F, z1 - .2]], { hex: wood, r: .045, step: 1.8, rails: 3 }); }
// Name stone and the four pillars of the park's designations.
{ const x = 16.4, z = 21, y = ground(x, z), q = [[-1.1, -.3], [-1.25, 1.6], [-.8, 2.9], [.1, 3.15], [.95, 2.8], [1.2, 1.3], [1.05, -.3]];
  for (const s of BOTH) for (let i = 1; i < 6; i++) { const v = [q[0], q[i], q[i + 1]].map(a => [x + a[0], y + a[1], z + s * .38]); addTri(b, ...(s < 0 ? v : v.reverse()), 0x5a5750); }
  for (let i = 0; i < 6; i++) { const [p, r] = [q[i], q[i + 1]]; addQuad(b, [x + p[0], y + p[1], z - .38], [x + r[0], y + r[1], z - .38], [x + r[0], y + r[1], z + .38], [x + p[0], y + p[1], z + .38], jitter(b, 0x524f49, .15)); }
  const f = (u, v, d) => [x + u, v, z + .38 + d]; bar(b, f, -.36, .36, y + .35, y + 2.75, 0, .04, 0x8f8a7c); [...'한라산'].forEach((c, i) => signText(b, f, c, 0, y + 2.1 - i * .7, .5, { d: .06, hex: 0x2e2c28, w: .13 }));
  [4.3, 3.7, 3.9, 4.2].forEach((h, i) => { const X = 14 - i * 1.55, Z = z + .1, Y = ground(X, Z), g = (u, v, d) => [X + u, v, Z + .2 + d]; addBox(b, X - .34, X + .34, Math.max(0, Y - .4), Y + h, Z - .2, Z + .2, jitter(b, 0x77766f, .06)); panel(b, g, -.26, .26, Y + .7, Y + 1.6, .015, 0xb4b2a8); [[h - .7, .26], [h - 1.35, .15], [h - 1.9, .13]].forEach(([v, r], k) => addPolyDisc(X, Y + v - (i % 2) * k * .1, Z + .21, r)); }); }
function addPolyDisc(x, y, z, r) { for (let i = 1; i < 7; i++) { const p = k => [x + Math.cos(k * Math.PI / 4) * r, y + Math.sin(k * Math.PI / 4) * r, z]; addTri(b, p(0), p(i), p(i + 1), 0x57554f); } }

// Trail entry: two posts and a shingled roof over three reader lanes.
{ const x = -23, z = 21, y = Math.max(...[-3, 3].map(d => ground(x + d, z))), lo = Math.max(0, y - 1.2);
  addBox(b, x - 3.4, x + 3.4, lo, y + .06, z - 2.4, z + 2.4, 0x63615c);
  for (const s of BOTH) for (const e of [-1.2, 1.2]) addBox(b, x + s * 2.9 - .15, x + s * 2.9 + .15, y, y + 3, z + e - .15, z + e + .15, woodD);
  for (const e of [-1.2, 1.2]) addBox(b, x - 3.4, x + 3.4, y + 2.95, y + 3.2, z + e - .12, z + e + .12, wood, 0, { bottom: true });
  for (const s of BOTH) for (let i = 0; i < 9; i++) for (let k = 0; k < 3; k++) { const X = x - 3.8 + i * 7.6 / 9, p = (a, t) => [a, y + 4.4 - t * 1.35, z + s * t * 2.1], v = [p(X, (k + 1) / 3), p(X + .83, (k + 1) / 3), p(X + .83, k / 3), p(X, k / 3)]; addQuad(b, ...(s > 0 ? v : v.reverse()), jitter(b, 0x5e5143, .16)); }
  for (const s of BOTH) { const v = [[x + s * 3.6, y + 3.1, z + 1.95], [x + s * 3.6, y + 3.1, z - 1.95], [x + s * 3.6, y + 4.3, z]]; addTri(b, ...(s > 0 ? v : [v[1], v[0], v[2]]), wood); }
  for (const s of BOTH) { const v = [[x - 3.8, y + 3, z + s * 2.12], [x + 3.8, y + 3, z + s * 2.12], [x + 3.8, y + 4.33, z], [x - 3.8, y + 4.33, z]]; addQuad(b, ...(s > 0 ? v.reverse() : v), woodD); }
  const f = (u, v, d) => [x + u, v, z + 1.35 + d]; bar(b, f, -2.2, 2.2, y + 2.35, y + 2.92, 0, .08, 0x33302b); signText(b, f, '한라산 탐방로', 0, y + 2.45, .36, { d: .1, hex: 0xdcd4c0, w: .055 });
  for (const e of [-1.35, 0, 1.35]) { addBox(b, x + e - .13, x + e + .13, y, y + 1.05, z - .5, z + .5, 0x7d8384); addBox(b, x + e - .09, x + e + .09, y + 1.05, y + 1.09, z + .1, z + .4, 0x8fb2ad, GLOW); } }
// Map board and benches on the parking side.
{ const x = -11.5, z = 21.6, y = ground(x, z), f = (u, v, d) => [x + u, v, z + d]; for (const s of BOTH) addBox(b, x + s * 1.9 - .09, x + s * 1.9 + .09, y - .4, y + 2.6, z - .09, z + .09, woodD);
  bar(b, f, -1.8, 1.8, y + .8, y + 2.4, -.05, .06, wood); bar(b, (u, v, d) => f(-u, v, -d), -1.8, 1.8, y + .8, y + 2.4, 0, .05, wood); panel(b, f, -1.68, 1.68, y + .9, y + 2.02, .07, 0x9aa388);
  for (const [a, c, h] of [[-1.5, .1, .45], [-.8, 1, .85], [.2, 1.5, .5]]) addTri(b, f(a, y + .95, .08), f(c, y + .95, .08), f((a + c) / 2, y + .95 + h, .08), jitter(b, 0x64755c, .15));
  signText(b, f, '탐방로 안내', 0, y + 2.1, .22, { d: .075, hex: 0xe0d8c4, w: .035 }); }
await finishModel(b, id, { quantum: .001 });
