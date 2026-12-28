// Slot order is part of the simulation: companions and taxi callbacks
// refer to slots, not to the index in a compacted list.
import assert from 'node:assert/strict';
import { createAmbientSim, ambRand } from '../public/npc/ambient-crowd.js';

function street(z) {
  return {
    x: 0, z, p: [-230, z, 0, z, 230, z], u: [0, 230, 460], l: 460,
    c: 2, v: 1, zn: 'commercial', tx: 0, tz: 0, y0: 0, y1: 0, n0: [], n1: []
  };
}
function environment() {
  return {
    nets: [{ chs: [-60, -20, 20, 60].map(street) }], px: 0, pz: 0,
    pairs: .3, ground: (x, z) => (x + z) / 200, density: () => .03,
    ok: () => true, walk: () => true, seen: () => false
  };
}

function bounds(sim) {
  const { ch, tail } = sim;
  assert.equal(sim.slotEnd, ch.findLastIndex(Boolean) + 1);
  assert.equal(sim.tailEnd, tail.tc.findLastIndex(Boolean) + 1);
  assert.equal(sim.live, ch.filter(Boolean).length);
  assert.equal(tail.live, tail.tc.filter(Boolean).length);
  for (let b = 0; b < sim.tailEnd; b++) {
    if (!tail.tc[b] || tail.tlead[b] < 0) continue;
    assert.ok(tail.tc[tail.tlead[b]], 'a companion cannot outlive its leader');
  }
}

const crowd = createAmbientSim(900, ambRand(302), 800);
const env = environment();
const tick = () => crowd.frame(1 / 30, env);
tick();
bounds(crowd);
assert.ok(crowd.slotEnd > 4 && crowd.slotEnd < 80);
assert.ok(crowd.tailEnd > 4 && crowd.tailEnd < 80);

// A taxi picks up someone in the middle. No slot above it moves, and
// the final walker must keep stepping even when live < slotEnd.
const last = crowd.slotEnd - 1;
const seed = crowd.seed[last];
crowd.board(1);
assert.equal(crowd.slotEnd, last + 1);
assert.equal(crowd.seed[last], seed);
bounds(crowd);
crowd.board(last);
assert.equal(crowd.slotEnd, last);
tick();
bounds(crowd);
assert.ok(crowd.ch[1], 'the first vacant slot is reused');

let gaps = 0;
for (let f = 0; f < 1800; f++) {
  env.px = Math.sin(f * .005) * 130;
  env.netsChanged = f % 150 === 0;
  env.tcap = f % 300 < 150 ? 45 : 160;
  env.density = () => f % 300 < 150 ? .04 : .32;
  tick();
  if (f % 10 === 0) bounds(crowd);
  if (crowd.tailEnd > crowd.tail.live) gaps++;
}
assert.ok(gaps > 0, 'the outer pool had holes during the walk');
assert.ok(crowd.stats.handIn && crowd.stats.handOut, 'both handoff directions were exercised');
crowd.clear();
bounds(crowd);
assert.equal(crowd.slotEnd + crowd.tailEnd, 0);
tick();
bounds(crowd);
assert.ok(crowd.slotEnd && crowd.tailEnd, 'both pools refill after clear');
console.log('[PASS] sparse walker slots, companion links, handoffs and clear');
