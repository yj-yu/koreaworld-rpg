// Poseokjeong: the winding stone cup channel of Silla beside its old zelkova.
// Published: loop of 6.53 m by 4.76 m, channel about 22 m long, 30 cm wide and 20 cm deep, about 63 stones,
// inlet lifted by the roots of a zelkova (encykorea.aks.ac.kr E0060155).
// Form follows the photo at www.ktriptips.com/kor/tourspot/126208 (looked at only): narrow upright rims, an
// S shaped feed from a round basin at the foot of the big tree, bare pale ground, boulders, no fence.
// Place: the open sandy clearing seen from above, 20 m from two published points. Bearing taken from the houses
// behind it in the photo. Estimated: single bends, stones, trees.
import { createLeveled, addBox, addBlob, addStrut, mulberry32 } from '../leveled-kit.mjs';
import { tone } from './hanok.mjs';
import { stone } from './parts.mjs';

const STONES = [0x9a9384, 0x8c8677, 0xa49d8e, 0x857f70, 0x959081], MOSS = 0x7f8064;
// Groove centre lines, x east and z south: the closed loop with a lobe to the south east, then the feed.
const LOOP = [[-3.0, .1], [-2.75, -1.1], [-1.7, -1.95], [-.2, -2.2], [1.3, -2.0], [2.45, -1.35], [2.75, -.55], [3.1, .05], [3.15, .9], [2.55, 1.6], [1.75, 1.72], [.9, 1.95], [-.2, 2.1], [-1.4, 1.95], [-2.5, 1.35]];
const FEED = [[.75, 1.95], [.35, 2.6], [-.1, 3.15], [.1, 3.75], [.95, 3.95], [1.7, 4.0], [2.35, 4.35]];
export const BASIN = [3.1, 4.75], TREE = [4.9, 3.6];
const cat = (P, closed) => t => { const n = P.length, m = closed ? n : n - 1, q = Math.min(m - 1e-6, t * m), i = Math.floor(q), f = q - i, g = k => closed ? P[(k + n) % n] : P[Math.max(0, Math.min(n - 1, k))], [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)]; return [0, 1].map(k => b[k] + .5 * f * (c[k] - a[k] + f * (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k] + f * (3 * (b[k] - c[k]) + d[k] - a[k])))); };
const loop = cat(LOOP, true), feed = cat(FEED, false);
const side = (f, closed) => (t, o) => { const w = v => closed ? (v + 1) % 1 : Math.max(0, Math.min(.99999, v)), p = f(w(t)), a = f(w(t - .004)), c = f(w(t + .004)), l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1; return [p[0] + (c[1] - a[1]) / l * o, p[1] - (c[0] - a[0]) / l * o]; };

