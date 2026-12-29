// Lower entrance to the return ramp, gravel court and old water tank used
// as a theatre. Only the dry 1 m layer changes. The drum straddles two
// 1 km tiles, so sample its centre once and address both sides in world space.
import { surface } from './han-meter.mjs';
import { alongBridge } from '../../public/nature/seonyudo.js';

const fade = d => {
  const t = Math.max(0, Math.min(1, d));
  return 1 - t * t * (3 - 2 * t);
};
export function gradeSeonyudo(banks) {
  const cx = -6992.4, cz = 2500.6;
  const center = Math.round(100 * surface(banks.find(b => b.tile.tx === -7).tile, cx, cz)) / 100;
  const court = Math.round(100 * surface(banks.find(b => b.tile.tx === -7).tile, -6823.975, 2584.425)) / 100;
  const patches = new Map();
  for (const { tile, original } of banks) for (const [k, grid] of tile.fine) patches.set(k, { grid, original });

  for (const [k, { grid, original }] of patches) {
    const i = Math.round(k / 2048), j = k - i * 2048;
    if (i < -146 || i > -136 || j < 49 || j > 53) continue;
    for (let a = 0; a <= 50; a++) for (let b = 0; b <= 50; b++) {
      const m = b * 51 + a, y = grid[m] / 100;
      if (y <= 3.55) continue;
      const x = 50 * i + a, z = 50 * j + b, [s, v] = alongBridge(x, z);
      const drum = fade((Math.hypot(x - cx, z - cz) - 12.8) / 18);
      const ramp = fade(Math.hypot(Math.max(0, 194 - s, s - 208), Math.max(0, -9.5 - v, v + 4.9)) / 12);
      // Use the retained tank's surveyed centre beneath its continuous gravel slab.
      const dx = x + 6823.975, dz = z - 2584.425;
      const u = dx * Math.cos(.5711) + dz * Math.sin(.5711) - .4;
      const w = dz * Math.cos(.5711) - dx * Math.sin(.5711) - .2;
      const gravel = fade(Math.hypot(Math.max(0, Math.abs(u) - 20.7), Math.max(0, Math.abs(w) - 16.8)) / 13);
      if (!drum && !ramp && !gravel) continue;
      // Fade to the existing ground at the edge of the survey.
      let edge = 8;
      if (!patches.has(k + 1)) edge = Math.min(edge, 50 - b);
      if (!patches.has(k - 1)) edge = Math.min(edge, b);
      if (!patches.has(k + 2048)) edge = Math.min(edge, 50 - a);
      if (!patches.has(k - 2048)) edge = Math.min(edge, a);
      const weight = Math.max(drum, ramp, gravel) * (1 - fade(edge / 8));
      const goal = gravel ? court : drum ? center : surface(original, x, z);
      grid[m] = Math.round(100 * (y + weight * (Math.max(3.56, goal) - y)));
    }
  }
}
