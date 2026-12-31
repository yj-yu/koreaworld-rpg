import assert from 'node:assert/strict';
import test from 'node:test';
import { decode, distance } from '../public/journey/trails/line.js';

// Stay inside one cell for more than a packed run. Later visits travel
// over the same path in both directions, so location alone is ambiguous.
function shuttle(edges) {
  const row = { key: 'shuttle', revision: '1', lat: 36, lon: 127, length: 0 };
  const path = [3600000, 12700000, 0];
  let p = row;
  for (let i = 0; i < edges; ++i) {
    const sign = (i % 160) < 80 ? 1 : -1;
    const q = { lat: p.lat, lon: p.lon + sign / 1e5 };
    row.length += distance(p, q);
    path.push(0, sign, sign);
    p = q;
  }
  return decode(row, { version: 1, key: row.key, revision: row.revision, path, marks: [] });
}

test('run boundaries keep both directions of a repeated footpath reachable', () => {
  for (const n of [63, 64, 65, 129, 3999]) {
    const line = shuttle(n);
    for (let i = n; i > 0; i -= 31) {
      const a = line.points[i - 1], b = line.points[i];
      const at = (a.at + b.at) / 2;
      const pos = line.point(at);
      const hit = line.match(pos, a.at, b.at, at);
      assert.ok(hit.d < 1e-6);
      assert.ok(Math.abs(hit.at - at) < 1e-6);
      assert.ok(Math.abs(hit.height - pos.height) < 1e-6);
      assert.ok(Math.abs(line.match(pos, 0, line.length, at).at - at) < 1e-6);
    }
  }
});

test('a gap between visits is not a member of the earlier cell', () => {
  const line = shuttle(3999);
  const far = { lat: 36.01, lon: 127 };
  assert.equal(line.match(far, 0, line.length), null);
  assert.equal(line.match(line.points[0], line.length + 1, Infinity), null);
  assert.equal(line.match(line.points[0], -10, -1), null);
});
