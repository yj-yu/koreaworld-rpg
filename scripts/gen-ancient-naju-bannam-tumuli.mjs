// Bannam tombs, Naju: the Deoksan-ri group of jar-coffin mounds east of the
// national museum, six grass mounds strung along a low ridge. Places, plan
// sizes and outlines follow the satellite picture and the published survey
// (No. 1: 9 to 10 m wide, 1.65 m high; No. 2: 28.7 m long, 3.56 m; No. 3: 44 to
// 45 m, 9 m; No. 5: 45 m, 7.3 m). Heights of Nos. 4 and 6, path, name stone,
// boards and benches are estimated. Winter turf, mown short, straw coloured.
import { BOTH, GLOW, addBox, addQuad, addStrut, addTri, finishModel, hexToLinear, jitter, panel, shade, startModel } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(1917), id = 'ancient-naju-bannam-tumuli', G = 8, mix = (a, c, t) => a + (c - a) * t;
// Ground from public elevation tiles, 15 m grid east and south, metres from the pivot.
const DEM = `-5.6 -5.6 -5.7 -6.1 -7.1 -7.6 -7.5 -6.7 -5.7 -5.9 -6.7 -7.1 -7.4 -6.7
-4.9 -4.7 -4.9 -5.9 -6.7 -6.8 -6.9 -6.3 -4.9 -4.9 -6.1 -6.9 -6.8 -6
-4.8 -4 -4.2 -5.2 -5.7 -5.9 -6.3 -5.6 -4.6 -4.3 -5.8 -6.6 -6.5 -5.6
-4.8 -4.2 -4.4 -5 -4.9 -4.8 -4.8 -4.4 -4 -4.1 -5.1 -5.7 -5.6 -4.7
-5.2 -5.1 -5.1 -5 -4.8 -4 -3.6 -3.1 -3.8 -4.1 -4.7 -4.8 -4.6 -3.8
-6.1 -6.1 -5.8 -5.1 -4.8 -3.8 -2.7 -2.1 -2.8 -3.7 -4 -4 -3.9 -3.1
-6.9 -6.9 -6.7 -5.7 -4.6 -3.4 -1.9 -1.1 -1.2 -2.3 -3.7 -3.9 -3.8 -3
-6.8 -6.8 -6.6 -5.5 -3.9 -2.8 -1.7 -.7 -.3 -1.4 -3.1 -3.9 -3.8 -3
-5.9 -5.9 -5.7 -4.8 -3.8 -2.5 -.9 -.2 -.3 -1.4 -3 -3.9 -3.7 -2.9
-4.8 -4.2 -4.1 -4 -3.5 -1.8 -.7 -.2 -.9 -2 -3.1 -3.7 -3 -2.2
-3.9 -3.1 -3.1 -3 -2.6 -1 -.1 0 -.5 -2 -2.9 -3 -2.8 -2
-3.1 -3 -2.8 -2.1 -1.8 -.8 .0 .0 -.2 -1.3 -2 -2.1 -2.1 -2
-3 -3 -2.8 -1.8 -1.2 -.8 .0 .0 -.2 -1 -1.3 -1.9 -2 -2
-3.8 -3.6 -2.8 -1.9 -1.6 -.8 .0 -.1 -.7 -.9 -1.1 -1.9 -2 -2
-4.7 -4.4 -3.5 -2.6 -1.8 -.9 -.6 -.2 -.9 -1 -1.1 -1.9 -2 -2
-5.7 -5.4 -4.4 -3.4 -2.4 -1.6 -.9 -.7 -.9 -1.1 -1.7 -1.9 -2.1 -2.7
-6.7 -6.4 -5.2 -3.8 -2.9 -2.4 -1.5 -1 -1 -1.1 -2.1 -2.6 -2.8 -3.6
-7 -6.8 -5.5 -3.9 -3.5 -2.9 -2.4 -1.5 -1 -1.1 -2.1 -2.9 -3.1 -3.9
-6.8 -6.1 -5 -4 -3.8 -3.4 -2.8 -1.8 -1 -1.1 -2 -2.4 -3.1 -3.9
-6.2 -5.2 -4.4 -4 -4 -3.8 -3.3 -2.2 -1 -1.1 -1.5 -2 -2.6 -3.3
-5.6 -4.2 -3.4 -3.4 -3.6 -3.8 -3.3 -2.2 -1 -1 -1.1 -1.5 -2.1 -2.9
-5.1 -3.8 -2.8 -2.5 -2.7 -3.4 -2.8 -1.8 -1 -1 -1.1 -1.5 -2.1 -2.9
-4.8 -3.8 -2.8 -2 -2.1 -2.5 -2.3 -1.4 -.7 -1.1 -1.4 -2 -2.6 -3.4`.split(/\s+/).map(Number);
const ground = (x, z) => {
  const p = Math.max(0, Math.min(12.999, (x + 90) / 15)), q = Math.max(0, Math.min(21.999, (z + 165) / 15)), i = Math.floor(p), j = Math.floor(q), u = p - i, v = q - j, a = (m, n) => DEM[n * 14 + m];
  return G + (a(i, j) * (1 - u) + a(i + 1, j) * u) * (1 - v) + (a(i, j + 1) * (1 - u) + a(i + 1, j + 1) * u) * v;
};
// Smooth value noise for slumps and for patches in the turf.
const hash = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
const noise = (x, z) => { const i = Math.floor(x), j = Math.floor(z), f = x - i, g = z - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return mix(mix(hash(i, j), hash(i + 1, j), u), mix(hash(i, j + 1), hash(i + 1, j + 1), u), v) - .5; };
const straw = hexToLinear(0x978864), olive = hexToLinear(0x6b6847), soil = hexToLinear(0x6f5a41);

