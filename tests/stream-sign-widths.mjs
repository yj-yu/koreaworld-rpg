// The same storefront must get the same neighbours on first arrival and on a return.
import assert from 'node:assert/strict';
import { THREE, manifest, overviewBuf, createZeroHitch, tick } from '../scripts/stream-test-world.mjs';
import { setSignBrands } from '../src/signs.js';

const S = await import('../src/streamer.js');
const read = globalThis.fetch, styles = Promise.withResolvers();
let loads = 0;
globalThis.fetch = async (url, opts) => {
  if (String(url).split('?')[0].endsWith('/sign-brands.json')) {
    if (++loads === 1) {
      const data = await read(url, opts);
      await styles.promise;
      return data;
    }
    if (loads === 3) throw new Error('unavailable sign palette');
  }
  return read(url, opts);
};
globalThis.location.search = '?pool=0';
const x = -390, z = 1430, key = '-1,2';
function open() {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera();
  const s = S.createChunkStreamer(scene, manifest, overviewBuf, null, createZeroHitch({ scene, camera }));
  s.setQuality('low');
  return s;
}
const update = async s => {
  s.update(new THREE.Vector3(x, S.heightAt(x, z) + 2, z), null, true);
  await tick();
  s.flushCommits(0);
};
function signs(s) {
  assert.equal(s.signState(-1, 2), 2);
  const { signMesh, group } = s.facadeTiles.get(key);
  const meshes = group.children.filter(m => m.userData.isSign);
  assert.equal(meshes.length, 1);
  assert.equal(meshes[0], signMesh);
  const { signInfo, rects } = signMesh.userData;
  assert.ok(signInfo.length > 100 && rects.length >= 7 * signInfo.length);
  return { signInfo, rects };
}

const late = open();
await late.ensureInitial(x, z);
const facade = late.facadeTiles.get(key).group;
assert.ok(facade.children.length);
assert.equal(late.signState(-1, 2), 1);
await late.ensureInitial(x, z);
await update(late);
assert.equal(late.signState(-1, 2), 1);
assert.equal(loads, 1);
styles.resolve();
await tick();
await update(late);
const placed = signs(late);
assert.equal(late.facadeTiles.get(key).group, facade);
await late.ensureInitial(x, z);
assert.deepEqual(signs(late), placed);

setSignBrands({});
const early = open();
await early.ensureInitial(x, z);
assert.deepEqual(signs(early), placed);
setSignBrands({});
const missing = open();
await missing.ensureInitial(x, z);
assert.notDeepEqual(signs(missing).rects, placed.rects);
assert.equal(loads, 3);
console.log('[PASS] Seoul Station sign sizes, late style table, repeat visit and fallback');