/** One rim of upright stones, inner face at |o0|, .22 to .28 m thick, worn uneven tops. */
function rim(b, d, S, sg, t0, t1, count, r, { h = .3, seg = 2 } = {}) {
  for (let i = 0; i < count; i++) {
    const a = t0 + (t1 - t0) * (i + .012) / count, e = t0 + (t1 - t0) * (i + .988) / count, top = h + (r() - .5) * .07, th = .22 + r() * .07, hex = tone(STONES[Math.floor(r() * 5)], .92 + r() * .14), moss = r() < .3 ? MOSS : hex;
    const P = (t, o, y) => { const [x, z] = S(t, sg * o); return [x, y, z]; };
    for (let k = 0; k < seg; k++) { const u = a + (e - a) * k / seg, v = a + (e - a) * (k + 1) / seg, yu = top + (k ? .018 : -.012), yv = top + (k + 1 < seg ? .018 : -.012);
      b.pushQuad(0, P(u, .165, yu - .02), P(v, .165, yv - .02), P(v, .165 + th, yv), P(u, .165 + th, yu), tone(moss, 1.05), [0, 1, 0]);
      b.pushQuad(0, P(u, .15, .03), P(v, .15, .03), P(v, .165, yv - .02), P(u, .165, yu - .02), tone(hex, .74));
      b.pushQuad(0, P(u, .2 + th, -.35), P(v, .2 + th, -.35), P(v, .165 + th, yv), P(u, .165 + th, yu), tone(hex, .88)); }
    for (const t of [a, e]) d.pushQuad(0, P(t, .15, 0), P(t, .2 + th, 0), P(t, .165 + th, top - .012), P(t, .165, top - .03), tone(hex, .62));
  }
}
/** Old leafless zelkova: forked trunk and fine twig sprays. */
function zelkova({ b, d }, x, z, H, seed, fat = 1) {
  const r = mulberry32(seed), bark = 0x7b7367, limb = (p, dir, len, rad, lv) => {
    const q = p.map((v, k) => v + dir[k] * len), l2 = Math.hypot(...dir), D = dir.map(v => v / l2), side = Math.abs(D[1]) > .9 ? [1, 0, 0] : [-D[2], 0, D[0]], n = lv > 1 ? 5 : lv ? 4 : 3;
    const up = [D[1] * side[2] - D[2] * side[1], D[2] * side[0] - D[0] * side[2], D[0] * side[1] - D[1] * side[0]], ring = (c, R) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2; return c.map((v, k) => v + (side[k] * Math.cos(a) + up[k] * Math.sin(a)) * R); });
    const A = ring(p, rad), B = ring(q, rad * .66), t = lv > 0 ? b : d;
    for (let i = 0; i < n; i++) t.pushQuad(0, A[i], A[(i + 1) % n], B[(i + 1) % n], B[i], tone(bark, .92 + (i % 2) * .12));
    if (lv === 0) return;
    const m = lv > 2 ? 4 : 3, base = r() * 6.28;
    for (let i = 0; i < m; i++) { const a = base + i / m * 6.28 + (r() - .5) * .7, tilt = .42 + r() * .3; const v = [D[0] + Math.cos(a) * tilt, D[1] * .92 + .12, D[2] + Math.sin(a) * tilt], l = Math.hypot(...v); limb(q, v.map(c => c / l), len * (.66 + r() * .18), rad * .6, lv - 1); }
    if (lv <= 2) for (let i = 0; i < 3; i++) { // fine twig sprays
      const a = r() * 6.28, w = H * .15, c = q.map((v, k) => v + D[k] * len * .5), u = [Math.cos(a) * w, 0, Math.sin(a) * w]; b.pushTri(0, q, c.map((v, k) => v + u[k] + (k === 1 ? w * .7 : 0)), c.map((v, k) => v + u[k] * .86 + (k === 1 ? w * .82 : 0)), i ? 0x7d7264 : 0x72685b); }
  };
  limb([x, -.4, z], [.04, 1, .03], H * .24, H * .045 * fat, 4);
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28 + .4, R = H * .13; addStrut(b, [x + Math.cos(a) * R, -.2, z + Math.sin(a) * R], [x + Math.cos(a) * H * .02 * fat, H * .05 * fat, z + Math.sin(a) * H * .02 * fat], H * .017 * fat, bark); }
}
function pine({ b }, x, z, H, seed) {
  const r = mulberry32(seed), lean = [(r() - .5) * .25, (r() - .5) * .25], at = t => [x + lean[0] * H * t + Math.sin(t * 3 + seed) * .25, H * t - .3, z + lean[1] * H * t];
  for (let i = 0; i < 4; i++) addStrut(b, at(i / 4), at((i + 1) / 4), .2 - i * .035, i > 1 ? 0x9a5f3e : 0x6b5040);
  for (let i = 0; i < 6; i++) { const a = i * 2.4 + seed, q = at(.62 + i * .075), R = 1.5 * (1 - i * .09), p = [q[0] + Math.cos(a) * R * (i < 5 ? 1 : .1), q[1], q[2] + Math.sin(a) * R * (i < 5 ? 1 : .1)]; addStrut(b, q, p, .06, 0x8a5a3d); addBlob(b, { x: p[0], y: p[1] + .25, z: p[2], rx: 1.45 - i * .08, ry: .48, rz: 1.25 - i * .06, hex: 0x4d5f41, shadeHex: 0x38482f, sunHex: 0x64754e, jit: .22, sub: 1, seed: seed * 7 + i }); }
}


