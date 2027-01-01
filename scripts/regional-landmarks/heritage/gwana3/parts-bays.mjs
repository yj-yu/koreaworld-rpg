// Door leaves of this group whose pattern the shared bays do not have.
import { quad } from './parts-site.mjs';

/** Paper leaf with an open flower medallion between narrow bars: eight petals round a ring, straight bars above and below, a boarded foot. */
export function flowerLeaf(f, x0, x1, y0, y1, { wood, paper, z = 0.03 }) {
  const c = f.v(wood, 0.06), a = x0 + 0.02, b = x1 - 0.02, foot = y0 + (y1 - y0) * 0.26, m = (a + b) / 2, r = (b - a) * 0.34, cy = (foot + y1) / 2, t = 0.022;
  quad(f, a, b, foot, y1, z, paper); quad(f, a, b, y0, foot, z + 0.01, c.map(v => v * 0.8)); quad(f, a + 0.12, b - 0.12, y0 + 0.1, foot - 0.08, z + 0.016, c);
  for (const [p, q, u, v] of [[a, a + 0.07, y0, y1], [b - 0.07, b, y0, y1], [a, b, y1 - 0.07, y1], [a, b, y0, y0 + 0.07], [a, b, foot - 0.03, foot + 0.05]]) quad(f, p, q, u, v, z + 0.03, c);
  for (const u of [-1, 0, 1]) for (const [p, q] of [[foot, cy - r], [cy + r, y1]]) quad(f, m + u * r * 0.72 - t / 2, m + u * r * 0.72 + t / 2, p, q, z + 0.02, c);
  for (const y of [foot + (cy - r - foot) / 2, y1 - (y1 - cy - r) / 2, cy]) quad(f, a, b, y - t / 2, y + t / 2, z + 0.022, c);
  const at = (q, i) => [m + q * Math.cos(i * Math.PI / 8), cy + q * Math.sin(i * Math.PI / 8), z + 0.026];
  for (let i = 0; i < 16; i += 2) f.poly([at(r * 0.34, i + 1), at(r * 0.9, i + 0.2), at(r * 1.05, i + 1), at(r * 0.9, i + 1.8)], c); // petals
}
