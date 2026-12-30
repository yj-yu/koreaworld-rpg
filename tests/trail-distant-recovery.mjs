import assert from 'node:assert/strict';
import { distance } from '../public/journey/trails/line.js';
import { recovery } from '../public/journey/trails/guidance.js';

// Walk the same short path out and back. No nearby grid result is
// available when the player is several hundred metres away.
function outAndBack(lat, lon, dy, dx) {
  const points = [];
  let at = 0;
  for (const i of [-3, -1, 1, 3, 1, -1, -3]) {
    const p = { lat: lat + i * dy, lon: lon + i * dx };
    if (points.length) at += distance(points.at(-1), p);
    points.push({ ...p, at });
  }
  return { points, match: () => null, point: () => points.at(-1) };
}

for (const lat of [32.01, 33.25, 37.5, 38.99]) {
  for (const vertical of [true, false]) {
    const line = outAndBack(lat, 127, vertical ? .0003 : 0, vertical ? 0 : .0003);
    const end = line.points.at(-1).at;
    for (const offset of [-.003, .003]) {
      const pos = vertical ? { lat, lon: 127 + offset } : { lat: lat + offset, lon: 127 };
      const result = recovery(line, end, pos);
      // The perpendicular falls inside an edge, equally close on both
      // visits. Return to the later visit to minimise retracing.
      assert.ok(Math.abs(result.nearest.at - end * .75) < .001);
      assert.ok(Math.abs(result.gap - distance(pos, { lat, lon: 127 })) < .001);
      assert.ok(result.gap < result.direct);
    }
  }
}
