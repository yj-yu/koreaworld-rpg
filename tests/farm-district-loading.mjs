// The optional county file must never delay the first visible field.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import * as THREE from 'three';
import { createFarmland } from '../public/nature/farmland.js';
import { toXZ } from '../scripts/bake-farm-regions.mjs';

const turn = () => new Promise(resolve => setImmediate(resolve));
const bytes = inflateSync(readFileSync('public/data/nature/farm-districts.bin'));
const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length);
const registry = JSON.parse(readFileSync('public/data/nature/farmland.json'));
const pans = JSON.parse(readFileSync('public/data/nature/salt-pans.json'));

globalThis.__game = {};
globalThis.cancelAnimationFrame = () => {};
for (const mode of ['late', 'offline', 'stale', 'disposed']) {
  const calls = [];
  const pending = Promise.withResolvers();
  const env = {
    THREE, xz: toXZ,
    async json(file) {
      calls.push(file);
      return file.endsWith('salt-pans.json') ? pans : registry;
    },
    unzip(file) {
      calls.push(file);
      return pending.promise;
    },
  };
  const farm = createFarmland(env, new THREE.Scene());
  let checks = 0;
  const ready = () => { checks++; return false; };
  farm.tick(0, 0, ready);
  farm.tick(0, 450000, ready);
  assert.deepEqual(calls, [], 'no registration requests in Seoul or Jeju');
  const tick = () => farm.tick(80000, 150000, ready);
  tick();
  tick();
  assert.deepEqual(calls, ['nature/salt-pans.json', 'nature/farmland.json', 'nature/farm-districts.bin']);
  await turn();
  tick();
  assert.equal(checks, 1, 'terrain polling starts before district file arrives');
  if (mode === 'disposed') farm.dispose();
  if (mode === 'offline') pending.reject(Error('offline'));
  else pending.resolve(mode === 'stale' ? buffer.slice(0, 12) : buffer);
  await turn();
  tick();
  assert.equal(checks, mode === 'disposed' ? 1 : 2);
  assert.equal(calls.length, 3, 'do not retry missing district file every frame');
  if (mode !== 'disposed') farm.dispose();
}
console.log('[PASS] Mainland-only loading, no startup wait, stale cache, offline and disposal');
