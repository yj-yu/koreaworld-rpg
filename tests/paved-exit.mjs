// Only a verified, empty footway may replace the first half-step on exit.
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { createDoorway } from '../public/interact/doorway.js';

const D = { createElement: () => ({ style: {} }), body: { prepend() {} } };
async function leave({ fps = 60, door = true, blocked, lane, kind = 2, floor = .235, level = floor, riding = false } = {}) {
  const keys = new Set(), pos = new Vector3(-.22, floor, 1.12);
  const st = { mode: 'walk', pos, yaw: 0, camYaw: 0, camPitch: .15, camDist: 3 };
  const g = { keys, surfaceAt: (_, z) => z < .64 ? 0 : level,
    traffic: () => ({ riding }), coll: {
      kindAt: () => kind, push: p => blocked && p.z === .74,
      inTrafficLane: (_, z) => lane === z,
    } };
  const leaf = { take: () => true, at: (x,z) => ({ x:-x, z }),
    shut() {}, swing() {}, handle: () => null };
  globalThis.__storefronts = { sillAt: () => door && ({ y:.253, lintel:2.31 }) };
  const guided = createDoorway({ D, st, g, leaf, getGame: () => g });
  const done = guided.stepOut({ leaf: true, door: { x:0, z:0 }, nx:0, nz:1, heading:0 });
  const first = pos.z;
  let jump = Math.abs(pos.y - floor);
  for (let n = 0; n < fps * 3; n++) {
    const last = pos.y;
    if (!guided.step(1 / fps)) break;
    jump = Math.max(jump, Math.abs(pos.y - last));
  }
  await done;
  return { first, final:pos.z, jump };
}

const saved = globalThis.__storefronts;
try {
  for (const fps of [15,60,120]) {
    const q = await leave({ fps });
    assert.equal(q.first, .74);
    assert.equal(q.jump, 0);
    assert.ok(Math.abs(q.final - 2.2) < .1, 'same destination as the old half-step');
  }
  for (const o of [{door:false}, {blocked:true}, {lane:.74}, {lane:.74+.85}, {kind:1}, {kind:0}, {floor:.14}, {level:.37}])
    assert.equal((await leave(o)).first, .5);
  assert.equal((await leave({lane:.5})).first, 1.12);
  assert.equal((await leave({riding:true})).first, 1.12);
} finally {
  if (saved === undefined) delete globalThis.__storefronts;
  else globalThis.__storefronts = saved;
}
console.log('[PASS] Paved shop exit, blocked start, traffic and ordinary thresholds');
