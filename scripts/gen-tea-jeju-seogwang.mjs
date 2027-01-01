// Tea museum beside the Seogwang tea field, Andeok-myeon, Seogwipo. The plan is
// the mapped outline: a round building of about 46 m with a crescent court cut
// into it and a straight glazed hall across the opening. The owner describes low
// buildings of stone and glass laid lightly on the ground. Heights, windows, the
// lookout drum, the terrace and the tea rows are estimated.
import { signText } from './lib/hangul-mesh.mjs';
import { GLOW, addPolyFrustum, addQuad, addStrut, addTri, bar, curtainWall, finishModel, handrail, jitter, panel, shade, startModel } from './lib/honam-kit.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';

const b = startModel(1218, [.62, .5, .32]), id = 'tea-jeju-seogwang';
const G = 5, FL = G + 1.25, T = FL + 5.8, C = [2.5, 4], R = 23, r = 13, DEG = Math.PI / 180;
const stone = 0x5b5650, conc = 0xaaa59b, dark = 0x3b3a38, timber = 0x8a6748, deck = 0x8f8a80, leaf = 0x46602f;
const mix = (a, c, t) => a + (c - a) * t;
// Terrain round the pivot every 8 m, x from -48, z from -40.
const D = `-6.4 -5.8 -5 -4.1 -3.2 -2.5 -1.7 -.7 .3 1.2 2.1 3.2 4.5|-6 -5.6 -4.7 -3.5 -2.6 -1.9 -1.2 -.2 .8 1.3 1.9 2.8 4|-5.6 -5.1 -4.3 -3.3 -2.5 -1.8 -.9 .3 1.2 1.6 1.9 2.6 3.6|-5.2 -4.7 -4 -3.3 -2.5 -1.6 -.5 .7 1.4 1.5 1.8 2.5 3.4|-4.8 -4.5 -3.9 -3.2 -2.3 -1.2 -.1 .9 1.4 1.6 1.8 2.5 3.4|-4.5 -4.4 -3.9 -3.1 -2 -.9 0 .7 1.3 1.8 2.1 2.6 3.2|-4.5 -4.4 -4 -3.2 -2.2 -1.3 -.6 .1 .9 1.5 1.8 2.1 2.6|-4.4 -4.4 -3.8 -3.2 -2.7 -2.1 -1.5 -.8 .1 .7 .9 1.2 1.7|-4.6 -4.2 -3.8 -3.4 -3 -2.7 -2.3 -1.6 -.7 -.1 .1 .5 1|-4.8 -4.4 -4 -3.6 -3.4 -3.1 -2.7 -2.1 -1.2 -.6 -.3 .1 .4|-5.3 -4.8 -4.3 -4.1 -3.8 -3.4 -2.9 -2.2 -1.3 -.7 -.5 -.4 -.2|-5.4 -5.3 -4.9 -4.8 -4.6 -4 -3.3 -2.5 -1.4 -.6 -.4 -.4 -.5`.split('|').map(l => l.split(' ').map(Number));
const ground = (x, z) => { const u = Math.min(11.99, Math.max(0, x / 8 + 6)), v = Math.min(10.99, Math.max(0, z / 8 + 5)), i = u | 0, j = v | 0; return Math.max(.1, G + mix(mix(D[j][i], D[j][i + 1], u - i), mix(D[j + 1][i], D[j + 1][i + 1], u - i), v - j)); };
const at = (a, q, y) => [C[0] + q * Math.cos(a), y, C[1] + q * Math.sin(a)];
const A0 = 341 * DEG, A1 = 93 * DEG, L = (A0 - A1) * R;
const out = (u, y, d = 0) => at(A0 - u / R, R + d, y), inn = (u, y, d = 0) => at(A1 + u / r, r - d, y);
const edge = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), x = (q[0] - p[0]) / l, z = (q[1] - p[1]) / l; return Object.assign((u, y, d = 0) => [p[0] + x * u - z * d, y, p[1] + z * u + x * d], { l }); };

