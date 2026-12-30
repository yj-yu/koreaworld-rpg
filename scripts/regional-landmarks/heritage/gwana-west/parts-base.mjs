// The strip between the ground and the floor of an office: plastered or stone aprons between the column stones with air holes,
// the sill beam over them, tall round column stones.
import { quad } from './parts-site.mjs';

/** Dark round air hole on the plane z. */
export const vent = (f, x, y, z, r = 0.07, hex = '#1d1814') => f.poly(Array.from({ length: 8 }, (_, i) => [x + r * Math.cos(i * Math.PI / 4), y + r * Math.sin(i * Math.PI / 4), z]), hex);

/** Aprons on one side F of hall().S from y0 to y1 with a sill beam on top. skip: numbers of bays left open, holes per bay. */
export function apron(F, y0, y1, { hex, sill, skip = [], holes = 1, high = 0.2, proud = 0.1, course = 0 }) {
  const { f, d, P } = F;
  P.slice(1).forEach((x, i) => {
    if (skip.includes(i)) return;
    const a = P[i], c = f.v(hex, 0.04), lo = c.map(v => v * 0.75); quad(f, a, x, y0 - 0.3, y1, d + proud, [lo, lo, c, c]);
    if (course) for (let j = 1, n = Math.round((x - a) / course); j < n; j++) quad(f, a + (x - a) * j / n - 0.01, a + (x - a) * j / n + 0.01, y0, y1, d + proud + 0.004, lo.map(v => v * 0.7));
    for (let j = 0; j < holes; j++) vent(f, a + (x - a) * (j + 0.5) / holes, y0 + (y1 - y0) * 0.55, d + proud + 0.006, Math.min(0.08, (y1 - y0) * 0.24));
    if (sill) f.box(a, x, y1, y1 + high, d - 0.1, d + proud + 0.03, sill, { skip: 'new', low: 0.75 });
  });
}

/** Tall round stone under a column, swelling towards the ground. */
export function tallStone(k, x, z, y0, y1, { r = 0.3, hex = '#a49b8b', n = 8 } = {}) {
  const m = y0 + (y1 - y0) * 0.45;
  k.cyl(x, z, y0 - 0.5, m, r * 1.35, r * 1.12, n, hex, { low: 0.7 }); k.cyl(x, z, m, y1, r * 1.12, r * 0.86, n, hex, { cap: true });
}