// h(x, z) over a footprint |x/A|^p + |z/B|^p = 1. flat: share of the plan that is the level top.
function mound({ cx, cz, A, B, H, power, flat, rings, segs, turn = 0, taper = 0 }) {
  const base = ground(cx, cz), low = [];
  const height = (r, x, z) => { // r: 1 at the foot, 0 in the middle
    const t = Math.min(1, Math.max(0, (1 - r) / (1 - flat))), dome = Math.sin(t * Math.PI / 2), ramp = t < .88 ? t * 1.05 : 1 - (1 - t) ** 2 * 5.4 * (1 - .88 * 1.05) / .0778 * .185;
    const rise = flat > .2 ? mix(Math.min(1, ramp), dome, .22) : dome ** .92;
    return rise * H + noise(x * .32 + 9, z * .32) * .34 * Math.min(1, t * 3) * (1 - t * .55) + noise(x * 1.1, z * 1.1) * .07 * Math.min(1, t * 4);
  };
  const point = (r, a) => {
    const c = Math.cos(a), s = Math.sin(a), k = (Math.abs(c) ** power + Math.abs(s) ** power) ** (-1 / power), wob = 1 + noise(Math.cos(a) * 2.4 + cx, Math.sin(a) * 2.4) * .035;
    const e = A * k * c * r * wob, f = B * k * s * r * wob * (1 + taper * c * k), x = cx + e * Math.cos(turn) + f * Math.sin(turn), z = cz - e * Math.sin(turn) + f * Math.cos(turn), g = ground(x, z), t = Math.min(1, (1 - r) * 3);
    return [x, mix(g, base, t) + height(r, x, z) - (r > .999 ? .02 : 0), z];
  };
  const P = [], C = [], I = [], R = [1.05, 1];
  for (let i = 1; i < rings; i++) R.push(1 - i / rings);
  for (const r of R) for (let i = 0; i < segs; i++) {
    const v = point(Math.min(1, r), i / segs * Math.PI * 2);
    if (r > 1) { v[0] = cx + (v[0] - cx) * r; v[2] = cz + (v[2] - cz) * r; v[1] = ground(v[0], v[2]) - .5; }
    P.push(v);
  }
  P.push(point(0, 0));
  const n = P.length - 1, N = P.map(() => [0, 0, 0]);
  const tri = (p, q, s) => { I.push(p, q, s); const [x, y, z] = [P[p], P[q], P[s]], u = [0, 1, 2].map(e => y[e] - x[e]), w = [0, 1, 2].map(e => z[e] - x[e]), c = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; for (const k of [p, q, s]) for (let e = 0; e < 3; e++) N[k][e] += c[e]; };
  for (let j = 0; j + 1 < R.length; j++) for (let i = 0; i < segs; i++) { const k = (i + 1) % segs, a = j * segs + i, c = j * segs + k, d = a + segs, f = c + segs; tri(a, d, c); tri(c, d, f); }
  for (let i = 0; i < segs; i++) tri((R.length - 1) * segs + i, n, (R.length - 1) * segs + (i + 1) % segs);
  P.forEach((v, k) => {
    const [x, y, z] = v, l = Math.hypot(...N[k]) || 1, north = Math.max(0, -N[k][2] / l), patch = noise(x * .42 + 3, z * .42) * 1.1 + noise(x * .95, z * .95 + 5) * .5 * Math.min(1, Math.hypot(x - cx, z - cz) / 6);
    const t = Math.min(1, Math.max(0, .32 + patch + north * .5 + (y < ground(x, z) + .5 ? .22 : 0))), s = Math.max(0, noise(x * .9 + 40, z * .9) - .3) * 1.8, g = .92 + (hash(k, 3) - .5) * .16;
    C.push(straw.map((c, e) => mix(mix(c, olive[e], t), soil[e], s) * g));
  });
  b.pushIndexedMesh(0, P, N, C, I);
  return { top: (a, r) => point(r, a), base };
}
const mounds = [
  { cx: -51, cz: -150, A: 5, B: 4.7, H: 1.65, power: 2, flat: .1, rings: 7, segs: 30 },
  { cx: -63, cz: -128, A: 14.3, B: 7.4, H: 3.56, power: 2.7, flat: .32, rings: 9, segs: 52, turn: 1.25, taper: -.13 },
  { cx: -47, cz: -71, A: 22.6, B: 22.6, H: 8.6, power: 2, flat: .06, rings: 12, segs: 60 },
  { cx: 7, cz: -15, A: 14.4, B: 14.4, H: 5, power: 2, flat: .04, rings: 10, segs: 48 },
  { cx: 27, cz: 82, A: 22.8, B: 22.4, H: 7.3, power: 2, flat: .05, rings: 12, segs: 60 },
  { cx: 75, cz: 143, A: 11.6, B: 11.6, H: 3.7, power: 2, flat: .05, rings: 10, segs: 48 },
].map(mound);

