// Replay the same start handler with a saved location, a new map pick,
// and a cancellation. There is no network or live storage in this test.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { firstPlaces, firstStreet } from '../src/startup.js';
import { chunkCoords, chunkKey } from '../src/chunk-format.js';

const data = JSON.parse(readFileSync(new URL('../public/chunks/manifest.json', import.meta.url)));
const { origin } = data;
const local = (x, z) => data.chunks[chunkKey(...chunkCoords(x, z))];
const pin = (x, z) => ({ lat: origin.lat - z / origin.kz, lon: origin.lon + x / origin.kx });
const north = { lat: 39.0194, lon: 125.7528 };
const factory = pin(6952, 2769);
for (const auto of [true, false]) {
  for (const pick of [undefined, null, {}, {lat:NaN,lon:127}, {lat:37,lon:Infinity}])
    assert.equal(firstStreet(origin, pick, auto, local), undefined);
  const a = firstStreet(origin, factory, auto, local);
  assert.ok(!a.defer && Math.hypot(a.x - 6952, a.z - 2769) < 1e-6);
}
assert.equal(firstStreet(origin, north, false, local), undefined);
const remote = firstStreet(origin, north, true, local);
assert.ok(remote.defer && Math.abs(remote.x - (north.lon - origin.lon) * origin.kx) < 1e-6);

const src = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
// Even an already cached height grid yields once in runTJ. Check the
// quality at that point, before the rest of the first street arrives.
const a = src.indexOf('const tiles = !firstPin');
const boot = src.slice(a, src.indexOf("} catch (e) { $('ld-status')", a));
async function firstMesh({ forceLow, lite, touch, saved, weak } = {}) {
  let quality = 'high', built;
  await runInNewContext('(async () => {' + boot + '})()', {
    P: {}, firstPin: null, renderer: {}, scene: {}, camera: {}, sky: {}, sun: {}, sunDir: {}, hemi: {}, terrainOverview: null,
    toast() {}, createEnvironment: () => ({ setQuality(q, auto, now) { assert.ok(now); quality = q; } }),
    streamer: { async ensureInitial() { await 0; built = quality; } },
    forceLow, lite, localStorage: { getItem: () => JSON.stringify({ q: saved }) },
    qP: new URLSearchParams({ touch: touch ? '1' : '0' }), weakChip: () => weak, D: {},
    step() {}, UI: { st: [] }, makeMap() {}, manifest: {},
  });
  return built;
}
assert.equal(await firstMesh({ forceLow: true, saved: 'high' }), 'low');
assert.equal(await firstMesh({ lite: true }), 'low');
assert.equal(await firstMesh({ touch: true }), 'low');
assert.equal(await firstMesh({ weak: true }), 'low');
assert.equal(await firstMesh({ saved: 'low' }), 'low');
assert.equal(await firstMesh({ saved: 'med' }), 'med');
assert.equal(await firstMesh({ touch: true, saved: 'high' }), 'high');
assert.equal(await firstMesh(), 'high');

const body = src.slice(src.indexOf('const prepare = async ready =>', src.indexOf('function enterCity(')),
  src.indexOf('  const bar = arriving', src.indexOf('function enterCity(')));
assert.ok(body.includes('safeTeleport(') && body.includes('m.run('));
async function start(firstPin, pk, bs, accepted = true) {
  const events = [], record = tag => (...args) => { events.push([tag, ...args]); };
  const prepared = body.replace(/await import\([^;]+;/, "npc;");
  const env = {
    firstPin, pk, bs, named: null, P: {x: -2212, z: 9504},
    spawn:{x:-2230, z:9498}, st:{}, window:{ __game: {} }, toast(){},
    toXZ: (lat,lon) => [(lon-origin.lon)*origin.kx,(origin.lat-lat)*origin.kz],
    streamer: {ensureInitial: record('load')}, npc: { run: (_, b) => record('citizen')(b.u) },
    teleport: (x,z,pre,opts) => record('restore')(x,z,pre,opts.spawn),
    safeTeleport: (x,z,label,lat,lon,opts) => { record('travel')(lat,lon,opts.spawn); return accepted; },
  };
  await runInNewContext(prepared + '\nprepare()', env);
  return events;
}
const selected = {u: 'test'};
const keep = [['travel',north.lat,north.lon,true]], resume = [['citizen',selected.u]];
const restored = [['load',-2212,9504],['restore',-2212,9504,true,true]];
const localStart = firstStreet(origin, factory, false, local);
// Before a crossing resolves only the catalog is safe. The two place
// managers use whatever position the crossing or its fallback committed.
for (const [pin, street] of [[localStart, 'local'], [remote, 'north'], [remote, 'fallback']]) {
  let at = 'local';
  const events = [], queue = [];
  const ready = firstPlaces(pin, () => events.push('zone ' + at), () => events.push('models ' + at),
    () => events.push('catalog'), (start, ms) => queue.push({ start, ms }));
  if (pin.defer) {
    assert.deepEqual(events, ['catalog']);
    assert.equal(queue.length, 0);
    at = street;
    ready();
  } else assert.equal(ready, undefined);
  assert.deepEqual(queue.map(f => f.ms), [0, 180]);
  for (const f of queue) f.start();
  assert.deepEqual(events.slice(-2), ['zone ' + street, 'models ' + street]);
}
assert.deepEqual(await start(remote, north, selected), keep);
assert.deepEqual(await start(remote, north, selected, false), [...keep, restored[0]]);
assert.deepEqual(await start(remote, factory, selected), [['travel',factory.lat,factory.lon,true]]);
assert.deepEqual(await start(localStart, null, null), restored);
assert.deepEqual(await start(localStart, null, selected), [...restored, ...resume]);
assert.deepEqual(await start(remote, null, selected), [...restored, ...resume]);
assert.deepEqual(await start(undefined, null, selected), resume);
assert.deepEqual(await start(undefined, null, null), []);
console.log('Location pin, automatic return, rejected crossing, replacement, reset with and without citizen OK');