export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .95, metal: 0 } }), { b, d } = L, r = mulberry32(63), SL = side(loop, true), SF = side(feed, false);
  // Bare pale ground with leaf litter, only just above the soil.
  const M = 26, blot = (x, z, rx, rz, y, hex, n = 11) => { const p = Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2, k = .82 + r() * .32; return [x + Math.cos(a) * rx * k, y, z + Math.sin(a) * rz * k]; }); for (let i = 0; i < n; i++) b.pushTri(0, [x, y, z], p[(i + 1) % n], p[i], hex, [0, 1, 0]); };
  { const p = Array.from({ length: M }, (_, i) => { const a = i / M * Math.PI * 2, k = 1 + .07 * Math.sin(a * 3 + 1) + .05 * Math.sin(a * 7); return [Math.cos(a) * 7.6 * k + .6, .03, Math.sin(a) * 6.6 * k + 1]; }); for (let i = 0; i < M; i++) { const q = (i + 1) % M; b.pushTri(0, [.6, .03, 1], p[q], p[i], i % 3 ? 0xb1a896 : 0xaaa08d, [0, 1, 0]); const o = v => [v[0] * 1.12, -.7, v[2] * 1.12]; b.pushQuad(0, p[i], p[q], o(p[q]), o(p[i]), 0x8f8a63, [0, 1, 0]); } }
  blot(-3.8, 4.2, 2.3, 1.3, .045, 0xa8987f); blot(4.4, 1.2, 1.7, 1.2, .045, 0xa39377); blot(-4.6, -1.6, 1.3, 1.7, .045, 0xaa9b84); blot(1.6, -4, 2.2, .9, .045, 0xa09672);
  blot(-.1, -.1, 2.2, 1.45, .1, 0x8d8360, 14); blot(.5, .3, 1.4, .8, .11, 0x988768);
  for (let i = 0; i < 230; i++) { const a = r() * 6.28, k = Math.sqrt(r()) * 7, x = Math.cos(a) * k + .6, z = Math.sin(a) * k * .87 + 1, s = .05 + r() * .05, t = r() * 6.28, y = Math.hypot(x, z / .75) < 2 ? .125 : .06; d.pushTri(0, [x + Math.cos(t) * s, y, z + Math.sin(t) * s], [x + Math.cos(t + 2.2) * s, y + .02, z + Math.sin(t + 2.2) * s], [x + Math.cos(t + 4.1) * s, y + .008, z + Math.sin(t + 4.1) * s], [0xa9713a, 0x8d5c35, 0xb98a48, 0x7c5a3c][i % 4], [0, 1, 0]); }
  // Groove floors.
  const floor = (S, n, closed) => { for (let i = 0; i < n; i++) { const P = (t, o) => { const [x, z] = S(t, o); return [x, .07, z]; }; b.pushQuad(0, P(i / n, -.17), P(i / n, .17), P((i + 1) / n, .17), P((i + 1) / n, -.17), i % 7 < 3 ? 0x6a6050 : 0x7a6a53, [0, 1, 0]); } };
  floor(SL, 56, true); floor(SF, 18, false);
  // Loop rims. The outer one opens where the feed comes in.
  rim(b, d, SL, 1, 0, .735, 20, r); rim(b, d, SL, 1, .8, 1, 5, r); rim(b, d, SL, -1, 0, 1, 24, r, { h: .27 });
  rim(b, d, SF, 1, .08, 1, 8, r, { h: .33 }); rim(b, d, SF, -1, .1, .93, 6, r, { h: .34 });
  stone(b, 3.55, 1.95, -.3, .3, .75, .16, STONES[1], { sides: 6, seed: 5, turn: .15 });
  // Round basin cut from one block, open to the west, with worn lip.
  { const [x, z] = BASIN, n = 14, P = (i, R, y) => { const a = (i / n) * 5.35 - 2.66, k = 1 + .04 * Math.sin(i * 1.9); return [x + Math.cos(a) * R * k, y, z + Math.sin(a) * R * k]; };
    for (let i = 0; i < n; i++) { const y = .46 + .03 * Math.sin(i * 1.3), y2 = .46 + .03 * Math.sin((i + 1) * 1.3), h = tone(0xa39c8d, .94 + r() * .1); b.pushQuad(0, P(i, .78, -.3), P(i + 1, .78, -.3), P(i + 1, .76, y2 - .05), P(i, .76, y - .05), tone(h, .84)); b.pushQuad(0, P(i, .76, y - .05), P(i + 1, .76, y2 - .05), P(i + 1, .58, y2), P(i, .58, y), h, [0, 1, 0]); b.pushQuad(0, P(i, .58, y), P(i + 1, .58, y2), P(i + 1, .5, .14), P(i, .5, .14), tone(h, .7)); b.pushTri(0, [x, .13, z], P(i + 1, .52, .14), P(i, .52, .14), 0x86643f, [0, 1, 0]); }
    for (const i of [0, n]) b.pushQuad(0, P(i, .78, -.3), P(i, .76, .42), P(i, .58, .46), P(i, .5, 0), 0x8a8475); }
  // Boulders along the edge of the clearing and one upright stone.
  for (let i = 0; i < 15; i++) { const a = 2.6 + i * .27, R = 8.3 + r() * 1, x = Math.cos(a) * R, z = Math.sin(a) * R * .85 + .4; stone(b, x, z, -.3, .22 + r() * .22, .45 + r() * .35, .34 + r() * .2, STONES[i % 5], { sides: 7, seed: 60 + i, jit: .2, taper: .55, turn: r() * 3 }); }
  stone(b, 5.2, -7.6, -.3, 1.0, .55, .32, 0x8d8474, { sides: 6, seed: 91, taper: .8 });
  // Low sloped panel at the west side, dark metal.
  b.pushQuad(0, [-8.6, .75, -2.4], [-7.7, .75, -2.4], [-7.7, 1.05, -3.0], [-8.6, 1.05, -3.0], 0x3d3a36, [0, 1, .5]); d.pushQuad(0, [-8.5, .775, -2.44], [-7.8, .775, -2.44], [-7.8, 1.04, -2.96], [-8.5, 1.04, -2.96], 0xb8b2a4, [0, 1, .5]); addBox(b, -8.3, -8.0, -.3, .88, -2.75, -2.65, 0x3d3a36);
  zelkova(L, ...TREE, 13, 5, 1.75); zelkova(L, -5.4, -7.2, 11, 8); zelkova(L, -2.6, -8.8, 12, 3);
  pine(L, 10.4, -3.4, 9.5, 2); pine(L, -11, 3.2, 8.6, 4);
  return L;
}
export const coll = [[TREE[0] - 1, TREE[0] + 1, TREE[1] - 1, TREE[1] + 1, 9], [-6, -4.8, -7.8, -6.6, 8], [-3.2, -2, -9.4, -8.2, 8], [10.1, 10.7, -3.7, -3.1, 8], [-11.3, -10.7, 2.9, 3.5, 8], [BASIN[0] - .8, BASIN[0] + .8, BASIN[1] - .8, BASIN[1] + .8, .5], [4.7, 5.7, -7.9, -7.3, 1]];
