// Real FMB scooter batches, including the reserved delivery parking slots.
// Place them explicitly so a red light, an empty slot and a camera turn are deterministic.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from 'three';
import { createTrafficManager, setFleetSpecs } from '../src/traffic/index.js';
import { loadTrafficPack } from '../src/fleet/models.js';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { WORLD_STATIC } from '../scripts/lib/world-static.mjs';
import '../scripts/lib/han-river.mjs';

const read = file => fs.readFileSync(new URL('../public/' + file, import.meta.url));
globalThis.fetch = async url => {
  try { return new Response(read(String(url))); }
  catch { return new Response('', { status: 404 }); }
};
setTrafficMeta(JSON.parse(read('data/traffic-meta.json')));
setFleetSpecs(WORLD_STATIC.fleetSpecs);
const pack = await loadTrafficPack('models/traffic-pack.fmb');
const scene = new T.Scene(), camera = new T.PerspectiveCamera(60, 1, .1, 500);
const options = { scene, manifest: JSON.parse(read('chunks/manifest.json')), heightAt: () => 0, coverAt: () => 0,
  coll: { roadAt: () => 0, push: () => null }, busLines: WORLD_STATIC.busLines,
  st: { mode: 'walk', pos: new T.Vector3(), yaw: 0, vy: 0, onGround: true } };
globalThis.__game = { env: { tod: 'night' }, hour: 22, camera };
const key = 'scooter_125:rider', id = pack.models[key];
assert.ok(Number.isInteger(id), 'separate rider must ship in the traffic pack');
// While the full garage pack loads, create() shows the first traffic model for this id.
const placeholder = Object.keys(pack.models).find(k => k.startsWith('scooter_125:'));
assert.match(placeholder, /^scooter_125:(dlv|cub)$/, 'the garage preview needs the scooter body');
delete pack.models[key];
const legacy = createTrafficManager(options);
assert.equal(legacy.root.getObjectByName('scooter-riders'), undefined, 'older packs have no separate rider');
legacy.dispose();
pack.models[key] = id;

for (const low of [false, true]) {
  const traffic = createTrafficManager({ ...options, isLowSpec: () => low });
  const get = kind => traffic.agents.find(a => a.kind === kind).im;
  const [delivery, meal, rural] = ['delivery', 'meal', 'moto'].map(get);
  const batch = traffic.root.getObjectsByProperty('name', 'scooter-riders');
  assert.equal(batch.length, 1);
  const [riders] = batch;
  const moving = traffic.agents.filter(a => a.model === 'scooter_125' && !a.c0);
  assert.equal(riders.instanceMatrix.count, moving.length, 'no capacity spent on unused slots');
  // Three packed colours per slot (rider.*.glsl): the clothes belong to the slot and never take the colour of the box.
  const wear = JSON.parse(read('data/traffic-meta.json')).rider.wear;
  for (const [kind, list] of Object.entries(wear)) for (const c of list) assert.ok(c.length === 3 && c.every(v => Number.isInteger(v) && v >= 0 && v < 2 ** 24), kind + ' clothes fit a float');
  assert.ok(new Set(wear.meal.map(c => c[0])).size > 7, 'riders in a row differ');
  const disposed = [];
  for (const o of [riders, riders.geometry, riders.material]) o.addEventListener('dispose', () => disposed.push(o));
  traffic.update(1 / 30, options.st.pos);
  for (const im of [delivery, meal, rural]) im.instanceMatrix.array.fill(0);
  const put = (im, slot, z) => im.setMatrixAt(slot, new T.Matrix4().makeRotationFromEuler(
    new T.Euler(.08, z / 10, -.12)).setPosition(0, .75, z));
  // detailed, plain and far versions of the same scooter
  const batches = im => [im.rIM, im.rIM.std, im.rIM.far];
  const check = (toward, expected) => {
    camera.lookAt(0, 0, toward);
    camera.updateMatrixWorld();
    scene.onBeforeRender(null, scene, camera);
    assert.equal(riders.count, expected.length);
    for (const [im, slot] of expected) {
      const coords = (obj, i) => obj.instanceMatrix.array.subarray(i * 16, i * 16 + 16);
      const matrix = coords(im, slot);
      const drawn = batches(im).flatMap(b => [...b.sigA.subarray(0, b.count)].map((s, i) => [b, i, Math.floor(s / 32)])).filter(d => d[2] === slot);
      assert.equal(drawn.length, 1, 'corresponding scooter drawn in one version');
      assert.deepEqual(coords(drawn[0][0], drawn[0][1]), matrix);
      assert.ok(expected.some((_, i) => coords(riders, i).every((v, j) => v === matrix[j])), 'rider follows pitch, yaw and roll');
      const own = wear[im.name.slice(8)], at = expected.findIndex((_, i) => coords(riders, i).every((v, j) => v === matrix[j]));
      assert.deepEqual([...riders.instanceColor.array.subarray(at * 3, at * 3 + 3)], own[slot % own.length], 'clothes stay with the slot');
    }
  };
  if (!low) put(delivery, delivery.pk0, -60); // only a parked bike in front
  check(-1, []);
  assert.deepEqual(batches(delivery).map(b => b.count), low ? [0, 0, 0] : [0, 0, 1]);
  put(delivery, 2, -40);
  put(meal, 3, -50);
  put(rural, 1, 45);
  check(-1, [[delivery, 2], [meal, 3]]);
  check(-1, [[delivery, 2], [meal, 3]]); // stopped, still mounted
  check(1, [[rural, 1]]);
  rural.setMatrixAt(1, new T.Matrix4().makeScale(0, 0, 0));
  check(1, []);
  delivery.rIM.visible = false;
  check(-1, [[meal, 3]]);
  traffic.dispose();
  assert.equal(new Set(disposed).size, 3);
}
// 25 m and 60 m switch distances. Low quality (the sun casts no shadow) starts with the plain version.
for (const shadows of [true, false]) {
  const sun = new T.DirectionalLight(); sun.castShadow = shadows; scene.add(sun);
  const traffic = createTrafficManager(options), kinds = ['delivery', 'meal', 'moto'].map(kind => traffic.agents.find(a => a.kind === kind).im);
  const riders = traffic.root.getObjectByName('scooter-riders');
  traffic.update(1 / 30, options.st.pos);
  camera.lookAt(0, 0, -1); camera.updateMatrixWorld();
  for (const [z, version, far] of [[15, shadows ? 0 : 1, 0], [35, 1, 0], [80, 2, 1]]) for (const im of kinds) {
    for (const other of kinds) other.instanceMatrix.array.fill(0);
    im.setMatrixAt(0, new T.Matrix4().setPosition(0, 0, -z));
    scene.onBeforeRender(null, scene, camera);
    assert.deepEqual([im.rIM, im.rIM.std, im.rIM.far].map(b => b.count), [0, 1, 2].map(v => +(v === version)), `${im.name} at ${z} m`);
    assert.deepEqual([riders.count, riders.far.count], far ? [0, 1] : [1, 0], `rider at ${z} m`);
  }
  traffic.dispose(); scene.remove(sun);
}
console.log('[PASS] one scooter rider batch follows visible road slots, parked scooters stay empty');
