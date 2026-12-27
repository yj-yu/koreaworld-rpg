// Yards of the offices: clipped hedges, thin trees with several stems, garden seats between low granite walls, a low bed with rocks.
import { bush, stones } from '../houses/parts-yard.mjs';

/** Clipped hedge as a box with a slightly uneven top, from x0 to x1 and z0 to z1 on the ground y. */
export function hedge(k, x0, x1, z0, z1, y, { h = 0.55, hex = '#5d6f3a', step = 1.7 } = {}) {
  const n = Math.max(1, Math.round((x1 - x0) / step));
  for (let i = 0; i < n; i++) k.box(x0 + (x1 - x0) * i / n, x0 + (x1 - x0) * (i + 1) / n, y - 0.1, y + h * (0.93 + k.rng() * 0.14), z0, z1, hex, { skip: 'b' + (i ? 'w' : '') + (i < n - 1 ? 'e' : ''), amt: 0.16, low: 0.6 });
}

/** Small garden tree: thin stems from one foot that carry light crowns. */
export function stems(k, x, z, y, { h = 3.4, r = 0.9, n = 3, bark = '#9a8169', seed = 1, ...tones } = {}) {
  for (let i = 0; i < n; i++) {
    const a = i * 2 * Math.PI / n + seed, X = x + Math.cos(a) * r * 0.7, Z = z + Math.sin(a) * r * 0.7, H = h * (0.85 + 0.15 * (i % 2));
    k.beam([x, y - 0.2, z], [X, y + H * 0.72, Z], 0.09, 0.09, bark, { ends: '' }); bush(k, X, Z, y + H * 0.5, r * 0.85, { h: r * 1.05, sub: 1, seed: seed * 5 + i, ...tones });
  }
}

/** Angled seat: a low granite wall with a timber bench along its inner side, corners as [x, z]. side 1: bench on the left of the walking direction. */
export function seatWall(k, line, y, { h = 0.62, t = 0.3, side = 1, stone = '#d3cfc6', wood = '#b3703a' } = {}) {
  line.slice(1).forEach(([x1, z1], i) => {
    const [x0, z0] = line[i], L = Math.hypot(x1 - x0, z1 - z0), f = k.at(x0, z0, Math.atan2(-(z1 - z0), x1 - x0), y), a = -side * t / 2, b = -side * (t / 2 + 0.5);
    f.box(-t / 2, L + t / 2, -0.3, h, -t / 2, t / 2, stone, { amt: 0.05, low: 0.85 });
    f.box(0.25, L - 0.25, h * 0.62, h * 0.74, Math.min(a, b), Math.max(a, b), wood, { skip: '', low: 0.7 });
    for (const u of [0.45, L - 0.45]) f.box(u - 0.04, u + 0.04, 0, h * 0.62, Math.min(b, b + side * 0.1), Math.max(b, b + side * 0.1), '#3b3632', { skip: 'tb' });
  });
}

/** Raised round bed edged with rocks and filled with clipped shrubs. */
export function rockBed(k, x, z, rx, rz, y, { h = 0.5, seed = 1, n = 12, rock = '#ab9c86' } = {}) {
  const P = Array.from({ length: n + 1 }, (_, i) => [x + rx * Math.cos(i / n * 2 * Math.PI), z + rz * Math.sin(i / n * 2 * Math.PI), y]);
  stones(k, P, { size: 1.05, h, hex: rock }); k.poly(P.slice(0, n).reverse().map(([a, c]) => [a, y + h * 0.7, c]), '#6d6a43');
  for (let i = 0; i < 9; i++) { const a = i * 2.4, q = Math.sqrt((i + 0.4) / 9) * 0.78, X = x + rx * q * Math.cos(a), Z = z + rz * q * Math.sin(a); bush(k, X, Z, y + h * 0.6, 0.85 - q * 0.35, { h: 0.62 - q * 0.2, sub: i < 3 ? 1 : 0, seed: seed + i }); }
}
