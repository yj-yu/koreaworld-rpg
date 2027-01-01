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
  let shore, height, exit, samples = 0, readExit = 0, exitReady = true;
  const loaded = (x, z) => {
    if (!shore || Math.hypot(x - shore[0], z - shore[1]) >= 250) return false;
    if (scenario === 'split') return Math.floor(z / 1000) === Math.floor(exit[1] / 1000);
    return exitReady || x !== exit[0] || z !== exit[1];
  };
  globalThis.__game = {
    st, weekday: 2, hour: 8, streamer: { collider, hasTerrainAt: loaded },
    heightAt(x, z) {
      assert.ok(loaded(x, z), 'sampled an unloaded terrain tile');
      samples++;
      if (x === exit[0] && z === exit[1]) readExit++;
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
      if (scenario === 'split' && r.id !== 'mokpo') continue;
      shore = r[end].c;
      exit = (end === 'a' ? r.ax : r.bx)[2];
      readExit = 0;
      exitReady = scenario !== 'late';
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
      if (scenario === 'late') {
        assert.equal(readExit, 0);
        exitReady = true;
        tick();
      }
      if (scenario === 'split') {
        // The Mokpo exit is in the tile north of the vessel and ramp.
        assert.ok(!loaded(...shore) && loaded(...exit));
        assert.equal(solids.list.length, 2, 'no slipway on missing terrain');
      }
      if (scenario === 'split' || scenario === 'late') {
        tick();
        assert.equal(readExit, 1, 'cache the available exit once while the vehicle is aboard');
      }
      if (scenario === 'replace') {
        const next = new ChunkCollider();
        const active = solidsOf(next);
        globalThis.__game.streamer.collider = next;
        tick();
        assert.equal(solids.list.length, 0, 'old map kept its ferry');
        const ship = active.list.find(b => b.on && b.cars);
        assert.ok(ship && active.list.includes(ship.cars));
        assert.equal(active.list.length, 4, 'two slipway legs, hull and cars');
        assert.equal(st.deckCar, true);
        tick();
        assert.equal(active.list.length, 4);
        globalThis.__game.streamer.collider = collider;
        tick();
        assert.equal(active.list.length, 0);
        assert.equal(solids.list.length, 4);
        continue;
      }
      if (scenario === 'dispose') {
        ferry.dispose();
        assert.equal(st.deckCar, false, 'vehicle was still attached to the closed ferry');
        assert.equal(solids.list.length, 0);
        assert.equal(globalThis.__game.ferries, undefined);
        return;
      }
      if (scenario === 'drive') st.mode = 'drive';
      if (scenario === 'loaded') height += .5;
      else shore = null;
      const before = car.pos.clone(), reads = samples;
      if (scenario === 'teleport') globalThis.__game.streamer.collider = new ChunkCollider();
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
      if (scenario === 'teleport') {
        assert.equal(solids.list.length, 0);
        globalThis.__game.streamer.collider = collider;
      }
    }
  } finally { ferry.dispose(); }
  assert.equal(solids.list.length, 0);
}

const original = globalThis.__game;
try {
  await recover('a', 'split');
  for (const end of ['a', 'b']) for (const scenario of ['late', 'unloaded', 'loaded', 'drive', 'teleport', 'replace', 'dispose'])
    await recover(end, scenario);
  console.log('PASS vehicle recovery at six ferry ends after terrain eviction');
} finally { globalThis.__game = original; }
