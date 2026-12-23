// Bannam tombs, Naju: jar-coffin mounds of the fifth century. The large one is
// Sinchon-ri No. 9, a flat-topped square mound (base 30.5 by 27.5 m, 5.46 m
// high); beside it a round mound of the size of No. 5 (20.8 m, 4.04 m high).
// Sizes and shapes are published; bearing, spacing, the path, fence and boards
// are estimated. Winter turf, mown short and straw coloured.
import { BOTH, GLOW, addBox, addQuad, addStrut, addTri, finishModel, hexToLinear, jitter, panel, shade, startModel } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(1917), id = 'ancient-naju-bannam-tumuli', G = 3, mix = (a, c, t) => a + (c - a) * t;
// Ground from public elevation tiles, 8 m grid in model axes, metres from the pivot.
const DEM = `.7 .5 .3 .1 -.1 -.3 -.3 -.2 -.4 -.8 -.9 .9 .8 .7 .5 .3 .1 0 -.1 -.3 -.7 -.9 1 1 1 .9 .7 .6 .4 .2 -.1 -.5 -.9 1 1 1 1 .9 .8 .6 .3 -.1 -.6 -.9
1 .9 .9 .8 .7 .4 .3 0 -.4 -.8 -1 .8 .8 .6 .4 .3 0 -.3 -.6 -.8 -.9 -1 .5 .4 .2 0 .1 -.3 -.8 -1.1 -1.1 -1 -1 .2 .1 0 -.3 -.3 -.6 -1 -1.3 -1.4 -1.2 -1.1
0 0 -.3 -.6 -.9 -1.2 -1.4 -1.7 -1.7 -1.4 -1.1 .1 -.1 -.4 -.9 -1.4 -1.7 -1.9 -1.9 -1.9 -1.4 -1.1 .2 -.2 -.6 -1.1 -1.6 -1.9 -2 -2 -1.9 -1.7 -1.3`.split(/\s+/).map(Number);
const ground = (x, z) => {
  const p = Math.max(0, Math.min(9.999, (x + 40) / 8)), q = Math.max(0, Math.min(9.999, (z + 40) / 8)), i = Math.floor(p), j = Math.floor(q), u = p - i, v = q - j, a = (m, n) => DEM[n * 11 + m];
  return G + (a(i, j) * (1 - u) + a(i + 1, j) * u) * (1 - v) + (a(i, j + 1) * (1 - u) + a(i + 1, j + 1) * u) * v;
};
// Smooth value noise for slumps and for patches in the turf.
const hash = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
const noise = (x, z) => { const i = Math.floor(x), j = Math.floor(z), f = x - i, g = z - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return mix(mix(hash(i, j), hash(i + 1, j), u), mix(hash(i, j + 1), hash(i + 1, j + 1), u), v) - .5; };
const straw = hexToLinear(0x978864), olive = hexToLinear(0x6b6847), soil = hexToLinear(0x6f5a41);

