// Bangdupo Lighthouse on Bulgeun Oreum, the red scoria cone of Seopjikoji.
// Published: a white octagonal concrete tower of 12 m with a gallery, light
// 40 m above the sea, a steep stairway up the grassy cone, red scoria laid bare
// on the seaward side. The summit is drawn 4.3 m above the coarse game terrain
// to reach that height. Taper, openings, lantern, court and stairs are estimated.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, finishModel, handrail, hexToLinear, jitter, panel, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';
import { lavaFace, LAVA } from './lib/jeju-kit.mjs';

const b = startModel(1933, [.8, .7, .5]), id = 'jeju-seopjikoji-lighthouse';
const T = 10.3, R0 = 5, R1 = 15.6;   // summit level, summit radius, foot radius (pivot ground is y = 6)
const mix = (a, c, t) => a + (c - a) * t, TAU = Math.PI * 2;
const hash = (i, j) => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return v - Math.floor(v) - .5; };
// Angle 0 is south (+Z), a quarter turn is east, where the cone drops to the sea.
const foot = a => 2.2 - 2.2 * Math.sin(a) + .6 * Math.cos(a) * (1 - Math.max(0, Math.sin(a)));
const hill = (a, r) => r <= R0 ? T : mix(T, foot(a), (r - R0) / (R1 - R0));
const S = 96, Q = 15, onStair = (x, z) => z > 3 && Math.abs(x) < 1.5;
const at = (i, j) => { const k = i % S, a = k / S * TAU, t = j / Q, r = mix(R0 - .2, R1, t) + (j && j < Q ? hash(k, j) * .5 : 0), x = Math.sin(a) * r, z = Math.cos(a) * r;
  const east = Math.max(0, Math.sin(a - .35)), ledge = j && j < Q ? (hash(k, j + 40) * .22 + east * hash(Math.floor(k / 2), j + 90) * .8) : 0;
  return [x, Math.max(0, hill(a, r) + (onStair(x, z) ? -.35 : ledge)), z]; };
const red = [0x74463a, 0x663d34, 0x7f5344, 0x573730], green = hexToLinear(0x596a3b), dry = hexToLinear(0x807b52);
const turf = (a, r) => { const t = Math.min(1, Math.max(0, .42 + .3 * Math.sin(a * 5 + r * .7) + .25 * Math.sin(a * 11 - r * 1.3))); return green.map((v, i) => mix(v, dry[i], t) * (.94 + b.rng() * .12)); };
for (let i = 0; i < S; i++) for (let j = 0; j < Q; j++) {
  const a = (i + .5) / S * TAU, bare = .95 * Math.sin(a - .35) + hash(Math.floor(i / 4), Math.floor(j / 3)) * .55 + (j / Q - .5) * .35;
  for (const [n, q] of [[0, [at(i, j), at(i, j + 1), at(i + 1, j + 1)]], [1, [at(i, j), at(i + 1, j + 1), at(i + 1, j)]]]) {
    const k = Math.floor((hash(i * 2 + n, j + 7) + .5) * 3.99); addTri(b, ...q, bare + hash(i + n * 9, j) * .2 > .46 ? jitter(b, red[k], .08) : turf(a, mix(R0, R1, j / Q))); }
}
// Tufts of silver grass, cinders and low shrubs.
for (let i = 0; i < 400; i++) {
  const a = b.rng() * TAU, r = mix(R0 + .5, R1 - .8, b.rng() ** .8), x = Math.sin(a) * r, z = Math.cos(a) * r; if (onStair(x, z) || Math.sin(a - .35) > .45 && i % 4) continue;
  const y = hill(a, r) - .12, h = .35 + b.rng() * .5, hex = [0x7d8050, 0x989064, 0x66723f, 0xa59b74][i % 4];
  for (let k = 0; k < 5; k++) { const g = k * 1.26 + i, w = .05, dx = Math.cos(g), dz = Math.sin(g), tip = [x + dx * h * .55, y + h * (1 - .1 * (k % 3)), z + dz * h * .55], p = [x - dz * w + dx * .06, y, z + dx * w + dz * .06], q = [x + dz * w + dx * .06, y, z - dx * w + dz * .06]; addTri(b, p, q, tip, shade(hex, .8 + k * .08)); addTri(b, q, p, tip, shade(hex, .8 + k * .08)); }
}
for (let i = 0; i < 40; i++) { const a = .35 + Math.PI / 2 + (b.rng() - .5) * 2.6, r = mix(R0 + 1, R1 - .6, b.rng()), s = .18 + b.rng() ** 2 * .6, x = Math.sin(a) * r, z = Math.cos(a) * r; if (onStair(x, z)) continue; addBlob(b, { x, y: hill(a, r) + s * .1, z, rx: s * 1.2, ry: s * .7, rz: s, hex: red[i % 4], jit: .22, sub: 0, seed: 60 + i }); }
for (let i = 0; i < 16; i++) { const a = 2.6 + i * .23, r = 7.5 + (i * 5 % 7), s = .5 + (i % 3) * .15; addBlob(b, { x: Math.sin(a) * r, y: hill(a, r) + .1, z: Math.cos(a) * r, rx: s * 1.3, ry: s * .7, rz: s, hex: [0x55643a, 0x4b5b38, 0x626c42][i % 3], jit: .2, sub: 0, seed: 7 + i }); }

