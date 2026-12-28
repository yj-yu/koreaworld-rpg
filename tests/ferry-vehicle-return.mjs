import assert from 'node:assert/strict';
import * as THREE from '../src/three-ns.js';
import { ChunkCollider } from '../src/streamer.js';
import { solidsOf } from '../public/traffic-ext/moving-solids.js';
import { createFerries, DWELL, DECK_Y } from '../public/traffic-ext/ferries.js';

// A remote teleport evicts the berth before the next ferry tick. Simulate a
// trip that has loaded only the departure shore, including island departures.
async function recover(end, scenario) {
  const collider = new ChunkCollider(), scene = new THREE.Scene();
  const far = new THREE.Vector3(1e6, 0, 1e6);
  const car = { pos: far.clone(), yaw: 0 };
  const st = { mode: 'walk', pos: far.clone(), car };
  let shore, height, samples = 0;
  const loaded = (x, z) => !!shore && Math.hypot(x - shore[0], z - shore[1]) < 250;
  globalThis.__game = {
    st, weekday: 2, hour: 8, streamer: { collider, hasTerrainAt: loaded },
    heightAt(x, z) {
      assert.ok(loaded(x, z), 'sampled an unloaded terrain tile');
      samples++;
      return height;
    },
    coverAt: () => 3,
  };
  const ferry = createFerries({ THREE, scene, assetUrl: p => p });
  const solids = solidsOf(collider);
  try {
    for (let i = 0; i < 100 && !ferry.routes.length; i++) await new Promise(r => setTimeout(r, 10));
    assert.deepEqual(ferry.routes.map(r => r.id), ['mokpo', 'yeosu', 'tongyeong']);
    for (const r of ferry.routes) {
      shore = r[end].c;
      height = 2 + r.i / 10;
      r.off = (end === 'b' ? r.T.T + DWELL : 0) + 120;
      const tick = () => ferry.update(0, st.pos, 'noon');
      st.pos.set(shore[0], DECK_Y, shore[1]);
      st.mode = 'walk';
      car.pos.copy(far);
      tick();
      const hull = solids.list.find(b => b.cars && b.on);
      assert.ok(hull);
      car.pos.set(hull.x, hull.y + DECK_Y, hull.z);
      tick();
      assert.equal(st.deckCar, true);
      if (scenario === 'drive') st.mode = 'drive';
      if (scenario === 'loaded') height += .5;
      else shore = null;
      const before = car.pos.clone(), reads = samples;
      st.pos.copy(far);
      tick();
      assert.equal(st.deckCar, false);
      assert.equal(ferry.state(r.i), null);
      if (scenario !== 'loaded') assert.equal(samples, reads);
      if (scenario === 'drive') assert.deepEqual(car.pos, before);
      else {
        const [x, z] = (end === 'a' ? r.ax : r.bx)[2];
        assert.deepEqual(car.pos.toArray(), [x, height, z], r.id + ' ' + end + ' ' + scenario);
        assert.equal(car.speed, 0);
      }
      const after = car.pos.clone();
      tick();
      assert.deepEqual(car.pos, after);
    }
  } finally { ferry.dispose(); }
  assert.equal(solids.list.length, 0);
}

const original = globalThis.__game;
try {
  for (const end of ['a', 'b']) for (const scenario of ['unloaded', 'loaded', 'drive'])
    await recover(end, scenario);
  console.log('PASS vehicle recovery at six ferry ends after terrain eviction');
} finally { globalThis.__game = original; }
