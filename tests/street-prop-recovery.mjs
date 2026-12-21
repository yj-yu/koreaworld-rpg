// Exercise the actual instance and collision paths. Keep the player still
// across retries and use a separate, delayed response across a teleport.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Scene } from 'three';
import { ChunkCollider } from '../src/streamer.js';
import { createRooftopProps } from '../src/props/rooftop-props.js';

const load = file => readFileSync(new URL('../public/' + file, import.meta.url));
const { files } = JSON.parse(load('data/rooftop-props-meta.json'));
const { origin } = JSON.parse(load('chunks/manifest.json'));
const original = globalThis.fetch, warn = console.warn;
const clock = Object.getOwnPropertyDescriptor(performance, 'now');
const scene = new Scene(), coll = new ChunkCollider(), keys = ['-1_0', '0_0'];
for (let i = 1; i <= 24; i++) keys.push(i + '_0');
const calls = new Map(), warnings = [];
const count = k => calls.get(k) || 0;
const mark = k => { calls.set(k, count(k) + 1); return count(k); };
const mesh = i => scene.getObjectByName(files[i]);
const wait = () => new Promise(setImmediate);
let now = 0, low = false, finish, signal, api;
const options = { scene, coll, manifest: { origin }, heightAt: () => 0,
  isLowSpec: () => low, streamer: { committedCount: 1 } };
async function frame(t, x = 10) {
  now = t;
  api.update(.25, { x, z: 10 }, 'noon');
  await wait();
}
try {
  Object.defineProperty(performance, 'now', { configurable: true, value: () => now });
  console.warn = (...args) => warnings.push(args);
  globalThis.fetch = async (url, init) => {
    if (url === 'data/rooftop-props-meta.json') {
      if (mark('catalog') === 1) return Response.json({ files, cr: [] }); // missing collision data
      return new Response(load(url));
    }
    if (url.endsWith('.glb')) {
      const name = url.split('/').at(-1);
      if (![13, 15, 27].some(i => name === files[i] + '.glb')) return new Response(null, { status: 404 });
      return new Response(load('models/' + name));
    }
    if (url.endsWith('bake-tiles.json')) return Response.json(mark('index') === 1 ? ['-1_0', 3] : keys);
    const k = url.match(/bake_(-?\d+_-?\d+)\.json$/)?.[1];
    if (!k) return Response.json([]);
    const n = mark(k);
    if (k === '-1_0') return Response.json([[13, -10, 0, 10, 0]]);
    if (k === '0_0') {
      const bench = [15, 10, 0, 10, 0];
      if (n === 1) return Response.json([bench, [15]]);
      if (n === 2) return new Response(null, { status: 503 });
      return Response.json([bench]);
    }
    if (n === 1 && (k === '1_0' || k === '24_0')) {
      signal = init.signal;
      return new Promise(resolve => { finish = rows => resolve(Response.json(rows)); });
    }
    return Response.json([[27, parseInt(k, 10) * 1000 + 10, 0, 10, 0]]);
  };
  api = createRooftopProps(options);
  await api.readyPromise;
  assert.equal(count('index'), 0, 'never start a partial scene from a malformed catalogue');
  assert.equal(mesh(15), undefined);
  await frame(2999);
  assert.equal(count('catalog'), 1);
  await frame(3000);
  await frame(5999);
  assert.equal(count('catalog'), 2);
  assert.equal(count('index'), 1);
  assert.equal(count('-1_0'), 0, 'discard the whole malformed index');
  await frame(6000);
  await frame(6000);
  await frame(6000);
  assert.equal(count('index'), 2);
  assert.equal(mesh(13).count, 1, 'valid neighbour visible');
  assert.equal(mesh(15).count, 0, 'no partial bench or phantom collider');
  assert.ok(!coll.hits({ x: 10, z: 10 }, .29));
  await frame(8999);
  assert.equal(count('0_0'), 1);
  await frame(9000);
  await frame(14999);
  assert.equal(count('0_0'), 2);
  assert.equal(api.busy, 0, 'retry cooldown does not block rendering');
  low = true;
  await frame(15000);
  await frame(15000);
  assert.equal(count('0_0'), 3);
  assert.equal(count('-1_0'), 1);
  assert.ok(mesh(15).visible && coll.hits({ x: 10, z: 10 }, .29));
  low = false;
  await frame(15001);
  assert.equal(mesh(15).count, 1);

  await frame(15002, 1010);
  await frame(15003, 1010);
  assert.equal(count('1_0'), 1);
  await frame(15004);
  assert.ok(signal.aborted);
  await frame(15005, 1010);
  await frame(15006, 1010);
  finish([[27, 1012, 0, 10, 0]]);
  await wait();
  await frame(15007, 1010);
  assert.equal(mesh(27).count, 1);
  assert.equal(mesh(27).instanceMatrix.array[12], 1010, 'late response did not replace the second visit');

  for (let i = 2; i < 24; i++) await frame(16000 + i, i * 1000 + 10);
  await frame(17000);
  await frame(17001);
  assert.equal(count('0_0'), 4, 'an old tile was evicted and reloaded');
  assert.equal(mesh(15).count, 1);
  assert.equal(count('index'), 2);
  assert.ok([...calls.keys()].every(k => k === 'catalog' || k === 'index' || keys.includes(k)));
  assert.equal(warnings.length, 3, 'one warning per failed resource');
  await frame(18000, 24010);
  api.dispose();
  assert.ok(signal.aborted);
  finish([[27, 24010, 0, 10, 0]]);
  await wait();
  assert.equal(coll.propObstacles, null);
  assert.equal(api.busy, 0);
  assert.equal(mesh(27), undefined);

  // A catalogue read can stall before the tile index even exists.
  const otherFetch = globalThis.fetch;
  globalThis.fetch = (url, init) => {
    if (url !== 'data/rooftop-props-meta.json') return otherFetch(url, init);
    signal = init.signal;
    return new Promise((_, reject) => signal.addEventListener('abort', () => reject(signal.reason), { once: true }));
  };
  api = createRooftopProps(options);
  assert.ok(api.busy);
  assert.equal(signal.aborted, false);
  api.dispose();
  assert.ok(signal.aborted);
  await api.readyPromise;
  assert.equal(api.busy, 0);
  assert.equal(warnings.length, 3, 'disposing an in-flight catalogue is silent');
} finally {
  api?.dispose();
  globalThis.fetch = original;
  console.warn = warn;
  if (clock) Object.defineProperty(performance, 'now', clock);
  else delete performance.now;
}
console.log('[PASS] Stationary prop recovery, low-spec seating, late tile rejection, eviction and disposal');
