// Reproduce the old geometric sampling order independently, including
// the edges of broad roofs. Terrain and obstacle reads can stop early.
import assert from 'node:assert/strict';
import { everyProbe, probes, inMarsh, MARSH } from '../public/nature/farmland-plan.js';

function expected(p) {
  const n = Math.max(1, Math.round(p.l / 12));
  const rotation = Math.cos(p.yaw), tilt = Math.sin(p.yaw);
  const out = [];
  for (let i = 0; i <= n; i++) {
    const u = (i / n - .5) * p.l * .98;
    for (const v of p.w > 4 ? [-.42, 0, .42] : [0]) {
      out.push([p.x + rotation * u + tilt * v * p.w, p.z - tilt * u + rotation * v * p.w]);
    }
  }
  return out;
}

let points = 0;
for (const w of [.7, 4, 4.01, 12]) for (const l of [1, 12, 18, 39, 80, 150, 212]) {
  for (const yaw of [0, Math.PI / 2, -Math.PI / 3, .078]) {
    const p = { x: -38.5, z: 171123, w, l, yaw };
    const want = expected(p);
    assert.deepEqual(probes(p), want);
    for (const stop of [0, Math.floor(want.length / 2), want.length - 1, want.length]) {
      let seen = 0;
      const ok = everyProbe(p, (x, z, piece) => {
        assert.equal(piece, p);
        assert.deepEqual([x, z], want[seen]);
        return seen++ !== stop;
      });
      assert.equal(ok, stop === want.length);
      assert.equal(seen, Math.min(stop + 1, want.length));
      points += seen;
    }
  }
}
for (const [x, z, right, bottom] of MARSH) {
  for (const a of [x, (right + x) / 2, right]) for (const b of [z, (bottom + z) / 2, bottom]) {
    assert.equal(inMarsh(a, b), MARSH.some(([l, t, r, d]) => l < a && a < r && t < b && b < d));
  }
}
console.log(points, 'farm samples match, including early exits');
