// Byeonsan beach, Buan: the white viewing deck between the sand and the car park.
// Plan after the satellite view: a flat deck with a rounded west end over the
// beach walk, a square white tower at its north edge, and broad tan steps that
// climb from the car park in the east between two white walls that sink to the
// ground. Heights come from the length of the shadows. What lies under the deck,
// the tower openings, the ring and the shades on the sand are estimated, not a
// survey. The ring is our own form.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, finishModel, handrail, jitter, panel, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(1933, [.68, .46, .26]), id = 'beach-buan-byeonsan', rnd = (a, c) => a + (c - a) * b.rng();
const S0 = -2.5, G = 2, D = G + 3.9, white = 0xd9d8d2, dull = 0xb9b8b1, pale = 0x9c7d5a, wood = 0x84664a, tan = 0xa98f6c, steel = 0x7d8587, rust = 0x7d4a30, straw = 0x94804f, glass = 0x33474f;
const slab = (x0, x1, y0, y1, z0, z1, hex, k = 0) => addBox(b, x0, x1, y0, y1, z0, z1, hex, k, { bottom: true });

// Rim of the deck from the tower round the west end to the head of the steps.
const RIM = [[-2.5, -9.6], [-6.6, -10.2], [-11, -10.8], [-13.4, -10.7], [-15.2, -10], [-16.4, -8.6], [-16.9, -6.6], [-17, -3.4], [-17, -.8], [-16.6, .9], [-15.6, 2.1], [-14, 2.5], [-8.2, 2.5], [-2.5, 2.5]];
const inset = d => RIM.map((p, i) => { const a = RIM[Math.max(0, i - 1)], c = RIM[Math.min(RIM.length - 1, i + 1)], l = Math.hypot(c[0] - a[0], c[1] - a[1]); return [p[0] + (c[1] - a[1]) / l * d, p[1] - (c[0] - a[0]) / l * d]; });
const band = (P, y0, y1, hex, out = true, k = 0, i0 = 0, i1 = P.length - 1) => { for (let i = i0; i < i1; i++) { const [p, q] = out ? [P[i], P[i + 1]] : [P[i + 1], P[i]]; addQuad(b, [p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]], typeof hex === 'function' ? hex(i) : hex, k); } };
const flat = (P, Q, y, hex, up = true) => { for (let i = 0; i < P.length - 1; i++) { const v = [P[i], P[i + 1], Q[i + 1], Q[i]].map(p => [p[0], y, p[1]]); addQuad(b, ...(up ? v.reverse() : v), hex); } };
const R1 = inset(.32), R2 = inset(1.5), N = RIM.length;
band(RIM, D - .55, D + 1.1, white); band(R1, D, D + 1.02, dull, false); flat(RIM, R1, D + 1.1, 0xe4e3dd); band(R1, D + 1.02, D + 1.1, white, false);
band(inset(-.03), D - .16, D - .08, 0x8f908b);
flat(RIM, R2, D - .55, 0xa9a89f, false);
// Pale deck in bays, laid as strips between the two long sides.
{ const top = x => { let z = -6; for (let i = 1; i < 7; i++) { const [p, q] = [R1[i - 1], R1[i]]; if (x <= p[0] && x >= q[0]) z = p[1] + (q[1] - p[1]) * (p[0] - x) / (p[0] - q[0]); } return z; }, bot = x => { let z = 2.2; for (let i = 8; i < N; i++) { const [p, q] = [R1[i - 1], R1[i]]; if (x >= p[0] && x <= q[0]) z = p[1] + (q[1] - p[1]) * (x - p[0]) / (q[0] - p[0]); } return z; };
  const X = [-16.55, -16.1, -15, -13.3, -11, -8.8, -6.6, -4.5, -2.5]; for (let i = 0; i < X.length - 1; i++) for (let k = 0; k < 3; k++) { const at = (x, t) => { const a = Math.max(-10.6, top(x)), c = bot(x); return [x, D, a + (c - a) * t / 3]; }; addQuad(b, at(X[i], k + 1), at(X[i + 1], k + 1), at(X[i + 1], k), at(X[i], k), jitter(b, 0xb3b1a8, .05)); } }