// Longer tufts left where the mower turns, at the foot of the mounds and on the slopes.
function tuft(x, y, z, k) {
  for (let i = 0; i < 3; i++) {
    const a = b.rng() * 6.3, w = .05 * k, h = (.12 + b.rng() * .2) * k, l = a + (b.rng() - .5), c = jitter(b, b.rng() < .7 ? 0x9b8a5d : 0x6e6b42, .16);
    addTri(b, [x - Math.cos(a) * w, y - .04, z - Math.sin(a) * w], [x + Math.cos(a) * w, y - .04, z + Math.sin(a) * w], [x + Math.cos(l) * h * .5, y + h, z + Math.sin(l) * h * .5], c);
    addTri(b, [x + Math.cos(a) * w, y - .04, z + Math.sin(a) * w], [x - Math.cos(a) * w, y - .04, z - Math.sin(a) * w], [x + Math.cos(l) * h * .5, y + h, z + Math.sin(l) * h * .5], c);
  }
}
for (const [m, n] of [[mounds[1], 40], [mounds[2], 70], [mounds[3], 60], [mounds[4], 80], [mounds[5], 30]]) for (let i = 0; i < n; i++) { const a = b.rng() * Math.PI * 2, foot = i < n * .88, v = m.top(a, foot ? .985 + b.rng() * .015 : .6 + b.rng() * .35); tuft(v[0], v[1], v[2], foot ? 1.25 : .7); }

