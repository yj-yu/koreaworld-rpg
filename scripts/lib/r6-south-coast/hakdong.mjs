// Hakdong stone wall village in Hail-myeon, Goseong: the lane between walls of thin flat stones and yellow clay, and the Choi family house.
// Facts: flat stones coated with clay and stacked about twenty layers, a little taller than a person, large flat square cap stones; the same
//   masonry in house bases and steps; the Choi house of 1869 with a raised gate, hip and gable roof and five buildings from north to south:
//   https://knnews.co.kr/news/articleView.php?idxno=418951 , https://www.ktriptips.com/kor/tourspot/128946
// Plan: the lane in OpenStreetMap (ODbL) at the listed coordinate; ground from the terrain model.
// Estimated: wall lengths and gaps, the plot and place of the house (its outline is not in the map), house sizes, the small wall opening.
// Origin: middle of the lane. x east, z south.
import { createLeveled, addBox, ribbon, mulberry32 } from '../leveled-kit.mjs';
import { place, faces, tone } from './parts.mjs';
import { giwa } from './hanok.mjs';
import { gable, bay, post, beam, TIMBER } from './halls.mjs';

// Ground above the origin in decimetres, every 6 m, first row 60 m north, first column 60 m west.
const GRID = [
  [14,21,28,37,46,56,67,80,94,109,125,142,159,176,191,203,211,218,222,225],
  [6,12,20,27,35,43,53,64,76,91,106,124,142,159,174,186,194,200,204,206],
  [0,6,14,21,26,31,39,49,61,74,90,107,125,142,156,168,176,182,185,187],
  [-2,3,9,16,20,21,27,35,46,59,75,91,108,123,137,149,157,163,166,167],
  [-6,-2,3,9,11,11,15,22,32,45,61,76,91,106,120,132,140,145,148,150],
  [-9,-7,-4,-1,0,0,4,10,20,33,49,64,78,91,104,116,124,129,133,135],
  [-11,-11,-11,-10,-10,-10,-6,0,10,22,38,52,65,77,89,101,108,114,117,120],
  [-12,-14,-16,-17,-17,-17,-14,-8,1,13,27,40,52,64,76,86,93,99,102,105],
  [-13,-15,-18,-20,-21,-21,-18,-14,-7,3,17,29,41,52,62,72,78,83,87,91],
  [-15,-17,-21,-23,-25,-25,-22,-19,-13,-4,8,19,31,42,51,60,66,71,75,79],
  [-18,-21,-24,-27,-28,-28,-26,-23,-18,-10,0,11,22,33,43,51,57,62,66,69],
  [-22,-24,-28,-31,-32,-32,-30,-27,-22,-15,-6,4,15,26,35,43,49,54,58,60],
  [-26,-28,-30,-33,-34,-34,-33,-30,-26,-19,-11,-2,8,19,27,34,40,45,48,50],
  [-30,-31,-32,-33,-34,-34,-33,-32,-29,-23,-15,-7,2,11,18,24,29,33,37,40],
  [-34,-34,-35,-35,-35,-34,-34,-33,-32,-27,-19,-12,-4,3,9,13,17,21,24,28],
  [-38,-38,-38,-37,-36,-35,-34,-34,-33,-29,-22,-17,-11,-6,-2,2,5,8,11,15],
  [-41,-41,-41,-41,-39,-36,-34,-34,-33,-30,-25,-21,-18,-16,-13,-9,-6,-5,-3,1],
  [-44,-44,-44,-43,-41,-38,-36,-34,-33,-31,-28,-26,-25,-24,-22,-19,-17,-16,-15,-11],
  [-44,-44,-44,-44,-42,-41,-38,-36,-35,-32,-31,-30,-29,-29,-28,-26,-25,-24,-23,-20],
];
const ground = (x, z) => { const u = Math.max(0, Math.min(18.99, (x + 60) / 6)), v = Math.max(0, Math.min(17.99, (z + 60) / 6)), i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j; return ((GRID[j][i] * (1 - f) + GRID[j][i + 1] * f) * (1 - g) + (GRID[j + 1][i] * (1 - f) + GRID[j + 1][i + 1] * f) * g) / 10; };
const SLAB = [0x8f8878, 0x827b6d, 0x9b9382, 0x777264, 0x8a7f6c], CLAY = 0xa98a63, CAP = 0x96907f, H = 1.95;

