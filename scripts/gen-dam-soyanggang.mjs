// Soyanggang Dam: rock-fill crest, downstream shell with its zigzag service road, gated spillway with a straight chute, power station at the toe.
// +X runs along the crest from the right-bank plaza to the spillway on the left bank, +Z looks downstream. y 0 is the mapped ground at mid crest.
// The plan was laid out on satellite imagery. 530 m of crest and a crest at EL 203 are published. Slopes follow the mapped terrain; heights of gates, huts and halls are estimated.
import { createKit, lerp } from './regional-landmarks/gangwon/chuncheon-kit.mjs';
import { latLonToXZ, sampleDemPoints } from './lib/heritage-park-kit.mjs';

const K = createKit({ seed: 1973, emissive: [.82, .72, .5], rough: .86, metal: .02 });
const RY = -1.1406, EL0 = 193.4, D = 203 - EL0, [X0, Z0] = latLonToXZ(37.945569, 127.81478);
const c = Math.cos(RY), s = Math.sin(RY), ground = pts => sampleDemPoints(pts.map(([x, z]) => [X0 + x * c + z * s, Z0 - x * s + z * c])).map(h => h - EL0);
const ROCK = ['#7b7a73', '#807d76', '#86837a', '#777670', '#7b7c71'], CON = '#b9b5aa', CON_D = '#8f8b82', STEEL = '#4d6f86', TEAL = '#a9bdb8', RAIL = '#c9cdcc', PAVE = '#94857a', GRASS = '#5f7a43';
// The file sits LIFT higher than the ground (contribution files keep their base near 0); yOff brings it back down.
const LIFT = 88;
/** Piecewise linear lookup: list of [key, value]. */
const at = (list, k) => { let i = 1; while (i < list.length - 1 && list[i][0] < k) i++; const [a, p] = [list[i - 1], list[i]]; return lerp(a[1], p[1], Math.min(1, Math.max(0, (k - a[0]) / (p[0] - a[0])))); };
const CREST = [[-224, 38], [-100, 26.5], [0, 16.5], [100, 8], [204, 1]], crest = x => at(CREST, x);
const CL = [[18, 206], [60, 205], [100, 201.5], [150, 193], [206, 185]], CR = [[34, 271], [62, 265], [100, 250], [150, 243], [211, 233]];
const BRIDGE = [[204, 1], [218.5, 2], [233, 5], [247, 9], [261, 13.5], [275, 18.5]];
const along = (p, q, fn) => K.in(p[0], 0, p[1], -Math.atan2(q[1] - p[1], q[0] - p[0]), () => fn(Math.hypot(q[0] - p[0], q[1] - p[1])));

