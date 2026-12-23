// Hwagae market: tiled timber halls and thatched stall rows on their mapped plots by the stream mouth,
// around a small square with an octagonal pavilion, a smithy and a stone marker.
// Plots are [x, z, dx, dz, length, width] from the OSM footprints, metres from the model origin.
import { addBox, addPolyFrustum, addOctagonalRoof, surface, mulberry32, tube, GLOW } from '../leveled-kit.mjs';
import { C, place, at, strip, tone } from './timber.mjs';

const WOOD = 0x86694d, LIGHT = 0xa78a68, DARK = 0x5d4936, STRAW = 0xa39168, STRAWD = 0x82704b, CLAY = 0xb99b78, PAVE = 0xa8a094, WARM = 0xf3d9a4;
const GOODS = [0x9c6b3f, 0x6f7f45, 0xb0893f, 0x8d4a36, 0xc2b48e, 0x59683c, 0xa05e3a, 0x7a5a45, 0xcbb873];
const O = [14, 26], plot = (x, z, dx, dz, len, w, o) => ({ x: x - O[0], z: z - O[1], ry: Math.atan2(-dz, dx), len, w, ...o });
export const ORIGIN = O;
export const TILE = [
  plot(-12.6, 27.7, -.65, .76, 31.5, 11.6, { seed: 1, deep: -7 }), plot(19.5, -13.9, -.634, .774, 29.5, 13.4, { seed: 2, deep: -8.8 }),
  plot(39.6, 5.4, .05, .9987, 27.4, 11.6, { seed: 3, deep: -5 }), plot(-11.5, 48.5, .74, .67, 12.8, 10.6, { seed: 4, deep: -7 }), plot(7.2, 5.8, .72, .69, 12.4, 7.8, { seed: 5, deep: -5 }),
];
export const THATCH = [
  plot(13.6, 56.8, -.605, .796, 21.2, 6, { seed: 6 }), plot(21.4, 63.2, -.605, .796, 21.2, 6, { seed: 7 }), plot(27.6, 71.5, .61, -.79, 10.8, 6, { seed: 8, smithy: true }),
  plot(27.2, 27, .06, .998, 8, 4.5, { seed: 9 }), plot(36.7, 30.3, .05, .998, 8, 4.5, { seed: 10 }), plot(26, 8.3, .07, .997, 8.4, 4, { seed: 11 }), plot(26.7, 16.9, .08, .997, 6, 4, { seed: 12 }),
];
export const SHED = [plot(2.7, 69.9, .772, .635, 28.4, 3.6, { seed: 13, deep: -5 }), plot(6.9, 51.3, -.605, .796, 21.4, 3.1, { seed: 14 }), plot(40.6, 41, .99, -.07, 11, 2.7, { seed: 15 })];
export const PAV = { x: 3.8 - O[0], z: 41.2 - O[1], ry: .12 };