// Outer wall: rough dark basalt in uneven courses, with tall slots.
const slots = [[5, 1], [9, 1], [16, 1.6], [27, 1], [30, 1], [33, 1], [44, 2.4], [55, 1], [58, 1], [66, 1.6], [73, 1.6], [81, 1]];
const N = 66, w = L / N, open = (u, y) => slots.some(([s, k]) => u > s - k && u < s + k && y > FL + .9 && y < T - 1);
for (let i = 0; i < 33; i++) panel(b, out, i * L / 33, (i + 1) * L / 33, 0, T, -.09, shade(stone, .5));
for (let j = 0, y = 0; y < T - .06; j++) {
  const h = [.62, .5, .72, .56][j % 4], e = Math.min(T, y + h);
  for (let i = -1; i < N; i++) {
    const u0 = Math.max(0, (i + (j % 2) * .5 + b.rng() * .42) * w), u1 = Math.min(L, (i + 1 + (j % 2) * .5) * w), m = (u0 + u1) / 2;
    if (u1 - u0 < .2 || open(m, (y + e) / 2)) continue;
    const p = out(m, 0); if (e < ground(p[0], p[2]) - .5) continue;
    panel(b, out, u0 + .02, u1 - .02, y + .02, e - .02, b.rng() * .06, jitter(b, b.rng() < .18 ? 0x7a7064 : stone, .22));
  }
  y = e;
}
for (const [s, k] of slots) {
  const y0 = FL + .75, y1 = T - .85, W = k * .78;
  for (const [u0, u1] of [[s - W, s]].concat([[s, s + W]])) panel(b, out, u0, u1, y0, y1, -.05, jitter(b, 0x3c5058, .2), b.rng() < .5 ? GLOW : 0);
  for (const u of [s - W, s + W]) bar(b, out, u - .13, u + .13, y0 - .1, y1 + .1, -.06, .2, conc);
  bar(b, out, s - .035, s + .035, y0, y1, -.05, .04, dark); bar(b, out, s - W - .13, s + W + .13, y0 - .22, y0, -.06, .26, conc); bar(b, out, s - W - .13, s + W + .13, y1, y1 + .2, -.06, .2, conc);
}
// Court side: a glazed gallery between timber fins.
const LI = (A0 - A1) * r;
for (let i = 0; i < 28; i++) {
  const u0 = i * LI / 28, u1 = (i + 1) * LI / 28;
  panel(b, inn, u0, u1, 0, FL + .3, 0, conc); panel(b, inn, u0, u1, FL + .3, T - .5, 0, jitter(b, 0x4b626a, .16), i % 3 ? 0 : GLOW); panel(b, inn, u0, u1, T - .5, T, .02, shade(conc, .8));
  bar(b, inn, u0 - .06, u0 + .06, FL, T - .3, 0, .28, timber); panel(b, inn, u0, u1, FL + 2.7, FL + 2.8, .03, dark);
}
// Ring roof: ballast, thin concrete eaves and a parapet.
const S = 44;
for (let i = 0; i < S; i++) {
  const a = mix(A0, A1, i / S), c = mix(A0, A1, (i + 1) / S), q0 = r - 1.1, q1 = R + .85, y = T + .42;
  for (const [m, n, h] of [[q0 + .3, 17.4, y - .1], [17.4, q1 - .3, y - .1]]) addQuad(b, at(a, n, h), at(c, n, h), at(c, m, h), at(a, m, h), jitter(b, deck, .07));
  addQuad(b, at(a, q1, T), at(c, q1, T), at(c, q1, y), at(a, q1, y), conc); addQuad(b, at(c, q0, T), at(a, q0, T), at(a, q0, y), at(c, q0, y), conc);
  addQuad(b, at(a, q1, y), at(c, q1, y), at(c, q1 - .3, y), at(a, q1 - .3, y), shade(conc, 1.1)); addQuad(b, at(a, q0 + .3, y), at(c, q0 + .3, y), at(c, q0, y), at(a, q0, y), shade(conc, 1.1));
  addQuad(b, at(c, q1, T), at(a, q1, T), at(a, R - .05, T), at(c, R - .05, T), shade(conc, .72)); addQuad(b, at(c, r + .05, T), at(a, r + .05, T), at(a, q0, T), at(c, q0, T), shade(conc, .72));
}
// Ends of the ring.
for (const [p, q, i0, i1] of [[at(A0, r - 1.1), at(A0, R + .85), 1.1, .85], [at(A1, R + .85), at(A1, r - 1.1), .85, 1.1]]) {
  const g = edge([p[0], p[2]], [q[0], q[2]]), z = g.l - i1;
  panel(b, g, i0, z, 0, T, 0, shade(stone, .5));
  for (let y = G - 1.6, j = 0; y < T - .1; y += .62, j++) for (let u = i0 - (j % 2) * .7; u < z;) { const e = Math.min(z, u + 1.1 + b.rng() * .9), s = Math.max(i0, u), top = Math.min(T, y + .6); if (e - s > .15 && !(s > 1.6 && e < 9 && y > FL && top < T - .5)) panel(b, g, s + .02, e - .02, y, top, .01, jitter(b, b.rng() < .18 ? 0x7a7064 : stone, .22)); u = e; }
 bar(b, g, 0, g.l, T, T + .42, -.05, .02, conc);
  curtainWall(b, g, 2.4, 8.2, FL, T - .5, { cols: 4, rows: 3, glass: 0x4b626a, frame: dark, lit: .4, d: .02 });
}