// Under the deck: glass behind white posts at the round end, plain walls beside it.
band(R2, G + .35, D - .5, i => i < 2 || i > 10 ? dull : glass); band(R2, G - .5, G + .35, 0x8b8a84, true);
for (let i = 2; i < 11; i++) { const p = R2[i], q = R2[i + 1], n = 2; for (let k = 0; k < n; k++) { const x = p[0] + (q[0] - p[0]) * k / n, z = p[1] + (q[1] - p[1]) * k / n; addBox(b, x - .05, x + .05, G + .3, D - .5, z - .05, z + .05, 0x59605f); } if (i % 2) { const w = inset(1.47), a = w[i], c = w[i + 1]; addQuad(b, [a[0], G + 2.5, a[1]], [c[0], G + 2.5, c[1]], [c[0], G + 2.95, c[1]], [a[0], G + 2.95, a[1]], 0xb09a70, GLOW); } }
{ const c = inset(.42); for (const i of [2, 3, 5, 7, 8, 10, 11]) addPolyFrustum(b, { cx: c[i][0], cz: c[i][1], y0: 0, y1: D - .5, r0: .2, r1: .2, sides: 10, hex: white, capTop: false }); }
flat(inset(-.5), R2, G + .1, 0x99968c); band(inset(-.5), 0, G + .1, 0x85827a);

addQuad(b, [S0 - .02, 0, -9.6], [S0 - .02, 0, 2.5], [S0 - .02, D - .02, 2.5], [S0 - .02, D - .02, -9.6], dull);

// Broad steps from the car park, between walls that sink to the ground.
const zn = x => -9.6 + (x + 2.5) * .315, zs = x => 2.5 + (x + 2.5) * .15, n = 14, h = 4.2 / n, t = 1.2;
for (let i = 0; i < n; i++) { const x0 = S0 + i * t, x1 = x0 + t, y = D - (i + 1) * h, hex = jitter(b, i % 4 === 3 ? 0xb9a588 : tan, .07); for (let k = 0; k < 3; k++) { const z = (x, j) => zn(x) + (zs(x) - zn(x)) * j / 3; addQuad(b, [x0, y, z(x0, k + 1)], [x1, y, z(x1, k + 1)], [x1, y, z(x1, k)], [x0, y, z(x0, k)], jitter(b, hex2(hex), .05)); addQuad(b, [x0, y, z(x0, k + 1)], [x0, y, z(x0, k)], [x0, y + h, z(x0, k)], [x0, y + h, z(x0, k + 1)], shade(0x8d7757, .95)); } }
function hex2() { return b.rng() > .75 ? 0xb39c79 : tan; }
// Half steps for walking in the middle, with a rail on both sides.
for (let i = 0; i < n; i++) slab(S0 + i * t + .02, S0 + i * t + t / 2, D - (i + 1) * h, D - (i + .5) * h, -3.7, -1.7, jitter(b, 0xc0b8a6, .06));
for (const z of [-3.85, -1.55]) handrail(b, [[S0 + .1, D, z], [S0 + n * t, D - n * h, z]], { h: 1, step: 2.8, hex: steel, r: .03, rails: 2 });
for (const s of BOTH) { const z = s < 0 ? zn : zs, X = [S0, 2, 6.6, 11.2, 15.8], y = x => D + 1.1 - (x - S0) / 18.3 * 4.6; for (let i = 0; i < 4; i++) { const a = X[i], c = X[i + 1], o = .32 * s, A = (x, yy, d) => [x, yy, z(x) + d]; const q = (d, y0, y1, hex, f) => { const v = [A(a, y0, d), A(c, y0, d), A(c, y1 ?? y(c), d), A(a, y1 ?? y(a), d)]; addQuad(b, ...(f > 0 ? v : v.reverse()), hex); }; q(o, 0, null, white, s); q(0, G - .8, null, dull, -s); q(o + .03 * s, G + .02, G + .3, 0x8f908b, s); const v = [A(a, y(a), Math.max(0, o)), A(c, y(c), Math.max(0, o)), A(c, y(c), Math.min(0, o)), A(a, y(a), Math.min(0, o))]; addQuad(b, ...v, 0xe4e3dd); }
  const e = [[15.8, 0, z(15.8) + Math.max(0, .32 * s)], [15.8, 0, z(15.8) + Math.min(0, .32 * s)], [15.8, y(15.8), z(15.8) + Math.min(0, .32 * s)], [15.8, y(15.8), z(15.8) + Math.max(0, .32 * s)]]; addQuad(b, ...e, white); }