/** Post and beam stall row. Counters with goods face out on the open sides. Only outward faces are built. */
function stalls(L, { len, w, seed, deep = -3 }, { eave = 2.9, both = true, wall = CLAY, core = 0 } = {}) {
  const { b, d } = L, X = len / 2, Z = w / 2, n = Math.max(2, Math.round(len / 3.1)), B = len / n, rng = mulberry32(seed), y0 = .15;
  addBox(b, -X - .25, X + .25, deep, y0, -Z - .25, Z + .25, PAVE);
  const zc = core || .06; if (both) addBox(b, -X + .1, X - .1, y0, eave, -zc, zc, wall, 0, { top: false }); else addBox(b, -X + .1, X - .1, y0, eave, -Z + .1, -Z + .22, wall, 0, { top: false });
  for (const s of both ? [-1, 1] : [1]) {
    const f = both ? zc : -Z + .22, face = (k, x0, x1, u, v, z, hex, q = 0) => k.pushQuad(q, [x0, u, s * z], [x0, v, s * z], [x1, v, s * z], [x1, u, s * z], hex, [0, 0, s]), flat = (k, x0, x1, y, z0, z1, hex) => k.pushQuad(0, [x0, y, s * z0], [x0, y, s * z1], [x1, y, s * z1], [x1, y, s * z0], hex, [0, 1, 0]), side = (k, x, u, v, z0, z1, hex, t) => k.pushQuad(0, [x, u, s * z0], [x, v, s * z0], [x, v, s * z1], [x, u, s * z1], hex, [t, 0, 0]);
    for (let i = 0; i <= n; i++) { const x = -X + i * B; face(b, x - .12, x + .12, y0, eave, Z + .1, WOOD); for (const t of [-1, 1]) side(d, x + t * .12, y0, eave, Z - .12, Z + .1, tone(WOOD, .9), t);
      if (i % 2 === 0 || i === n) side(b, x, y0, eave - .1, f * s, Z - .12, tone(wall, .92), i ? 1 : -1); }
    face(b, -X - .1, X + .1, eave - .28, eave, Z + .12, WOOD);
    for (let i = 0; i < n; i++) { const x0 = -X + i * B + .12, x1 = x0 + B - .24, q = rng();
      if (q < .1) { face(b, x0, x1, y0, eave - .28, Z - .1, LIGHT); for (const k of [.25, .5, .75]) face(d, x0 + (x1 - x0) * k - .03, x0 + (x1 - x0) * k + .03, y0, eave - .28, Z - .08, DARK); continue; }
      // Counter in two steps, trays and sacks of herbs on it.
      const pick = () => GOODS[Math.floor(rng() * GOODS.length)], front = i % 2 ? LIGHT : WOOD, m = 3;
      face(b, x0, x1, y0, .8, Z - .2, front); flat(b, x0, x1, .8, Z - 1.05, Z - .2, tone(pick(), 1.05)); face(b, x0, x1, .8, 1.25, Z - 1.05, tone(LIGHT, .85)); flat(b, x0, x1, 1.25, Z - 1.6, Z - 1.05, pick());
      for (let k = 0; k < m; k++) { const g = (x1 - x0) / m, a = x0 + k * g + .08, c = a + g - .16, h = .92 + rng() * .24, hex = pick(); face(d, a, c, .8, h, Z - .3, tone(hex, .85)); flat(d, a, c, h, Z - .95, Z - .3, hex); }
      face(b, x0 + .35, x1 - .35, eave - .66, eave - .24, Z + .2, i % 3 ? DARK : LIGHT); if (i % 2) face(d, x0 + .6, x1 - .6, eave - .54, eave - .36, Z + .215, i % 3 ? 0xcfc3a4 : 0x4a3a2b);
      if (i % 3 === seed % 3) { face(b, (x0 + x1) / 2 - .16, (x0 + x1) / 2 + .16, eave - .98, eave - .7, Z - .3, WARM, GLOW); }
      if (rng() < .22) { const cx = x0 + .4 + rng() * (x1 - x0 - .8); addBox(d, cx - .3, cx + .3, 0, .4, Math.min(s * (Z + .3), s * (Z + .75)), Math.max(s * (Z + .3), s * (Z + .75)), GOODS[(i + 4) % 9]); }
    }
  }
}
/** Lean hip and gable tile roof: curved slopes, eave band, soffit and capped ridges. */
function tileRoof({ b, d }, X, Z, y, h, wx, wz) {
  const g = .5, Lg = X - g * Z + .3, lift = .42, f = t => .62 * t + .38 * t * t, hx = t => t <= g ? X - t / g * (X - Lg) : Lg, Y = (u, t) => y + h * f(t) + lift * Math.abs(u) ** 3 * (1 - t) ** 1.5 + .12 * u * u * t;
  const T = 0x4d5155, R = 0x3b3f43, E = 0x6a6f73;
  for (const s of [-1, 1]) {
    for (const [a, c, n] of [[0, g, 1], [g, 1, 1]]) surface(b, (u, v) => { const t = a + v * (c - a), U = u * 2 - 1; return [U * hx(t), Y(U, t), s * Z * (1 - t)]; }, 6, n, T);
    surface(b, (u, v) => { const t = v * g, U = u * 2 - 1; return [s * hx(t), Y(U, t), U * Z * (1 - t)]; }, 4, 1, T);
    const N = 6, eave = (P, I, n, nor) => { for (let i = 0; i < n; i++) { const p = P(i / n), q = P((i + 1) / n), k = (r, o) => [r[0], r[1] + o, r[2]]; b.pushQuad(0, k(p, -.2), k(p, .02), k(q, .02), k(q, -.2), E, nor); b.pushQuad(0, k(p, -.2), k(q, -.2), I((i + 1) / n), I(i / n), LIGHT, [0, -1, 0]); } };
    eave(u => { const U = u * 2 - 1; return [U * X, Y(U, 0), s * Z]; }, u => [(u * 2 - 1) * wx, y + .1, s * wz], N, [0, 0, s]); eave(u => { const U = u * 2 - 1; return [s * X, Y(U, 0), U * Z]; }, u => [s * wx, y + .1, (u * 2 - 1) * wz], 4, [s, 0, 0]);
    const z = Z * (1 - g), xg = s * (Lg - .28); b.pushTri(0, [xg, Y(1, g) - .05, z], [xg, Y(1, 1), 0], [xg, Y(1, g) - .05, -z], 0xcdc2ac, [s, 0, 0]);
    for (const q of [-1, 1]) { const cap = (p, r, w) => { const dx = r[0] - p[0], dz = r[2] - p[2], l = Math.hypot(dx, dz), nx = -dz / l * w, nz = dx / l * w; for (const k of [-1, 1]) b.pushQuad(0, [p[0] + nx * k, p[1] - .05, p[2] + nz * k], [p[0], p[1] + .32, p[2]], [r[0], r[1] + .32, r[2]], [r[0] + nx * k, r[1] - .05, r[2] + nz * k], R); };
      cap([s * (X - .05), Y(1, .02), q * Z * .98], [s * hx(g), Y(1, g), q * z], .16); cap([s * (Lg - .1), Y(1, g), q * z], [s * (Lg - .1), Y(1, 1), 0], .15);
      b.pushQuad(0, [s * (Lg + .02), Y(1, g), q * z], [s * (Lg + .02), Y(1, 1), 0], [s * (Lg + .02), Y(1, 1) - .34, 0], [s * (Lg + .02), Y(1, g) - .34, q * z], WOOD, [s, 0, 0]); }
    // Rows of cover tiles, near version only.
    const n = Math.round(2 * X / 1.5); for (let i = 1; i < n; i++) { const x = -X + i * 2 * X / n, end = Math.abs(x) < Lg - .2 ? 1 : g * (X - Math.abs(x)) / (X - Lg), m = end === 1 ? 2 : 1; if (end < .08) continue; for (let j = 0; j < m; j++) { const P = (t, o) => [x + o, Y(x / hx(t), t) + .06, s * Z * (1 - t)], t0 = end * j / m, t1 = end * (j + 1) / m; d.pushQuad(0, P(t0, -.09), P(t0, .09), P(t1, .09), P(t1, -.09), E, [0, 1, 0]); } }
  }
  strip(b, [-1, 0, 1].map(u => [u * Lg, Y(u, 1) - .1, 0]), .34, .5, R); for (const s of [-1, 1]) addBox(b, s * Lg - .2, s * Lg + .2, Y(1, 1), Y(1, 1) + .72, -.2, .2, R);
}
/** Thick straw roof: rounded corners, swollen slopes, rope net. */
function strawRoof({ b, d }, X, Z, y, h) {
  const c = Z * .55, ring = []; for (const [sx, sz, a] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let k = 0; k <= 3; k++) { const g = (a + k / 3) * Math.PI / 2; ring.push([sx * (X - c) + Math.cos(g) * c, sz * (Z - c) + Math.sin(g) * c, Math.cos(g), Math.sin(g)]); }
  const lv = [[0, 0], [.3, .5], [.65, .86], [.97, 1]], n = ring.length, P = (i, [k, u]) => { const [x, z] = ring[i % n], m = k * Z; return [Math.sign(x) * Math.max(.05, Math.abs(x) - m * Math.min(1, Math.abs(x) / Z)), y + h * u, z * (1 - k)]; };
  const at = [], nor = [], col = [], idx = [], hexes = [STRAWD, STRAW, tone(STRAW, 1.06), tone(STRAW, .94)].map(v => [16, 8, 0].map(k => ((v >> k & 255) / 255) ** 2.2));
  lv.forEach((l, j) => { for (let i = 0; i < n; i++) { at.push(P(i, l)); const up = [.45, .8, 1.6, 6][j], q = [ring[i][2], up, ring[i][3]], m = Math.hypot(...q); nor.push(q.map(v => v / m)); col.push(hexes[j]); if (j < 3) { const a = j * n + i, e = j * n + (i + 1) % n; idx.push(a, e, e + n, a, e + n, a + n); } } });
  b.pushIndexedMesh(0, at, nor, col, idx);
  for (let i = 0; i < n; i++) { const p = P(i, lv[0]), q = P(i + 1, lv[0]), k = (r, o, t) => [r[0] * t, r[1] - o, r[2] * t]; b.pushQuad(0, p, q, k(q, .32, .985), k(p, .32, .985), STRAWD, [ring[i][2], 0, ring[i][3]]); b.pushQuad(0, k(p, .32, .985), k(q, .32, .985), k(q, .1, .7), k(p, .1, .7), DARK, [0, -1, 0]); }
  strip(b, [[-X + Z * .8, y + h - .08, 0], [X - Z * .8, y + h - .08, 0]], .5, .24, STRAWD);
  const m = Math.round(X * 1.3); for (let i = 1; i < m; i++) { const x = (i / m * 2 - 1) * (X - Z); for (const s of [-1, 1]) for (let j = 0; j < 3; j++) { const [p, q] = [lv[j], lv[j + 1]].map(([k, u]) => [x, y + h * u + .04, s * Z * (1 - k)]); d.pushQuad(0, [p[0] - .035, p[1], p[2]], [p[0] + .035, p[1], p[2]], [q[0] + .035, q[1], q[2]], [q[0] - .035, q[1], q[2]], 0x7c663f, [0, 1, s * .5]); } }
}

