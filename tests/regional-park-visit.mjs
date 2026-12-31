import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { watchSeoulParks } from '../public/props-ext/sign-extras.js';
import { readGreen, TILE } from '../public/props-ext/park-planting.js';

const read = url => readFileSync(new URL('../public/' + url, import.meta.url));
const { towns } = JSON.parse(read('data/country/towns.json'));
const polygons = JSON.parse(read('data/seoul-small-parks.json')).p;
const green = read('data/seoul-estate-green.bin');
const yards = readGreen(green.buffer.slice(green.byteOffset, green.byteOffset + green.byteLength));
for (const [, , points] of polygons)
  assert.ok(points.every(v => Math.abs(v) < 22000), 'park has room for the distant view');
for (const key of yards.keys())
  assert.ok(key.slice(1).split(',').every(v => (Math.abs(+v) + 1) * TILE < 22000));

globalThis.document = { baseURI: 'https://local/' };
const scene = new THREE.Scene(), requests = [], timers = new Set();
let previous = 0, blocked;
scene.onBeforeRender = () => previous++;
globalThis.__game = { st: {}, env: { quality: 'low' } };
globalThis.setInterval = fn => { timers.add(fn); return fn; };
globalThis.clearInterval = fn => timers.delete(fn);
globalThis.cancelAnimationFrame = () => {};
globalThis.fetch = async (url, { signal }) => {
  requests.push({ path: url.pathname, signal });
  // Simulate an already delivered response whose body finishes after travel.
  if (blocked) await blocked.promise;
  return new Response(read(url.pathname.slice(1)));
};
const spin = () => new Promise(resolve => setImmediate(resolve));
async function loaded() {
  const deadline = performance.now() + 5000;
  while (timers.size !== 2 && performance.now() < deadline) await spin();
  await spin();
  assert.equal(timers.size, 2);
  assert.ok(scene.userData.smallParkTaken instanceof Map);
  assert.ok(scene.userData.parkPlanting);
  assert.equal(typeof scene.userData.riverTree, 'function');
}
function clear() {
  assert.equal(timers.size, 0);
  for (const key of ['smallParks', 'smallParkTaken', 'parkPlanting', 'riverTree'])
    assert.equal(scene.userData[key], undefined, key);
}
const step = (x, z) => {
  const pos = globalThis.__game.st.pos = { x, z };
  scene.userData.nearby.step(.1, pos);
};
const leave = watchSeoulParks({ THREE }, scene);
const outside = towns.filter(([, x, z]) => Math.max(Math.abs(x), Math.abs(z)) > 30000);
assert.ok(outside.length > 1500);
for (const [, x, z] of outside) step(x, z);
await spin();
clear();
assert.equal(requests.length, 0);

// Leave synchronously, before either dynamic import can finish.
step(0, 0);
step(189639, 274528);
await import('../public/props-ext/small-parks-seoul.js');
await spin();
clear();
assert.equal(requests.length, 0);

blocked = Promise.withResolvers();
step(-25000, 0);
await loaded();
const reads = requests.length;
assert.equal(new Set(requests.map(r => r.path)).size, 5);
const first = scene.userData.smallParkTaken;
for (const x of [24000, 26000, 24900, 30000]) step(x, 0);
assert.equal(scene.userData.smallParkTaken, first);
assert.equal(requests.length, reads);

// A later renderer may have wrapped both hooks. It must survive a trip,
// without retaining the departing park or growing the chain on each visit.
const before = scene.onBeforeRender, after = scene.onAfterRender;
const outer = scene.onBeforeRender = (...args) => before(...args);
const end = scene.onAfterRender = (...args) => after(...args);
for (let i = 0; i < 12; i++) step(30001, 0);
clear();
assert.ok(requests.every(r => r.signal.aborted));
const old = blocked;
blocked = null;
step(0, 0);
await loaded();
const current = scene.userData.smallParkTaken;
assert.notEqual(current, first);
old.resolve();
await spin();
assert.equal(scene.userData.smallParkTaken, current);
assert.equal(requests.length, reads * 2);

for (let i = 0; i < 3; i++) {
  assert.equal(scene.onBeforeRender, outer);
  assert.equal(scene.onAfterRender, end);
  scene.onBeforeRender({}, null, {});
  scene.onAfterRender({});
  assert.equal(previous, i + 1);
  scene.userData.nearby.below(globalThis.__game.st.pos);
  clear();
  step(0, 0);
  await loaded();
}
// Crossing from Seoul and leaving before the verge module arrives must
// not put the old atlas back or request any Seoul park data in Daejeon.
const beforeTrip = requests.length;
step(34023, 133199);
step(40000, 120000);
await import('../public/props-ext/kaist-verges.js');
await spin();
clear();
for (let i = 0; i < 2; i++) {
  step(34023, 133199);
  await spin();
  assert.equal(timers.size, 1);
  assert.ok(scene.userData.parkPlanting);
  assert.equal(scene.userData.smallParkTaken, undefined);
  step(40000, 120000);
  clear();
}
assert.equal(requests.length, beforeTrip);
leave();
clear();
assert.ok(requests.every(r => r.signal.aborted));
assert.equal(scene.userData.nearby, undefined);
scene.onBeforeRender({}, null, {});
assert.equal(previous, 4);
console.log('Park visits verified:', outside.length, 'regional starts,', polygons.length, 'polygons,', yards.size, 'estate tiles');