// Lookout drum on the west side of the roof.
const dc = at(212 * DEG, 17.8, 0), dr = 4.5, dy = T + 1.2, drum = (u, y, d = 0) => [dc[0] + (dr + d) * Math.cos(-u / dr), y, dc[2] + (dr + d) * Math.sin(-u / dr)], round = 2 * Math.PI * dr;
for (let i = 0; i < 24; i++) {
  const u0 = i * round / 24, u1 = (i + 1) * round / 24;
  for (let j = 0; j < 3; j++) panel(b, drum, u0 + .02, u1 - .02, T + .3 + j * .36, T + .64 + j * .36, 0, jitter(b, stone, .2));
  panel(b, drum, u0, u1, dy + .12, dy + 2.75, -.12, jitter(b, 0x54707a, .14), i % 4 ? 0 : GLOW); bar(b, drum, u0 - .05, u0 + .05, dy, dy + 2.8, -.12, .06, dark);
  bar(b, drum, u0, u1, dy, dy + .16, -.2, .14, conc);
}
addPolyFrustum(b, { cx: dc[0], cz: dc[2], y0: dy + 2.75, y1: dy + 3.05, r0: 5.5, r1: 5.6, sides: 28, hex: conc, capBot: true });
addPolyFrustum(b, { cx: dc[0], cz: dc[2], y0: dy + 3.05, y1: dy + 3.2, r0: 5.2, r1: 4.9, sides: 28, hex: deck });
const ring = (q, a, c, n) => Array.from({ length: n + 1 }, (_, i) => at(mix(a, c, i / n) * DEG, q, T + .34));
handrail(b, ring(22.6, 228, 290, 12), { h: 1.05, step: 2.4, rails: 2, hex: dark, r: .03 }); handrail(b, ring(12.6, 228, 290, 7), { h: 1.05, step: 2.4, rails: 2, hex: dark, r: .03 });
for (const a of [120, 150, 320]) { const p = at(a * DEG, 18, 0); addPolyFrustum(b, { cx: p[0], cz: p[2], y0: T + .3, y1: T + 1, r0: 1.3, r1: 1.3, sides: 4, hex: 0x8b9092 }); }

