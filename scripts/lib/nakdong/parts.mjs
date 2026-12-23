// Shared parts for the Nakdong river landmarks: placed frames, stone shades, blocks,
// a ground lookup and a curved tile roof.
import { createLeveled, addBox, surface, mulberry32, hexToLinear } from '../leveled-kit.mjs';

export const kit = o => createLeveled({ flat: true, ...o });
/** Run fn, then turn (ry as in three.js) and move everything it added. */
export function place(L, { x = 0, y = 0, z = 0, ry = 0 }, fn) {
  const all = [...L.b.buckets, ...L.d.buckets], from = all.map(k => k.pos.length), c = Math.cos(ry), s = Math.sin(ry);
  fn(L);
  all.forEach((k, n) => {
    for (let i = from[n]; i < k.pos.length; i += 3) {
      const a = k.pos[i], b = k.pos[i + 2], p = k.norm[i], q = k.norm[i + 2];
      k.pos[i] = x + a * c + b * s; k.pos[i + 1] += y; k.pos[i + 2] = z - a * s + b * c;
      k.norm[i] = p * c + q * s; k.norm[i + 2] = -p * s + q * c;
    }
  });
}
export const STONE = [0xa8a294, 0x9b9587, 0xb0a99b, 0xa1998b, 0x949082];
export function shades(seed) {
  const r = mulberry32(seed), pick = a => a[Math.floor(r() * a.length)];
  const vary = (hex, amt = .05) => { const k = 1 + (r() * 2 - 1) * amt * 2; return hexToLinear(hex).map(v => Math.min(1, v * k)); };
  return { r, pick, vary, stone: () => vary(pick(STONE)) };
}
export const block = (b, x, y, z, w, h, d, hex, o = {}) => addBox(b, x - w / 2, x + w / 2, y, y + h, z - d / 2, z + d / 2, hex, 0, o);
/** Two turf greens drifting over a surface. */
export const turf = (A = 0x66774a, B = 0x7a8558) => { const p = hexToLinear(A), q = hexToLinear(B); return (u, v) => { const t = .5 + .25 * Math.sin(u * 23 + v * 7) + .2 * Math.sin(u * 51 - v * 17); return p.map((x, i) => x + (q[i] - x) * t); }; };
/** Bilinear height lookup over a grid of rows starting at (x0, z0). */
export const terrain = (G, x0, z0, s, base) => (x, z) => {
  const nx = G[0].length - 1, nz = G.length - 1, u = Math.min(nx - .001, Math.max(0, (x - x0) / s)), v = Math.min(nz - .001, Math.max(0, (z - z0) / s)), i = Math.floor(u), j = Math.floor(v), a = u - i, c = v - j;
  return (G[j][i] * (1 - a) + G[j][i + 1] * a) * (1 - c) + (G[j + 1][i] * (1 - a) + G[j + 1][i + 1] * a) * c - base;
};
/** Tiled roof, eave half sizes X, Z at y, rise h. g: hip share (0 gable, 1 full hip). */
export function tileRoof(L, { X, Z, y, h, g = .45, lift = .35, wx, wz, nu = 6, gap = .36, tile = 0x4a4e53, rib = 0x5c6167, dark = 0x393d42, wood = 0x7a6248, gable = 0xcfc6b4 }) {
  const { b, d } = L, f = t => .62 * t + .38 * t * t, Lg = X - g * Z, xe = t => t <= g ? X - t * Z : Lg + (g ? .3 : 0);
  const Y = (u, t) => y + h * f(t) + lift * Math.abs(u) ** 3 * (1 - t) ** 1.4 + lift * .5 * u * u * t;
  const turn = (p, k) => k === 0 ? p : k === 2 ? [-p[0], p[1], -p[2]] : k === 1 ? [p[2], p[1], -p[0]] : [-p[2], p[1], p[0]];
  for (const k of [0, 2]) {
    if (g) surface(b, (u, v) => { const t = v * g, U = u * 2 - 1; return turn([U * xe(t), Y(U, t), Z * (1 - t)], k); }, nu, 2, tile);
    if (g < 1) surface(b, (u, v) => { const t = g + .001 + v * (.999 - g), U = u * 2 - 1; return turn([U * xe(t), Y(U, t), Z * (1 - t)], k); }, nu, 3, tile);
    const n = Math.round(2 * X / gap);
    for (let i = 0; i <= n; i++) { // tile ribs, up close only
      const x = (i / n * 2 - 1) * (X - .05), top = !g || Math.abs(x) < Lg + .3 ? 1 : Math.max(0, (X - Math.abs(x)) / Z), m = top > .6 ? 3 : 1;
      for (let j = 0; j < m; j++) { const P = t => { const q = turn([x, Y(x / xe(Math.min(t, g || t)), t) + .015, Z * (1 - t)], k); return q; }, p = P(top * j / m), q = P(top * (j + 1) / m), s = k ? -1 : 1, w = .05;
        for (const e of [-1, 1]) d.pushQuad(0, [p[0] + e * w, p[1], p[2]], [q[0] + e * w, q[1], q[2]], [q[0], q[1] + .07, q[2]], [p[0], p[1] + .07, p[2]], rib, [e, .8, .3 * s]); }
    }
  }
  if (g) for (const k of [1, 3]) {
    surface(b, (u, v) => { const t = v * g, U = u * 2 - 1; return turn([U * Z * (1 - t), Y(U, t), X - t * Z], k); }, 4, 2, tile);
    const n = Math.round(2 * Z / gap);
    for (let i = 0; i <= n; i++) { const x = (i / n * 2 - 1) * (Z - .05), t = Math.min(g, 1 - Math.abs(x) / Z), p = turn([x, Y(x / Z, 0) + .015, X], k), q = turn([x, Y(x / Z / (1 - t + 1e-3), t) + .015, X - t * Z], k);
      for (const e of [-1, 1]) d.pushQuad(0, [p[0], p[1], p[2] + e * .05], [q[0], q[1], q[2] + e * .05], [q[0], q[1] + .07, q[2]], [p[0], p[1] + .07, p[2]], rib, [.3, .8, e]); }
  }
  // Eave face and soffit back to the wall head.
  const ys = y - .12, sides = [[X, Z, 0, wx, wz], [X, Z, 2, wx, wz], [Z, X, 1, wz, wx], [Z, X, 3, wz, wx]];
  for (const [hx, hz, k, ix, iz] of sides) {
    if (k % 2 && !g) { // open gable: verge board and plaster triangle
      const s = k === 1 ? 1 : -1;
      for (const w of [-1, 1]) for (let j = 0; j < 3; j++) { const a = j / 3, c = (j + 1) / 3, P = (t, o) => [s * X, Y(1, t) - o, w * Z * (1 - t)]; b.pushQuad(0, P(a, .3), P(c, .3), P(c, -.03), P(a, -.03), 0x6b5038, [s, 0, 0]); b.pushQuad(0, P(a, .28), P(c, .28), [s * wx, Y(0, c) - .28, w * Z * (1 - c)], [s * wx, Y(0, a) - .28, w * Z * (1 - a)], wood, [0, -1, 0]); }
      b.pushTri(0, [s * wx, ys, wz], [s * wx, ys, -wz], [s * wx, Y(0, 1) - .3, 0], gable, [s, 0, 0]); b.pushTri(0, [s * wx, Y(0, 0) - .28, Z], [s * wx, Y(0, 0) - .28, -Z], [s * wx, Y(0, 1) - .28, 0], gable, [s, 0, 0]);
      continue;
    }
    const m = k % 2 ? 4 : nu;
    for (let i = 0; i < m; i++) { const [p, q] = [i, i + 1].map(j => { const U = j / m * 2 - 1, e = Y(U, 0); return [turn([U * hx, e + .02, hz], k), turn([U * hx, e - .22, hz - .03], k), turn([U * ix, ys, iz], k)]; });
      b.pushQuad(0, p[1], q[1], q[0], p[0], 0x5a5449); b.pushQuad(0, p[1], q[1], q[2], p[2], wood, [0, -1, 0]); }
    const n = Math.round(2 * hx / .4);
    for (let i = 1; i < n; i++) { const x = (i / n * 2 - 1) * hx, U = x / hx, p = turn([x, Y(U, 0) - .3, hz - .1], k), q = turn([Math.max(-ix, Math.min(ix, x)), ys - .06, iz], k), a = turn([.05, 0, 0], k); d.pushQuad(0, [p[0] - a[0], p[1], p[2] - a[2]], [p[0] + a[0], p[1], p[2] + a[2]], [q[0] + a[0], q[1], q[2] + a[2]], [q[0] - a[0], q[1], q[2] - a[2]], 0x8a5a45, [0, -1, 0]); }
  }
  // Ridges.
  const bar = (P, w, t) => { for (let i = 0; i + 1 < P.length; i++) { const [p, q] = [P[i], P[i + 1]], l = Math.hypot(q[0] - p[0], q[2] - p[2]) || 1, nx = -(q[2] - p[2]) / l * w / 2, nz = (q[0] - p[0]) / l * w / 2, v = (a, s, o) => [a[0] + nx * s, a[1] + o, a[2] + nz * s];
    for (const s of [-1, 1]) b.pushQuad(0, v(p, s, -.1), v(q, s, -.1), v(q, s, t), v(p, s, t), dark, [nx * s, 0, nz * s]); b.pushQuad(0, v(p, -1, t), v(q, -1, t), v(q, 1, t), v(p, 1, t), rib, [0, 1, 0]); }
    for (const [p, q] of [[P[0], P[1]], [P.at(-1), P.at(-2)]]) { const l = Math.hypot(q[0] - p[0], q[2] - p[2]) || 1, nx = -(q[2] - p[2]) / l * w / 2, nz = (q[0] - p[0]) / l * w / 2; b.pushQuad(0, [p[0] - nx, p[1] - .1, p[2] - nz], [p[0] + nx, p[1] - .1, p[2] + nz], [p[0] + nx, p[1] + t, p[2] + nz], [p[0] - nx, p[1] + t, p[2] - nz], 0xb9b3a6, [p[0] - q[0], 0, p[2] - q[2]]); } };
  const rx = g < 1 ? xe(1) : Lg;
  if (rx > .1) bar([-1, -.5, 0, .5, 1].map(U => [U * rx, Y(U, 1), 0]), .3, .34);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    if (g < 1) bar([1, .7, .45, g + .001].filter((t, i, a) => !i || t < a[i - 1]).map(t => [sx * (xe(1) - .1), Y(1, t), sz * Z * (1 - t)]), .22, .2);
    if (g) bar([g, g / 2, .02].map(t => [sx * (X - t * Z), Y(1, t), sz * Z * (1 - t)]), .22, .2);
  }
  if (g && g < 1) for (const s of [-1, 1]) { const x = s * (Lg - .02), z = Z * (1 - g); b.pushTri(0, [x, Y(1, g) - .05, z], [x, Y(1, g) - .05, -z], [x, Y(1, 1), 0], gable, [s, 0, 0]);
    for (const w of [-1, 1]) for (let j = 0; j < 2; j++) { const P = (t, o) => [s * (Lg + .3), Y(1, t) - o, w * Z * (1 - t)], a = g + (1 - g) * j / 2, c = g + (1 - g) * (j + 1) / 2; b.pushQuad(0, P(a, .3), P(c, .3), P(c, -.02), P(a, -.02), 0x6b4836, [s, 0, 0]); } }
}
