// Bangdupo Lighthouse on Bulgeun Oreum, the red scoria hill at the end of the
// Seopjikoji cape. Published: a white octagonal concrete tower of 12 m with a
// gallery, light 40 m above the sea. Seen from above: the tower stands at the
// seaward end of a railed court of some 10 by 6.5 m, with a brick terrace
// landward of it and a path that comes up from the north; bare red scoria lies
// on the sea side. The summit is drawn 4.3 m above the coarse game terrain.
// Taper, openings, lantern, steps and heights are estimated.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, finishModel, handrail, hexToLinear, jitter, panel, shade, startModel, steps, wallFrame } from './lib/honam-kit.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';
import { lavaFace, LAVA } from './lib/jeju-kit.mjs';

const b = startModel(1933, [.8, .7, .5]), id = 'jeju-seopjikoji-lighthouse';
const T = 10.3, T2 = 9.1, ZT = 7.1, CZ = 5;   // court level, brick terrace level and its edge, centre of the summit (pivot ground is y = 6)
const mix = (a, c, t) => a + (c - a) * t, TAU = Math.PI * 2, O = 8, ang = i => (i + .5) / O * TAU, P = (a, r, y) => [Math.sin(a) * r, y, Math.cos(a) * r];
const hash = (i, j) => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return v - Math.floor(v) - .5; };
// Angle 0 is +Z, the landward side (north-west); the sea and the bare scoria are
// at the back. The summit is a long oval under court and terrace.
const rim = a => 1 / (Math.abs(Math.sin(a) / 4.5) ** 3.4 + Math.abs(Math.cos(a) / 11.2) ** 3.4) ** (1 / 3.4);
const top = z => z > ZT ? T2 : T, foot = 2.9, WIDE = 8.6;
const hillAt = (x, z) => { const a = Math.atan2(x, z - CZ), r = Math.hypot(x, z - CZ), R = rim(a), t = Math.max(0, (r - R) / WIDE); return mix(top(z), foot, Math.min(1, t)); };
// Path: steps from the terrace corner down to the north, u along, w across.
const SA = -.86, SX = -3.9, SZ = 13.4, sd = [Math.sin(SA), Math.cos(SA)], sAt = (u, w, y) => [SX + sd[0] * u + sd[1] * w, y, SZ + sd[1] * u - sd[0] * w];
const LEN = 10.6, stairY = u => mix(T2 + .1, 3.5, u / LEN);
const onStair = (x, z) => { const u = (x - SX) * sd[0] + (z - SZ) * sd[1], w = (x - SX) * sd[1] - (z - SZ) * sd[0]; return u > -.5 && u < LEN + 1 && Math.abs(w) < 1.5 ? u : null; };
const S = 84, Q = 12;
const at = (i, j) => { const k = i % S, a = k / S * TAU, t = j / Q, R = rim(a), r = R - .3 + (WIDE + .3) * t + (j && j < Q ? hash(k, j) * .4 : 0), x = Math.sin(a) * r, z = CZ + Math.cos(a) * r, u = onStair(x, z);
  const sea = Math.max(0, Math.cos(a - 2.7)), ledge = j && j < Q ? hash(k, j + 40) * .22 + sea * hash(Math.floor(k / 2), j + 90) * .8 : 0;
  return [x, u === null ? hillAt(x, z) + ledge : Math.min(hillAt(x, z), stairY(u) - .3), z]; };