export function hwagaeMarket(L) {
  const { b, d } = L;
  for (const p of TILE) place(L, p, L => {
    stalls(L, p, { eave: 3.1, core: p.w > 9 ? p.w / 2 - 3.3 : 0 });
    tileRoof(L, p.len / 2 + 1.05, p.w / 2 + 1.15, 3.1, p.w * .29, p.len / 2, p.w / 2);
  });
  for (const p of THATCH) place(L, p, L => {
    if (p.smithy) {
      // Smithy: clay wall, forge with a chimney, anvil and tool rack.
      const { b, d } = L, X = p.len / 2, Z = p.w / 2; addBox(b, -X - .2, X + .2, -3, .15, -Z - .2, Z + .2, PAVE); addBox(b, -X + .1, X - .1, .15, 2.8, -Z + .1, -Z + .3, CLAY, 0, { top: false }); addBox(b, -X + .1, -X + .3, .15, 2.8, -Z + .1, Z - .4, CLAY, 0, { top: false });
      for (const x of [-X + .1, -X / 3, X / 3, X - .1]) for (const z of [-Z + .1, Z - .1]) addBox(b, x - .12, x + .12, .15, 2.8, z - .12, z + .12, WOOD, 0, { top: false }); addBox(b, -X, X, 2.55, 2.8, Z - .2, Z, WOOD, 0, { bottom: true });
      addBox(b, -3.4, -1.6, .15, 1.15, -2.1, -.7, 0x8e8478); addBox(b, -3.1, -1.9, 1.15, 1.19, -1.85, -.95, 0xd98445, GLOW); addBox(b, -2.9, -2.1, 1.7, 5.4, -2.5, -1.8, 0x867a6c); addBox(b, .1, .6, .15, .75, -.6, -.1, DARK); addBox(b, -.15, .85, .75, 1, -.5, -.2, 0x55585a);
      addBox(b, 1.8, 4.4, .15, 1, -2.4, -1.7, LIGHT); for (let i = 0; i < 9; i++) addBox(d, 1.6 + i * .33, 1.66 + i * .33, 1.5, 2.2 - (i % 3) * .12, -Z + .32, -Z + .36, i % 2 ? 0x5c5f60 : WOOD);
    } else stalls(L, p, { eave: 2.65, both: p.w > 5, wall: CLAY });
    strawRoof(L, p.len / 2 + .75, p.w / 2 + .85, 2.95, p.w > 5 ? 1.75 : 1.4);
  });
  for (const p of SHED) place(L, p, L => { const { b, d } = L, X = p.len / 2 + .4, Z = p.w / 2;
    stalls(L, p, { eave: 2.7, both: false, wall: 0xb7ab96 });
    // Lean-to roof of dark metal sheet.
    b.pushQuad(0, [-X, 3.25, -Z - .3], [X, 3.25, -Z - .3], [X, 2.72, Z + .9], [-X, 2.72, Z + .9], 0x5f6668, [0, 1, .2]); b.pushQuad(0, [-X, 2.72, Z + .9], [X, 2.72, Z + .9], [X, 2.56, Z + .9], [-X, 2.56, Z + .9], WOOD, [0, 0, 1]); b.pushQuad(0, [-X, 3.1, -Z - .3], [X, 3.1, -Z - .3], [X, 2.58, Z + .9], [-X, 2.58, Z + .9], LIGHT, [0, -1, 0]); for (const s of [-1, 1]) b.pushQuad(0, [s * X, 3.25, -Z - .3], [s * X, 2.72, Z + .9], [s * X, 2.56, Z + .9], [s * X, 3.08, -Z - .3], WOOD, [s, 0, 0]); b.pushQuad(0, [-X + .4, .1, -Z - .02], [X - .4, .1, -Z - .02], [X - .4, 3.1, -Z - .02], [-X + .4, 3.1, -Z - .02], 0xb7ab96, [0, 0, -1]);
    for (let x = -X + .5; x < X; x += 1.3) d.pushQuad(0, [x - .03, 3.275, -Z - .3], [x + .03, 3.275, -Z - .3], [x + .03, 2.745, Z + .9], [x - .03, 2.745, Z + .9], 0x7a8183, [0, 1, .2]);
  });
  // Octagonal lookout pavilion on tall posts in the square.
  place(L, PAV, L => { const { b, d } = L, R = 3.5, F = 2.7, ring = i => [Math.cos((i + .5) * Math.PI / 4), Math.sin((i + .5) * Math.PI / 4)];
    addPolyFrustum(b, { y0: -3, y1: .45, r0: 4.6, r1: 4.5, sides: 8, hex: 0xa29b8f }); addPolyFrustum(b, { y0: F - .22, y1: F, r0: 4.15, r1: 4.15, sides: 8, hex: LIGHT, capBot: true });
    for (let i = 0; i < 8; i++) { const [c, s] = ring(i), [e, g] = ring(i + 1), q = 4.02;
      addPolyFrustum(b, { cx: c * R, cz: s * R, y0: .45, y1: .8, r0: .34, r1: .28, sides: 6, hex: C.granite }); addPolyFrustum(b, { cx: c * R, cz: s * R, y0: .8, y1: 5.3, r0: .18, r1: .17, sides: 6, hex: 0x744a39, capTop: false });
      strip(b, [[c * R, 5.0, s * R], [e * R, 5.0, g * R]], .2, .34, 0x57705f); if (i !== 1) { strip(b, [[c * q, F + .82, s * q], [e * q, F + .82, g * q]], .09, .09, 0x744a39); strip(b, [[c * q, F, s * q], [e * q, F, g * q]], .06, .34, WOOD); for (let k = 0; k < 4; k++) { const t = k / 4, x = (c + (e - c) * t) * q, z = (s + (g - s) * t) * q; addBox(k ? d : b, x - .045, x + .045, F + .3, F + .84, z - .045, z + .045, 0x744a39); } } }
    // Stair up through the open side.
    const [a0, a1] = [ring(1), ring(2)], m = [(a0[0] + a1[0]) / 2, (a0[1] + a1[1]) / 2]; for (let k = 0; k < 10; k++) { const r = 4.1 + k * .3, y = F - (k + 1) * .235; addBox(b, m[0] * r - .7, m[0] * r + .7, y - .08, y, m[1] * r - .17, m[1] * r + .17, k % 2 ? LIGHT : WOOD, 0, { bottom: true }); } for (const s of [-.74, .74]) for (const h of [0, .85]) strip(b, [[s, F - .2 + h, 4.05 * m[1]], [s, .2 + h, 7.1 * m[1]]], .08, h ? .08 : .2, WOOD, [1, 0]);
    addOctagonalRoof(b, { eaveR: 5.1, eaveY: 5.35, apexY: 7.9, rings: 1, eaveLift: .35, finialTopY: 8.6, addGlow: false }); addBox(b, -.2, .2, 4.5, 4.85, -.2, .2, WARM, GLOW, { bottom: true }); });
  // Paved lanes, marker stone, a pair of village guardian posts, benches, lamps, drying racks.
  for (const [x0, x1, z0, z1] of [[13, 19, 14, 47], [19, 47, 21, 23]]) b.pushQuad(0, [x0 - O[0], .05, z0 - O[1]], [x0 - O[0], .05, z1 - O[1]], [x1 - O[0], .05, z1 - O[1]], [x1 - O[0], .05, z0 - O[1]], 0xaaa193, [0, 1, 0]);
  place(L, { x: 43 - O[0], z: 50 - O[1], ry: 1.2 }, L => { const { b, d } = L; addBox(b, -2, 2, -2, .4, -.9, .9, 0x989185); surface(b, (u, v) => { const a = u * Math.PI * 2, r = (1 - v ** 5) ** .5; return [Math.cos(a) * 1.55 * r * (1 + .12 * Math.sin(a * 3)), .3 + v * 2.6, Math.sin(a) * .5 * r]; }, 10, 4, 0x8d877c); d.pushQuad(0, [-.95, .95, .56], [.95, .95, .56], [.95, 2.05, .53], [-.95, 2.05, .53], 0x6b665d, [0, 0, 1]); });
  for (const [x, z] of [[39.5, 52.5], [41, 47]]) { const X = x - O[0], Z = z - O[1]; tube(b, [[X, -1, Z], [X, 1.7, Z], [X + .05, 3.1, Z]], t => .24 - t * .04, 0x7b5f45, { sides: 7 }); addBox(b, X - .36, X + .36, 2.95, 3.1, Z - .36, Z + .36, DARK); addBox(b, X - .2, X + .2, 3.1, 3.35, Z - .2, Z + .2, DARK); for (const s of [-1, 1]) addBox(d, X + s * .1 - .05, X + s * .1 + .05, 2.5, 2.6, Z + .16, Z + .25, 0xd6ccb6); addBox(d, X - .05, X + .05, 2.2, 2.48, Z + .16, Z + .28, 0x5f4733); addBox(d, X - .12, X + .12, 1.98, 2.06, Z + .16, Z + .25, 0x8d3f33); }
  for (const [x, z] of [[16, 40], [21, 34], [21, 44], [32, 47]]) { const X = x - O[0], Z = z - O[1]; addBox(b, X - .9, X + .9, .4, .48, Z - .25, Z + .25, LIGHT, 0, { bottom: true }); for (const s of [-.7, .7]) addBox(b, X + s - .08, X + s + .08, -.5, .4, Z - .2, Z + .2, 0x8a8378); }
  for (const [x, z] of [[20.5, 25], [14, 34], [31, 49], [44.5, 24]]) { const X = x - O[0], Z = z - O[1]; tube(b, [[X, -1, Z], [X, 3.7, Z]], .07, DARK, { sides: 6 }); addBox(b, X - .18, X + .18, 3.45, 3.95, Z - .18, Z + .18, WARM, GLOW, { bottom: true }); addBox(b, X - .28, X + .28, 3.95, 4.05, Z - .28, Z + .28, DARK, 0, { bottom: true }); }
}
export { at };