// Glazed hall across the opening, with a deep flat canopy.
const HT = FL + 5, face = edge([2.6, 18.9], [16.2, 10.1]), side = edge([16.2, 10.1], [13.2, 1.2]), court = edge([13.2, 1.2], [-5.4, 9]), W = face.l;
const poly = (P, y, hex, up = true) => { for (let i = 1; i + 1 < P.length; i++) { const t = [P[0], P[i], P[i + 1]].map(([x, z]) => [x, y, z]); addTri(b, ...(up ? t : t.reverse()), hex); } };
for (const [f, c] of [[face, 9], [side, 5], [court, 10]]) { panel(b, f, 0, f.l, 0, FL, .02, stone); curtainWall(b, f, 0, f.l, FL, HT - .1, { cols: c, rows: 3, glass: 0x4b626a, frame: dark, lit: .35, depth: .14 }); }
const lip = [face(-1.4, 0, 2.9), face(W + 2.2, 0, 2.9), side(side.l + .3, 0, 1.6), court(court.l, 0, .7)].map(p => [p[0], p[2]]);
poly(lip, HT + .36, deck); poly(lip, HT, 0x9a7652, false);
lip.forEach((p, i) => { const f = edge(p, lip[(i + 1) % 4]); panel(b, f, 0, f.l, HT, HT + .36, 0, conc); bar(b, f, 0, f.l, HT + .36, HT + .46, -.3, 0, shade(conc, 1.08)); });
for (let i = 0; i < 6; i++) { const u = mix(-.8, W + 1.4, i / 5), p = face(u, 0, 2.3); addPolyFrustum(b, { cx: p[0], cz: p[2], y0: FL, y1: HT, r0: .13, r1: .13, sides: 8, hex: timber }); }
for (let i = 1; i < 12; i++) bar(b, face, i * W / 12 - .05, i * W / 12 + .05, HT - .16, HT + .01, .1, 2.8, timber);
// Doors, terrace and steps.
for (const u of [W / 2 - 1.05, W / 2 + .05]) { panel(b, face, u, u + 1, FL + .05, FL + 2.45, .16, 0x9db0ae, GLOW); for (const k of [u, u + .92]) bar(b, face, k, k + .08, FL, FL + 2.5, .14, .24, dark); bar(b, face, u, u + 1, FL + 2.45, FL + 2.55, .14, .24, dark); bar(b, face, u + (u < W / 2 - .5 ? .82 : .1), u + (u < W / 2 - .5 ? .87 : .15), FL + .7, FL + 1.8, .24, .3, 0xb0a48c); }
bar(b, face, -1.4, W + 1.6, 0, FL, 0, 3.4, conc); for (let i = 0; i < 13; i++) for (let j = 0; j < 2; j++) { const a = -1.4 + i * (W + 3) / 13, g = (W + 3) / 13; const q = (u, d) => face(u, FL + .012, d); addQuad(b, q(a + .02, 3.38 - j * 1.65), q(a + g - .02, 3.38 - j * 1.65), q(a + g - .02, 1.78 - j * 1.65), q(a + .02, 1.78 - j * 1.65), jitter(b, 0x8b857b, .1)); }
for (let i = 0; i < 13; i++) bar(b, face, 3.4, W - 2.2, 0, FL - (i + 1) * .165, 3.4 + i * .36, 3.76 + i * .36, shade(0x8b857b, i % 2 ? 1.05 : .95));
for (const u of [3.4, W - 2.2]) { const p = face(u, FL, 3.4), q = face(u, FL - 2.15, 8.1); for (const h of [.55, 1]) addStrut(b, [p[0], p[1] + h, p[2]], [q[0], q[1] + h, q[2]], .035, dark); for (const v of [p, q]) addStrut(b, v, [v[0], v[1] + 1, v[2]], .035, dark); }
// Path to the road, laid on the slope.
for (let i = 0; i < 15; i++) for (let j = 0; j < 3; j++) {
  const u = 4.6 + j * 2.1, d = 8.1 + i * 1.5, q = (x, y) => { const p = face(x, 0, y); return [p[0], ground(p[0], p[2]) + .07, p[2]]; };
  addQuad(b, q(u + .03, d + 1.46), q(u + 2.07, d + 1.46), q(u + 2.07, d), q(u + .03, d), jitter(b, 0x7b766d, .12));
}
// Court garden: basalt paving and a pool of low camellia.
for (let i = 0; i < 26; i++) { const a = mix(A0, 118 * DEG, i / 26), c = mix(A0, 118 * DEG, (i + 1) / 26); for (const [m, n] of [[9.2, 13], [5.6, 9.2]]) addQuad(b, at(a, n, FL - .05), at(c, n, FL - .05), at(c, m, FL - .05), at(a, m, FL - .05), jitter(b, 0x6a6863, .12)); }
addPolyFrustum(b, { cx: C[0], cz: C[1] - 1, y0: FL - .4, y1: FL - .06, r0: 6.8, r1: 6.8, sides: 20, hex: 0x4a4d36 });
for (const [x, z, k] of [[-1, -1, 1.2], [1.5, -2.2, .9], [5, -.6, 1.1], [3, .4, .7], [-2.6, 1.8, .8]]) addBlob(b, { x, y: FL + k * .5, z, rx: k, ry: k * .8, rz: k, midHex: 0x36502f, sunHex: 0x567040, seed: 30 + x * 7, sub: 1 });
// Name on a low stone wall by the steps.
const wall = edge([-3.4, 28.6], [2.2, 29.6]);
for (const [d, k] of [[.3, 1], [-.3, -1]]) panel(b, k > 0 ? wall : (u, y, e) => wall(wall.l - u, y, -e), 0, wall.l, 1.4, G + .1, .3, 0x6b665f);
bar(b, wall, -.1, wall.l + .1, G + .1, G + .24, -.38, .38, conc); bar(b, wall, 0, wall.l, 1.4, G + .1, -.3, .3, 0x68635c);
signText(b, wall, '서광차밭', wall.l / 2, G - 1.42, .98, { d: .33, hex: 0xe8e2d2 });

