// Sijong tombs, Yeongam: the Naedong-ri twin tombs (Ssangmudeom), mounds of the
// Mahan lords of the Yeongsan river on a low grassy hill north of the village.
// Published: tomb 1 is the largest, about 53 to 56 m long, 33.6 m across and 4 to
// 7 m high; tomb 2 is square or round; tomb 3, to the east of tomb 1, is smaller.
// Tomb 1 lies on the worn grass rise seen in an aerial picture, tomb 2 north-east
// of it. The places of tombs 2 and 3, ditches, path and boards are estimated. Winter turf,
// mown short and straw coloured.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, addTri, finishModel, hexToLinear, jitter, panel, shade, startModel } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(579), id = 'ancient-yeongam-sijong-tumuli', G = 3, mix = (a, c, t) => a + (c - a) * t;
// Ground from public elevation tiles, 8 m grid in model axes, metres from the pivot.
const DEM = `-2.9 -2.9 -2.8 -2.6 -2.6 -2.4 -1.9 -1.6 -1.6 -1.6 -1.6 -1.6 -1.7 -1.8 -2.1
-2.9 -2.8 -2.4 -2.1 -2.1 -1.9 -1.4 -1.1 -1.1 -1.1 -1.1 -1.1 -1.3 -1.6 -2.0
-2.9 -2.7 -2.2 -1.9 -1.7 -1.5 -1.1 -0.9 -0.9 -0.9 -0.9 -0.9 -1.0 -1.5 -2.0
-2.9 -2.7 -2.2 -1.7 -1.3 -1.1 -0.9 -0.9 -0.9 -0.9 -0.9 -0.9 -1.0 -1.5 -1.8
-2.7 -2.4 -1.9 -1.4 -0.9 -0.6 -0.8 -0.9 -0.9 -0.9 -0.9 -0.9 -1.0 -1.3 -1.6
-2.4 -1.9 -1.4 -0.9 -0.4 -0.3 -0.7 -0.8 -0.8 -0.8 -0.9 -0.9 -0.9 -1.0 -1.3
-1.9 -1.4 -0.9 -0.5 -0.1 -0.0 -0.4 -0.6 -0.6 -0.6 -0.9 -0.9 -0.9 -0.9 -1.0
-1.4 -0.9 -0.4 -0.0 0.1 0.1 0.0 0.0 -0.0 -0.1 -0.7 -0.8 -0.8 -0.8 -0.9
-0.7 -0.2 0.2 0.5 0.5 0.5 0.7 0.8 0.7 0.6 -0.2 -0.4 -0.5 -0.5 -0.5
0.3 0.7 0.9 1.0 1.0 1.1 1.5 1.8 1.8 1.6 0.8 0.3 0.1 -0.0 0.1
1.1 1.5 1.5 1.5 1.5 1.8 2.3 2.6 2.7 2.6 1.7 1.2 0.8 0.6 0.7
1.6 1.9 1.9 1.9 2.0 2.2 2.7 3.1 3.5 3.6 2.7 2.2 1.7 1.3 1.3
1.9 2.1 2.1 2.2 2.4 2.6 3.0 3.4 3.9 4.0 3.4 3.0 2.5 2.1 2.0
2.0 2.1 2.1 2.2 2.6 2.9 3.1 3.4 3.9 4.1 3.8 3.4 3.1 2.9 2.7
2.1 2.1 2.1 2.2 2.5 2.8 3.0 3.4 3.9 4.1 4.0 3.8 3.6 3.5 3.3`.split(/\s+/).map(Number);
const ground = (x, z) => {
  const p = Math.max(0, Math.min(13.999, (x + 56) / 8)), q = Math.max(0, Math.min(13.999, (z + 56) / 8)), i = Math.floor(p), j = Math.floor(q), u = p - i, v = q - j, a = (m, n) => DEM[n * 15 + m];
  return G + (a(i, j) * (1 - u) + a(i + 1, j) * u) * (1 - v) + (a(i, j + 1) * (1 - u) + a(i + 1, j + 1) * u) * v;
};
const hash = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
const noise = (x, z) => { const i = Math.floor(x), j = Math.floor(z), f = x - i, g = z - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return mix(mix(hash(i, j), hash(i + 1, j), u), mix(hash(i, j + 1), hash(i + 1, j + 1), u), v) - .5; };
const straw = hexToLinear(0x9b8a62), olive = hexToLinear(0x6d6b48), soil = hexToLinear(0x73603f), damp = hexToLinear(0x5f5b3e);
// One mound with its shallow ditch. A, B: half axes; power: 2 oval, more is squarer; flat: level share of the plan;
// waist: how far the long oval narrows towards one end, as the river's long mounds do.
function mound({ cx, cz, A, B, H, turn = 0, power = 2, flat = .3, waist = 0, rings = 12, segs = 60, ditch = 3 }) {
  const c0 = Math.cos(turn), s0 = Math.sin(turn), out = A * B > 200 ? 1.15 : 1.22, base = ground(cx, cz);
  const point = (r, a) => {
    const c = Math.cos(a), s = Math.sin(a), k = (Math.abs(c) ** power + Math.abs(s) ** power) ** (-1 / power), w = 1 + noise(c * 2.6 + cx, s * 2.6) * .05, e = r > 1 ? 1 + (r - 1) * ditch / Math.hypot(A * c, B * s) : r;
    const lx = A * k * c * e * w, lz = B * k * s * e * w * (1 - waist * (lx / A)), x = cx + lx * c0 + lz * s0, z = cz - lx * s0 + lz * c0, g = ground(x, z);
    if (r > 1) return [x, g + [.12, -.02, .1, -.35][Math.round((r - 1) * 3)] , z, r];
    const t = Math.min(1, (1 - r) / (1 - flat)), rise = Math.sin(t * Math.PI / 2) ** 1.15 * (1 + .04 * (1 - r)), n = noise(x * .22 + 9, z * .22) * .55 * Math.min(1, t * 2.4) + noise(x * .8, z * .8) * .09 * Math.min(1, t * 4);
    return [x, mix(g, base, Math.min(1, (1 - r) * 2.2)) + .1 + rise * H + n * (H / 5), z, r];
  };
  const R = [2, 5 / 3, 4 / 3]; for (let i = 0; i < rings; i++) R.push(1 - (i / rings) ** 1.05 * .96); const P = [], C = [], I = [];
  for (const r of R) for (let i = 0; i < segs; i++) P.push(point(r, i / segs * Math.PI * 2)); P.push(point(0, 0)); const n = P.length - 1, N = P.map(() => [0, 0, 0]);
  const tri = (p, q, s) => { I.push(p, q, s); const [x, y, z] = [P[p], P[q], P[s]], u = [0, 1, 2].map(e => y[e] - x[e]), w = [0, 1, 2].map(e => z[e] - x[e]), c = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; for (const k of [p, q, s]) for (let e = 0; e < 3; e++) N[k][e] += c[e]; };
  for (let j = 0; j + 1 < R.length; j++) for (let i = 0; i < segs; i++) { const k = (i + 1) % segs, a = j * segs + i, c = j * segs + k, d = a + segs, f = c + segs; tri(a, d, c); tri(c, d, f); }
  for (let i = 0; i < segs; i++) tri((R.length - 1) * segs + i, n, (R.length - 1) * segs + (i + 1) % segs);
  P.forEach((v, k) => { const [x, y, z, r] = v, l = Math.hypot(...N[k]) || 1, north = Math.max(0, -N[k][2] / l), patch = noise(x * .3 + 3, z * .3) * 1.2 + noise(x * .9, z * .9 + 5) * .4, wet = r > 1.2 && r < 1.9 ? .55 : r > .93 && r <= 1 ? .3 : 0;
    const t = Math.min(1, Math.max(0, .27 + patch + north * .45)), s = Math.max(0, noise(x * .7 + 40, z * .7) - .32) * 1.6, g = .93 + (hash(k, 3) - .5) * .14; C.push(straw.map((c, e) => mix(mix(mix(c, olive[e], t), soil[e], s), damp[e], wet) * g)); });
  b.pushIndexedMesh(0, P.map(v => v.slice(0, 3)), N, C, I); return point;
}
const one = mound({ cx: -7, cz: 15, A: 27.5, B: 17, H: 5.6, turn: -.16, power: 2.7, flat: .34, waist: .06, rings: 12, segs: 62, ditch: 3.6 });
const two = mound({ cx: 18, cz: -29, A: 11.4, B: 10.8, H: 3.3, turn: .55, power: 3.4, flat: .34, rings: 9, segs: 40, ditch: 2.4 });
const three = mound({ cx: 33, cz: 1.5, A: 6.4, B: 6, H: 2.2, power: 2, flat: .1, rings: 8, segs: 32, ditch: 1.8 });
// Longer grass left at the foot of each mound and along the ditches.
function tuft(x, y, z, k) { for (let i = 0; i < 2; i++) { const a = b.rng() * 6.3, w = .07 * k, h = (.16 + b.rng() * .24) * k, l = a + b.rng() - .5, c = jitter(b, b.rng() < .75 ? 0xa39163 : 0x77724a, .15), t = [x + Math.cos(l) * h * .5, y + h, z + Math.sin(l) * h * .5], p = [x - Math.cos(a) * w, y - .05, z - Math.sin(a) * w], q = [x + Math.cos(a) * w, y - .05, z + Math.sin(a) * w]; addTri(b, p, q, t, c); addTri(b, q, p, t, c); } }
for (const [m, n] of [[one, 230], [two, 110], [three, 80]]) for (let i = 0; i < n; i++) { const v = m(i % 5 ? 1.02 + b.rng() * .6 : .985, b.rng() * 6.283); tuft(v[0], v[1], v[2], .95); }
// Path from the lane between the mounds, of rolled soil with a rope fence on the side of tomb 1.
const way = t => { const k = [[49, 36], [40, 35.5], [32, 29], [28, 18], [25.5, 8], [23.5, -4], [17, -12], [7, -14.5], [-6, -15]], s = Math.min(k.length - 1.001, t * (k.length - 1)), i = Math.floor(s), f = s - i, q = j => k[Math.max(0, Math.min(k.length - 1, j))], [p0, p1, p2, p3] = [q(i - 1), q(i), q(i + 1), q(i + 2)]; return [0, 1].map(e => .5 * (2 * p1[e] + (p2[e] - p0[e]) * f + (2 * p0[e] - 5 * p1[e] + 4 * p2[e] - p3[e]) * f * f + (3 * p1[e] - p0[e] - 3 * p2[e] + p3[e]) * f ** 3)); };
const side = (t, w) => { const p = way(t), q = way(Math.min(1, t + .004)), o = way(Math.max(0, t - .004)), l = Math.hypot(q[0] - o[0], q[1] - o[1]); return [p[0] - (q[1] - o[1]) / l * w, p[1] + (q[0] - o[0]) / l * w]; };
{ const n = 36, at = (i, w, up) => { const [x, z] = side(i / n, w); return [x, ground(x, z) + up, z]; };
  for (let i = 0; i < n; i++) { for (const [a, c] of [[-.8, 0], [0, .8]]) { const q = [at(i, a, .08), at(i, c, .1), at(i + 1, c, .1), at(i + 1, a, .08)], up = (q[1][0] - q[0][0]) * (q[2][2] - q[0][2]) - (q[1][2] - q[0][2]) * (q[2][0] - q[0][0]); addQuad(b, ...(up < 0 ? q : q.reverse()), jitter(b, 0x95805f, .06)); } for (const s of BOTH) addStrut(b, at(i, s * .88, .02), at(i + .95, s * .88, .02), .1, jitter(b, 0x7c6a50, .12)); }
  for (const s of BOTH) { let last = null; for (let i = 0; i <= 15; i++) { const [x, z] = side(.2 + i * .036, s * 1.35), y = ground(x, z); addStrut(b, [x, y - .3, z], [x, y + .75, z], .06, jitter(b, 0x7c6248, .1)); if (last) for (const h of [.42, .66]) { const m = last.map((v, e) => (v + [x, y, z][e]) / 2 + (e === 1 ? h - .06 : 0)); addStrut(b, [last[0], last[1] + h, last[2]], m, .018, 0xa8997a); addStrut(b, m, [x, y + h, z], .018, 0xa8997a); } last = [x, y, z]; } } }
