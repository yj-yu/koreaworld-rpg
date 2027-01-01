import assert from 'node:assert/strict';
import { ferryCabin } from '../public/traffic-ext/coastal-ferry-cabin.js';
import { createSolids, SHAPES } from '../public/traffic-ext/moving-solids.js';

// Use the exact same prism tests with unbounded boxes as a reference.
// Include a tilted deck, quarter turn and a camera crossing both sides of the ship.
function compare(parts, dynamic = false) {
  const fast = createSolids(), full = createSolids();
  const a = fast.add(dynamic ? [] : parts), b = full.add(dynamic ? [] : parts);
  if (dynamic) {
    for (const body of [a, b]) {
      body.parts.push(...parts);
      body.reach = 30;
    }
  } else {
    let reach = 0;
    for (const [i, part] of parts.entries()) {
      const x = part.pts.map(p => p[0]), z = part.pts.map(p => p[1]);
      const bounds = [Math.min(...x) - .01, Math.max(...x) + .01, Math.min(...z) - .01, Math.max(...z) + .01];
      assert.deepEqual(a.near.subarray(4 * i, 4 * i + 4), Float32Array.from(bounds));
      for (const p of part.pts) reach = Math.max(reach, Math.hypot(...p));
      b.near.set([-Infinity, Infinity, -Infinity, Infinity], i * 4);
    }
    assert.equal(a.reach, reach);
  }
  let ceilings = 0, walls = 0;
  for (const yaw of [0, Math.PI / 2, -2.73]) {
    const pose = [66670, .14, 313870, Math.sin(yaw), Math.cos(yaw), .03, -.02];
    fast.move(a, ...pose);
    full.move(b, ...pose);
    for (let i = 0; i < 384; i++) {
      const side = (i % 17 - 8) * .58, along = i * 7 % 43 - 21;
      const p = fast.place(a, [side, [1.7, 4.5, 7.3, 9.9][i % 4], along]);
      const q = fast.place(a, [-side, p.y % 6, -along]);
      const ray = [p, q.x - p.x, q.y - p.y, q.z - p.z];
      const up = [p.x, p.z, p.y, p.y + 3];
      const sight = fast.sight(...ray), ceil = fast.ceil(...up);
      assert.equal(sight, full.sight(...ray));
      assert.equal(ceil, full.ceil(...up));
      assert.equal(fast.top(p.x, p.z, p.y), full.top(p.x, p.z, p.y));
      if (sight < 1) walls++;
      if (Number.isFinite(ceil)) ceilings++;
    }
  }
  assert.ok(walls && ceilings);
}
compare(ferryCabin().parts);
compare(SHAPES.carFerry);
compare([{ pts: [[-1, -4], [1, -4], [1, 4], [-1, 4]], low: 2, top: 4 }], true);