K.in(0, LIFT, 0, 0, () => {
// downstream shell, from the crest to the toe and across to the chute wall
const TRACK = [[75, 24], [0, 42], [-100, 67], [-196, 90], [-210, 97], [-204, 105], [-100, 115], [0, 123], [130, 132], [146, 139], [138, 149], [60, 160], [0, 169], [-60, 187], [-110, 203], [-121, 213], [-110, 222], [-40, 229], [50, 234], [95, 239]];
{
  const NZ = 25, NX = 39, P = [], pts = [], W = NX + 1, SL = 2.08;
  const left = [[0, -228], [40, -232], [100, -230], [150, -195], [200, -150], [225, -112], [248, -86]], rock = [[0, 204], [60, 200], [100, 178], [150, 146], [240, 100]];
  const near = (x, z) => { let m = 1e9; for (let i = 1; i < TRACK.length; i++) { const [a, b] = [TRACK[i - 1], TRACK[i]], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))); m = Math.min(m, Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t)); } return m; };
  for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) { const v = j / NZ, zm = lerp(20, 248, v), x = lerp(at(left, zm), at(CL, zm) - 1.4, i / NX); pts.push([x, lerp(crest(x) + 4.6, 248, v)]); }
  const g = ground(pts);
  pts.forEach(([x, z], n) => {
    const i = n % W, j = Math.floor(n / W), y = D - .6 - (z - crest(x) - 4.6) / SL, h = g[n], over = h - y, edge = j === NZ || (j > 1 && i === 0);
    // ride just above the mapped ground, and sink under it at the abutment and along the toe
    P.push([x, !j ? y : edge ? h - 2.5 : over < 4.5 ? Math.max(y, h + 1.2) + (K.rng() - .5) * .5 : lerp(h + 1.2, h - 2.5, Math.min(1, (over - 4.5) / 2.5)), z, over]);
  });
  K.jitter = .045;
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const q = [P[(j + 1) * W + i], P[(j + 1) * W + i + 1], P[j * W + i + 1], P[j * W + i]]; if (q.every(p => p[3] > 7.2)) continue;
    const m = q.map(p => p.slice(0, 3)), x = (m[0][0] + m[2][0]) / 2, z = (m[0][2] + m[2][2]) / 2, d = x - at(rock, z);
    const hex = d > 0 ? (z > 185 && d < 30 ? GRASS : K.rng() < .5 ? '#a0988a' : '#999184') : near(x, z) < 5 || i < 1 && j > 3 ? '#6d7a4c' : ['#7c7065', '#7f7469', '#786d62'][Math.floor(K.rng() * 3)];
    K.t(m[0], m[1], m[2], hex); K.t(m[0], m[2], m[3], hex);
  }
  // zigzag service road with a hedge line on its outer side
  const surf = (x, z) => { const row = v => { const o = Math.min(NZ, Math.max(0, v)) * W, u = Math.min(NX - 1e-6, Math.max(0, (x - P[o][0]) / (P[o + NX][0] - P[o][0]) * NX)), i = Math.floor(u); return [lerp(P[o + i][1], P[o + i + 1][1], u - i), lerp(P[o + i][2], P[o + i + 1][2], u - i)]; }; for (let j = 0; j < NZ; j++) { const a = row(j), b = row(j + 1); if (z <= b[1] || j === NZ - 1) return lerp(a[0], b[0], Math.max(0, (z - a[1]) / (b[1] - a[1]))); } };
  K.jitter = .04;
  const line = []; for (let i = 1; i < TRACK.length; i++) { const [a, b] = [TRACK[i - 1], TRACK[i]], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 7)); for (let k = 0; k < n; k++) line.push([lerp(a[0], b[0], k / n), lerp(a[1], b[1], k / n)]); } line.push(TRACK.at(-1));
  const side = (i, o) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [line[i][0] - (b[1] - a[1]) / L * o, line[i][1] + (b[0] - a[0]) / L * o]; };
  const lvl = line.map((p, i) => Math.max(...[-3, 0, 3].map(o => surf(...side(i, o)))) + .35), W2 = 2.9;
  for (let i = 1; i < line.length; i++) {
    const v = (j, o, y) => { const p = side(j, o); return [p[0], lvl[j] + y, p[1]]; }, up = (a, b, y0, y1, hex) => { const q = [v(i - 1, a, y0), v(i, a, y0), v(i, b, y1), v(i - 1, b, y1)]; const n = (q[1][2] - q[0][2]) * (q[2][0] - q[0][0]) - (q[1][0] - q[0][0]) * (q[2][2] - q[0][2]); K.q(...(n > 0 ? q : q.reverse()), hex); };
    up(-W2, W2, 0, 0, '#6b6c6c'); for (const o of [-1, 1]) up(o * W2, o * (W2 + 1.6), 0, -2.4, GRASS);
    if (i % 2) { const p = v(i - 1, W2 + .4, 0), q = v(i, W2 + .4, 0); K.beam([p[0], p[1] + .3, p[2]], [lerp(p[0], q[0], .8), lerp(p[1], q[1], .8) + .3, lerp(p[2], q[2], .8)], .9, .9, '#4c7036'); }
  }
}
// upstream face: brown upper slope, then pale riprap down to below the water
K.jitter = .07;
for (let j = 0; j < 7; j++) for (let i = 0; i < 28; i++) {
  const p = (u, v) => { const x = lerp(-226, 212, u); return [x, D - .6 - v * 3.7 + (v ? Math.sin(u * 311 + v * 7) * .25 : 0), crest(x) - 4.6 - v * 8.9]; };
  K.q(p(i / 28, j), p((i + 1) / 28, j), p((i + 1) / 28, j + 1), p(i / 28, j + 1), j < 2 ? '#7d7064' : ROCK[(i * 3 + j * 2) % 5], j > 4 ? .8 : 1.12);
}
// loose placed blocks beside the crest
for (let i = 0; i < 60; i++) {
  const x = lerp(-215, 200, K.rng()), v = K.rng() ** 1.7, up = i % 3 === 0, z = crest(x) + (up ? -6 - v * 40 : 6 + v * 22), r = .5 + K.rng() * .8, y = up ? D - .6 - (crest(x) - 4.6 - z) * .416 : D - .6 - (z - crest(x) - 4.6) / 2.08, a = K.rng() * 6;
  const p = Array.from({ length: 4 }, (_, k) => { const t = a + k * 1.571, w = r * (.75 + K.rng() * .5); return [x + Math.cos(t) * w, y - r * .4, z + Math.sin(t) * w]; }); for (let k = 0; k < 4; k++) K.t(p[(k + 1) % 4], p[k], [x, y + r * .5, z], ROCK[i % 5]);
}

