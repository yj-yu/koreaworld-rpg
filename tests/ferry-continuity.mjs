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
ferry.dispose();
assert.equal(solids.list.length, 0);
console.log('ferry continuity: 3 routes, 24 demand transitions, skipped cycles and occupied reopening OK');