/** Wall of flat stones in clay from p to q, following the ground, with a cap of broad slabs. */
function slabWall(L, p, q, rng, { h = H, t = .62, holes = [], plain = false } = {}) {
  const { b, d } = L, len = Math.hypot(q[0] - p[0], q[1] - p[1]), ux = (q[0] - p[0]) / len, uz = (q[1] - p[1]) / len, nx = -uz, nz = ux, n = Math.max(1, Math.round(len / 7));
  const G = s => { const k = Math.max(0, Math.min(n, s / len * n)), i = Math.min(n - 1, Math.floor(k)), g = m => ground(p[0] + ux * len * m / n, p[1] + uz * len * m / n); return g(i) + (g(i + 1) - g(i)) * (k - i); };
  const P = (s, y, o) => [p[0] + ux * s + nx * o, G(s) + y, p[1] + uz * s + nz * o], Q = (B, a, c, y0, y1, o, hex, w = 0) => B.pushQuad(0, P(a, y0, o * (1 + w)), P(c, y0, o * (1 + w)), P(c, y1, o), P(a, y1, o), hex, [nx * o, 0, nz * o]);
  for (let i = 0; i < n; i++) { const s0 = len * i / n, s1 = len * (i + 1) / n;
    for (const o of [t / 2, -t / 2]) { Q(b, s0, s1, 0, h, o, CLAY); Q(b, s0, s1, -1.4, 0, o, 0x7f786a); // clay body, broad courses for the far view
      for (let k = 0; k < 4; k++) Q(b, s0, s1, .04 + k * h / 4, k * h / 4 + h / 4 - .07, o * 1.02, SLAB[(i + k + (o > 0 ? 1 : 0)) % 5]);
      const m = 10; for (let k = 0; k < m; k += plain ? 2 : 1) for (let s = s0; s < s1 - .02;) { let e = Math.min(s1, s + 2.3 + rng() * 4); if (s1 - e < 1.6) e = s1; Q(d, s, e, k * h / m, k * h / m + .055 + rng() * .05, o * 1.075, tone(SLAB[Math.floor(rng() * 5)], .9 + rng() * .2)); s = e; } // thin stones, every second layer
    }
    const m = Math.round((s1 - s0) / 3.5), w = t / 2 + .13; for (let k = 0; k < m; k++) { const a = s0 + (s1 - s0) * k / m + .02, c = s0 + (s1 - s0) * (k + 1) / m - .02, y = h + (k % 2) * .025, hex = tone(CAP, .92 + rng() * .16);
      b.pushQuad(0, P(a, y + .1, -w), P(c, y + .1, -w), P(c, y + .1, w), P(a, y + .1, w), hex, [0, 1, 0]); for (const o of [-w, w]) { b.pushQuad(0, P(a, y, o), P(c, y, o), P(c, y + .1, o), P(a, y + .1, o), tone(hex, .85), [nx * o, 0, nz * o]); }
      for (let r = 1; r < 3; r++) { const s = a + (c - a) * r / 3; ribbon(d, [P(s, y + .106, -w), P(s, y + .106, w)], .035, tone(CAP, .55), { across: [ux, 0, uz] }); } } }
  for (const s of [0, len]) { b.pushQuad(0, P(s, -1.4, -t / 2), P(s, -1.4, t / 2), P(s, h, t / 2), P(s, h, -t / 2), CLAY, [ux * (s ? 1 : -1), 0, uz * (s ? 1 : -1)]); for (let k = 0; k < 10; k++) { const e = s ? s + .02 : -.02; const F = (o, y) => { const v = P(s, y, o); return [v[0] + ux * (e - s), v[1], v[2] + uz * (e - s)]; }; d.pushQuad(0, F(-t / 2, k * h / 10), F(t / 2, k * h / 10), F(t / 2, k * h / 10 + .08), F(-t / 2, k * h / 10 + .08), SLAB[k % 5], [ux * (s ? 1 : -1), 0, uz * (s ? 1 : -1)]); } }
  for (const s of holes) for (const o of [t / 2 * 1.09, -t / 2 * 1.09]) { const A = (a, c, y0, y1, hex, k = 1) => b.pushQuad(0, P(a, y0, o * k), P(c, y0, o * k), P(c, y1, o * k), P(a, y1, o * k), hex, [nx * o, 0, nz * o]); A(s - .32, s + .32, .72, 1.28, 0x6f695c); A(s - .22, s + .22, .8, 1.2, 0x2f2b26, 1.02); } // square opening through the wall
}
/** Stacked flat stone base for a house. */
function base(L, x0, x1, z0, z1, y, foot, rng) {
  addBox(L.b, x0, x1, y - 1.36, y - .1, z0, z1, CLAY, 0, { top: false }); addBox(L.b, x0, x1, foot, y - 1.36, z0, z1, 0x7f786a, 0, { top: false }); addBox(L.b, x0 - .1, x1 + .1, y - .1, y, z0 - .1, z1 + .1, 0xa09a89, 0, { bottom: true });
  for (const e of faces(x0, x1, z0, z1)) { for (let k = 0; k < 3; k++) e.quad(L.b, 0, e.len, y - .5 - k * .42, y - .18 - k * .42, .015, SLAB[k + 1]); for (let k = 0; k * .15 < .75; k++) for (let s = 0; s < e.len - .02;) { let q = Math.min(e.len, s + 1.5 + rng() * 3); if (e.len - q < 1) q = e.len; e.quad(L.d, s, q, y - .21 - k * .15, y - .125 - k * .15, .035, tone(SLAB[Math.floor(rng() * 5)], .9 + rng() * .2)); s = q; } }
}
function stones(L, w, z, y, n) { for (let i = 0; i < n; i++) addBox(L.b, -w / 2 + .1 * i % .2, w / 2 - .08 * i, y - .2 * (i + 1) - 1.2, y - .2 * (i + 1), z + i * .36, z + (i + 1) * .36, tone(0xa09a89, .9 + (i % 2) * .1)); }
/** Plain timber house, front to +z, floor base at y = 0. */
function house(L, { X, Z, n, kinds, eave, ridge, rX, over = 1.2, hip = true, roll = 1, porch = 1.2 }) {
  const { b, d } = L, w = 2 * X / n, zf = Z - porch, f = faces(-X, X, -Z, zf);
  addBox(b, -X, X, 0, .45, -Z, zf, 0x9c8564); for (let i = 0; i < n; i++) { const k = kinds[i], a = i * w + .1, c = (i + 1) * w - .1; if (k === 'open') { b.pushQuad(0, [-X + a, .46, -Z + .1], [-X + c, .46, -Z + .1], [-X + c, .46, zf], [-X + a, .46, zf], 0x93704c, [0, 1, 0]); b.pushQuad(0, [-X + a, .46, -Z + .1], [-X + c, .46, -Z + .1], [-X + c, eave, -Z + .1], [-X + a, eave, -Z + .1], 0xb9a887, [0, 0, 1]); } else bay(L, f[0], a, c, .45, eave, k); }
  for (const e of [f[1], f[3]]) bay(L, e, 0, e.len, .45, eave, 'wall'); for (let i = 0; i < n; i += 1) bay(L, f[2], i * w, (i + 1) * w, .45, eave, 'wall');
  addBox(b, -X, X, .3, .46, zf, Z + .1, 0x9a7650, 0, { bottom: true }); for (let i = 1; i < n * 3; i++) ribbon(d, [[-X + 2 * X * i / (n * 3), .468, zf], [-X + 2 * X * i / (n * 3), .468, Z + .1]], .025, 0x5f4833, { across: [1, 0, 0] }); // narrow wooden porch
  for (let i = 0; i <= n; i++) { post(b, -X + i * w, Z, 0, eave, .13, TIMBER, 5, d); beam(b, -X + i * w - .07, -X + i * w + .07, eave - .3, eave - .06, zf, Z, TIMBER); } beam(b, -X, X, eave - .28, eave + .1, Z - .1, Z + .1, TIMBER); for (const s of [-1, 1]) beam(b, s * X - .09, s * X + .09, eave - .1, eave + .14, -Z, Z, TIMBER);
  if (hip) giwa(L, { eaveX: X + over, eaveZ: Z + over, ridgeX: rX, eaveH: eave + .1, ridgeH: ridge, colX: X, colZ: Z, lift: .38, roll, paint: false });
  else { for (const s of [-1, 1]) b.pushTri(0, [s * X, eave, -Z], [s * X, eave, Z], [s * X, ridge - .3, 0], 0xcabfa8, [s, 0, 0]); gable(L, { X: X + .7, Z: Z + over * .85, cx: X, cz: Z, eave, ridge, boards: null, paint: false, small: X < 3 }); }
}