const red = [0x74463a, 0x663d34, 0x7f5344, 0x573730], green = hexToLinear(0x596a3b), dry = hexToLinear(0x807b52);
const turf = (a, r) => { const t = Math.min(1, Math.max(0, .42 + .3 * Math.sin(a * 5 + r * .7) + .25 * Math.sin(a * 11 - r * 1.3))); return green.map((v, i) => mix(v, dry[i], t) * (.94 + b.rng() * .12)); };
for (let i = 0; i < S; i++) for (let j = 0; j < Q; j++) {
  const a = (i + .5) / S * TAU, bare = .95 * Math.cos(a - 2.7) + hash(Math.floor(i / 4), Math.floor(j / 3)) * .55 + (j / Q - .5) * .35;
  for (const [n, q] of [[0, [at(i, j), at(i, j + 1), at(i + 1, j + 1)]], [1, [at(i, j), at(i + 1, j + 1), at(i + 1, j)]]]) {
    const k = Math.floor((hash(i * 2 + n, j + 7) + .5) * 3.99); addTri(b, ...q, bare + hash(i + n * 9, j) * .2 > .46 ? jitter(b, red[k], .08) : turf(a, 5 + j)); }
}
// Turf between the oval edge and the two paved levels.
for (let i = 0; i < S; i++) { const p = at(i, 0), q = at(i + 1, 0), f = v => [v[0] * .5, v[1] - .04, CZ + (v[2] - CZ) * .72]; addQuad(b, p, q, f(q), f(p), turf(i, 5)); }
// Buried skirt, so that no edge hangs over falling ground.
for (let i = 0; i < S; i++) { const p = at(i, Q), q = at(i + 1, Q); addQuad(b, [p[0], 0, p[2]], [q[0], 0, q[2]], q, p, 0x5f4036); }
// Tufts of silver grass, cinders and low shrubs.
const spot = lo => { const a = b.rng() * TAU, r = rim(a) + lo + b.rng() ** .8 * (WIDE - 1.4), x = Math.sin(a) * r, z = CZ + Math.cos(a) * r; return [a, x, z, onStair(x, z) !== null]; };
for (let i = 0; i < 360; i++) {
  const [a, x, z, no] = spot(.5); if (no || Math.cos(a - 2.7) > .45 && i % 4) continue;
  const y = hillAt(x, z) - .12, h = .35 + b.rng() * .5, hex = [0x7d8050, 0x989064, 0x66723f, 0xa59b74][i % 4];
  for (let k = 0; k < 5; k++) { const g = k * 1.26 + i, w = .05, dx = Math.cos(g), dz = Math.sin(g), tip = [x + dx * h * .55, y + h * (1 - .1 * (k % 3)), z + dz * h * .55], p = [x - dz * w + dx * .06, y, z + dx * w + dz * .06], q = [x + dz * w + dx * .06, y, z - dx * w + dz * .06]; addTri(b, p, q, tip, shade(hex, .8 + k * .08)); addTri(b, q, p, tip, shade(hex, .8 + k * .08)); }
}
for (let i = 0; i < 44; i++) { const a = 2.7 + (b.rng() - .5) * 2.4, r = rim(a) + 1 + b.rng() * (WIDE - 1.6), s = .18 + b.rng() ** 2 * .6, x = Math.sin(a) * r, z = CZ + Math.cos(a) * r; addBlob(b, { x, y: hillAt(x, z) + s * .1, z, rx: s * 1.2, ry: s * .7, rz: s, hex: red[i % 4], jit: .22, sub: 0, seed: 60 + i }); }
for (let i = 0; i < 16; i++) { const [, x, z, no] = spot(1.5), s = .5 + (i % 3) * .15; if (!no) addBlob(b, { x, y: hillAt(x, z) + .1, z, rx: s * 1.3, ry: s * .7, rz: s, hex: [0x55643a, 0x4b5b38, 0x626c42][i % 3], jit: .2, sub: 0, seed: 7 + i }); }