// crest promenade with parapets, rails and lamps
K.jitter = .05;
const rails = (w, z0, z1) => { for (const z of [z0, z1]) { K.box(0, w, D - 1.1, D + .5, z - .2, z + .2, CON, 'nst'); for (const y of [.85, 1.2]) K.box(0, w, D + y - .04, D + y + .04, z - .04, z + .04, RAIL, 'nst'); const n = Math.round(w / 8); for (let i = 0; i < n; i++) { const x = (i + .5) * w / n; K.box(x - .06, x + .06, D + .5, D + 1.2, z - .06, z + .06, RAIL, 'ns'); } } };
const lamp = (x, z, k = 1) => { K.cyl(x, z, D, D + 6.2, .11, .07, 5, '#8e9698', { cap: false }); K.beam([x, D + 6.15, z], [x, D + 6.4, z - 1.8 * k], .09, .09, '#8e9698'); const a = z - 2.3 * k; K.box(x - .15, x + .15, D + 6.34, D + 6.48, a - .4, a + .4, '#8e9698', 'nsewt'); K.glow([x - .13, D + 6.33, a - .38], [x + .13, D + 6.33, a - .38], [x + .13, D + 6.33, a + .38], [x - .13, D + 6.33, a + .38], '#fff0cc'); };
for (let i = 1; i < CREST.length; i++) along(CREST[i - 1], CREST[i], w => {
  const n = 5; for (let k = 0; k < n; k++) { K.box(w * k / n, w * (k + 1) / n, D - .1, D, -4.5, 4.5, PAVE, 't', k % 2 ? 1.05 : .95); K.box(w * k / n, w * (k + 1) / n, D, D + .012, -1.1, 1.1, '#a58f80', 't'); }
  rails(w, -4.5, 4.5); for (let k = 0; k < 4; k++) lamp((k + .5) * w / 4, 4);
});
// gate house at the plaza end of the crest
along([-221, 37.8], [-211, 36.8], w => { for (const z of [-3.6, 3.2]) K.box(.5, w - .5, D, D + 3, z, z + .5, '#d3cfc3', 'nsewt'); K.box(0, w, D + 3, D + 3.4, -4.4, 4.4, '#d9dcda', 'nsewtb'); });

