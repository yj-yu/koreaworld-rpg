// No browser or GPU required. Use the game's trimmed Three namespace.
import assert from 'node:assert/strict';
import * as T from '../src/three-ns.js';
import { threshold } from '../public/places/gocheok.js';
import { buildDome } from '../public/places/gocheok-hall.js';
import { layout, seat } from '../public/places/gocheok-seats.js';
import { DECK, PLATE, POLE, blocked, level, locate, point, panels, lifts } from '../public/places/gocheok-plan.js';

const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-5, a + ' vs ' + b);
close(Math.hypot(POLE, POLE), 99);
close(PLATE, 18.44);
close(locate(0, 122).d, 0);
close(level(0, PLATE, 0), 0.254);

// All six independently sloping landing bays work. Approaching underneath,
// outside the landing, or before the landmark is ready does not open the hall.
const pts = Array.from({ length: 7 }, (_, i) => [i * 6, -97 + i * 0.5]);
const site = { x: 12, y: 3, z: 150, nearLoaded: true, plat: [{ pts }] };
for (let i = 0; i < 6; i++) {
  const p = { x: 15 + 6 * i, y: 3 + DECK, z: 52.25 + i * 0.5 };
  close(threshold(site, p).depth, 1);
  assert.ok(!threshold(site, { ...p, y: 3 }));
  assert.ok(!threshold({ ...site, nearLoaded: false }, p));
  assert.ok(!threshold(site, { ...p, z: p.z - 4 }));
}

const rows = layout();
let count = 0;
for (const r of rows) {
  assert.ok(r.pitch >= 0.62);
  for (let j = 0; j < r.count; j++) {
    const a = seat(r, j),
      y = a.y + DECK,
      q = locate(a.x, a.z);
    assert.equal(q.p, r.p);
    close(q.d, r.d);
    close(level(a.x, a.z, y), y);
    assert.ok(blocked(a.x, a.z, y));
    // A person can stand in front of every chair, including ones directly
    // beside the elevator or above another row on an overlapping deck.
    const [x, , z] = point(r.p, q.t, r.d - 0.48, 0);
    assert.ok(!blocked(x, z, y));
    close(level(x, z, y), y);
    count++;
  }
}
assert.equal(count, 16601);

let y = DECK;
for (let i = 0; i < 3150; i++) {
  const z = -36 + i * 0.05;
  assert.ok(!blocked(0, z, y), 'centre stair to outfield ' + z);
  const h = level(0, z, y);
  assert.ok(Math.abs(h - y) < 0.25, 'no gap or high step at ' + z);
  y = h;
}
assert.ok(blocked(0, 122.1, 0));
assert.ok(blocked(0, -43, DECK));
for (const p of panels) {
  for (const [d, y] of [
    [15, DECK],
    [23.5, 20.8],
  ]) {
    if (y > DECK ? !p.upper : p.eye) continue;
    for (let i = 1; i < 20; i++) {
      const [x, , z] = point(p, i / 20, d, 0);
      close(level(x, z, y), y);
      assert.ok(!blocked(x, z, y), 'aisle ' + p.i + ' on ' + y);
    }
  }
}

// Skip texture painting only. Check actual GPU instances, near detail,
// seated view, stand-up recovery and both directions of each lift.
const doc = globalThis.document;
try {
  globalThis.document = { createElement: () => ({ getContext: () => null }) };
  const st = { mode: 'walk', camDist: 4, camYaw: Math.PI, camPitch: 0.16 };
  let pose, move;
  const H = {
    K: { closed: false },
    origin: { x: 0, z: 0 },
    offer(out, q) {
      out.push(q);
    },
    move(...args) {
      move = args;
    },
    pose(a, p) {
      pose = { a, ...p };
      st.pos = { ...a };
    },
  };
  const hall = buildDome(T, { low: true }, () => H, st);
  let instances = 0;
  hall.group.traverse((m) => {
    if (m.name.startsWith('gocheok-seats-')) {
      assert.ok(m.isInstancedMesh);
      instances += m.count;
    }
    if (m.geometry) {
      m.geometry.computeBoundingSphere();
      assert.ok(Number.isFinite(m.geometry.boundingSphere.radius), m.name);
    }
  });
  assert.equal(instances, count);
  const chair = hall.group.getObjectByName('gocheok-seats-0-low');
  hall.tick(0.1, { x: 0, y: -DECK, z: 60 });
  const far = chair.geometry.index.count;
  const pos = { x: 1.1, z: -23.26 };
  pos.y = hall.floor(pos.x, pos.z, 0);
  hall.tick(0.1, pos);
  assert.ok(chair.geometry.index.count > far);
  const prompts = [];
  hall.near(pos, prompts);
  prompts.find((o) => o.label.includes('앉기')).run();
  assert.ok(pose.seat && st.camDist < 0.45);
  pose.onEnd();
  assert.deepEqual(move, [pos.x, pos.z, pos.y]);
  assert.equal(st.camDist, 4);
  move = null;
  prompts.find((o) => o.label.includes('앉기')).run();
  st.pos.z += 900;
  pose.onEnd();
  assert.equal(move, null, 'standing during a jump must preserve the destination');
  for (const lift of lifts) {
    const lower = [],
      upper = [];
    hall.near({ ...lift, y: 0 }, lower);
    lower.find((o) => o.x === lift.x).run();
    const [x, z, y] = move;
    assert.ok(!hall.hit(x, z, y));
    close(hall.floor(x, z, y), y);
    hall.near({ x, z, y }, upper);
    upper.find((o) => o.x === x).run();
    assert.deepEqual(move, [lift.x, lift.z, 0, 0]);
  }
  hall.dispose();
} finally {
  globalThis.document = doc;
}
console.log('[PASS] Gocheok six entrances, 16601 seats, aisle access, lifts, field, sitting and standing');
