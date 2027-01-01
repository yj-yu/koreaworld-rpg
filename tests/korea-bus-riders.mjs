// Regional bus riders (public/npc/regional-crowd.js createBusRiders): citizens near the front door of a dwelling regional bus walk to it
// and are hidden there (boarded); riders step out of the rear door and walk off; borrowed citizens get their own place back later.
// Node drives the module with a fake bus and crowd and plays the npc.js target walk (a.st with h hides on arrival) in a few lines.
// Run: node tests/korea-bus-riders.mjs
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const W = fileURLToPath(new URL('..', import.meta.url));
const { createBusRiders } = await import('../public/npc/regional-crowd.js');

// a bus heading +z (forward (0, 1), right of travel (-1, 0)), 11 m long, dwelling at the origin; the kerb is at x < -1.25
const bus = (dw = 9) => ({ isBus: true, active: true, slot: 2, len: 11, _dw: 9, edge: { kr: 1, id: 7 }, motion: [0, 0, dw, 0, 0, 0, 0, 0, 1] });
const mk = (i, x, z, o = {}) => ({ x, z, y: 0, yaw: 0, pts: [x, z, x, z + 10], vi: 0, d: 1, wt: 0, ab: 0, st: 0, hs0: i * 3, activity: 'walk', ...o });
// npc.js: walk to a.st at 1.4 m/s, hide on arrival when st.h; plain walkers move along +z
const step = (crowd, dt) => { for (const a of crowd) { if (a.ab) continue; if (a.st) { const dx = a.st.x - a.x, dz = a.st.z - a.z, r = Math.hypot(dx, dz), s = Math.min(r, 1.4 * dt); if (r > .15) { a.x += dx / r * s; a.z += dz / r * s; } else if (a.st.h) a.ab = 1; } else if (!(a.wt > 0)) a.z += 1.2 * dt; } };

// 1) boarding at the front door: queue first, about 7 in 10 board, at most 6
{
  const R = createBusRiders(), b = bus(), seen = { v: true };
  const queue = [0, 1, 2, 3].map(i => mk(i, -3 - i * .8, 4, { activity: 'commute_transit', wt: 1e9 }));
  const walkers = [4, 5, 6, 7, 8, 9, 10, 11].map(i => mk(i, -4, -6 + i));
  const far = mk(20, -30, 0), crowd = [...queue, ...walkers, far], ctx = { unseen: () => !seen.v, px: 0, pz: 0 };
  let t = 0;
  for (; t < 9; t += .1) { b.motion[2] = Math.max(0, 9 - t); R.frame(.1, t, [b], crowd, ctx); step(crowd, .1); }
  b.motion[2] = 0; R.frame(.1, t, [b], crowd, ctx);
  const [nb, , near, q] = R.stats.perCall[0], hidden = crowd.filter(a => a.ab);
  assert.equal(R.stats.calls, 1, 'one stop call');
  assert.ok(near >= 8 && q === 4, `citizens near the door counted (${near}, queue ${q})`);
  assert.ok(nb >= 3 && nb <= 6 && nb === R.stats.board, `boardings ${nb} in 3..6`);
  assert.equal(hidden.length, nb, 'every boarder is hidden, nobody else');
  assert.ok(!far.ab && !far._rd, 'a citizen 30 m away does not board');
  assert.ok(queue.filter(a => a.ab).length >= Math.min(nb, 3), 'the queue boards first');
  for (const a of hidden) assert.ok(Math.hypot(a.x - -.7, a.z - 4.2805) < .3, 'hidden only after stepping in through the front door');
  // given back once out of view and 30 s later, at their own place with their own wait
  seen.v = false;
  for (let k = 0; k < 40; k++) R.frame(1, t + k, [], crowd, ctx);
  assert.ok(crowd.every(a => !a.ab && !a._rd && !a._rb), 'all boarders given back');
  assert.ok(queue.every(a => a.wt === 1e9 && a.x <= -3 && a.z === 4), 'queue refilled where it stood');
  console.log(`[PASS] 1. boarding: ${nb} of ${near} near the door (queue ${q}), hidden at the door, given back after 30 s out of view`);
}

