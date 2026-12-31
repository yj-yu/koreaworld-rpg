// Real shops and the production sign planner. No remote tiles or GPU.
import assert from 'node:assert/strict';
import { isDeepStrictEqual } from 'node:util';
import { THREE, S, manifest, overviewBuf, createZeroHitch, getJ, tick } from '../scripts/stream-test-world.mjs';
import { holdFloor } from '../public/markets/floor.js';
import { shopRows } from '../src/worker-init-data.js';

const community = [[3, 20, 0, 1, 'market'], [35, 12, 0, 2, 'clinic']];
const registered = [[5, 21, -171, 0, 'market'], [40, 64, 90, 2, 'clinic']];
assert.deepEqual(shopRows(community, registered), [community[1], ...registered]);
assert.equal(shopRows(community, []), community);
assert.equal(shopRows(undefined, registered), registered);

let now = 1;
performance.now = () => now;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera();
globalThis.location.search = '?pool=0';
const files = ['0,0', '1,0', '-1,0'].map(k => manifest.chunks[k].sFile);
const counts = [0, 0, 0], read = globalThis.fetch;
const first = await getJ('chunks/' + files[0]);
const started = Promise.withResolvers(), release = Promise.withResolvers();
globalThis.fetch = async (url, opts) => {
  const i = files.findIndex(file => String(url).split('?')[0].endsWith('/' + file));
  if (i >= 0) {
    const n = ++counts[i];
    if (n === 1) return { ok: false, status: 503 };
    if (n === 2 && i === 0) return { ok: true, json: async () => first.slice(1) };
    if (n === 2 && i === 1) throw Error('interrupted');
    if (n === 2 && i === 2) {
      const rows = await (await read(url, opts)).json();
      rows[0] = null;
      return { ok: true, json: async () => rows };
    }
    if (i === 0 && n === 3) { started.resolve(); await release.promise; }
  }
  return read(url, opts);
};

const stream = S.createChunkStreamer(scene, manifest, overviewBuf, null, createZeroHitch({ scene, camera }));
stream.setQuality('low');
const arrive = () => stream.ensureInitial(250, 250);
const pending = n => {
  assert.deepEqual(counts, [n, n, n]);
  for (const tx of [0, 1, -1]) assert.equal(stream.signState(tx, 0), 1);
};
await arrive();
pending(1);
const group = stream.facadeTiles.get('0,0').group;
now = 3000;
await arrive();
pending(1);
now = 3002;
await arrive();
pending(2);
now = 9001;
assert.equal(await stream.shopsAt(0, 0), null);
pending(2);

// While a lookup holds the centre file, stay put. The two adjacent
// facades recover via the normal streaming queue without another arrival.
now = 9003;
const lookup = stream.shopsAt(0, 0);
await started.promise;
const here = new THREE.Vector3(250, S.heightAt(250, 250) + 2, 250);
stream.update(here, null, true);
await tick();
stream.flushCommits(0);
assert.deepEqual(counts, [3, 3, 3]);
assert.equal(stream.signState(0, 0), 1);
for (const tx of [1, -1]) assert.equal(stream.signState(tx, 0), 2);

// A second visit shares the lookup. Its completion must not rebuild
// the street or attach another sign mesh.
const again = arrive();
await tick();
release.resolve();
assert.ok(isDeepStrictEqual(await lookup, first));
await again;
await arrive();
assert.deepEqual(counts, [3, 3, 3]);
assert.equal(stream.facadeTiles.get('0,0').group, group);
for (const tx of [0, 1, -1]) {
  const tile = stream.facadeTiles.get(tx + ',0');
  assert.equal(stream.signState(tx, 0), 2);
  assert.equal(tile.group.children.filter(m => m.userData.isSign).length, 1);
  const names = new Set((await stream.shopsAt(tx, 0)).map(s => s[4]));
  assert.ok(tile.signMesh.userData.signNames.filter(n => names.has(n)).length > 100);
}

// A stall can hide the front in the middle of a row or the entire tile.
// The windows beside it must follow their own tenants through both swaps.
const tile = stream.relief.tiles.get('0,0'), geo = tile.group.userData.shopGeo;
const signs = () => tile.signMesh.userData.signInfo;
const slots = () => {
  const names = new Map(), ids = geo.userData.occupants;
  for (let i = 0; i < ids.length; i += 2) names.set(ids[i], signs()[ids[i + 1]][3]);
  return names;
};
const refresh = async () => { await tick(); stream.flushCommits(0); };
globalThis.__game = { streamer: stream, heightAt: S.heightAt };
const original = slots(), rows = signs(), ids = geo.userData.occupants;
const i = ids.findIndex((n, j) => j % 2 && n > 0 && n < rows.length - 1);
assert.ok(i > 0);
const bay = ids[i - 1], [x, z] = rows[ids[i]];
const leave = holdFloor(scene, (px, pz) => Math.abs(px - x) < .01 && Math.abs(pz - z) < .01);
await tick();
stream.flushCommits(1); // only part of this tile has been baked
assert.equal(signs(), rows);
assert.equal(geo.userData.occupants, ids);
await refresh();
assert.ok(signs().length < rows.length && Array.from(signs()).every(Boolean));
assert.ok(!slots().has(bay));
for (const [key, name] of slots()) assert.equal(name, original.get(key));
leave();
await refresh();
assert.deepEqual(slots(), original);
const clear = holdFloor(scene, () => true);
await refresh();
assert.ok(!tile.signMesh && !geo.userData.occupants);
assert.equal(stream.signState(0, 0), 2);
// Another roof arrived while no ordinary boards were visible.
const last = holdFloor(scene, () => true);
clear();
await refresh();
assert.ok(!tile.signMesh);
last();
await refresh();
assert.deepEqual(slots(), original);
assert.equal(group.children.filter(m => m.userData.isSign).length, 1);
delete globalThis.__game;

console.log('[PASS] Market fronts, Seoul shop recovery, clipped or invalid rows, retry delay, shared lookups and sign placement');
