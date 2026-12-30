// node tests/ferry-continuity.mjs
// Simulated car ferries. Exercise the live queue, deck and moving collision
// bodies on the actual baked routes, without network or terrain downloads.
import assert from 'node:assert/strict';
import * as THREE from '../src/three-ns.js';
import { ChunkCollider } from '../src/streamer.js';
import { solidsOf } from '../public/traffic-ext/moving-solids.js';
import { createFerries, DWELL, DECK_Y, UNLOAD, carsPerTrip } from '../public/traffic-ext/ferries.js';

const collider = new ChunkCollider(), scene = new THREE.Scene();
const far = new THREE.Vector3(1e6, 0, 1e6);
const st = { mode: 'walk', pos: far.clone(), car: { pos: far.clone(), yaw: 0 } };
const game = globalThis.__game = {
  st, weekday: 2, hour: 8, streamer: { collider, hasTerrainAt: () => true },
  heightAt: () => 2, coverAt: () => 3,
};
const solids = solidsOf(collider);
const ferry = createFerries({ THREE, scene, assetUrl: p => p });
for (let k = 0; !ferry.routes.length && k < 100; k++) await new Promise(resolve => setTimeout(resolve, 10));
assert.deepEqual(ferry.routes.map(r => r.id), ['mokpo', 'yeosu', 'tongyeong']);
const tick = (x, z, dt = 0) => ferry.update(dt, { x, z }, 'noon');
const hull = () => solids.list.find(b => b.cars && b.on);

for (const route of ferry.routes) {
  const { i, T, id } = route, half = T.T + DWELL;
  const at = (phase, h) => {
    game.hour = h;
    route.off = phase;
    const xz = T.at(phase % (2 * half) >= half ? T.L : 0);
    tick(...xz);
    return ferry.stats.aboard[i];
  };
  let cycle = 0;
  for (const from of ['a', 'b']) {
    const island = from === 'b';
    for (const [start, end] of [[6.75, 8], [8, 12], [12, 17], [18, 20]]) {
      const base = (2 * cycle++ + Number(island)) * half;
      const count = carsPerTrip(start, island);
      assert.equal(at(base + DWELL - 1, start), count);
      const slots = route.load[from].slice();
      assert.equal(at(base + DWELL + 1, end), count, id + ': demand changed at sea from ' + from);
      assert.deepEqual(route.load[from], slots);
      assert.equal(at(base + half + 1, end), count, id + ': same cars arrive');
      assert.equal(at(base + half + UNLOAD - 1, end), 0, id + ': clear before return boarding');
      assert.equal(at(base + half + DWELL - 1, end), carsPerTrip(end, !island), id + ': return demand');
    }
  }
  // Lock the size when loading starts, even if the peak ends before departure.
  at(26 * half + UNLOAD + 2, 8);
  assert.equal(at(26 * half + DWELL - 1, 12), 10);
  assert.equal(at(26 * half + DWELL + 5, 12), 10);

  // Joining mid-crossing and skipping entire cycles must not reuse a past load.
  assert.equal(at(30 * half + DWELL + 20, 8), 10);
  assert.equal(at(32 * half + DWELL + 20, 20), 5);
  assert.equal(at(32 * half + DWELL + 21, 8), 5);
  tick(far.x, far.z);
  assert.equal(ferry.state(i), null);

  // A gale has parked a boat at A while the shared phase is at B. Both
  // pedestrians and vehicles may be on its lowered deck before reopening.
  // Empty ferries still adopt the shared phase when service resumes.
  route.off = half + 30;
  game.hour = 23;
  tick(...route.a.c);
  assert.equal(ferry.state(i).on, false);
  game.hour = 8;
  tick(...route.a.c);
  assert.equal(ferry.state(i).at, 'b');

  tick(far.x, far.z);
  for (const rider of [st.pos, st.car.pos]) {
    st.pos.copy(far);
    st.car.pos.copy(far);
    game.weather = { mode: 'wind' };
    route.off = half + 30;
    tick(...route.a.c);
    assert.equal(ferry.state(i).on, false);
    const body = hull();
    solids.place(body, [1, DECK_Y, 0], rider);
    game.weather = null;
    tick(...route.a.c);
    assert.equal(ferry.state(i).at, 'a', id + ': occupied ferry must not jump to B');
    assert.ok(Math.hypot(body.x - rider.x, body.z - rider.z) < 2);
    assert.ok(Math.abs(ferry.state(i).left - (DWELL - UNLOAD)) < .01);
    const delay = route.held;
    tick(...route.a.c, .1);
    assert.ok(route.held < delay && route.held >= delay - .011);
    rider.copy(far);
    tick(far.x, far.z);
  }
}
// A map reload can swap the collider without recreating the ferry scene.
// A boat, the cars on deck and both approach lanes must follow it together.
const mokpo = ferry.routes[0];
mokpo.off = DWELL - 2;
game.hour = 8;
tick(...mokpo.a.c);
const before = hull();
const replacement = new ChunkCollider(), next = solidsOf(replacement);
const unrelated = solids.add([]);
game.streamer.collider = replacement;
tick(...mokpo.a.c);
assert.equal(solids.list.length, 1, 'only ferry bodies leave the old collider');
assert.equal(solids.list[0], unrelated);
solids.remove(unrelated);
const after = next.list.find(b => b.cars && b.on);
assert.ok(after && next.list.includes(after.cars) && after.cars.parts.length);
assert.equal(after, before, 'retain the hull pose and vehicle pool');
const deck = new THREE.Vector3();
next.place(after, [1, DECK_Y, 0], deck);
assert.equal(next.under(deck), after);
const [start, end] = mokpo.slip.a;
const slipHeight = () => next.top((start[0] + end[0]) / 2, (start[1] + end[1]) / 2, 4);
assert.equal(slipHeight(), 2.05);
const count = next.list.length;
tick(far.x, far.z);
tick(...mokpo.a.c);
assert.equal(next.list.length, count, 'returning does not duplicate collision surfaces');
game.streamer.collider = null;
tick(...mokpo.a.c);
assert.equal(next.list.length, 0);
game.heightAt = () => 1.5;
game.streamer.collider = replacement;
tick(...mokpo.a.c);
assert.equal(next.list.length, count);
assert.equal(slipHeight(), 1.55, 'rebuild the floor from the current terrain');