// 2) alighting: riders that boarded earlier step out of the rear door one by one and walk off
{
  const R = createBusRiders(), ctx = { unseen: () => true, px: 0, pz: 0 };
  const crowd = [0, 1, 2, 3, 4, 5].map(i => mk(i, -60 - i, 50));
  let calls = 0, out = 0, t = 0;
  for (let k = 0; k < 8; k++) {
    const b = bus(); b.slot = k; calls++;
    for (let s = 0; s < 9; s += .1, t += .1) { b.motion[2] = 9 - s; R.frame(.1, t, [b], crowd, ctx); for (const a of crowd) if (a._rd === 2 && !a.ab && Math.hypot(a.x - -.75, a.z - -.1515) < .3) out++; step(crowd, .1); }
    b.motion[2] = 0; R.frame(.1, t, [b], crowd, ctx);
  }
  const per = R.stats.perCall.map(c => c[1]);
  assert.equal(R.stats.perCall.length, calls);
  assert.ok(per.every(n => n >= 0 && n <= 3) && R.stats.alight > 0, `0 to 3 riders per call (${per})`);
  assert.ok(out > 0, 'riders appear at the rear door');
  // the walk off ends 25 m along the pavement; then hidden and back to the pool
  for (let s = 0; s < 45; s++, t++) { R.frame(1, t, [], crowd, ctx); step(crowd, 1); }
  assert.equal(R.walking, 0, 'no rider still walking after 45 s');
  console.log(`[PASS] 2. alighting: ${R.stats.alight} riders over ${calls} calls (${per}), out of the rear door, walk off and hide again`);
}

// 3) leaving the regions (npc.js passes no crowd): every borrowed citizen gets its state back at once
{
  const R = createBusRiders(), b = bus(), crowd = [0, 1, 2, 3, 4, 5].map(i => mk(i, -3, i)), ctx = { unseen: () => true, px: 0, pz: 0 };
  for (let t = 0; t < 4; t += .1) { R.frame(.1, t, [b], crowd, ctx); step(crowd, .1); }
  assert.ok(crowd.some(a => a._rd));
  R.frame(.1, 5, [], [], ctx);
  assert.ok(crowd.every(a => !a._rd && !a._rb && !a.st && !a.ab), 'all given back');
  // a bus 200 m from the player makes no call
  const R2 = createBusRiders(); R2.frame(.1, 0, [bus()], crowd, { unseen: () => true, px: 200, pz: 0 });
  assert.equal(R2.stats.calls, 0, 'far bus ignored');
  console.log('[PASS] 3. borrowed citizens restored when the crowd goes; buses beyond 160 m ignored');
}

// 4) npc.js wiring
{
  const s = fs.readFileSync(W + 'public/npc/npc.js', 'utf8');
  assert.match(s, /regRide = m\.createBusRiders\(\)/, 'created with the regional crowd (regional only)');
  assert.match(s, /const t = globalThis\.__game\?\.traffic;\s+return t\?\.cityBuses \?\? t\?\.agents \?\? \[\]/, 'traffic fleet with a fallback for older hosts');
  assert.match(s, /const buses = busFleet\(\)/);
  assert.match(s, /const kerb = [^\n]*b\.real && \(b\.coach \|\| b\.clearing\)\) \? buses\.filter\([^\n]*\) : buses;/, 'every bus but a coach at its terminal bay (its queue boards it)');
  assert.match(s, /regRide\.frame\(dt, simT, lastRc \? kerb : \[\], lastRc \? crowd : \[\], \{ unseen: ridersUnseen, px, pz \}\)/, 'runs before the citizen loop');
  assert.ok(s.indexOf('regRide.frame(') < s.indexOf('const all = active.concat(crowd); stepNeighborGreeting'), 'before the walk loop');
  assert.match(s, /busRiders: regRide && \{/, 'countInView reports busRiders');
  console.log('[PASS] 4. npc.js: regional only, before the walk loop, countInView().busRiders');
}
console.log('=== KOREA BUS RIDERS TESTS PASSED ===');
