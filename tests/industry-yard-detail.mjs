// Geometry at actual yard sizes. Inspect moving geometry separately from the fixed legs.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PLACES } from '../public/industry/places.js';
import { sculptPiece } from '../public/industry/shapes.js';

function vertices(g, part) {
  const [start, end] = g.runs.find(([, , id]) => id === part);
  return Array.from({ length: end - start }, (_, i) => g.p.subarray(3 * (start + i), 3 * (start + i + 1)));
}

const sites = PLACES.filter(([id]) => id.endsWith('-yard'));
const seen = new Set();
for (const [id] of sites) {
  const { p } = JSON.parse(readFileSync(new URL(`../public/data/industry/${id}.json`, import.meta.url)));
  for (const [kind, , , , ...a] of p) {
    if (seen.has(kind + a)) continue;
    seen.add(kind + a);
    for (const lod of [0, 1, 2]) {
      const g = sculptPiece(kind, a, lod);
      assert(g.n > 0 && g.p.every(Number.isFinite));
      assert(g.n / 3 <= (lod ? 3000 : 480), `${kind} detail budget`);
      if (kind === 'jib') {
        // The coloured jib itself reaches the stay. A cable alone cannot support the hook.
        const tip = vertices(g, 1).filter(([, y, z]) => y > a[0] + a[1] * 0.62 - 2 && z > a[1] * 0.78 - 2);
        assert(tip.some(([x]) => Math.abs(x) > 0.9), 'boom reaches the sheave at every distance');
      }
      if (kind === 'goliath') {
        const upper = vertices(g, 1);
        const lower = vertices(g, 2);
        const ceiling = Math.max(...lower.map(([, y]) => y));
        const edge = Math.max(...lower.map(([, , z]) => Math.abs(z)));
        assert(upper.some(([, y]) => y > ceiling + 4));
        assert(upper.every(([, y, z]) => y > ceiling || Math.abs(z) > edge), 'upper falls clear the lower carriage at crossover');
      }
      if (kind === 'ship' && a[4] >= 2) {
        const z = a[1] * 0.497;
        let closed = false;
        for (let i = 0; i < g.p.length; i += 9)
          if ([2, 5, 8].every(j => Math.abs(g.p[i + j] - z) < 0.001) && g.v[(i / 3) * 4 + 2] > 120) closed = true;
        assert(closed, 'outward face across the last bow station');
      }
    }
  }
}
assert(sites.length >= 7);
console.log(`[OK] ${sites.length} shipyards, ${seen.size} unique shapes at all three distances`);
