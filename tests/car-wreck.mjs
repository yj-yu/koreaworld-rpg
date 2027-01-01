// The player's own car must come down after an explosion or an exit in mid-air, burn out, and be cleared away later.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from 'three';
const dir = new URL('../public/', import.meta.url);
const read = p => fs.readFileSync(new URL(p, dir));
globalThis.fetch = async url => new Response(read(url.replace('fleet-core', 'fleet-pack')));
globalThis.document = {
  baseURI: dir.href,
  getElementById: () => null,
  createElement: () => ({ getContext: () => new Proxy({ getTransform: () => ({ e: 0 }) }, { get: (o, k) => o[k] || (() => {}) }) }),
};
const { createFleetManager, setFleetSpecs, loadFleetPack } = await import('../src/fleet/index.js');
setFleetSpecs(JSON.parse(read('data/world-static.json')).fleetSpecs);
await loadFleetPack('models/fleet-pack.fmb');
const { setPlateFinish } = await import('../src/fleet/exterior.js');
setPlateFinish(JSON.parse(read('data/streamer-shaders.json')).plate);

function game(id, ground = () => 0) {
  const st = { mode: 'drive', pos: new T.Vector3(), yaw: 0, car: { pos: new T.Vector3(), yaw: 0 } }, scene = new T.Scene(), vel = new T.Vector3();
  const fleet = createFleetManager({ scene, st, coll: { push: () => null }, heightAt: ground, clampWorld: () => {}, onModeChange: a => { if (a === 'wreck') walk(); } });
  const walk = () => { fleet.dismount(); st.mode = 'walk'; };
  fleet.selectVehicle(id, true);
  const run = (s, hz = 60) => { for (let i = 0; i < Math.round(s * hz); i++) fleet.update(1 / hz, new Set(), vel); };
  run(.1);
  return { st, c: st.car, fleet, scene, walk, run };
}

for (const id of ['sedan_c', 'shuttle', 'scooter_125']) for (const hz of [20, 60]) {
  const { st, c, fleet, run } = game(id);
  c.hp = 0;
  run(5, hz);
  assert.equal(st.mode, 'walk', 'the driver is out of the burning car');
  const floor = id === 'scooter_125' ? .28 : .1; // a burnt scooter lies on its side
  assert.ok(Math.abs(c.pos.y) < floor && Math.abs(fleet.root.position.y) < floor, `${id} at ${hz} Hz hangs ${c.pos.y.toFixed(2)} m above the road`);
  assert.equal(c.vy, 0);
}
// The hop is a jolt of the body, not a jump.
{
  const { c, fleet, run } = game('sedan_c');
  c.hp = 0; let top = 0;
  for (let i = 0; i < 120; i++) { run(1 / 60); top = Math.max(top, c.pos.y); }
  assert.ok(top > .1 && top < .45, 'hop ' + top.toFixed(2));
  assert.ok(fleet.root.visible);
}
// Leaving a car in mid-air (a jump, a hard hit) lets it fall on, onto a slope as well.
for (const ground of [() => 0, (x, z) => 12 + z * .08]) {
  const { st, c, walk, run } = game('sedan_c', ground);
  c.pos.y = ground(0, 0) + 3; c.vy = 2; c.impactAir = true;
  walk(); run(.5);
  assert.ok(c.pos.y > ground(0, 0) + 1, 'falls, does not snap down');
  run(2);
  assert.equal(st.mode, 'walk');
  assert.ok(Math.abs(c.pos.y - ground(c.pos.x, c.pos.z)) < .15 && c.vy === 0);
  if (ground(0, 1) !== ground(0, 0)) assert.ok(Math.abs(c.pitch + Math.atan(.08)) < .01, 'rests along the slope ' + c.pitch);
}
// A burning car that is left behind explodes later and settles too.
{
  const { c, walk, run } = game('sedan_c');
  c.hp = 10; walk(); run(4);
  assert.equal(c.wrecked, true);
  assert.ok(c.pos.y < .1 && c.vy === 0);
}
// A car at speed slides to a stop before the driver gets out.
{
  const { st, c, run } = game('sedan_c');
  c.speed = 15; c.hp = 0; run(1);
  assert.equal(st.mode, 'drive');
  assert.ok(c.speed > 3 && c.speed < 12, 'still sliding at ' + c.speed.toFixed(1));
  run(3);
  assert.equal(st.mode, 'walk');
  assert.ok(Math.abs(c.pos.z) > 8);
}
// Charred while wrecked, original paint after a new car is called. The fire dies down, then the wreck is cleared once nobody is near.
{
  const { st, c, fleet, run } = game('sedan_c'), body = () => fleet.root.getObjectByName('body').material, clean = body();
  c.hp = 0; run(3, 20);
  assert.notEqual(body(), clean);
  assert.equal(c.fire, 1);
  // The shape for another distance (fleet-light.js) must be charred as well.
  const mesh = fleet.root.getObjectByName('body'), near = mesh.geometry, other = near.clone(); other.attributes.color.array.fill(.8);
  mesh.geometry = other; run(.05, 20);
  assert.ok(mesh.geometry !== other && mesh.geometry.attributes.color.getX(0) < .15 && mesh.geometry.attributes.position === other.attributes.position);
  run(90, 20); assert.equal(c.fire, 0, 'burnt out');
  run(180, 20); assert.ok(c.pos.y > -1, 'stays while someone is there');
  st.pos.x = 200; run(1, 20); assert.ok(c.pos.y < -1000, 'cleared away');
  run(2, 20); assert.ok(c.pos.y < -1000, 'and stays away');
  st.pos.x = 0; c.pos.set(0, 0, 0); st.mode = 'drive'; run(.5);
  assert.equal(c.wrecked, false); assert.equal(c.hp, 100);
  assert.equal(body(), clean, 'fresh paint');
  assert.ok(Math.abs(c.pos.y) < .15);
}
// A towed car stays below the ground.
{
  const { c, walk, run } = game('sedan_c');
  walk(); c.pos.y -= 5000; run(2);
  assert.ok(c.pos.y < -4000 && c.vy === 0);
}
// A car that rolls into deep water stalls and is gone, and none can be called while the player swims. On a road over the water it drives on.
for (const road of [false, true]) {
  const { st, c, fleet, run } = game('sedan_c');
  globalThis.__game = { coverAt: () => 3, swim: { query: () => ({ S: 1 }) }, streamer: { nearestRoad: () => road ? { x: 0, z: 0, w: 8 } : null } };
  run(3);
  assert.equal(st.mode, road ? 'drive' : 'walk', 'deep water stops the car, a road does not');
  assert.equal(c.pos.y < -4000, !road);
  delete globalThis.__game;
}
console.log('[PASS] a wreck or a car left in mid-air comes down, burns out, is cleared away, and a new one arrives clean');