// Mid-crossing, switching collision worlds must carry the rider and car
// through the same turn and distance as an ordinary update.
mokpo.off = DWELL + mokpo.T.T / 2;
const mid = mokpo.T.at(mokpo.T.L / 2);
tick(...mid);
const moving = next.list.find(b => b.cars && b.on);
assert.ok(moving);
const walkers = [[st.pos, [1, DECK_Y, 0]], [st.car.pos, [-3.1, DECK_Y, 4]]];
for (const [pos, local] of walkers) next.place(moving, local, pos);
const origin = st.pos.clone();
for (let step = 0; step < 8; step++) {
  const world = step % 2 ? replacement : collider;
  game.streamer.collider = world;
  tick(...mid, .2);
  const active = solidsOf(world);
  assert.equal((active === next ? solids : next).list.length, 0);
  assert.equal(active.list.length, count);
  assert.equal(active.under(st.pos), moving);
  for (const [pos, local] of walkers)
    assert.ok(pos.distanceTo(active.place(moving, local, deck)) < 1e-6, 'rider drifted during collider switch');
}
assert.ok(st.pos.distanceTo(origin) > 5, 'ferry was underway');
st.pos.copy(far);
st.car.pos.copy(far);
tick(far.x, far.z, 29);
assert.equal(next.list.length, count, 'a short detour keeps the ramps');
tick(...mokpo.a.c);
tick(far.x, far.z, 29);
assert.equal(next.list.length, count, 'a return resets the retirement timer');
tick(far.x, far.z, 1);
assert.equal(next.list.length, 0, 'no collision surfaces remain on a long trip inland');
tick(...mokpo.a.c);
// Only Mokpo is in range. The other two hulls visited earlier stay retired.
assert.equal(next.list.length, 6, 'one hull, its cars and two legs at each landing');
assert.ok(next.list.some(b => b.on && b.id === before.id && next.list.includes(b.cars)));
assert.equal(slipHeight(), 1.55);
ferry.dispose();
assert.equal(next.list.length, 0);
assert.equal(solids.list.length, 0);
console.log('ferry continuity: 3 routes, 24 demand transitions, skipped cycles and occupied reopening OK');