// Earth path with stone edging, along the east side of the ridge as in the picture.
const way = t => { const k = [[-30, -42], [-10, -52], [16, -54], [27, -27], [34, 2], [44, 33], [54, 63], [58, 84]], s = Math.min(k.length - 1.001, t * (k.length - 1)), i = Math.floor(s), f = s - i, q = j => k[Math.max(0, Math.min(k.length - 1, j))], [p0, p1, p2, p3] = [q(i - 1), q(i), q(i + 1), q(i + 2)]; return [0, 1].map(e => .5 * (2 * p1[e] + (p2[e] - p0[e]) * f + (2 * p0[e] - 5 * p1[e] + 4 * p2[e] - p3[e]) * f * f + (3 * p1[e] - p0[e] - 3 * p2[e] + p3[e]) * f ** 3)); };
{
  const n = 54, rows = [];
  for (let i = 0; i <= n; i++) { const p = way(i / n), q = way(Math.min(1, i / n + .004)), o = way(Math.max(0, i / n - .004)), l = Math.hypot(q[0] - o[0], q[1] - o[1]), d = [-(q[1] - o[1]) / l, (q[0] - o[0]) / l]; rows.push(w => { const x = p[0] + d[0] * w, z = p[1] + d[1] * w; return [x, z]; }); }
  const at = (i, w, up) => { const [x, z] = rows[i](w); return [x, ground(x, z) + up, z]; };
  for (let i = 0; i < n; i++) {
    for (const [a, c] of [[-1.1, 0], [0, 1.1]]) { const q = [at(i, a, .1), at(i, c, .12), at(i + 1, c, .12), at(i + 1, a, .1)]; const up = (q[1][0] - q[0][0]) * (q[2][2] - q[0][2]) - (q[1][2] - q[0][2]) * (q[2][0] - q[0][0]); addQuad(b, ...(up < 0 ? q : q.reverse()), jitter(b, 0x978468, .06)); }
    for (const s of BOTH) {
      const [x, z] = rows[i](s * 1.2), y = ground(x, z), [x2, z2] = rows[i + 1](s * 1.2), k = .94, r = jitter(b, 0x8d877a, .14);
      addStrut(b, [x, y + .03, z], [mix(x, x2, k), ground(x2, z2) + .03, mix(z, z2, k)], .1, r);
    }
  }
}
// Name stone of rough granite on a plinth, and two information boards.
const frame = (cx, cz, a = 0) => { const c = Math.cos(a), s = Math.sin(a); return (u, y, d = 0) => [cx + u * c + d * s, y, cz - u * s + d * c]; };
const slab = (f, u0, u1, y0, y1, d0, d1, hex) => { // closed box in a turned frame
  panel(b, f, u0, u1, y0, y1, d1, hex); addQuad(b, f(u1, y0, d0), f(u0, y0, d0), f(u0, y1, d0), f(u1, y1, d0), shade(hex, .85));
  addQuad(b, f(u0, y0, d0), f(u0, y0, d1), f(u0, y1, d1), f(u0, y1, d0), shade(hex, .85)); addQuad(b, f(u1, y0, d1), f(u1, y0, d0), f(u1, y1, d0), f(u1, y1, d1), shade(hex, .92));
  addQuad(b, f(u0, y1, d1), f(u1, y1, d1), f(u1, y1, d0), f(u0, y1, d0), shade(hex, 1.1));
};
{
  const cx = -13, cz = -44, f = frame(cx, cz, -1.1), y = ground(cx, cz);
  slab(f, -2.1, 2.1, y - .4, y + .22, -.55, .55, 0x8b857a); slab(f, -1.9, 1.9, y + .22, y + .36, -.42, .42, 0x9a9488);
  const e = [[-1.7, .36], [1.7, .36], [1.78, .95], [1.55, 1.42], [.7, 1.56], [-.6, 1.5], [-1.5, 1.38], [-1.76, .9]].map(([u, h]) => [u, y + h]);
  for (const [d, k] of [[.24, 1], [-.24, -1]]) for (let i = 1; i < e.length - 1; i++) { const v = [e[0], e[i], e[i + 1]].map(p => f(p[0], p[1], d)); addTri(b, ...(k > 0 ? v : v.reverse()), 0xa39d91); }
  for (let i = 0; i < e.length; i++) { const p = e[i], q = e[(i + 1) % e.length]; addQuad(b, f(q[0], q[1], .24), f(p[0], p[1], .24), f(p[0], p[1], -.24), f(q[0], q[1], -.24), jitter(b, 0x8f897d, .1)); }
  signText(b, f, '나주 반남 고분군', 0, y + .78, .36, { d: .252, hex: 0x34312d, w: .11 });
}
function board(cx, cz, a, title) {
  const f = frame(cx, cz, a), y = ground(cx, cz);
  for (const s of BOTH) slab(f, s * .82 - .05, s * .82 + .05, y - .4, y + 1.95, -.05, .05, 0x54483c);
  slab(f, -.77, .77, y + .75, y + 1.85, -.03, .03, 0x5d5145);
  panel(b, f, -.72, .72, y + .8, y + 1.8, .038, 0xcfc8b6); panel(b, f, -.72, .72, y + 1.52, y + 1.8, .044, 0x59452f);
  signText(b, f, title, 0, y + 1.6, .13, { d: .052, hex: 0xe2dac6, w: .11 });
  // Drawing of the find: two clay jars laid mouth to mouth.
  const g = (u, h) => f(u, y + 1.17 + h, .048), prof = [[-.6, .03], [-.55, .1], [-.42, .16], [-.22, .165], [-.08, .13], [-.03, .15], [0, .15], [.03, .13], [.12, .15], [.26, .14], [.38, .09], [.44, .03]];
  for (let i = 1; i < prof.length; i++) { const [p, q] = [prof[i - 1], prof[i]]; addQuad(b, g(p[0], -p[1]), g(q[0], -q[1]), g(q[0], q[1]), g(p[0], p[1]), i < 6 ? 0x9a6a48 : 0xa87a55); }
  signText(b, f, '독널무덤', 0, y + .85, .085, { d: .046, hex: 0x4a4035, w: .12 });
  addQuad(b, f(-.95, y + 1.95, .22), f(.95, y + 1.95, .22), f(.95, y + 2.08, 0), f(-.95, y + 2.08, 0), 0x4a4d50); addQuad(b, f(.95, y + 1.95, -.22), f(-.95, y + 1.95, -.22), f(-.95, y + 2.08, 0), f(.95, y + 2.08, 0), 0x4a4d50);
  addQuad(b, f(.95, y + 1.94, .22), f(-.95, y + 1.94, .22), f(-.95, y + 1.94, -.22), f(.95, y + 1.94, -.22), 0x3b3d3f);
}
board(-6, -33, -.9, '덕산리 고분군'); board(44, 60, .4, '옹관 고분');
// Knee-high path lamps.
for (const [t, s] of [[.2, 1], [.5, 1], [.8, 1]]) { const p = way(t), q = way(t + .01), l = Math.hypot(q[0] - p[0], q[1] - p[1]), x = p[0] - (q[1] - p[1]) / l * s * 1.35, z = p[1] + (q[0] - p[0]) / l * s * 1.35, y = ground(x, z); addBox(b, x - .07, x + .07, y - .3, y + .52, z - .07, z + .07, 0x4c463f); addBox(b, x - .06, x + .06, y + .52, y + .66, z - .06, z + .06, 0xd8c79c, GLOW); addBox(b, x - .1, x + .1, y + .66, y + .71, z - .1, z + .1, 0x4c463f); }
// Two plain benches beside the path.
for (const [x, z, a] of [[31, -10, -1.3], [42, 36, -1.3]]) { const f = frame(x, z, a), y = ground(x, z); for (const s of BOTH) slab(f, s * .6 - .08, s * .6 + .08, y - .3, y + .4, -.18, .18, 0x8b857a); for (let i = 0; i < 3; i++) slab(f, -.85, .85, y + .4, y + .46, -.24 + i * .165, -.1 + i * .165, jitter(b, 0x7f6448, .1)); }
// Buried footing of the path: its foot marks y = 0, 8 m under the pivot.
addBox(b, 20, 20.6, 0, .6, -40, -39.4, 0x6f5a41);
await finishModel(b, id, { quantum: .005, fine: .6 });