// Summit court: ring wall of lava stone, octagonal slabs, steel railing.
const O = 8, ang = i => (i + .5) / O * TAU, P = (a, r, y) => [Math.sin(a) * r, y, Math.cos(a) * r];
for (let i = 0; i < O; i++) {
  const p = P(ang(i - 1), 5.15, 0), q = P(ang(i), 5.15, 0), l = Math.hypot(q[0] - p[0], q[2] - p[2]), ux = (q[0] - p[0]) / l, uz = (q[2] - p[2]) / l;
  lavaFace(b, (u, y, d = 0) => [p[0] + ux * u - uz * d, y, p[2] + uz * u + ux * d], 0, l, T - .75, T + .1, 0, { size: .5, course: .28, hex: i > 0 && i < 4 ? 0x6b4a40 : LAVA });
  for (let j = 0; j < 4; j++) { const r0 = 1.6 + j * .92, r1 = r0 + .9; for (let k = 0; k < 2; k++) { const m = (r, t) => { const e = P(ang(i - 1), r, T + .12), f = P(ang(i), r, T + .12); return e.map((v, n) => mix(v, f[n], t)); }; addQuad(b, m(r1, k / 2 + .004), m(r1, k / 2 + .496), m(r0, k / 2 + .496), m(r0, k / 2 + .004), jitter(b, 0x9a958b, .08)); } }
  addQuad(b, P(ang(i - 1), 5.2, T + .1), P(ang(i), 5.2, T + .1), P(ang(i), 1.4, T + .1), P(ang(i - 1), 1.4, T + .1), 0x5c5852);
}
const railPts = [];
for (let i = 0; i <= O; i++) { const c = P(ang(i % O), 4.95, T + .12); railPts.push(c); }
const south = [[1.25, T + .12, railPts[0][2]], [-1.25, T + .12, railPts[0][2]]];
const steel = 0xb9bcb8;
handrail(b, [south[0], ...railPts.slice(0, O), south[1]], { h: 1.1, step: 1.3, hex: steel, r: .03, rails: 4 });