// right-bank plaza: paved ring road around a round lawn, curved open shelter on the lake side
K.in(-256, D, 28, 0, () => {
  const n = 28, p = (r, i, y) => [Math.cos(i / n * 2 * Math.PI) * r, y, Math.sin(i / n * 2 * Math.PI) * r];
  for (let i = 0; i < n; i++) {
    K.t([0, .06, 0], p(20, i + 1, .06), p(20, i, .06), '#8d8278'); K.q(p(20, i + 1, -9), p(20, i, -9), p(20, i, .06), p(20, i + 1, .06), CON_D);
    K.t([0, .22, 0], p(9.8, i + 1, .22), p(9.8, i, .22), i % 2 ? '#b3b0a6' : '#a9a69c'); K.q(p(9.8, i + 1, 0), p(9.8, i, 0), p(9.8, i, .22), p(9.8, i + 1, .22), CON); K.t([0, .6, 0], p(5, i + 1, .3), p(5, i, .3), GRASS);
  }
  K.prism([[16, -8], [36, 5], [36, 14], [12, 19]].reverse(), -9, .04, '#a5654f');
  const q = (r, t, y) => [Math.cos(t) * r, y, Math.sin(t) * r], T = 7, A0 = -1.44, A1 = -.35;
  for (let i = 0; i < T; i++) { const a = lerp(A0, A1, i / T), e = lerp(A0, A1, (i + 1) / T); K.q(q(20, a, 3.2), q(20, e, 3.2), q(24, e, 3.5), q(24, a, 3.5), '#dfe2e0'); K.q(q(20, e, 3.05), q(20, a, 3.05), q(24, a, 3.3), q(24, e, 3.3), '#a4a9a8'); K.q(q(20, e, 3.05), q(20, e, 3.2), q(20, a, 3.2), q(20, a, 3.05), '#eceeec'); K.q(q(24, a, -8), q(24, e, -8), q(24, e, 3.4), q(24, a, 3.4), '#c4c1b6'); K.q(q(23.8, e, 0), q(23.8, a, 0), q(23.8, a, 3.3), q(23.8, e, 3.3), '#cfccc1'); K.q(q(24, e, .04), q(24, a, .04), q(19.5, a, .04), q(19.5, e, .04), PAVE); const m = q(20.3, a, 0); K.cyl(m[0], m[2], 0, 3.1, .1, .1, 6, '#d5d8d6', { cap: false }); }
});

