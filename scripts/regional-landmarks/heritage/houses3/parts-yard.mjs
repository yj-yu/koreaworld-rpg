// Small things in the yards of these houses: fire wood, a rockery, stone beds, a wall of piled stones, clay ends of cottages.
import { C } from '../houses2/parts-site.mjs';
import { bush } from '../houses/parts-yard.mjs';

/** Split logs stacked along local x, their pale ends to the front. */
export function logs(f, x0, x1, y, h, z, { r = 0.13, hex = '#b08a5c' } = {}) {
  const n = Math.max(1, Math.floor((x1 - x0) / (2 * r))), m = Math.max(1, Math.floor(h / (2 * r)));
  for (let j = 0; j < m; j++) for (let i = 0; i < n - (j % 2); i++) { const x = x0 + r * (2 * i + 1 + (j % 2)), v = y + r * (2 * j + 1), q = r * (0.8 + f.rng() * 0.18); f.poly([[x - q, v, z], [x - q * 0.4, v - q, z], [x + q * 0.7, v - q * 0.8, z], [x + q, v + q * 0.2, z], [x, v + q, z]], f.v(hex, 0.2)); }
  f.box(x0, x1, y, y + m * 2 * r, z - 0.6, z - 0.01, '#5f4a36', { skip: 'b' });
}

/** Round bed of earth behind a ring of boulders, planted with clipped shrubs given as [x, z, r] from its middle. */
export function rockery(k, x, z, r, shrubs, { n = 13, h = 0.6, hex = '#9a9488', soil = '#a07a52', seed = 1, squash = 1 } = {}) {
  const P = (t, q, y) => [x + q * Math.sin(t), y, z + q * squash * Math.cos(t)], T = i => (i + 0.5) / n * 2 * Math.PI;
  k.poly(Array.from({ length: n }, (_, i) => P(T(i), r * 0.96, h * 0.8)), soil);
  for (let i = 0; i < n; i++) {
    const w = Math.PI / n * (0.92 + k.rng() * 0.12), t = T(i), a = h * (0.75 + k.rng() * 0.5), c = k.v(hex, 0.22), A = P(t - w, r * 1.08, -0.3), B = P(t + w, r * 1.08, -0.3), D = P(t + w * 0.75, r * 0.98, a), E = P(t - w * 0.7, r * 0.98, a * 0.93), F = P(t, r * 1.2, a * 0.4), G = P(t, r * 0.8, a * 0.8);
    k.poly([A, B, F], c.map(v => v * 0.75)); k.poly([B, D, F], c); k.poly([D, E, F], c); k.poly([E, A, F], c.map(v => v * 0.9)); k.poly([E, D, G], c.map(v => v * 1.08));
  }
  shrubs.forEach(([a, b, q], i) => bush(k, x + a, z + b, h * 0.7, q, { h: q * 0.85, seed: seed + i, sub: q > 0.6 ? 1 : 0 }));
}

/** Flat stones laid as the edge of a garden bed, [x0, z0, x1, z1], with rows of low plants on dark soil. */
export function gardenBed(k, x0, z0, x1, z1, { rows = 3, soil = '#5d5042', edge = '#a39c90', green = '#6f8248', y = 0.1 } = {}) {
  k.poly([[x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]], soil);
  const side = (a, b, c, d) => { const L = Math.hypot(c - a, d - b), n = Math.max(1, Math.round(L / 0.9)), f = k.at(a, b, Math.atan2(-(d - b), c - a)); for (let i = 0; i < n; i++) f.box(L * i / n + 0.03, L * (i + 1) / n - 0.03, -0.3, y + 0.05 + f.rng() * 0.12, -0.14, 0.14, edge, { amt: 0.2 }); };
  side(x0, z0, x1, z0); side(x0, z1, x1, z1); side(x0, z0, x0, z1); side(x1, z0, x1, z1);
  for (let i = 0; i < rows; i++) { const z = z0 + (z1 - z0) * (i + 0.5) / rows, w = (z1 - z0) / rows * 0.3; k.beam([x0 + 0.4, y + 0.1, z], [x1 - 0.4, y + 0.1, z], w * 2, 0.2, k.v(green, 0.15), { ends: 'both', under: false }); }
}

/** Low curved wall of clay that keeps the wind from the hearth at the end of a cottage: half ring of radius r round x, z of f, open to the back. */
export function clayScreen(s, f, x, z, r, { h = 1.45, y = 0, hex = '#b08d68', t = 0.4, n = 7, from = -0.2, to = Math.PI + 0.2, squash = 1 } = {}) {
  const P = (i, q) => { const a = from + (to - from) * i / n; return [x + q * Math.sin(a), z + q * squash * Math.cos(a)]; }, up = ([a, b], v) => [a, y + v, b], c = f.v(hex, 0.04), d = c.map(v => v * 0.75);
  for (let i = 0; i < n; i++) { const [A, B, D, E] = [P(i, r), P(i + 1, r), P(i, r - t), P(i + 1, r - t)]; f.poly([up(A, -0.5), up(B, -0.5), up(B, h), up(A, h)], [d, d, c, c]); f.poly([up(E, -0.5), up(D, -0.5), up(D, h), up(E, h)], [d, d, c, c]); f.poly([up(A, h), up(B, h), up(E, h), up(D, h)], c.map(v => v * 1.08)); }
  for (const i of [0, n]) { const [A, D] = [P(i, r), P(i, r - t)], q = [up(D, -0.5), up(A, -0.5), up(A, h), up(D, h)]; f.poly(i ? [...q].reverse() : q, c); }
  s.block(f, x + (from < 1 ? 0 : -r), x + r, z - r * squash, z + r * squash, f.m[1] + y + h);
}

/** Free post on a stone, for corners that a range leaves open. */
export const post = (f, x, z, y0, y1, { r = 0.11, hex = C.timber } = {}) => { f.box(x - r * 1.7, x + r * 1.7, y0 - 0.4, y0 + 0.12, z - r * 1.7, z + r * 1.7, C.stoneHi, { amt: 0.12 }); f.box(x - r, x + r, y0 + 0.1, y1, z - r, z + r, hex, { skip: 'tb', low: 0.8 }); };