slab(-12.6, -3, D, D + .45, 1.25, 1.75, white);

// Square white tower: stair up to the deck, door to the deck, slot windows.
{ const x0 = -5.6, x1 = -1, z0 = -14.5, z1 = -7.4, H = G + 8, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; addBox(b, x0, x1, 0, H, z0, z1, white); addBox(b, x0 - .12, x1 + .12, H, H + .3, z0 - .12, z1 + .12, 0xe4e3dd);
  const S = wallFrame('front', 3.55, cx, cz), Nn = wallFrame('back', 3.55, cx, cz), W = wallFrame('left', 2.3, cx, cz), E = wallFrame('right', 2.3, cx, cz);
  panel(b, S, -.75, .75, D + .02, D + 2.2, .03, glass); for (const u of [-.8, 0, .8]) bar(b, S, u - .05, u + .05, D, D + 2.25, 0, .08, 0x59605f); slab(cx - 1.2, cx + 1.2, D + 2.35, D + 2.47, z1, z1 + 1, white);
  panel(b, Nn, -.9, .9, G + .1, G + 2.35, .03, glass); for (const u of [-.95, 0, .95]) bar(b, Nn, u - .05, u + .05, G + .05, G + 2.4, 0, .08, 0x59605f); slab(cx - 1.4, cx + 1.4, G + 2.5, G + 2.62, z0 - 1.1, z0, white);
  for (const w of [W, E]) for (const u of [-1.9, 1.9]) { panel(b, w, u - .28, u + .28, G + 3.2, G + 7.1, .02, glass); for (const v of [4.5, 5.8]) bar(b, w, u - .3, u + .3, G + v, G + v + .06, .02, .05, 0x59605f); }
  signText(b, Nn, '변산해수욕장', 0, G + 6.6, .56, { d: .05, hex: 0x3d6473, gap: .12, w: .14 }); signText(b, S, '노을 전망대', 0, D + 3, .56, { d: .05, hex: 0x3d6473, gap: .16, w: .14 }); }

// Sunset ring on the deck, facing the sea: rust ring, low sun, two waves.
{ const x = -15, z = -4.6, R = 1.35, cy = D + 1.62, m = 24, T = (a, r, d) => [x - d, cy - Math.cos(a) * r, z + Math.sin(a) * r];
  for (let i = 0; i < m; i++) { const a = i / m * 6.2832, c = (i + 1) / m * 6.2832, hex = jitter(b, rust, .1), w = .18; addQuad(b, T(a, R - .24, w), T(a, R, w), T(c, R, w), T(c, R - .24, w), hex); addQuad(b, T(c, R - .24, -w), T(c, R, -w), T(a, R, -w), T(a, R - .24, -w), hex); addQuad(b, T(a, R, w), T(a, R, -w), T(c, R, -w), T(c, R, w), shade(rust, 1.12)); addQuad(b, T(a, R - .24, -w), T(a, R - .24, w), T(c, R - .24, w), T(c, R - .24, -w), i % 2 ? 0xb07a48 : shade(rust, .75), i % 2 ? GLOW : 0); }
  for (const s of BOTH) for (let i = 0; i < 14; i++) { const q = j => { const a = j / 14 * 6.2832 * s; return [x - s * .06, cy - .3 + Math.sin(a) * .46, z + Math.cos(a) * .46]; }; addTri(b, [x - s * .06, cy - .3, z], q(i), q(i + 1), 0xa9623a, GLOW); addTri(b, [x - s * .06, cy - .3, z], q(i + 1), q(i), 0xa9623a, GLOW); }
  for (const [k, dy, d, hex] of [[0, -.52, .14, 0x5b7a80], [1, -.78, .02, 0x3d5a64]]) for (let i = 0; i < 8; i++) { const w = [.95, .74][k], u = j => -w + 2 * w * j / 8, y = j => cy + dy + Math.sin(u(j) * 6 + k * 2) * .06, p = [[x - d, y(i) - .2, z + u(i)], [x - d, y(i + 1) - .2, z + u(i + 1)], [x - d, y(i + 1), z + u(i + 1)], [x - d, y(i), z + u(i)]]; addQuad(b, ...p, hex); addQuad(b, ...p.slice().reverse(), hex); }
  addPolyFrustum(b, { cx: x, cz: z, y0: D, y1: D + .3, r0: 1.05, r1: 1, sides: 16, hex: 0x958d80 }); }

