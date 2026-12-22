// Static street details keep their placement and identity when rendered in one page.
import { reach } from '../public/app-ext/prop-levels.js';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Scene, PerspectiveCamera, Matrix4, Vector3, Frustum, Sphere } from 'three';
import { createRooftopProps } from '../src/props/rooftop-props.js';
import { ChunkCollider } from '../src/streamer.js';

import { streetPropsNear } from '../public/interact/city-interact.js';
const slots = JSON.parse(await readFile('public/data/city-interact.json')).slots;
const original = globalThis.fetch;
const meta = JSON.parse(await readFile('public/data/rooftop-props-meta.json'));
const data = JSON.parse(await readFile('public/data/seoul-community-props.json'));
const names = new Set(meta.files.slice(43, 43 + meta.ck.length));
const scene = new Scene(), coll = new ChunkCollider();
const origin = { lat: 37.5665, lon: 126.978, kx: 88237.38064104556, kz: 110950 };
const at = ([lat, lon]) => ({ x: (lon - origin.lon) * origin.kx, z: (origin.lat - lat) * origin.kz });
const point = id => at(data.find(s => s.id === id).c);
let low = false, props;
const make = async supported => {
  props = createRooftopProps({
    scene, manifest: { origin }, coll, heightAt: (x, z) => .03 * x - .04 * z,
    streamer: { committedCount: 0 }, isLowSpec: () => low,
    renderer: { extensions: { has: k => supported && k === 'WEBGL_multi_draw' } },
  });
  await props.readyPromise;
};
function move(pos) {
  for (let j = 0; j < 5; j++) props.update(.25, pos, 'night');
}
const live = () => scene.children.filter(m => names.has(m.name) && m.count);
const matrices = () => live().map(m => [m.name, ...m.instanceMatrix.array.slice(0, m.count * 16)]).sort();
const first = point('namdaemun-market');
const label = 'seoul-street-details';
try {
  globalThis.fetch = async url => {
    if (url.endsWith('chunks/bake-tiles.json')) return Response.json([]);
    const path = url.endsWith('.glb') ? 'models/' + url.split('/').at(-1) : url;
    return new Response(await readFile('public/' + path));
  };
  await make(false);
  move(first);
  assert.ok(!scene.getObjectByName(label) && live().every(m => m.visible));
  const expected = matrices();
  props.dispose();

  await make(true);
  move(first);
  const batch = scene.getObjectByName(label);
  assert.ok(batch?.visible && batch.isBatchedMesh);
  assert.deepEqual(matrices(), expected);
  const resources = [batch.geometry, batch._matricesTexture, batch._indirectTexture];
  let freed = 0;
  for (const r of resources) r.addEventListener('dispose', () => freed++);
  const cam = new PerspectiveCamera(54, 16/9, .1, 1700);
  const frame = new Matrix4(), v = new Vector3();
  const index = batch.geometry.index.array;
  assert.ok(index instanceof Uint32Array || batch.geometry.attributes.position.count <= 65535);
  const interactive = new Set(slots.map(slot=>slot[0]));
  let tested = 0;
  const checkSlot = (m, enabled) => {
    const slot = slots.find(s=>s[0]===m.name);
    const out = [];
    m.getMatrixAt(0,frame);
    streetPropsNear([slot], name=>scene.getObjectByName(name), frame.elements[12], frame.elements[14], out);
    if (!enabled) return assert.equal(out.length,0);
    v.set(slot[3],0,slot[4]).applyMatrix4(frame);
    assert.ok(out.some(o=>o.kind===slot[1] && Math.hypot(o.x-v.x,o.z-v.z)<1e-5), m.name+' hidden from street interaction');
    tested++;
  };
  for (const pos of [first, point('gwangjang-market'), point('seongsu-alley'), first]) {
    move(pos);
    const sources = live().filter(m => !m.visible);
    assert.ok(batch.visible && sources.length >= 6);
    for (const m of sources) if (interactive.has(m.name)) checkSlot(m,true);
    const all = [];
    for (const m of sources.sort((a, b) => a.geometry.attributes.position.count - b.geometry.attributes.position.count)) {
      for (let j = 0; j < m.count; j++) {
        m.getMatrixAt(j, frame);
        all.push({ m, matrix: frame.clone(), sphere: new Sphere().copy(m.geometry.boundingSphere).applyMatrix4(frame) });
      }
    }
    for (const yaw of [0, 1.2, 2.6, 4.1]) {
      cam.position.set(pos.x, .03 * pos.x - .04 * pos.z + 2, pos.z);
      cam.rotation.y = yaw;
      cam.updateMatrixWorld();
      const fr = new Frustum().setFromProjectionMatrix(new Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
      batch.onBeforeRender(null, scene, cam);
      const ids = batch._indirectTexture.image.data.slice(0, batch._multiDrawCount);
      assert.equal(new Set(ids).size, ids.length);
      for (let i = 0; i < all.length; i++) {
        const { m, matrix, sphere } = all[i];
        const n = ids.indexOf(i), end = reach(2 * sphere.radius).end; // a prop of about two pixels is left out
        if (fr.intersectsSphere(sphere) && sphere.center.distanceTo(cam.position) < end) assert.ok(n >= 0, m.name);
        if (n < 0) continue;
        assert.ok(frame.fromArray(batch._matricesTexture.image.data, 16 * i).equals(matrix), m.name);
        const g = m.geometry;
        if (sphere.center.distanceTo(cam.position) > reach(2 * sphere.radius).far) continue; // may be the far version
        assert.equal(batch._multiDrawCounts[n], g.index.count);
        const start = batch._multiDrawStarts[n] / index.BYTES_PER_ELEMENT;
        for (const k of [0, Math.floor(g.index.count / 2), g.index.count - 1]) {
          for (const name of ['position', 'normal', 'color']) {
            const expected = v.fromBufferAttribute(g.attributes[name], g.index.array[k]);
            assert.ok(new Vector3().fromBufferAttribute(batch.geometry.attributes[name], index[start + k]).equals(expected), m.name);
          }
        }
      }
    }
  }
  // The tunnel pass can clear a transform between two frames, even when
  // buildings and placement did not change.
  const id = batch._indirectTexture.image.data[0];
  assert.ok(batch._multiDrawCount);
  frame.fromArray(batch._matricesTexture.image.data, id * 16);
  const sources = live().filter(m => !m.visible);
  let changed = false;
  for (const m of sources) {
    for (let i = 0; i < m.count; i++) {
      const pose = new Matrix4();
      m.getMatrixAt(i, pose);
      if (!pose.equals(frame)) continue;
      m.instanceMatrix.array.fill(0, 16 * i, 16 * i + 11);
      m.instanceMatrix.needsUpdate = true;
      const draws = batch._multiDrawCount;
      batch.onBeforeRender(null, scene, cam);
      assert.equal(batch._multiDrawCount, draws - 1);
      m.setMatrixAt(i, pose);
      m.instanceMatrix.needsUpdate = true;
      batch.onBeforeRender(null, scene, cam);
      assert.equal(batch._multiDrawCount, draws);
      changed = true;
      break;
    }
    if (changed) break;
  }
  assert.ok(changed);
  console.log('interactive batches',tested);
  assert.ok(tested>0);
  low = true;
  move(first);
  assert.ok(!batch.visible && live().every(m => !m.visible));
  for (const m of live()) if (interactive.has(m.name)) checkSlot(m,false);
  low = false;
  move(first);
  assert.ok(batch.visible);
  move({x: 25000, z: 24000});
  assert.ok(!batch.visible && !live().length);
  props.dispose(); props.dispose();
  assert.equal(freed, 3);
  assert.equal(scene.getObjectByName(label), undefined);
  console.log('[PASS] street detail page, 3 districts, 4 camera directions, fallback, low spec and disposal');
} finally {
  props?.dispose();
  globalThis.fetch = original;
}
