// Validate player LEDs against the actual packed models and real manager state changes.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from 'three';
const dir = new URL(process.argv.includes('--dist') ? '../dist/' : '../public/', import.meta.url);
const read = p => fs.readFileSync(new URL(p, dir));
globalThis.fetch = async url => new Response(read(url.replace('fleet-core', 'fleet-pack')));
globalThis.document = {
  baseURI: dir.href,
  getElementById: () => null,
  createElement: () => ({ getContext: () => new Proxy({ getTransform: () => ({e: 0}) }, { get: (o, k) => o[k] || (() => {}) }) })
};
const { createFleetManager, setFleetSpecs, loadFleetPack } = await import('../src/fleet/index.js');
setFleetSpecs(JSON.parse(read('data/world-static.json')).fleetSpecs);
const pack = await loadFleetPack('models/fleet-pack.fmb');
const { fleetBrake, fleetNight, setPlateFinish } = await import('../src/fleet/exterior.js');
setPlateFinish(JSON.parse(read('data/streamer-shaders.json')).plate);
globalThis.__game = { env: { tod: 'night' } };
const car = { pos: new T.Vector3(), yaw: 0 };
const st = { mode: 'drive', pos: new T.Vector3(), car };
const fleet = createFleetManager({ scene: new T.Scene(), st, coll: { push: () => null }, heightAt: () => 0, clampWorld: () => {} });
const step = (...keys) => fleet.update(1 / 30, new Set(keys), new T.Vector3());
const pools = fleet.root.children.filter(o => o.material?.uniforms?.night === fleetNight);
assert.equal(pools.length, 1, 'all road lighting in one draw');
const [pool] = pools;
assert.equal(pool.geometry.index.count, 12);
assert.equal(pool.material.uniforms.brake, fleetBrake);
assert.equal(fleet.root.children.filter(o => o.geometry?.isBufferGeometry && o !== pool).length, 0, 'no separate lamp meshes');
for (const id of Object.keys(pack.models)) {
  const spec = fleet.selectVehicle(id, true);
  const body = fleet.root.getObjectByName('body');
  assert.equal(body.material.defines.FLEET_LED, 1);
  const { position, aCoat } = body.geometry.attributes;
  if (id === 'sedan_mid') {
    // The taxi lens strip sits in its dark housing: trim vertices follow within a few centimetres along the entire swept strip.
    // Measured to the trim faces: flat housing is baked with few vertices.
    const trim = [], vertex = i => new T.Vector3().fromBufferAttribute(position, i), ix = body.geometry.index.array, near = new T.Vector3();
    for (let i = 0; i < ix.length; i += 3) if ([0, 9].includes(aCoat.getX(ix[i])) && position.getZ(ix[i]) > 1.4) trim.push(new T.Triangle(vertex(ix[i]), vertex(ix[i + 1]), vertex(ix[i + 2])));
    for (let i = 0; i < position.count; i++) if (aCoat.getX(i) === 3) {
      const v = vertex(i);
      assert.ok(trim.some(t => t.closestPointToPoint(v, near).distanceTo(v) < .035), 'taxi headlight separated from fascia at ' + v.toArray());
    }
  }
  const sides = new Set();
  const plates = new Set(), faces = new Set();
  let placeholders = 0;
  for (let i = 0; i < position.count; i++) {
    const lens = aCoat.getX(i);
    if (lens === -7) placeholders++;
    if (lens <= -8) {
      const z = position.getZ(i);
      const code = -lens - 8;
      plates.add(Math.sign(z) + ':' + code % 4);
      faces.add(code >> 2);
      assert.equal(code % 2, +(position.getX(i) * z > 0), id + ' plate reading direction');
      assert.equal((code >> 2) % 2, +['sedan_mid','truck_1t'].includes(id), id + ' yellow plate');
    }
    if (lens < 3) continue;
    const front = lens % 2;
    assert.ok((front ? 1 : -1) * position.getZ(i) > .55 * spec.length / 2, id + ' lamp on wrong end');
    if (position.getX(i)) sides.add(front + ':' + Math.sign(position.getX(i)));
  }
  const both = ['sedan_c','sedan_l','sedan_mid','suv_c','suv_mid','suv_ev','kcar_box','pickup_ev','roadster','roadster_open','cab_2s','police_ev','ambulance','swat'].includes(id);
  const frontOnly = id === 'truck_1t';
  assert.equal(plates.size, both ? 8 : frontOnly ? 4 : 0, id + ' plate corners');
  assert.equal(faces.size, +(both || frontOnly), id + ' front and rear series');
  assert.equal(placeholders, id === 'swat' ? 336 : both ? 56 : frontOnly ? 168 : 0, id + ' placeholder vertices');
  assert.equal(sides.size, 4, id + ' front and rear LED coverage');
  assert.equal(pool.visible, false, id + ' reset');
  assert.equal(fleetBrake.value, 0);
  step();
  assert.ok(pool.visible);
  assert.equal(fleetNight.value, 1);
  assert.equal(fleetBrake.value, 0);
  car.speed = 9;
  step('KeyS');
  assert.equal(fleetBrake.value, 1, id + ' braking');
  pool.updateWorldMatrix(true, false);
  for (let i = 0; i < 8; i++) {
    const p = new T.Vector3().fromBufferAttribute(pool.geometry.attributes.position, i).applyMatrix4(pool.matrixWorld);
    assert.ok(p.y > 0 && p.y < .15, id + ' beams follow road while braking');
  }
}
__game.env.tod = 'noon';
step();
assert.equal(fleetNight.value, 0);
assert.equal(pool.visible, false);
step('Space');
assert.equal(fleetBrake.value, 1);
__game.env.tod = 'night';
st.mode = 'walk';
step();
assert.equal(fleetNight.value, 0);
assert.equal(fleetBrake.value, 0);
assert.equal(pool.visible, false);
fleet.dispose();
console.log('[PASS] Fleet lamps', Object.keys(pack.models).length);
