import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Vector3, Scene } from 'three';
import { boardPhoneTaxi } from '../public/phone/taxi.js';

const read = path => readFileSync(new URL('../public/' + path, import.meta.url));
globalThis.document = { getElementById: () => null, baseURI: new URL('../public/', import.meta.url).href };
globalThis.fetch = async path => new Response(read(path.replace('fleet-core', 'fleet-pack')));
const { createFleetManager, setFleetSpecs, loadFleetPack } = await import('../src/fleet/index.js');
setFleetSpecs(JSON.parse(read('data/world-static.json')).fleetSpecs);
await loadFleetPack('models/fleet-pack.fmb');
const car = { pos: new Vector3(1, 0, 3), yaw: 1 };
const st = { car, mode: 'walk', pos: new Vector3(10, 0, 0) };
const fleet = createFleetManager({ scene: new Scene(), st, coll: { push: () => null }, heightAt: () => 0, clampWorld() {} });
fleet.selectVehicle('sedan_c', true);
car.hp = 63;
car.fuel = 0;
const traffic = {
  prepareAutopilot() { this.apm = { AP: { done: 0 } }; },
  autopilot(on, x, z) {
    if (on) assert.deepEqual([x, z], [720, 31]);
    return this.autopiloting = on && !this.noRoad;
  },
};
const G = { st, ensureFleet: async () => fleet, ensureTraffic: async () => traffic, setMode(m) { st.mode = m; } };
const board = () => boardPhoneTaxi(G, { x:720, z:31 }, () => {
  assert.equal(fleet.currentId, 'sedan_mid');
  car.pos.copy(st.pos);
  G.setMode('drive');
});
function checkParked() {
  assert.equal(st.mode, 'walk');
  assert.equal(fleet.currentId, 'sedan_c');
  assert.deepEqual(car.pos.toArray(), [1, 0, 3]);
  assert.equal(car.hp, 63);
  assert.equal(car.fuel, 0);
  assert.equal(fleet.phoneTaxi, false);
}
assert.equal(await board(), null, 'single player uses the old trip');
G.online = { hour: 0 };
traffic.noRoad = true;
assert.equal(await board(), null, 'no route at dispatch');
checkParked();
traffic.noRoad = false;
for (const reason of ['walk', 'takeover', 'arrival']) {
  const tick = await board();
  assert.equal(tick(), 'riding');
  car.pos.x = 35;
  if (reason === 'walk') G.setMode('walk');
  else traffic.autopiloting = false;
  if (reason === 'arrival') traffic.apm.AP.done = 1;
  assert.equal(tick(), reason === 'arrival' ? 'arrived' : 'exit');
  if (reason === 'takeover') {
    assert.equal(st.mode, 'drive', 'manual steering keeps control');
    G.setMode('walk');
    fleet.update(1/60, new Set(), new Vector3());
  }
  checkParked();
}
fleet.dispose();
assert.ok(JSON.parse(read('data/phone.json')).t.taxiOff);
assert.ok(JSON.parse(read('i18n/en.json'))['{p} 중간 하차, {f} 결제했어요. {n}까지 {d} 남았어요']);
console.log('[PASS] phone taxi dispatch, early exit, takeover, arrival and parked car');