// Railed court round the tower and, one short flight lower, the brick terrace.
const steel = 0xd2d3cd, X = 3.4, Z0 = -3.6, ZB = 15.2, box = (x0, x1, z0, z1, y0, y1, hex, i0) => { for (const [s, k, l] of [['front', z1, x1 - x0], ['back', -z0, x1 - x0], ['left', -x0, z1 - z0], ['right', x1, z1 - z0]]) { const m = s === 'front' || s === 'back' ? (x0 + x1) / 2 * (s === 'back' ? -1 : 1) : (z0 + z1) / 2 * (s === 'right' ? -1 : 1), w = wallFrame(s, k); lavaFace(b, (u, y, d = 0) => w(m - l / 2 + u, y, d), 0, l, y0, y1, 0, { size: .55, course: .3, hex }); } };
box(-X, X, Z0, ZT, T - 1.2, T + .1, 0x8d8a83); box(-3.95, 3.95, ZT, ZB, T2 - .8, T2 + .1, LAVA);
addBox(b, -X + .06, X - .06, T - .5, T + .1, Z0 + .06, ZT - .06, 0x5c5852); addBox(b, -3.89, 3.89, T2 - .5, T2 + .08, ZT, ZB - .06, 0x5a453d);
for (let i = 0; i < 6; i++) for (let j = 0; j < 9; j++) { const w = 2 * X / 6, d = (ZT - Z0) / 9, x = -X + i * w, z = Z0 + j * d; addQuad(b, [x + .01, T + .12, z + d - .01], [x + w - .01, T + .12, z + d - .01], [x + w - .01, T + .12, z + .01], [x + .01, T + .12, z + .01], jitter(b, 0xa19d94, .07)); }
for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const w = 7.9 / 8, d = (ZB - ZT) / 8, x = -3.95 + i * w, z = ZT + j * d; addQuad(b, [x + .01, T2 + .1, z + d - .01], [x + w - .01, T2 + .1, z + d - .01], [x + w - .01, T2 + .1, z + .01], [x + .01, T2 + .1, z + .01], jitter(b, (i + j) % 2 ? 0x8c5f50 : 0x7d5447, .09)); }
handrail(b, [[1.3, T + .12, ZT - .1], [X - .08, T + .12, ZT - .1], [X - .08, T + .12, Z0 + .1], [-X + .08, T + .12, Z0 + .1], [-X + .08, T + .12, ZT - .1], [-1.3, T + .12, ZT - .1]], { h: 1.1, step: 1.3, hex: steel, r: .034, rails: 4 });
steps(b, { u: 0, w: 2.6, edge: ZT, y0: T2 + .1, y1: T + .12, n: 7, tread: .32, hex: 0x9a958b, base: T2 });
handrail(b, [[-3.8, T2 + .1, 11.6], [-3.8, T2 + .1, ZT + .1]], { h: 1.05, step: 1.4, hex: steel, r: .03, rails: 3 });
handrail(b, [[3.8, T2 + .1, ZT + .1], [3.8, T2 + .1, ZB - .1], [-3.8, T2 + .1, ZB - .1], [-3.8, T2 + .1, 14.9]], { h: 1.05, step: 1.4, hex: steel, r: .03, rails: 3 });
// Timber steps down the north slope between ropes and posts.
const n = 34, run = LEN / n;
for (let i = -2; i < n; i++) { const y0 = stairY(Math.max(0, i + 1) * run), y = stairY(Math.max(0, i) * run), u = i * run, h = jitter(b, 0x857159, .1); addQuad(b, sAt(u, 1.05, y0), sAt(u + run, 1.05, y0), sAt(u + run, -1.05, y0), sAt(u, -1.05, y0), h); if (i >= 0) addQuad(b, sAt(u, 1.05, y0), sAt(u, -1.05, y0), sAt(u, -1.05, y), sAt(u, 1.05, y), 0x5f4f3e); for (const s of BOTH) { const q = [sAt(u, s * 1.05, y0 - .5), sAt(u + run, s * 1.05, y0 - .5), sAt(u + run, s * 1.05, y0), sAt(u, s * 1.05, y0)]; addQuad(b, ...(s > 0 ? q : q.reverse()), 0x6a5846); } }
for (const s of BOTH) handrail(b, [sAt(0, s * 1.12, T2 + .1), sAt(LEN, s * 1.12, 3.5)], { h: 1, step: 1.5, hex: 0x8b8577, r: .035, rails: 2 });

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
for (const s of BOTH) addStrut(b, [s * .7, T + .1, -3.1], [s * .7, T + 1.25, -3.1], .05, 0x82857f);
{ const q = [[-1.1, T + .95, -2.55], [1.1, T + .95, -2.55], [1.1, T + 1.75, -3.4], [-1.1, T + 1.75, -3.4]]; addQuad(b, ...q, 0x2c3a4c); addQuad(b, ...q.map(v => [v[0] * 1.03, v[1] - .04, v[2]]).reverse(), 0x9a9d98); for (let i = 1; i < 4; i++) addStrut(b, [-1.1 + i * .55, T + .96, -2.55], [-1.1 + i * .55, T + 1.76, -3.4], .012, 0x8b9299); }
addBox(b, 1.7, 2.5, T + .1, T + 1.3, -3.3, -2.8, 0xb4b5ae);
for (const [x, z] of [[2.95, 3.6], [-2.95, 3.6]]) { addBox(b, x - .24, x + .24, T + .48, T + .55, z - .85, z + .85, 0x8b7354); for (const s of BOTH) addBox(b, x - .2, x + .2, T + .1, T + .48, z + s * .6 - .08, z + s * .6 + .08, 0x57544f); }
addPolyFrustum(b, { cx: 2.6, cz: 5.7, y0: T + .1, y1: T + 1.2, r0: .13, r1: .07, sides: 8, hex: 0x5f7480 }); addStrut(b, [2.42, T + 1.36, 5.45], [2.8, T + 1.3, 6], .1, 0x5f7480);
{ const w = wallFrame('front', 5.9, -2.3); for (const u of [-.55, .55]) addBox(b, -2.3 + u - .04, -2.3 + u + .04, T + .1, T + 1.2, 5.82, 5.9, 0x6e5a42); const q = [w(-.7, T + 1.02, .22), w(.7, T + 1.02, .22), w(.7, T + 1.42, -.2), w(-.7, T + 1.42, -.2)]; addQuad(b, ...q, 0x7f8f8c); addQuad(b, ...q.map(v => [v[0], v[1] - .05, v[2]]).reverse(), 0x6e5a42); }
for (const a of [Math.PI / 4, -Math.PI / 4, 3 * Math.PI / 4, -3 * Math.PI / 4]) { const p = P(a, 3.1, 0); addBox(b, p[0] - .1, p[0] + .1, T + .1, T + .32, p[2] - .1, p[2] + .1, 0xd9ccaa, GLOW); }
await finishModel(b, id, { fine: 1 });