const frame = (cx, cz, a = 0) => { const c = Math.cos(a), s = Math.sin(a); return (u, y, d = 0) => [cx + u * c + d * s, y, cz - u * s + d * c]; };
const slab = (f, u0, u1, y0, y1, d0, d1, hex) => { panel(b, f, u0, u1, y0, y1, d1, hex); addQuad(b, f(u1, y0, d0), f(u0, y0, d0), f(u0, y1, d0), f(u1, y1, d0), shade(hex, .85)); addQuad(b, f(u0, y0, d0), f(u0, y0, d1), f(u0, y1, d1), f(u0, y1, d0), shade(hex, .85)); addQuad(b, f(u1, y0, d1), f(u1, y0, d0), f(u1, y1, d0), f(u1, y1, d1), shade(hex, .92)); addQuad(b, f(u0, y1, d1), f(u1, y1, d1), f(u1, y1, d0), f(u0, y1, d0), shade(hex, 1.1)); };
// Upright name stone by the lane, two boards at the mounds.
{ const f = frame(43, 38.6, .7), y = ground(43, 38.6); slab(f, -1, 1, y - .5, y + .25, -.5, .5, 0x8b857a); slab(f, -.8, .8, y + .25, y + .42, -.36, .36, 0x9a9488); slab(f, -.42, .42, y + .42, y + 2.75, -.17, .17, 0xa29c90); [...'영암시종고분군'].forEach((c, i) => signText(b, f, c, 0, y + 2.39 - i * .3, .25, { d: .182, hex: 0x34312d, w: .12 })); }
function board(cx, cz, a, title, sub, draw) { const f = frame(cx, cz, a), y = ground(cx, cz); for (const s of BOTH) slab(f, s * .92 - .05, s * .92 + .05, y - .4, y + 1.95, -.05, .05, 0x54483c); slab(f, -.87, .87, y + .75, y + 1.85, -.03, .03, 0x5d5145); panel(b, f, -.82, .82, y + .8, y + 1.8, .038, 0xcfc8b6); panel(b, f, -.82, .82, y + 1.52, y + 1.8, .044, 0x59452f); signText(b, f, title, 0, y + 1.6, .14, { d: .052, hex: 0xe2dac6, w: .11 }); signText(b, f, sub, 0, y + .85, .09, { d: .046, hex: 0x4a4035, w: .12 }); draw((u, h) => f(u, y + 1.2 + h, .048));
  for (const s of BOTH) { const q = [f(-1.05, y + 1.95, s * .24), f(1.05, y + 1.95, s * .24), f(1.05, y + 2.1, 0), f(-1.05, y + 2.1, 0)]; addQuad(b, ...(s > 0 ? q : q.reverse()), 0x4a4d50); } addQuad(b, f(1.05, y + 1.94, .24), f(-1.05, y + 1.94, .24), f(-1.05, y + 1.94, -.24), f(1.05, y + 1.94, -.24), 0x3b3d3f); }
