// Real shoreline, one generator step per frame. Verify the production discard
// path without requiring a renderer or waiting for a browser garbage collection.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import '../public/lib/geometry-rest.js';
import { createHanBanks, MOVE, WATER } from '../public/hanriver/banks.js';

const made = [], retired = new Set();
const attributes = g => [...Object.values(g.attributes), g.index].filter(Boolean);
const bytes = g => attributes(g).reduce((n, a) => n + a.array.byteLength, 0);

// The bundled Three.js uses _a to keep the current array available to discard.
class BufferAttribute extends THREE.BufferAttribute {
  constructor(...args) { super(...args); this._a = this.array; }
}
class BufferGeometry extends THREE.BufferGeometry {
  setAttribute(key, attr) {
    if (key === 'bank') {
      made.push(this);
      this.addEventListener('dispose', () => assert(retired.has(this), 'discard before GPU disposal'));
    }
    return super.setAttribute(key, attr);
  }
}

const scene = new THREE.Scene();
const eye = new THREE.Vector3((126.967 - 126.978) * 88237.38, 8, (37.5665 - 37.518) * 110950);
globalThis.__game = { heightAt: () => WATER + 1, camera: { position: eye }, streamer: { hasTerrainAt: () => true } };
globalThis.__game.renderer = { isWebGLRenderer: true, extensions: { has: name => name === 'WEBGL_multi_draw' } };
globalThis.fetch = async url => new Response(readFileSync('public/' + url));
const banks = createHanBanks({ THREE: { ...THREE, BufferGeometry, BufferAttribute }, scene, assetUrl: u => u });
await new Promise(resolve => setImmediate(resolve));

const { discard } = globalThis.__koopRest;
let freed = 0;
globalThis.__koopRest.discard = geometry => {
  if (geometry.attributes.bank) {
    assert(!retired.has(geometry), 'retire each strip only once');
    assert(geometry !== banks.strip.geometry || !banks.strip.parent, 'never discard the active strip');
    retired.add(geometry);
    freed += bytes(geometry);
  } else assert.equal(bytes(geometry), 0, 'never discard vegetation arrays');
  discard(geometry);
  if (ArrayBuffer.prototype.transfer) assert.equal(bytes(geometry), 0);
};

let clock = 0;
Object.defineProperty(performance, 'now', { configurable: true, value: () => ++clock });
function until(done) {
  for (let n = 0; n < 4000; n++) {
    banks.update(.016, eye);
    if (done()) return;
  }
  assert.fail('bank build did not reach the expected step');
}

until(() => banks.stats.builds === 1);
const first = banks.strip.geometry, size = bytes(first);
assert(size > 0);
let retiredMaps = 0;
function watchMaps() {
  for (const tex of [banks.strip._matricesTexture, banks.strip._indirectTexture])
    tex.addEventListener('dispose', () => retiredMaps++);
}
watchMaps();
const plants = scene.children.filter(m => m.isInstancedMesh);
assert(plants.length > 0, 'test a populated riverbank');
const vegetation = plants.map(m => bytes(m.geometry));
eye.x += MOVE + 10;
until(() => made.length === 2);
assert(banks.busy);
assert.equal(banks.strip.geometry, first);
assert.equal(bytes(first), size, 'previous geometry is still readable while preparing the next one');
until(() => banks.stats.builds === 2);
assert(retired.has(first));
assert.equal(retiredMaps, 2);
watchMaps();
const second = banks.strip.geometry;
assert(second !== first && bytes(second) > 0);
eye.x -= MOVE + 10;
until(() => made.length === 3);
assert(banks.busy && !made[2].index, 'stop between allocating the attributes and index');
assert(!retired.has(second) && bytes(second) > 0);
banks.dispose();
banks.dispose();
banks.update(.016, eye);
assert.deepEqual(retired, new Set(made), 'release both the displayed and interrupted strips');
assert.equal(scene.children.length, 0);
assert.deepEqual(plants.map(m => bytes(m.geometry)), vegetation, 'disposal only transfers private strip arrays');
assert(!banks.busy);
assert.equal(retiredMaps, 4);
assert.equal(banks.strip.onBeforeRender, THREE.Mesh.prototype.onBeforeRender);
assert.equal(banks.strip._multiDrawStarts, null);
console.log(`PASS Han bank lifetime: ${retired.size} strips, ${freed} private bytes retired`);
