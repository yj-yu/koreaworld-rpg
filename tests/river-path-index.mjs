import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { make } from '../public/props/river-parks.js';

const json = file => JSON.parse(readFileSync(new URL('../public/' + file, import.meta.url)));
const parks = json('props/river-parks.json'), bike = json('traffic-ext/bike-paths.json');
const layer = make({});
const { lines, onPath, onProm } = layer.prepare(parks, bike);

// An independent reference: group segments by x alone, then test the exact
// projected distance. This does not depend on 50 m cells or their order.
function checkPaths(paths, query, allowSkip) {
  const columns = new Map();
  const column = x => Math.floor(x / 123);
  let tested = 0, hits = 0;
  paths.forEach(({ P, hw }, line) => {
    for (let i = 1; i < P.length; i++) {
      const [x, z] = P[i - 1], [u, v] = P[i];
      const s = { x, z, dx: u - x, dz: v - z, hw, line };
      for (let j = column(Math.min(x, u) - hw - 4); j <= column(Math.max(x, u) + hw + 4); j++) {
        if (!columns.has(j)) columns.set(j, []);
        columns.get(j).push(s);
      }
    }
  });
  function probe(x, z, pad, skip) {
    const expected = (columns.get(column(x)) || []).some(s => {
      if (s.line === skip) return false;
      const a = x - s.x, b = z - s.z, len = s.dx ** 2 + s.dz ** 2;
      const t = len ? Math.min(1, Math.max(0, (a * s.dx + b * s.dz) / len)) : 0;
      return Math.hypot(a - t * s.dx, b - t * s.dz) < s.hw + pad;
    });
    assert.equal(query(x, z, pad, skip), expected, 'exclusion at ' + x + ',' + z);
    tested++;
    if (expected) hits++;
  }
  paths.forEach(({ P, hw }, line) => {
    for (let i = 1; i < P.length; i++) {
      const [x, z] = P[i - 1], [u, v] = P[i], dx = u - x, dz = v - z;
      const len = Math.hypot(dx, dz) || 1;
      probe(x, z, 0, -1);
      if (allowSkip) probe(u, v, 0.3, line);
      const pad = allowSkip ? 0.3 : 0;
      for (const d of [hw + pad - 1e-6, hw + pad + 1e-6, -hw - pad - 4]) {
        probe((x + u) / 2 - d * dz / len, (z + v) / 2 + d * dx / len, pad, -1);
      }
    }
  });
  assert.ok(hits > 0 && hits < tested);
  console.log({ paths: paths.length, tested, hits });
}
checkPaths(lines, onPath, true);
checkPaths(bike.rivers.flatMap(r => r.paths.map(points => ({
  P: Array.from({ length: points.length / 2 }, (_, i) => points.slice(2 * i, 2 * i + 2)),
  hw: 3.5,
}))), onProm, false);

const fixture = paths => ({ rivers: [{ paths, id: 'crossing', fitness: [], benches: [] }] });
const { onPath: at } = layer.prepare(fixture([
  { pts: [-50, -150, -50, 50], w: 2 },
  { pts: [-100, -50, 50, -50], w: 4 },
  { pts: [50, -100, 50, -100], w: 1 },
]));
assert.ok(at(-50, -50, 0, 1), 'skip the newest entry and still find the earlier crossing');
assert.ok(at(-50, -50, 0, 0));
assert.ok(!at(-50, -75, 0, 0));
assert.ok(!at(-51, -75, 0), 'exactly half width is outside');
assert.ok(at(50, -100, 0), 'zero length segment');
assert.ok(!layer.prepare(fixture([])).onProm(0, 0));

// A dense chain must not truncate either its offset or its vertex index to 16 bits.
const repeated = Array(65537 * 2).fill(25);
repeated.push(45, 25);
const dense = layer.prepare(fixture([{ pts: [11, 25, 11, 25], w: 1 }, { pts: repeated, w: 1 }]));
assert.ok(dense.onPath(45, 25, 0));
assert.ok(dense.onPath(11, 25, 0));
assert.ok(!dense.onPath(11, 25, 0, 0));
console.log('River path exclusion index OK');
