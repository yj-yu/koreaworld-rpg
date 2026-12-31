// viaduct-lights.js lampSpots: lamps under elevated rail viaducts only over streets with enough clearance, one per 12 m,
// nearest the player first, hung just under the deck (rail y - 1.9), pool on the ground.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createViaductLights, lampSpots } from '../public/props-ext/viaduct-lights.js';

// a straight two-track viaduct along x, rail 25.6 m, points every 2.5 m on two tracks 4 m apart
const pts = [];
for (let x = -300; x <= 300; x += 2.5) { pts.push([x, -2, 25.6, 1], [x, 2, 25.6, 1]); }
const ground = () => 18.6;
const street = (x) => x > -100 && x < 100; // a 200 m road under it
const S = lampSpots(pts, 0, 0, ground, street);
assert.ok(S.length >= 15 && S.length <= 18, 'about one lamp per 12 m over 200 m of street: ' + S.length);
for (const [x, z, y, g] of S) {
  assert.ok(x > -100 && x < 100, 'only over the street ' + x);
  assert.equal(+y.toFixed(2), 23.7, 'under the deck');
  assert.equal(g, 18.6, 'pool on the ground');
}
for (let i = 0; i < S.length; i++) for (let j = i + 1; j < S.length; j++)
  assert.ok(Math.hypot(S[i][0] - S[j][0], S[i][1] - S[j][1]) >= 12, 'spacing');
// low clearance (a ramp down to grade): no lamps
assert.equal(lampSpots(pts, 0, 0, () => 20, street).length, 0, 'no lamps where the deck is under 7 m above ground');
// outside 260 m of the player: none
assert.equal(lampSpots(pts, 1000, 0, ground, () => true).length, 0, 'only near the player');
// A rail refresh may change the ground height even with the same lamp count.
{
  const scene = new THREE.Scene(), source = new THREE.Object3D();
  source.name = 'streetlight-pools';
  source.material = { uniforms: { uGlow: { value: 1 } } };
  scene.add(source);
  let tick, lights, y = 18.6, loaded = true;
  const rail = scene.userData.railNear = { version: 1, decks: () => pts };
  const timer = globalThis.setInterval, game = globalThis.__game;
  try {
    globalThis.setInterval = fn => { tick = fn; };
    globalThis.__game = { st: { pos: { x: 0, z: 0 } }, heightAt: () => y,
      streamer: { collider: { kindAt: x => street(x) ? 1 : 0, warmAt: () => loaded } } };
    lights = createViaductLights({ THREE }, scene);
    tick();
    const pools = scene.getObjectByName('viaduct-light-pools'), heads = scene.getObjectByName('viaduct-lamps');
    const low = scene.userData.viaductLights.low, version = pools.instanceMatrix.version;
    assert.equal(lights.count, S.length);
    for (const m of [pools, heads]) assert.deepEqual(m.instanceMatrix.updateRanges, [{ start: 0, count: S.length * 16 }]);
    rail.version++; tick();
    assert.equal(scene.userData.viaductLights.low, low);
    assert.equal(pools.instanceMatrix.version, version);
    y -= .5; rail.version++; tick();
    assert.notEqual(scene.userData.viaductLights.low, low);
    assert.equal(pools.instanceMatrix.array[13], Math.fround(y + .3));
    loaded = false; rail.version++; tick(); tick();
    assert.equal(lights.count, 0);
    loaded = true; tick();
    assert.equal(lights.count, S.length, 'unchanged cold tiles must still retry');
  } finally {
    lights?.dispose();
    globalThis.setInterval = timer;
    globalThis.__game = game;
  }
}
console.log('[PASS] viaduct-lights: ' + S.length + ' lamps over 200 m of street');