// Steel stairway up the south slope.
const n = 32, z0 = 4.75, run = .335, rise = (T + .12 - 4.5) / n;
for (let i = 0; i < n; i++) { const y = T + .12 - (i + 1) * rise, z = z0 + i * run; addBox(b, -1.05, 1.05, y - .05, y, z, z + run + .03, i % 2 ? 0x8b8c88 : 0x80827e, 0, { bottom: true }); addBox(b, -1.05, 1.05, y - .045, y + .004, z + run, z + run + .034, 0x9a905f); }
const zE = z0 + n * run, yE = T + .12 - n * rise;
for (const s of BOTH) {
  const x = s * 1.12, q = [[x, T - .24, z0], [x, yE - .3, zE], [x, yE + .06, zE], [x, T + .14, z0]];
  addQuad(b, ...(s > 0 ? [q[1], q[0], q[3], q[2]] : q), 0x6d706d); addQuad(b, ...(s > 0 ? q.map(v => [v[0] - .06, v[1], v[2]]) : [q[1], q[0], q[3], q[2]].map(v => [v[0] + .06, v[1], v[2]])), 0x6d706d);
  handrail(b, [[x, T + .12, z0], [x, yE, zE]], { h: 1.05, step: 1.35, hex: steel, r: .028, rails: 3 });
  for (let i = 1; i < 5; i++) { const t = i / 5, z = mix(z0, zE, t), y = mix(T, yE, t); addStrut(b, [x - s * .1, y - .1, z], [x - s * .1, y - 1.4, z], .06, 0x6d706d); }
}
addBox(b, -1.6, 1.6, 3.4, yE + .02, zE - .05, zE + 1.3, 0x8f8a80);