export function hakdong() {
  const L = createLeveled({ flat: true, matte: { rough: .9 }, seed: 1869 }), { b, d } = L, rng = mulberry32(178);
  // Lane centre line relative to the origin; walls stand 3.5 m to each side of it.
  const C = [[43.5, 42], [19.5, 14.5], [11.5, 7.5], [-11.5, -7.5], [-52, -31.2]], off = (k, s) => { const u = (a, c) => { const l = Math.hypot(c[0] - a[0], c[1] - a[1]); return [-(c[1] - a[1]) / l, (c[0] - a[0]) / l]; }, m = k ? u(C[k - 1], C[k]) : u(C[0], C[1]), n = k < C.length - 1 ? u(C[k], C[k + 1]) : m, v = [m[0] + n[0], m[1] + n[1]], l = Math.hypot(...v); return [C[k][0] + v[0] / l * s, C[k][1] + v[1] / l * s]; };
  const mix = (a, c, t) => [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t], N = [0, 1, 2, 3, 4].map(k => off(k, 3.5)), S = [0, 1, 2, 3, 4].map(k => off(k, -3.5));
  const W = (a, c, o) => slabWall(L, a, c, rng, o);
  // North side: from the lower end up to the plot, the plot front with its gate, on to the upper end.
  W(mix(N[0], N[1], .28), N[1]); W(N[1], N[2]); const gA = mix(N[2], N[3], .36), gB = mix(N[2], N[3], .66); W(N[2], gA, { holes: [4.5] }); W(gB, N[3]); W(N[3], mix(N[3], N[4], .45)); W(mix(N[3], N[4], .54), N[4], { plain: true });
  // South side with one opening.
  W(mix(S[0], S[1], .28), mix(S[0], S[1], .8)); W(S[1], S[2]); W(S[2], S[3], { holes: [18] }); W(S[3], mix(S[3], S[4], .3), { plain: true }); W(mix(S[3], S[4], .4), S[4], { plain: true });
  // Plot frame: +z runs from the back of the plot to the lane.
  const ry = Math.atan2(-.546, .837), dir = [.837, .546], back = [.546, -.837], M = mix(gA, gB, .5), at = (s, t) => [M[0] + dir[0] * s + back[0] * t, M[1] + dir[1] * s + back[1] * t];
  const cE = at(16.5, 0), cW = at(-13, 0); W(cE, at(16.5, 29), { plain: true }); W(cW, at(-13, 29), { plain: true }); W(at(16.5, 29), at(-13, 29), { plain: true });
  const put = (s, t, y, turn, fn) => { const p = at(s, t); place(L, { x: p[0], y: ground(...p) + y, z: p[1], ry: ry + turn }, fn); };
  // Raised gate between two rooms of the gate range.
  put(0, .4, .15, 0, () => { base(L, -4.3, 4.3, -1.7, 1.6, .12, -2.2, rng); const E = 2.55, U = 3.45;
    for (const s of [-1, 1]) { const f = faces(s < 0 ? -4 : 1.35, s < 0 ? -1.35 : 4, -1.35, 1.25); f.forEach((e, k) => bay(L, e, 0, e.len, .12, E, k === 0 ? 'stone' : 'wall')); gable(L, { X: 1.6, Z: 2.05, cx: 1.32, cz: 1.25, eave: E, ridge: E + 1.45, x: s * 2.95, small: true, boards: null, paint: false }); b.pushTri(0, [s * 4, E, -1.35], [s * 4, E, 1.25], [s * 4, E + 1.2, 0], 0xcabfa8, [s, 0, 0]); b.pushQuad(0, [s * 1.35, E - .05, -1.3], [s * 1.35, E - .05, 1.25], [s * 1.35, U + .1, 1.25], [s * 1.35, U + .1, -1.3], 0xcabfa8, [s, 0, 0]); }
    for (const x of [-1.35, 1.35]) for (const z of [-1.3, 1.2]) post(b, x, z, .12, U, .15, TIMBER, 6, d); for (const z of [-1.3, 1.2]) beam(b, -1.35, 1.35, U - .3, U + .05, z - .1, z + .1, TIMBER);
    const e = faces(-1.2, 1.2, -.3, -.1)[0]; for (const q of [0, 1]) { e.quad(b, .03 + q * 1.2, 1.17 + q * 1.2, .3, U - .35, 0, 0x7d5e45); for (const y of [.8, 1.7, 2.6]) e.bar(d, .1 + q * 1.2, 1.1 + q * 1.2, y, y + .1, 0, .05, 0x5e4533); } e.bar(b, 0, 2.4, .12, .32, -.1, .12, TIMBER); e.quad(d, 1, 1.1, 1.3, 1.5, .06, 0x3a352f); e.quad(d, 1.3, 1.4, 1.3, 1.5, .06, 0x3a352f);
    gable(L, { X: 1.95, Z: 2.25, cx: 1.35, cz: 1.25, eave: U, ridge: U + 1.6, small: true, boards: null, paint: false }); });
  // Men's quarters facing the gate, inner house behind it, storehouse at the side.
  put(1.5, 12.2, 1.0, 0, () => { base(L, -6.3, 6.3, -3.1, 3.3, 0, -3.5, rng); stones(L, 2.4, 3.3, 0, 4); house(L, { X: 5.3, Z: 2.4, n: 5, kinds: ['paper', 'paper', 'open', 'open', 'paper'], eave: 2.95, ridge: 5.7, rX: 4.6 }); });
  put(1.5, 23, .85, 0, () => { base(L, -7, 7, -3, 3.2, 0, -3.5, rng); stones(L, 2.4, 3.2, 0, 4); house(L, { X: 6, Z: 2.35, n: 5, kinds: ['wall', 'paper', 'open', 'open', 'paper'], eave: 2.95, ridge: 5.6, rX: 5.2, roll: 1.1 }); });
  put(-10, 13, .7, Math.PI / 2, () => { base(L, -3.8, 3.8, -2, 2, 0, -3, rng); house(L, { X: 3.3, Z: 1.6, n: 3, kinds: ['wall', 'paper', 'wall'], eave: 2.5, ridge: 4.1, hip: false, over: .9, porch: .3 }); });
  return L;
}