// gated spillway on the left bank: five bays along a gentle curve, steel hoist gallery on the downstream side
const SILL = .9;
for (let i = 0; i < 5; i++) along(BRIDGE[i], BRIDGE[i + 1], w => {
  const a = 1.1, e = w - 1.1, R = 9.5, py = SILL + 4.6, pz = 11, arc = t => { const f = lerp(-2.62, -3.55, t); return [Math.sin(f) * -R + py - 4.7, pz + Math.cos(f) * R]; };
  for (const x of i === 4 ? [0, w] : [0]) { K.prism([[x - 1.1, 19], [x + 1.1, 19], [x + 1.1, -9], [x, -12], [x - 1.1, -9]].reverse(), -12, D - 1.1, CON, { top: CON }); K.box(x - .9, x + .9, D - 1.1, D + 2.2, 6, 9.6, CON, 'nsewt'); }
  for (let k = 0; k < 5; k++) { const [y0, z0] = arc(k / 5), [y1, z1] = arc((k + 1) / 5); K.q([a, y0, z0], [e, y0, z0], [e, y1, z1], [a, y1, z1], STEEL, 1.05); K.box(a, e, y0 - .14, y0 + .14, z0, z0 + .5, STEEL, 'stb', .8); for (const x of [.1, .5, .9]) K.beam([lerp(a, e, x), y0, z0 + .2], [lerp(a, e, x), y1, z1 + .2], .16, .4, STEEL, .85); }
  for (const x of [a + 1.1, e - 1.1]) for (const t of [.22, .75]) { const [y, z] = arc(t); K.beam([x, y, z + .3], [x + (x < w / 2 ? -.7 : .7), py - 1, pz + 1], .34, .4, STEEL, .9); }
  const og = [[SILL - 1.6, -11], [SILL, -3], [SILL - .3, 3], [SILL - 1.6, 9], [SILL - 4, 18.5]]; for (let k = 1; k < og.length; k++) K.q([a, og[k][0], og[k][1]], [e, og[k][0], og[k][1]], [e, og[k - 1][0], og[k - 1][1]], [a, og[k - 1][0], og[k - 1][1]], '#a7a398', 1 - k * .05);
  K.box(0, w, D - 1.1, D, -4.5, 4.5, '#a3907f', 'nst'); K.box(0, w, D - 1.12, D - 1.1, -4.5, 4.5, CON_D, 'b'); rails(w, -4.5, 4.5); if (i % 2) lamp(w / 2, 4);
  // gallery: grated deck, trusses, a hoist over every gate
  K.box(0, w, D + 1.9, D + 2.2, 5, 10.2, TEAL, 'nsewtb'); for (const z of [5.1, 10.1]) { K.box(0, w, D + 3.1, D + 3.2, z - .05, z + .05, TEAL, 'nstb'); for (let k = 0; k < 4; k++) K.beam([w * k / 4, D + (k % 2 ? 2.2 : 3.15), z], [w * (k + 1) / 4, D + (k % 2 ? 3.15 : 2.2), z], .07, .07, TEAL); }
  K.box(w / 2 - 2.4, w / 2 + 2.4, D + 2.2, D + 4.4, 6.2, 9, '#c6d2cd', 'nsewt'); K.box(w / 2 - 2.7, w / 2 + 2.7, D + 4.4, D + 4.6, 5.9, 9.3, '#8ba39d', 'nsewtb'); for (const x of [a + 1, e - 1]) { K.cyl(x, 7.6, D + 2.2, D + 3, .5, .5, 8, '#6a7478'); K.beam([x, D + 1.9, 7.6], [x, SILL + 1, 4.6], .08, .08, '#5c6468'); }
});
// left-bank landing, control hut, approach walls and apron
K.prism([[275, 13], [286, 8], [298, 14], [292, 34], [277, 36], [273, 24]], -6, D, CON_D, { top: PAVE });
K.box(281, 288, D, D + 3.2, 28, 34, '#d6d3c8', 'nsewt'); K.box(280.6, 288.4, D + 3.2, D + 3.45, 27.6, 34.4, '#e2e4e1', 'nsewtb'); K.box(280.95, 281, D + 1, D + 2.3, 29.5, 32.5, '#3a4d58', 'w');
for (const [a, b] of [[[205, -3], [219, -42]], [[286, 8], [256, -42]]]) { const v = Math.hypot(b[0] - a[0], b[1] - a[1]); along(a, b, () => { for (const [x0, x1, y] of [[0, v * .4, D - .3], [v * .4, v * .75, 5], [v * .75, v, 0]]) K.box(x0, x1, -16, y, -.9, .9, CON, 'nsewt'); }); }
{ const A = [[208, -8], [283, 6], [270, -18], [214, -28]], y = SILL - 1.7; K.q([A[3][0], y, A[3][1]], [A[0][0], y, A[0][1]], [A[1][0], y, A[1][1]], [A[2][0], y, A[2][1]], '#a99f8c'); K.q([214, -16, -28], [214, y, -28], [270, y, -18], [270, -16, -18], CON); }
// straight chute with side walls, joint lines and the flip lip
{
  const st = 17, rowAt = t => { const zl = lerp(18, 206, t), zr = lerp(34, 211, t); return [[at(CL, zl), zl], [at(CR, zr), zr]]; }, R = Array.from({ length: st + 1 }, (_, i) => rowAt(i / st)), pts = [];
  for (const [a, e] of R) for (const u of [0, .25, .5, .75, 1]) pts.push([lerp(a[0], e[0], u), lerp(a[1], e[1], u)]);
  const g = ground(pts), y = R.map((_, i) => Math.max(...g.slice(i * 5, i * 5 + 5)) + .7); y[0] = SILL - 4; for (let i = 1; i < y.length; i++) y[i] = Math.min(y[i], y[i - 1] - .5); for (let i = y.length - 2; i > 0; i--) y[i] = Math.max(y[i], y[i + 1] + .4);
  for (let i = 0; i < st; i++) {
    const [a, e] = R[i], [b, f] = R[i + 1], P = (l, r, u, h) => [lerp(l[0], r[0], u), h, lerp(l[1], r[1], u)];
    for (let k = 0; k < 5; k++) K.q(P(b, f, k / 5, y[i + 1]), P(b, f, (k + 1) / 5, y[i + 1]), P(a, e, (k + 1) / 5, y[i]), P(a, e, k / 5, y[i]), ['#938b7e', '#9d9587', '#8b8377'][(i * 2 + k * 3) % 3]);
    for (const [p, q, o] of [[a, b, -1.3], [e, f, 1.3]]) { const h = 5.2, face = (o1, o2, l0, l1, k) => { const v = [[p[0] + o1, y[i] + l0, p[1]], [q[0] + o1, y[i + 1] + l0, q[1]], [q[0] + o2, y[i + 1] + l1, q[1]], [p[0] + o2, y[i] + l1, p[1]]]; K.q(...(k < 1 === o < 0 ? v : v.reverse()), CON, k); }; face(0, 0, 0, h, .82); if (o < 0) face(0, o, h, h, .99); else face(0, o, h, h, 1.05); face(o, o, -14, h, 1.01); }
  }
  const [a, e] = R[st], yb = y[st]; along(a, e, w => { K.q([0, yb + 2.4, 7], [w, yb + 2.4, 7], [w, yb, 0], [0, yb, 0], CON); K.box(-1.3, w + 1.3, yb - 14, yb + 2.4, 6.9, 7.6, CON_D, 'nsewt'); for (const x of [-1.3, w]) K.box(x, x + 1.3, yb - 14, yb + 5.2, 0, 7.6, CON, 'nsewt'); });
}