// The tower: octagonal plinth and shaft, door, slit windows, flared gallery.
const white = 0xd6d6d0, oct = (y0, y1, r0, r1, hex, x = {}) => addPolyFrustum(b, { y0, y1, r0, r1, sides: 8, hex, ...x });
const t0 = T + .1; oct(t0, t0 + .38, 2.2, 2.15, 0x9c9a94); oct(t0 + .38, t0 + .5, 2.02, 1.96, 0xb9b8b2);
const y0 = t0 + .5, yG = t0 + 8.5, rad = y => mix(1.72, 1.32, (y - y0) / (yG - y0)), cosO = Math.cos(Math.PI / 8);
for (let k = 0; k < 6; k++) { const a = mix(y0, yG, k / 6), c = mix(y0, yG, (k + 1) / 6); oct(a, c - .025, rad(a), rad(c), jitter(b, white, .025), { capTop: false }); oct(c - .025, c, rad(c) - .012, rad(c) - .012, 0xb3b3ad, { capTop: false }); }
oct(yG - .02, yG + .2, 1.32, 1.52, white, { capTop: false }); oct(yG + .2, yG + .62, 1.52, 2.08, 0xc6c6c0, { capTop: false }); oct(yG + .62, yG + .82, 2.18, 2.18, white, { capBot: true });
const g = yG + .82, ring = Array.from({ length: 9 }, (_, i) => P(ang(i), 2.06, g));
handrail(b, ring, { h: 1, step: .8, hex: 0xd0d0ca, r: .026, rails: 4 });
const f = wallFrame('front', 0);   // d is the distance from the axis
const face = y => rad(y) * cosO;
bar(b, f, -.62, .62, t0 + .38, t0 + 2.85, 1.3, face(y0) + .1, 0xc4c4be); panel(b, f, -.45, .45, t0 + .5, t0 + 2.6, face(y0) + .112, 0x5d737c);
for (const [u, v, w, h] of [[-.36, .36, .66, 1.35], [-.36, .36, 1.5, 2.45]]) panel(b, f, u, v, t0 + w, t0 + h, face(y0) + .124, 0x6c838c);
addStrut(b, [.34, t0 + 1.25, face(y0) + .17], [.34, t0 + 1.6, face(y0) + .17], .022, 0xb8a868);
bar(b, f, -.8, .8, t0 + 2.85, t0 + 2.97, 1.3, face(y0) + .6, white); bar(b, f, -.12, .12, t0 + 2.72, t0 + 2.84, face(y0) + .2, face(y0) + .34, 0xe3d3a6, GLOW);
addBox(b, -.8, .8, t0 - .05, t0 + .2, 1.8, 2.5, 0x9c9a94); addBox(b, -.7, .7, t0 + .2, t0 + .38, 1.8, 2.2, 0xa8a69f);
for (const [side, ys] of [['front', [4.6, 6.9]], ['right', [3.4, 5.8]], ['left', [3.4, 5.8]], ['back', [2.4, 4.6, 6.9]]]) for (const h of ys) { const w = wallFrame(side, 0), y = t0 + h, d = face(y) - .02; bar(b, w, -.27, .27, y - .1, y + 1.05, d - .1, d + .07, 0xbfbfb9); panel(b, w, -.18, .18, y, y + .95, d + .08, 0x44565f); bar(b, w, -.33, .33, y - .17, y - .1, d - .1, d + .13, 0xaeaea8); panel(b, w, -.015, .015, y, y + .95, d + .09, 0xb9b9b3); }
bar(b, f, .78, 1.22, t0 + 1.35, t0 + 1.7, .9, 1.42, 0x7d6b48);   // blank plate
// Lantern: curb, glazed octagon, lens, domed roof and vent.
oct(g, g + .5, .98, .98, white); oct(g + .5, g + .56, 1.04, 1.04, 0xc6c6c0);
oct(g + .56, g + 1.62, .9, .9, 0x9aa9a6, { capTop: false, bucket: GLOW });
for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * TAU; addStrut(b, P(a, .93, g + .54), P(a, .93, g + 1.64), .035, 0x8e938f); }
oct(g + 1.05, g + 1.1, .935, .935, 0x8e938f, { capTop: false });
oct(g + 1.6, g + 1.72, 1.14, 1.14, 0xbdbdb7, { capBot: true }); oct(g + 1.72, g + 2.02, 1.1, .72, white, { capTop: false }); oct(g + 2.02, g + 2.2, .72, .24, white); oct(g + 2.2, g + 2.42, .15, .15, 0xb0b0aa); oct(g + 2.42, g + 2.52, .22, .06, white); addStrut(b, [0, g + 2.5, 0], [0, g + 3.2, 0], .018, 0x8e938f);
// Solar panel and power box behind the tower, viewer and benches in the court.
for (const s of BOTH) addStrut(b, [s * .7, T + .1, -3.9], [s * .7, T + 1.25, -3.9], .05, 0x82857f);
{ const q = [[-1.1, T + .95, -3.35], [1.1, T + .95, -3.35], [1.1, T + 1.75, -4.2], [-1.1, T + 1.75, -4.2]]; addQuad(b, ...q, 0x2c3a4c); addQuad(b, ...q.map(v => [v[0] * 1.03, v[1] - .04, v[2]]).reverse(), 0x9a9d98); for (let i = 1; i < 4; i++) addStrut(b, [-1.1 + i * .55, T + .96, -3.35], [-1.1 + i * .55, T + 1.76, -4.2], .012, 0x8b9299); }
addBox(b, 1.7, 2.5, T + .1, T + 1.3, -3.9, -3.4, 0xb4b5ae);
for (const [x, z] of [[3.7, 1.2], [-3.7, 1.2]]) { addBox(b, x - .24, x + .24, T + .48, T + .55, z - .85, z + .85, 0x8b7354); for (const s of BOTH) addBox(b, x - .2, x + .2, T + .1, T + .48, z + s * .6 - .08, z + s * .6 + .08, 0x57544f); }
addPolyFrustum(b, { cx: 2.7, cz: 3.5, y0: T + .1, y1: T + 1.2, r0: .13, r1: .07, sides: 8, hex: 0x5f7480 }); addStrut(b, [2.52, T + 1.36, 3.25], [2.9, T + 1.3, 3.8], .1, 0x5f7480);
{ const w = wallFrame('front', 3.9, -2.6); for (const u of [-.55, .55]) addBox(b, -2.6 + u - .04, -2.6 + u + .04, T + .1, T + 1.2, 3.82, 3.9, 0x6e5a42); const q = [w(-.7, T + 1.02, .22), w(.7, T + 1.02, .22), w(.7, T + 1.42, -.2), w(-.7, T + 1.42, -.2)]; addQuad(b, ...q, 0x7f8f8c); addQuad(b, ...q.map(v => [v[0], v[1] - .05, v[2]]).reverse(), 0x6e5a42); }
for (const a of [Math.PI / 4, -Math.PI / 4, 3 * Math.PI / 4, -3 * Math.PI / 4]) { const p = P(a, 3.1, 0); addBox(b, p[0] - .1, p[0] + .1, T + .1, T + .32, p[2] - .1, p[2] + .1, 0xd9ccaa, GLOW); }
await finishModel(b, id, { fine: 1 });
