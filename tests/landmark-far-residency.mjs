// A small resident batch must draw the same triangles, including on the
// frame that crosses the visibility limit or interrupts an earlier trip.
import assert from 'node:assert/strict';
import { BufferGeometry, Scene } from 'three';
import { sampled } from './helpers/coverage.mjs';
import { localLandmarkFiles } from './helpers/landmark-meshes.mjs';
import '../scripts/lib/world-static.mjs';

const restore = localLandmarkFiles(), files = globalThis.fetch;
// Leave the far silhouettes on screen while waiting for detailed models.
globalThis.fetch = u => String(u.url ?? u).endsWith('.glb') ? new Promise(() => {}) : files(u);
const bytes = mesh => Object.values(mesh.geometry.attributes).reduce((sum, a) => sum + a.array.byteLength, mesh.geometry.index?.array.byteLength ?? 0);
let catalog, live;
try {
  const { createLandmarkManager } = await import('../src/landmarks/index.js');
  const { skylineBatch } = await import('../src/landmarks/skyline.js');
  const make = focus => createLandmarkManager({ scene: new Scene(), focus, heightAt: () => 31 });
  catalog = make();
  const far = catalog.entries.filter(e => e.farMesh);
  const seen = new Set();
  const songdo = catalog.get('songdo-campustown-rise-a'), jeju = catalog.get('jeju-dream-tower');
  const north = { x: -110120, z: -160120 }, seoul = { x: 0, z: 0 };
  // Interrupt each column, then the index and bounds. The working
  // rows are borrowed, only the partial output belongs to the page.
  const original = songdo.farMesh.geometry;
  const {position, normal, color, uv} = original.attributes;
  const part = {pos: position.array, nor: normal.array, col: color.array, uv: uv.array, count: position.count};
  for (let step = 3; step <= 7; step++) {
    const staging = skylineBatch([{ ...songdo, farMesh: {} }], null, songdo, () => () => part);
    const dispose = BufferGeometry.prototype.dispose, discarded = [];
    try {
      BufferGeometry.prototype.dispose = function () { discarded.push(this); dispose.call(this); };
      for (let i = 0; i < step; i++) assert.ok(!staging.next().done);
      staging.return();
    } finally { BufferGeometry.prototype.dispose = dispose; }
    assert.equal(discarded.length, 1, 'only the combined geometry needs disposal');
    const [g] = discarded;
    assert.equal(Object.keys(g.attributes).length, Math.min(step - 2, 4));
    assert.equal(!!g.index, step === 7);
    if (ArrayBuffer.prototype.transfer) {
      for (const a of [...Object.values(g.attributes), g.index]) if (a) assert.equal(a.array.byteLength, 0);
    }
    for (const a of Object.values(original.attributes)) assert.ok(a.array.byteLength);
  }
  live = make(songdo);
  const batch = live.root.getObjectByName('lm-far-batch');
  function checkBounds() {
    // Three sorts even a mesh with frustum culling disabled. If the sphere
    // is missing after upload, the first draw borrows the position array.
    const g = batch.geometry;
    assert.equal(g.index.array.BYTES_PER_ELEMENT, g.attributes.position.count > 65535 ? 4 : 2);
    assert.ok(bytes(batch) < g.index.count * (3 + 3 + 2 + 3) * Float32Array.BYTES_PER_ELEMENT, 'including the index costs less than eleven floats per corner');
    assert.ok(g.boundingSphere, 'prepare the sort centre before the card receives the positions');
    const ref = new BufferGeometry().setAttribute('position', g.attributes.position);
    ref.computeBoundingSphere();
    assert.deepEqual(g.boundingSphere, ref.boundingSphere);
  }
  checkBounds();
  assert.ok(batch.geometry.index.array instanceof Uint16Array);
  const full = bytes(catalog.root.getObjectByName('lm-far-batch'));
  const trim = live.root.getObjectByName('lm-roof-lights');
  assert.equal(trim.material.uniforms.anchors.value, batch._matricesTexture);
  assert.ok(bytes(batch) > 0 && bytes(batch) < full / 5, 'Songdo should not allocate a national batch');
  assert.ok(live.entries.every(e => !e.farMesh?.geometry?.attributes.position), 'no second copy per building');

  function check(p) {
    live.update(p);
    batch.onBeforeRender();
    const ids = batch._indirectTexture.image.data;
    let k = 0;
    for (const [i, e] of far.entries()) {
      if ((e.x - p.x) ** 2 + (e.z - p.z) ** 2 >= e.farRadius ** 2) continue;
      assert.equal(ids[k], i, e.id);
      seen.add(e.id);
      const start = batch._multiDrawStarts[k], count = batch._multiDrawCounts[k++];
      assert.equal(count, e.farMesh.geometry.attributes.position.count);
      const index = batch.geometry.index.array, at = start / index.BYTES_PER_ELEMENT;
      assert.ok(Number.isInteger(at) && at >= 0 && at + count <= index.length);
      for (const [name, a] of Object.entries(e.farMesh.geometry.attributes)) {
        const src = batch.geometry.attributes[name].array, read = new Float32Array(a.array.length);
        for (let j = 0; j < count; j++) {
          const source = index[at + j] * a.itemSize;
          for (let c = 0; c < a.itemSize; c++) read[j * a.itemSize + c] = src[source + c];
        }
        assert.deepEqual(read, a.array, e.id + '/' + name);
      }
    }
    assert.equal(batch._multiDrawCount, k);
    if (k) assert.ok(batch.visible);
    return k;
  }

  const first = batch.geometry;
  let retired = 0;
  first.addEventListener('dispose', () => retired++);
  check(songdo);
  check({ x: songdo.x + 100, z: songdo.z });
  assert.equal(batch.geometry, first);
  const trip = live.prepareFar(seoul.x, seoul.z);
  globalThis.__koopWork.pump();
  const cancelled = live.prepareFar(jeju.x, jeju.z);
  await cancelled;
  await trip;
  check(songdo);
  const retry = live.prepareFar(jeju.x, jeju.z);
  assert.notEqual(retry, cancelled, 'an abandoned destination must not stay resident');
  await retry;
  assert.equal(batch.geometry, first, 'leave the current view intact until the player moves');
  assert.equal(live.prepareFar(songdo.x, songdo.z), undefined, 'return to the current neighbourhood');
  const again = live.prepareFar(jeju.x, jeju.z);
  assert.notEqual(again, retry, 'a trip close to home releases the other destination immediately');
  await again;
  check(jeju);
  assert.equal(retired, 1);
  if (ArrayBuffer.prototype.transfer) assert.equal(bytes({ geometry: first }), 0);
  assert.ok(bytes(batch) < full / 20);
  await live.prepareFar(north.x, north.z);
  assert.equal(check(north), 0);
  assert.equal(bytes(batch), 0);
  assert.equal(batch.visible, false);
  live.setTod({ id: 'night', dark: 1 });
  check(seoul); // jump without prefetch
  assert.ok(trim.visible);
  const center = batch.geometry;
  check({ x: 3400, z: 0 }); // cross the prefetch threshold on the way east
  await live.prepareFar(3400, 0);
  check({ x: 3500, z: 0 });
  assert.notEqual(batch.geometry, center);
  checkBounds();
  const metro = batch.geometry;
  assert.ok(metro.index.array instanceof Uint32Array);
  check(catalog.get('lotte-tower'));
  assert.equal(batch.geometry, metro, 'reuse the city batch through Jamsil');
  for (const offset of [-1, 0, 1]) check({ x: songdo.x + songdo.farRadius + offset, z: songdo.z });
  if (!sampled) {
    for (const e of far) if (!seen.has(e.id)) check(e);
    assert.equal(seen.size, far.length);
  }
  check(seoul);
  const pending = live.prepareFar(jeju.x, jeju.z);
  const last = batch.geometry;
  last.addEventListener('dispose', () => retired++);
  live.dispose();
  assert.equal(live.prepareFar(seoul.x, seoul.z), undefined);
  live = null;
  await pending;
  assert.equal(retired, 2);
  if (ArrayBuffer.prototype.transfer) {
    assert.equal(bytes(trim), 0, 'the roof lights leave with their anchors');
    assert.equal(trim.geometry.index.array.byteLength, 0);
  }
  console.log('landmark-far-residency ok', seen.size, 'of', far.length, 'catalog silhouettes');
} finally {
  live?.dispose();
  catalog?.dispose();
  restore();
}
