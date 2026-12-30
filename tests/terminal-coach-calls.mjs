// The same stop can host the end of one service and the start of another.
// Use a published terminal coordinate and model only the last 100 m of road.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createTerminals, STAND, ALIGHT } from '../public/traffic-ext/terminals.js';
import { createTerminalFlow } from '../public/npc/regional-crowd.js';

const index = JSON.parse(readFileSync(new URL('../public/bus/coach/index.json', import.meta.url)));
const destination = index.s.findIndex(([name]) => name === '동대구');
assert.ok(index.r.some(([, , stops]) => stops.at(-1) === destination));
const [name, x, z] = index.s[destination];

function fixture(real = true) {
  const scene = { userData: {} }, bay = createTerminals(), flow = createTerminalFlow();
  const edge = { ts: 50, tn: name, pts: [x - 50, z, x + 50, z], w: 8 };
  const plan = () => bay.plan([edge], 0, real ? new Map([[edge, { s: 50, name }]]) : null);
  const coach = {
    active: true, spawnN: 1, edge, len: 12, maxSpeed: 22,
    motion: [50, 0, 0, 0, x, 0, z, 1, 0]
  };
  const crowd = Array.from({ length: 22 }, (_, i) => ({ x: x + 24 + i, z, y: 0, ab: 0 }));
  const ctx = { px: x, pz: z, unseen: () => true };
  let last = 0;
  function tick(now, hour = 12, px = x) {
    ctx.px = px;
    bay.update(now, hour, px, z, scene);
    flow.frame(now - last, now, scene.userData.tb, crowd, ctx);
    last = now;
  }
  plan();
  tick(0);
  const arrive = (now, takes = true, drops = true) => bay.dwell(coach, edge, now, { takes, drops });
  return { scene, bay, flow, edge, coach, crowd, plan, arrive, tick };
}

{
  const { bay, edge, coach, flow, tick, arrive, plan } = fixture();
  assert.equal(arrive(0), STAND);
  tick(0);
  const call = bay.bays.get(edge).coach;
  plan();
  assert.equal(bay.bays.get(edge).coach, call);
  tick(2);
  assert.equal(flow.stats.alighted, 1);
  tick(2.1, 12, x + 2000);
  tick(2.2);
  tick(8);
  assert.equal(flow.stats.alighted, 1, 'returning to the same arrival cannot replay it');
  coach.spawnN++;
  tick(STAND);
  assert.equal(bay.stats.departures, 0, 'a recycled slot did not make a departure');
  assert.deepEqual(flow.stats.departures, []);
  assert.equal(bay.bays.get(edge).coach, null);
  assert.equal(bay.bays.get(edge).clearing, null);
}

{
  const { flow, arrive, tick, crowd } = fixture();
  arrive(0, true, false);
  tick(19);
  const passenger = crowd.find(a => a._rd === 7);
  assert.ok(passenger);
  passenger.ab = 1;
  tick(20);
  tick(STAND);
  assert.equal(flow.stats.boarded, 1);
  assert.deepEqual(flow.stats.departures, [1], 'completed departures retain their own passenger count');
}

{
  const { flow, arrive, tick, coach, crowd } = fixture();
  arrive(0);
  tick(0);
  // Reuse both the bus object and the bay before the next frame. The old
  // alighting timers must never open doors on this origin-only service.
  coach.spawnN++;
  arrive(.2, true, false);
  tick(.2);
  tick(13);
  assert.equal(flow.stats.alighted, 0);
  tick(20);
  const front = crowd.find(a => a._rd === 7);
  assert.ok(front?.st.h, 'the next service opens for boarding');
  coach.spawnN++;
  arrive(20.1, false, true);
  tick(20.1);
  assert.equal(front._rd, 6, 'pending boarder returns to the queue');
  assert.ok(!front.st.h);
  tick(22.2);
  assert.equal(flow.stats.alighted, 1);
  assert.equal(flow.stats.boarded, 0);
}

{
  const { flow, arrive, tick, scene, crowd } = fixture();
  tick(8, 23.49);
  assert.deepEqual(flow.queues, [1]);
  arrive(8);
  tick(8, 23.49);
  tick(10, 23.5);
  const [closing] = scene.userData.tb;
  assert.ok(closing?.drops && !closing.takes, 'finish unloading across closing time');
  assert.equal(closing.tLeft, -1);
  assert.equal(flow.stats.alighted, 1);
  assert.deepEqual(flow.queues, [0]);
  tick(31, 23.51);
  assert.equal(flow.stats.boarded, 0);
  assert.ok(!crowd.some(a => a._rd === 6 || a._rd === 7));
  tick(8 + STAND, 23.52);
  assert.deepEqual(scene.userData.tb, []);
  tick(400, 2);
  tick(600, 2);
  assert.equal(flow.walking, 0);
  assert.equal(flow.pool, 0);
  assert.ok(crowd.every(a => !a._rb && !a._rd && !a.ab));
}

{
  const { tick, arrive, scene, flow } = fixture(false);
  tick(3, 23.6);
  assert.equal(arrive(3), ALIGHT);
  tick(3, 23.6);
  assert.equal(scene.userData.tb[0].takes, false);
  tick(3 + ALIGHT, 0);
  assert.deepEqual(scene.userData.tb, []);
  assert.equal(flow.stats.alighted, 0, 'late ticks cannot unload an absent coach');
}

{
  const { tick, arrive, flow } = fixture();
  arrive(0);
  tick(STAND - 1);
  tick(STAND);
  tick(STAND + 12);
  assert.equal(flow.stats.alighted, 0, 'walking up late does not repeat the arrival');
}
console.log('[PASS] Dongdaegu coach identity, closing time, boarding and delayed exits');