board(28.8, 28.6, 1, '내동리 쌍무덤', '세 봉분의 자리', p => { const e = (cx, cy, a, c, t, hex) => { const v = Array.from({ length: 12 }, (_, i) => { const k = i / 12 * 6.283; return p(cx + Math.cos(k) * a * Math.cos(t) - Math.sin(k) * c * Math.sin(t), cy + Math.cos(k) * a * Math.sin(t) + Math.sin(k) * c * Math.cos(t)); }); for (let i = 1; i < 11; i++) addTri(b, v[0], v[i], v[i + 1], hex); }; e(-.2, -.08, .33, .19, .16, 0x8d8a55); e(.12, .2, .12, .12, 0, 0x8d8a55); e(.42, .02, .07, .07, 0, 0x8d8a55); });
board(12.4, -9.8, .2, '이음독 무덤', '마한의 큰 항아리 무덤', p => { const o = [[-.6, .03], [-.52, .12], [-.38, .165], [-.2, .165], [-.05, .13], [0, .15], [.05, .13], [.2, .15], [.34, .12], [.44, .03]]; for (let i = 1; i < o.length; i++) addQuad(b, p(o[i - 1][0], -o[i - 1][1]), p(o[i][0], -o[i][1]), p(o[i][0], o[i][1]), p(o[i - 1][0], o[i - 1][1]), i < 5 ? 0x9a6a48 : 0xa87a55); });
for (const [t, s] of [[.06, 1], [.24, -1], [.62, 1], [.98, -1]]) { const [x, z] = side(t, s * 1.4), y = ground(x, z); addBox(b, x - .07, x + .07, y - .3, y + .55, z - .07, z + .07, 0x4c463f); addBox(b, x - .06, x + .06, y + .55, y + .69, z - .06, z + .06, 0xd8c79c, GLOW); addBox(b, x - .1, x + .1, y + .69, y + .74, z - .1, z + .1, 0x4c463f); }
for (const [x, z, a] of [[36.4, 35.4, .5], [-1, -17.6, .1]]) { const f = frame(x, z, a), y = ground(x, z); for (const s of BOTH) slab(f, s * .6 - .08, s * .6 + .08, y - .3, y + .4, -.18, .18, 0x8b857a); for (let i = 0; i < 3; i++) slab(f, -.85, .85, y + .4, y + .46, -.24 + i * .165, -.1 + i * .165, jitter(b, 0x7f6448, .1)); }
addBox(b, 17.8, 18.2, 0, .4, -29, -28.6, 0x6f5a41); // buried, marks y = 0
await finishModel(b, id, { quantum: .002, fine: .6 });
