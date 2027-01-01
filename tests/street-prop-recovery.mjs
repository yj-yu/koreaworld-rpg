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
      if (![13, 15, 22].some(i => name === files[i] + '.glb')) return new Response(null, { status: 404 });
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
    return Response.json([[22, parseInt(k, 10) * 1000 + 10, 0, 10, 0]]);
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
  finish([[22, 1012, 0, 10, 0]]);
  await wait();
  await frame(15007, 1010);
  assert.equal(mesh(22).count, 1);
  assert.equal(mesh(22).instanceMatrix.array[12], 1010, 'late response did not replace the second visit');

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
  finish([[22, 24010, 0, 10, 0]]);
  await wait();
  assert.equal(coll.propObstacles, null);
  assert.equal(api.busy, 0);
  assert.equal(mesh(22), undefined);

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

  // One absent model and one absent placement list must not prevent
  // working neighbours from appearing. Retry even without a tile change.
  const community = 'data/seoul-community-props.json';
  const slots = [13, 15, 22, 48, 69];
  const placement = (x, z) => [origin.lat - z / origin.kz, origin.lon + x / origin.kx, 0];
  now = 0;
  globalThis.fetch = async url => {
    if (url === 'data/rooftop-props-meta.json') return new Response(load(url));
    if (url.endsWith('.glb')) {
      const i = files.indexOf(url.split('/').at(-1).slice(0, -4));
      const n = mark('model' + i);
      if (!slots.includes(i)) return new Response(null, { status: 404 });
      // A load asks once more by itself after a short rest (src/steady-fetch.js), so two failed loads are four requests.
      if (i === 15 && n <= 2) return new Response(null, { status: 503 });
      if (i === 15 && n <= 4) throw new TypeError('offline');
      return new Response(load('models/' + files[i] + '.glb'));
    }
    if (url.endsWith('bake-tiles.json')) return Response.json(['0_0']);
    if (url.endsWith('bake_0_0.json')) return Response.json([[15,10,0,10,0],[22,20,0,10,0],[13,30,0,10,0]]);
    if (url === community) {
      if (mark(url) === 1) return new Response(null, { status: 502 });
      return Response.json([{ t:[placement(40,10)], B:[placement(10,22)] }]);
    }
    return Response.json([]);
  };
  api = createRooftopProps({ ...options, renderer:{extensions:{has:k => k === 'WEBGL_multi_draw'}} });
  await api.readyPromise;
  await frame(0);
  await frame(0);
  assert.equal(api.busy, 0);
  assert.equal(mesh(22).count, 1);
  assert.equal(mesh(15), undefined);
  assert.equal(mesh(48).count, 0);
  assert.ok(!coll.hits({x:10,z:10}, .29));
  const page = scene.getObjectByName('seoul-street-furniture');
  await frame(2999);
  assert.equal(count('model15'), 2);
  await frame(3000);
  await new Promise(done => setTimeout(done, 1300));
  await frame(3001);
  assert.equal(count('model15'), 4);
  assert.equal(mesh(48).count, 1);
  assert.equal(mesh(69).count, 1);
  low = true;
  await frame(8999);
  assert.equal(mesh(69).count, 1);
  assert.equal(count('model15'), 4);
  await frame(9000);
  await frame(9001);
  assert.equal(mesh(15).count, 1, 'stationary low-spec bench recovered');
  const seatMatrix = mesh(15).instanceMatrix;
  assert.deepEqual(seatMatrix.updateRanges, [{ start: 0, count: 16 }]);
  const version = seatMatrix.version;
  options.streamer.committedCount++;
  await frame(9001);
  assert.equal(seatMatrix.version, version, 'same nearby seat after terrain refresh');
  await frame(9001, 55);
  assert.equal(mesh(15).count, 0);
  await frame(9001);
  assert.equal(mesh(15).count, 1);
  assert.ok(seatMatrix.version > version);
  assert.deepEqual(seatMatrix.updateRanges, [{ start: 0, count: 16 }], 'only the latest seat range remains');
  assert.ok(coll.hits({x:10,z:10}, .29));
  low = false;
  await frame(9002);
  await frame(69002);
  assert.deepEqual(slots.map(i => mesh(i).count), [1,1,1,1,1]);
  assert.equal(count('model15'), 5);
  assert.equal(count('model22'), 1);
  assert.equal(count('model0'), 1, 'permanent 404 is not retried');
  assert.equal(count(community), 2);
  assert.equal(warnings.length, 5, 'one warning per transient failure series');
  assert.equal(scene.children.filter(m => m.name === 'seoul-street-furniture').length, 1);
  assert.ok(page && !page.parent && mesh(15).streetBatch, 'replace the old batch');
  api.dispose();

  // A group of missing models retries in small batches. Even a response
  // that ignores cancellation cannot attach to a disposed scene.
  const fetchModel = globalThis.fetch, started = new Map(), pendingModels = [];
  now = 0;
  globalThis.fetch = (url, init) => {
    const slot = slots.find(i => url.endsWith(files[i] + '.glb'));
    if (slot == null) return fetchModel(url, init);
    const asked = (started.get(slot) || 0) + 1;
    started.set(slot, asked);
    if (asked <= 2) { // the first load and its own second try
      return new Response(null, { status: 503 });
    }
    return new Promise(resolve => pendingModels.push({
      signal: init.signal,
      finish: () => resolve(new Response(load('models/' + files[slot] + '.glb'))),
    }));
  };
  api = createRooftopProps(options);
  await api.readyPromise;
  await frame(3000);
  await frame(9000);
  assert.equal(pendingModels.length, 4);
  assert.ok(api.busy && pendingModels.every(p => !p.signal.aborted));
  pendingModels[0].finish();
  await wait();
  await frame(9001);
  assert.equal(pendingModels.length, 5);
  api.dispose();
  for (const pending of pendingModels.slice(1)) {
    assert.ok(pending.signal.aborted);
    pending.finish();
  }
  await wait();
  assert.ok(slots.every(i => !mesh(i)));
  assert.equal(coll.propObstacles, null);
  assert.equal(api.busy, 0);
} finally {
  api?.dispose();
  globalThis.fetch = original;
  console.warn = warn;
  if (clock) Object.defineProperty(performance, 'now', clock);
  else delete performance.now;
}
console.log('[PASS] Stationary prop recovery, low-spec seating, late tile rejection, eviction and disposal');
