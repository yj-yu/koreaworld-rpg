import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createFarmland } from '../public/nature/farmland.js';
import { toXZ } from '../scripts/bake-farm-regions.mjs';
import { readFileSync } from 'node:fs';

const registry = JSON.parse(readFileSync('public/data/nature/farmland.json'));
const pans = JSON.parse(readFileSync('public/data/nature/salt-pans.json'));
const turn = () => new Promise(resolve => setImmediate(resolve));
globalThis.__game = {};
const network = new EventTarget();
globalThis.addEventListener = network.addEventListener.bind(network);
globalThis.removeEventListener = network.removeEventListener.bind(network);
let now = 0;
Object.defineProperty(performance, 'now', { value: () => now, configurable: true });
let online = false, checks = 0, requests = 0, optional = 0;
const farm = createFarmland({
  THREE, xz: toXZ,
  async json(file) {
    if (file.endsWith('salt-pans.json')) { optional++; return pans; }
    requests++;
    if (!online) throw Error('offline');
    return registry;
  },
  async unzip() { optional++; throw Error('offline'); },
}, new THREE.Scene());
const tick = () => farm.tick(80000, 150000, () => { checks++; return false; });
for (let frame = 0; frame < 600; frame++) {
  now = frame * 1000 / 60;
  tick();
  await turn();
}
console.log({ requests, optional, checks });
assert.equal(requests, 4, 'immediate, then at 1, 3 and 7 seconds');
assert.equal(optional, 3, 'salt once, district at first entry and on the 7-second retry');
assert.equal(checks, 0);
online = true;
network.dispatchEvent(new Event('online'));
farm.tick(0, 0, () => false);
assert.equal(requests, 4, 'no background retry outside mainland fields');
tick();
tick();
await turn();
tick();
assert.equal(requests, 5);
assert.equal(optional, 4, 'online retries the missing district immediately and retains salt');
assert.equal(checks, 1, 'terrain generation resumes after connectivity returns');
farm.dispose();
now += 60000;
tick();
assert.equal(requests, 5);