// power station at the toe on the satellite plan: green-roofed machine hall with a lower gallery, annex, control block, twin sheds, yard
{
  const hall = (plan, base, h, n, wall, roof, lid = .7) => { K.prism(plan, base - 5, base + h, wall, { top: roof }); plan.forEach((p, i) => { const q = plan[(i + 1) % plan.length]; K.face(p, q, base, w => { K.box(-.2, w + .2, h, h + lid, -.5, .25, roof, 'nstew', 1.08); const m = Math.round(w * n); for (let k = 0; k < m; k++) { const x = w * (k + .5) / m, d = w / m * .3; K.q([x - d, h * .3, .05], [x + d, h * .3, .05], [x + d, h * .8, .05], [x - d, h * .8, .05], '#3a4d58'); K.box(w * k / m - .25, w * k / m + .25, 0, h, 0, .3, '#d9d3c2', 'sew'); } }); }); };
  const B = -99.5, G = '#4f8f6b';
  hall([[-67, 375], [-49, 382], [-36, 333], [-55, 326]], B, 17, .14, '#cfc6ae', G); hall([[-52, 392], [-43, 395], [-30, 341], [-35.6, 338], [-48.5, 383]], B, 9, .12, '#c6beaa', G); hall([[-78, 326], [-69, 329], [-64, 297], [-73, 295]], B, 6, .16, '#cbc6b8', '#5c9a5e');
  hall([[-89, 283], [-62, 295], [-53, 265], [-64, 261], [-68, 268], [-82, 262]], B, 9, .15, '#d4d2c8', '#c3c8c6'); for (const [x, z] of [[-127, 328], [-128, 341]]) hall([[x, z], [x + 52, z + 12], [x + 55, z + 2], [x + 3, z - 10]], Math.max(B + 3, ...ground([[x + 26, z + 1], [x + 50, z + 6]])), 8, .06, '#dddcd4', '#e4e4de', .4);
  for (let i = 0; i < 3; i++) { const z = 266 + i * 11; for (const x of [-49 - i * 2, -37 - i * 2]) for (const o of [-.7, .7]) K.beam([x + o, B - 3, z], [x, B + 10, z], .18, .18, '#a3abae'); K.beam([-49 - i * 2, B + 9.6, z], [-37 - i * 2, B + 9.6, z], .4, .5, '#a3abae'); K.box(-45 - i * 2, -41 - i * 2, B - 2, B + 2.6, z + 3, z + 6, '#9aa5a4', 'nsewt'); }
}
});
await K.save('dam-soyanggang');
