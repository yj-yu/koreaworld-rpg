// node tests/bus-hold.mjs
import assert from 'node:assert/strict';
import { createBusRiders, createShelterWait, WAIT_HOLDBUS } from '../public/npc/regional-crowd.js';
import { busDwell, nightBus } from '../public/traffic-ext/regional.js';

// Reserve enough time to board even with no crowd nearby. A busy stop
// gets its extra time from the passengers below, not a longer random delay.
for (const [hour, kr, hw, min, max] of [[12, 1, 0, 8, 14], [12, 0, 0, 8, 14], [1, 1, 0, 5, 7], [1, 1, 1, 20, 30]]) {
  nightBus(hour);
  const calls = Array.from({ length: 22 }, (_, slot) => {
    const bus = { hw, slot };
    const stop = { id: 1, kr, krSeed: 37 };
    const dwell = busDwell(bus, stop);
    assert.equal(bus._dw, dwell);
    assert.equal(busDwell(bus, { ...stop, id: 330 }), dwell, 'regional keys survive a graph re-index');
    return dwell;
  });
  assert.deepEqual([Math.min(...calls), Math.max(...calls)], [min, max]);
}
nightBus(12);

// A person who has just joined from a distance cannot catch the bus,
// even if it uses its entire hold. They keep walking to the shelter.
// At the same distance, the time that other riders used also matters.
for (const [x, otherRiders, eligible] of [[-26, 0, false], [-14, 0, true], [-14, 8, false], [-4, 8, true]]) {
  const riders = createBusRiders(), wait = createShelterWait(riders);
  const bus = { slot: 2, active: true, isBus: true, len: 11, spawnN: 1, doorAt: 7, _dw: 8,
    edge: { kr: true, id: 7 }, motion: [0, 0, 8, 12, 0, 0, 0, 0, 1] };
  const ctx = { px: 0, pz: 0, unseen: () => false };
  const stop = [{ x: -2, z: 4, tx: 0, tz: 1 }], person = { x, z: 4, hs0: 0, spd: 1 };
  for (let t = 1; t <= 6; t++) wait.frame(1, t, 18, stop, [], [person], ctx);
  const crowd = Array.from({ length: otherRiders }, (_, i) => ({ x: -10, z: 4 + i, hs0: 3 }));
  riders.frame(.1, 7, [bus], crowd, ctx);
  // Same remaining dwell in both cases, but the second has used its hold.
  bus.motion[2] = 8;
  wait.frame(1, 8, 18, stop, [bus], [person, ...crowd], ctx);
  assert.equal(person._rd, eligible ? 11 : 10);
  if (!eligible) assert.ok(person.st.qk && !person._bus, 'still heads to the shelter');
}

// Keep one person walking towards the door past departure time. Other
// boarders at the same stop have already used some or all of the hold.
for (const seoul of [false, true]) for (const count of [0, 1, 8]) {
  const riders = createBusRiders({ seoul }), wait = createShelterWait(riders, { seoul });
  const bus = { slot: 2, active: true, isBus: true, len: 11, spawnN: 1, doorAt: 7, _dw: 8,
    edge: { kr: !seoul, id: 7 }, motion: [0, 0, 8, 12, 0, 0, 0, 0, 1] };
  const ctx = { px: 0, pz: 0, unseen: () => false };
  const stop = [{ x: -2, z: 4, tx: 0, tz: 1 }];
  const waiting = { x: -3, z: 4, hs0: 0 }, crowd = [waiting];
  for (let t = 1; t <= 6; t++) wait.frame(1, t, 18, stop, [], crowd, ctx);
  assert.equal(waiting._rd, 10);
  for (let i = 0; i < count; i++) crowd.push({ x: -10, z: 4 + i, hs0: 3 });
  riders.frame(.1, 7, [bus], crowd, ctx);
  const initialHold = bus.motion[2] - 8;
  if (!count) assert.equal(initialHold, 0);
  if (count === 1) assert.ok(initialHold > 0 && initialHold < WAIT_HOLDBUS);
  if (count === 8) assert.equal(initialHold, WAIT_HOLDBUS);
  wait.frame(1, 7, 18, stop, [bus], crowd, ctx);
  assert.equal(waiting._rd, 11, 'queue and pavement passengers share the door');
  // Use an uneven step to exercise the final fraction of a second.
  for (let i = 1; i <= 70 && bus.motion[2] > 0; i++) {
    const dt = Math.min(.37, bus.motion[2]);
    bus.motion[2] -= dt; bus.motion[3] -= dt;
    wait.frame(dt, 7 + i * .37, 18, stop, [bus], crowd, ctx);
    assert.ok(bus.motion[3] >= bus.motion[2] + 4 - 1e-8, 'no second call at the same stop');
  }
  assert.equal(bus.motion[2], 0);
  assert.ok(Math.abs(bus._dw - 8 - WAIT_HOLDBUS) < 1e-8, 'one shared extension, including the door clock');
  assert.equal(waiting._rd, 10, 'a missed rider goes back to the queue');

  // A new opening or a new vehicle in the same slot gets its own hold.
  for (const key of ['doorAt', 'spawnN']) {
    bus[key]++;
    bus.motion[2] = bus._dw = 8;
    wait.frame(1, 40, 18, stop, [bus], crowd, ctx);
    bus.motion[2] = .5;
    wait.frame(.1, 41, 18, stop, [bus], crowd, ctx);
    assert.equal(bus.motion[2], 1.5, key);
  }
}
console.log('[PASS] Bus passengers and shelter queues share one bounded hold per call');