// Straw shades on the sand: a thatched cone on one post, seats around it.
function shadeHut(x, z, y, r = 1.5) { addStrut(b, [x, y - .4, z], [x, y + 2.6, z], .07, wood); const n = 14, rings = [[.12, 2.95], [r * .55, 2.55], [r, 2.05]], P = (i, k, o = 0) => { const a = (i + o) / n * 6.2832, q = rings[k]; return [x + Math.sin(a) * q[0], y + q[1], z + Math.cos(a) * q[0]]; };
  for (let i = 0; i < n; i++) { for (let k = 0; k < 2; k++) addQuad(b, P(i, k + 1), P(i + 1, k + 1), P(i + 1, k), P(i, k), jitter(b, straw, .22)); const a = P(i, 2), c = P(i + 1, 2), m = [(a[0] + c[0]) / 2 + rnd(-.05, .05), a[1] - rnd(.18, .34), (a[2] + c[2]) / 2]; addTri(b, m, c, a, shade(straw, .8)); addTri(b, a, c, m, shade(straw, .6)); addTri(b, P(i + 1, 2), P(i, 2), [x, y + 2.5, z], shade(straw, .5)); } addPolyFrustum(b, { cx: x, cz: z, y0: y + 2.88, y1: y + 3.12, r0: .15, r1: .05, sides: 7, hex: shade(straw, .7) });
  addPolyFrustum(b, { cx: x, cz: z, y0: y + .62, y1: y + .69, r0: .42, r1: .42, sides: 12, hex: pale }); for (const s of BOTH) { slab(x + s * .85 - .2, x + s * .85 + .2, y + .4, y + .46, z - .5, z + .5, pale); for (const d of BOTH) addStrut(b, [x + s * .85, y - .3, z + d * .38], [x + s * .85, y + .4, z + d * .38], .05, wood); } }
shadeHut(-25.6, -10.4, G + .02); shadeHut(-28.8, -5.2, G + .02); shadeHut(-25.4, 1.4, G + .02); shadeHut(-29.4, 6.6, G + .02);
for (const [x, z] of [[-19.6, -12.4], [-19.6, 4.6], [3.4, -14.2], [12.4, -11.6]]) { addPolyFrustum(b, { cx: x, cz: z, y0: .9, y1: G + 4.3, r0: .075, r1: .05, sides: 7, hex: 0x4d5355 }); addPolyFrustum(b, { cx: x, cz: z, y0: G + 4.3, y1: G + 4.42, r0: .07, r1: .24, sides: 9, hex: 0x4d5355 }); addPolyFrustum(b, { cx: x, cz: z, y0: G + 4.42, y1: G + 4.5, r0: .22, r1: .22, sides: 9, hex: 0xbda877, bucket: GLOW }); addPolyFrustum(b, { cx: x, cz: z, y0: G + 4.5, y1: G + 4.6, r0: .26, r1: .1, sides: 9, hex: 0x4d5355 }); }
await finishModel(b, id, { quantum: .001, fine: 1 });