// Clipped tea rows on the west and south slopes, following the ground.
const prof = [[.62, 0, .55], [.66, .5, .85], [.36, .84, 1.35], [-.36, .84, 1.3], [-.66, .5, .8], [-.62, 0, .5]];
for (let z = -21, k = 0; z < 45; z += 2.05, k++) {
  const q = Math.abs(z - 4) < 27.5 ? C[0] - Math.sqrt(27.5 ** 2 - (z - 4) ** 2) : 99, x1 = Math.min(q, z > 24 ? -7 - (z - 24) * .1 : 99, -7), x0 = -Math.sqrt(46.5 ** 2 - z * z), n = Math.round((x1 - x0) / 4.3);
  if (n < 2) continue;
  const row = i => { const x = mix(x0, x1, i / n), g = ground(x, z) - .08, s = i && i < n ? 1 + (b.rng() - .5) * .12 : .8; return prof.map(([d, h]) => [x, h ? g + h * s : Math.max(0, g - .25), z + d * s + .3 * Math.sin(x * .12)]); };
  let p = row(0); const cap = (v, s) => { for (let j = 1; j < 5; j++) addTri(b, ...(s ? [v[0], v[j], v[j + 1]] : [v[0], v[j + 1], v[j]]), leaf); }; cap(p, 1);
  for (let i = 1; i <= n; i++) { const e = row(i), t = .88 + b.rng() * .24; for (let j = 0; j < 5; j++) addQuad(b, p[j], e[j], e[j + 1], p[j + 1], shade(leaf, prof[j][2] * t)); p = e; } cap(p, 0);
}
await finishModel(b, id, { fine: 1, quantum: .002 });
