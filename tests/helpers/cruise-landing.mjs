// Walk the relocated cruise berth on the rendered tile in each terrain
// mode. Exercise the real deck, ramp, open boarding gate and gangway.
import assert from 'node:assert/strict';
import { PORTS } from '../../public/harbours/ports.js';
import { LANES } from '../../public/harbours/lanes.js';
import { plan, solids, world, inside } from '../../public/harbours/quay.js';
import { SHAPES, createSolids } from '../../public/traffic-ext/moving-solids.js';
import { sampleTri } from '../../src/streamer.js';

export async function checkLanding(terrain) {
  const { at, ship } = PORTS.cbusan;
  const { f } = LANES.cbusan;
  const door = SHAPES.cruiseShip?.doors?.[0] ?? { x: 20.7, z: 50, y: 6.6, w: 2.4 };
  const t = await terrain.fullTile(...at.map(v => Math.floor(v / 1000)));
  function height(x, z) {
    return sampleTri(t.heights, t.n, t.n, t.x0, t.z0, t.cell, x, z, t.cover);
  }
  function cover(x, z) {
    const i = Math.round((x - t.x0) / t.cell), j = Math.round((z - t.z0) / t.cell);
    assert.ok(i >= 0 && i < t.n && j >= 0 && j < t.n, 'Landing outside tile');
    return t.cover[j * t.n + i];
  }
  const q = plan({ at, f, yaw: f, door, ship }, height, cover);
  assert.ok(q?.ramp, 'Busan terminal must have a shore ramp');
  const { ramp, back, gang } = q;
  const S = createSolids(), parts = solids(q);
  for (const list of [parts.main, parts.cross, parts.gang]) {
    if (!list.length) continue;
    const body = S.add(list);
    const [s, c] = list === parts.main ? [q.s, q.c] : [q.c, -q.s];
    S.move(body, q.x, 0, q.z, s, c);
  }
  const shore = back + ramp.run + 2;
  for (let i = 0; i <= 6; i++) {
    assert.notEqual(cover(...world(q, back + ramp.run + i, ramp.z)), 3, 'Dry apron beyond ramp');
  }
  const way = [
    [shore, ramp.z], [back - 1.5, ramp.z], [back - 1.5, gang.z],
    [gang.x1 + 2, gang.z], [gang.x0 + .5, gang.z],
  ];
  const doorEnd = world(q, gang.x0, gang.z);
  const u = at[0] + q.s * door.z + q.c * door.x;
  const v = at[1] + q.c * door.z - q.s * door.x;
  assert.ok(Math.hypot(u - doorEnd[0], v - doorEnd[1]) < .01);
  let [x, z] = way[0], y = height(...world(q, x, z));
  function walk(points) {
    for (const [a, b] of points) {
      let steps = 0;
      while (Math.hypot(x - a, z - b) > .08) {
        assert.ok(++steps <= 2000, 'Blocked near ' + [x, z]);
        const step = .06 / Math.hypot(x - a, z - b);
        const [X, Z] = world(q, x + (a - x) * step, z + (b - z) * step);
        const p = { x: X, z: Z };
        S.push(p, .3, y + .45, y + .45, {});
        [x, z] = inside(q, p.x, p.z);
        const next = Math.max(height(p.x, p.z), S.top(p.x, p.z, y + .45) ?? -Infinity);
        assert.ok(Math.abs(next - y) <= .45, 'Unwalkable step at ' + [x, z]);
        y = next;
      }
    }
  }
  walk(way);
  assert.ok(Math.abs(y - door.y) < .4, 'Reach door height');
  walk(way.reverse());
  assert.ok(Math.abs(y - height(...world(q, x, z))) < .1, 'Back on shore');
  console.log('Busan cruise terminal walk passed, shore at', q.shore, 'm');
}
