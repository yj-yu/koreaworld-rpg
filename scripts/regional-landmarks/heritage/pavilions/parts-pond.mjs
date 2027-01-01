// Ponds beside the pavilions. The game's ground cannot be dug, so the water lies a hand above it behind a rim of stones with an earth bank outside.
import { quad } from './parts-site.mjs';
import { stoneFace } from '../halls-south/parts-yard.mjs';

/**
 * P: corners [x, z] with the water on the right of the walk from one to the next (x0,z0 to x1,z0 to x1,z1 to x0,z1).
 * bank: numbers of the edges that get a rim and a bank; the others end at a wall of the caller. ground: level outside.
 */
export function pond(k, P, { water, rim = water + 0.28, ground = 0, bank = P.map((_, i) => i), hex = '#4d6350', stone = '#9a9282', grass = '#8c8a5e', width = 0.5, leaves = 0, leafHex = '#6c8f4a', size = 0.55 } = {}) {
  k.poly([...P].reverse().map(([x, z]) => [x, water, z]), hex, 1);
  for (const i of bank) {
    const [a, c] = P[i], [b, d] = P[(i + 1) % P.length], L = Math.hypot(b - a, d - c), f = k.at(a, c, Math.atan2(-(d - c), b - a)), out = width + (rim - ground) * 2.2;
    stoneFace(f, -0.05, L + 0.05, water - 0.12, rim, 0, { size, row: 0.24, hex: stone, amt: 0.22, deep: 1.5 });
    const n = Math.max(1, Math.round(L / 0.9)), u = j => -width + (L + 2 * width) * j / n;
    for (let j = 0; j < n; j++) f.poly([[u(j) + 0.02, rim, 0.03], [u(j + 1) - 0.02, rim, 0.03], [u(j + 1) - 0.02, rim, -width], [u(j) + 0.02, rim, -width]], f.v(stone, 0.16));
    f.poly([[L + out, ground - 0.5, -out], [-out, ground - 0.5, -out], [-width, rim - 0.01, -width], [L + width, rim - 0.01, -width]], f.v(grass, 0.05));
    quad(f, -width, L + width, rim - 0.2, rim - 0.01, 0.0, stone);
  }
  const xs = P.map(p => p[0]), zs = P.map(p => p[1]), [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
  const inside = (x, z) => P.every(([a, c], i) => { const [b, d] = P[(i + 1) % P.length]; return (b - a) * (z - c) - (d - c) * (x - a) > 0.5 * Math.hypot(b - a, d - c); });
  for (let i = 0; i < leaves; i++) {
    const x = x0 + (x1 - x0) * k.rng(), z = z0 + (z1 - z0) * k.rng(), r = 0.16 + 0.16 * k.rng(), t = k.rng() * 6; if (!inside(x, z)) continue;
    k.poly(Array.from({ length: 6 }, (_, j) => [x + r * Math.sin(t + j * Math.PI / 3), water + 0.02, z + r * Math.cos(t + j * Math.PI / 3)]), k.v(leafHex, 0.16));
  }
}
