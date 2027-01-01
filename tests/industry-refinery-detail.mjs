// Refinery access and roof geometry at the actual sizes of the four complexes.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { sculptPiece } from '../public/industry/shapes.js';

const sizes = new Map();
for (const site of ['ulsan', 'onsan', 'yeosu', 'daesan']) {
  const { p } = JSON.parse(readFileSync(`public/data/industry/${site}-petro.json`, 'utf8'));
  for (const [kind, , , , ...args] of p)
    if (['sphere', 'tank', 'cooler'].includes(kind)) sizes.set(kind + args, [kind, args]);
}
assert(sizes.size >= 12);
for (const [kind, args] of sizes.values()) {
  const [d, h, open] = args,
    r = d / 2;
  for (const lod of [0, 1, 2]) {
    const g = sculptPiece(kind, args, lod),
      vertices = Array.from({ length: g.n }, (_, i) => g.p.subarray(3 * i, 3 * i + 3));
    assert(g.p.every(Number.isFinite));
    if (kind === 'tank' && open) {
      // Seen from above, the roof must span the complete shell at every
      // distance. A ring of daylight used to show through to the ground.
      const n = [8, 14, 26][lod];
      let area = 0;
      for (let i = 0; i < g.n; i += 3) {
        const [a, b, c] = vertices.slice(i, i + 3);
        if ([a, b, c].every(([x, y, z]) => y >= h - 2.11 && y <= h - 1.89 && Math.hypot(x, z) <= r + 0.001))
          area += ((b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2])) / 2;
      }
      assert(Math.abs(area - (n * r * r * Math.sin((2 * Math.PI) / n)) / 2) < 0.01, `deck ${d}, LOD ${lod}`);
    }
    if (lod !== 2) continue;
    if (kind === 'sphere') {
      // The upper flight returns to the central platform instead of stopping
      // a full radius away in midair.
      assert(vertices.some(([x, y, z]) => y > d + 2.65 && Math.hypot(x, z) > 1.5 && Math.hypot(x, z) < r * 0.65));
      assert(g.n / 3 <= 612);
    }
    if (kind === 'cooler') {
      for (let i = 0; i < d; i++) {
        const centre = (i + 0.5 - d / 2) * 13;
        assert(vertices.some(([x, y, z]) => y > 11 && y < 13 && Math.abs(x) < 1 && Math.abs(z - centre) < 1), 'each cell has a fan hub');
      }
      assert(g.n / 3 <= 10 + d * 192);
    }
    if (kind === 'tank') assert(g.n / 3 <= (open ? (h === 16 ? 496 : 448) : h === 11 ? 372 : 396));
  }
}