// h(x, z) over a footprint |x/A|^p + |z/B|^p = 1. flat: share of the plan that is the level top.
function mound({ cx, cz, A, B, H, power, flat, rings, segs }) {
  const base = ground(cx, cz), low = [];
  const height = (r, x, z) => { // r: 1 at the foot, 0 in the middle
    const t = Math.min(1, Math.max(0, (1 - r) / (1 - flat))), dome = Math.sin(t * Math.PI / 2), ramp = t < .88 ? t * 1.05 : 1 - (1 - t) ** 2 * 5.4 * (1 - .88 * 1.05) / .0778 * .185;
    const rise = flat > .2 ? mix(Math.min(1, ramp), dome, .22) : dome ** .92;
    return rise * H + noise(x * .32 + 9, z * .32) * .34 * Math.min(1, t * 3) * (1 - t * .55) + noise(x * 1.1, z * 1.1) * .07 * Math.min(1, t * 4);
  };
  const point = (r, a) => {
    const c = Math.cos(a), s = Math.sin(a), k = (Math.abs(c) ** power + Math.abs(s) ** power) ** (-1 / power), wob = 1 + noise(Math.cos(a) * 2.4 + cx, Math.sin(a) * 2.4) * .035;
    const x = cx + A * k * c * r * wob, z = cz + B * k * s * r * wob, g = ground(x, z), t = Math.min(1, (1 - r) * 3);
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
const square = mound({ cx: -8.5, cz: -7, A: 15.25, B: 13.75, H: 5.46, power: 6.5, flat: .43, rings: 19, segs: 100 });
const round = mound({ cx: 20.5, cz: 5.5, A: 10.4, B: 10.4, H: 4.04, power: 2, flat: 0, rings: 12, segs: 56 });

// Longer tufts left where the mower turns, at the foot of the mounds and on the slopes.
function tuft(x, y, z, k) {
  for (let i = 0; i < 3; i++) {
    const a = b.rng() * 6.3, w = .05 * k, h = (.12 + b.rng() * .2) * k, l = a + (b.rng() - .5), c = jitter(b, b.rng() < .7 ? 0x9b8a5d : 0x6e6b42, .16);
    addTri(b, [x - Math.cos(a) * w, y - .04, z - Math.sin(a) * w], [x + Math.cos(a) * w, y - .04, z + Math.sin(a) * w], [x + Math.cos(l) * h * .5, y + h, z + Math.sin(l) * h * .5], c);
    addTri(b, [x + Math.cos(a) * w, y - .04, z + Math.sin(a) * w], [x - Math.cos(a) * w, y - .04, z - Math.sin(a) * w], [x + Math.cos(l) * h * .5, y + h, z + Math.sin(l) * h * .5], c);
  }
}
for (const [m, n] of [[square, 420], [round, 210]]) for (let i = 0; i < n; i++) { const a = b.rng() * Math.PI * 2, foot = i < n * .88, v = m.top(a, foot ? .985 + b.rng() * .015 : .6 + b.rng() * .35); tuft(v[0], v[1], v[2], foot ? 1.25 : .7); }

// Path of rammed earth with stone edging, from the front round between the mounds.
const way = t => { const k = [[1.5, 31], [1, 23], [2.6, 15.5], [6.6, 9.5], [8.4, 1], [8.2, -8], [11, -18]], s = Math.min(k.length - 1.001, t * (k.length - 1)), i = Math.floor(s), f = s - i, q = j => k[Math.max(0, Math.min(k.length - 1, j))], [p0, p1, p2, p3] = [q(i - 1), q(i), q(i + 1), q(i + 2)]; return [0, 1].map(e => .5 * (2 * p1[e] + (p2[e] - p0[e]) * f + (2 * p0[e] - 5 * p1[e] + 4 * p2[e] - p3[e]) * f * f + (3 * p1[e] - p0[e] - 3 * p2[e] + p3[e]) * f ** 3)); };
{
  const n = 54, rows = [];
  for (let i = 0; i <= n; i++) { const p = way(i / n), q = way(Math.min(1, i / n + .004)), o = way(Math.max(0, i / n - .004)), l = Math.hypot(q[0] - o[0], q[1] - o[1]), d = [-(q[1] - o[1]) / l, (q[0] - o[0]) / l]; rows.push(w => { const x = p[0] + d[0] * w, z = p[1] + d[1] * w; return [x, z]; }); }
  const at = (i, w, up) => { const [x, z] = rows[i](w); return [x, ground(x, z) + up, z]; };
  for (let i = 0; i < n; i++) {
    for (const [a, c] of [[-.85, 0], [0, .85]]) { const q = [at(i, a, .06), at(i, c, .075), at(i + 1, c, .075), at(i + 1, a, .06)]; const up = (q[1][0] - q[0][0]) * (q[2][2] - q[0][2]) - (q[1][2] - q[0][2]) * (q[2][0] - q[0][0]); addQuad(b, ...(up < 0 ? q : q.reverse()), jitter(b, 0x978468, .06)); }
    for (const s of BOTH) {
      const [x, z] = rows[i](s * .95), y = ground(x, z), [x2, z2] = rows[i + 1](s * .95), k = .94, r = jitter(b, 0x8d877a, .14);
      addStrut(b, [x, y + .03, z], [mix(x, x2, k), ground(x2, z2) + .03, mix(z, z2, k)], .1, r);
    }
  }
}
// Low fence of round posts and rope along the path, open at the front.
for (const s of BOTH) {
  let last = null;
  for (let i = 0; i <= 13; i++) {
    const t = .3 + i * .05, p = way(t), q = way(Math.min(1, t + .01)), o = way(t - .01), l = Math.hypot(q[0] - o[0], q[1] - o[1]), x = p[0] - (q[1] - o[1]) / l * s * 1.3, z = p[1] + (q[0] - o[0]) / l * s * 1.3, y = ground(x, z);
    addStrut(b, [x, y - .3, z], [x, y + .62, z], .06, jitter(b, 0x7c6248, .1)); addBox(b, x - .055, x + .055, y + .6, y + .65, z - .055, z + .055, 0x5c4734);
    if (last) for (const h of [.3, .52]) { const m = [(last[0] + x) / 2, (last[1] + y) / 2 + h - .05, (last[2] + z) / 2]; addStrut(b, [last[0], last[1] + h, last[2]], m, .016, 0xa8997a); addStrut(b, m, [x, y + h, z], .016, 0xa8997a); }
    last = [x, y, z];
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
  const cx = -3.6, cz = 20, f = frame(cx, cz, .12), y = ground(cx, cz);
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
board(-1.6, 11.8, .1, '신촌리 고분군'); board(9.6, 15.6, .25, '옹관 고분');
// Knee-high path lamps.
for (const [t, s] of [[.1, 1], [.27, -1], [.96, 1]]) { const p = way(t), q = way(t + .01), l = Math.hypot(q[0] - p[0], q[1] - p[1]), x = p[0] - (q[1] - p[1]) / l * s * 1.35, z = p[1] + (q[0] - p[0]) / l * s * 1.35, y = ground(x, z); addBox(b, x - .07, x + .07, y - .3, y + .52, z - .07, z + .07, 0x4c463f); addBox(b, x - .06, x + .06, y + .52, y + .66, z - .06, z + .06, 0xd8c79c, GLOW); addBox(b, x - .1, x + .1, y + .66, y + .71, z - .1, z + .1, 0x4c463f); }
// Two plain benches beside the path.
for (const [x, z, a] of [[5.6, 21, -1.35], [6, 24.5, -1.45]]) { const f = frame(x, z, a), y = ground(x, z); for (const s of BOTH) slab(f, s * .6 - .08, s * .6 + .08, y - .3, y + .4, -.18, .18, 0x8b857a); for (let i = 0; i < 3; i++) slab(f, -.85, .85, y + .4, y + .46, -.24 + i * .165, -.1 + i * .165, jitter(b, 0x7f6448, .1)); }
// Buried footing of the path: its foot marks y = 0, 3 m under the pivot.
addBox(b, 1.2, 1.8, 0, .6, 30.6, 31.2, 0x6f5a41);
await finishModel(b, id, { quantum: .002, fine: .6 });
