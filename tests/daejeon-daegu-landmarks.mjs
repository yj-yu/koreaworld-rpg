// Hanbit Tower: an upright stone shaft with one ring and a pale spire. File, licence and budget are checked by tests/bespoke-landmarks.mjs.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { inspectGlb } from '../public/contribute/asset-checks.mjs';

const read = f => JSON.parse(readFileSync('public/data/' + f, 'utf8')), id = 'daejeon-hanbit-tower';
const [hero] = read('world-static.json').heroLandmarks.filter(h => h.id === id), [meta] = read('landmarks-meta.json').meta.filter(m => m.id === id);
assert.equal(hero.name, '대전 한빛탑');
assert.equal(hero.gu, '대전 유성구');
assert.ok(Math.abs(hero.h - 93) < 1, 'published height of 93 m');
assert.ok(meta.near >= 1600 && meta.approxFacade && meta.approxDims);
const stats = inspectGlb(readFileSync('public/' + meta.glb));
assert.ok(stats.drawCalls === 1 && stats.tris < 10000, `${stats.drawCalls} draws, ${stats.tris} triangles`);
assert.ok(meta.emissiveNight > 0, 'night lights');
console.log('[PASS] Hanbit Tower', stats.tris);

// Probe the shipped surfaces at both detail levels. No image decoder is
// needed to test openings, so leave the embedded light maps to the renderer.
const loader = new GLTFLoader().register(() => ({
  name: 'geometry-only', loadTexture: async () => null,
}));
async function model(file) {
  const { scene } = await loader.parseAsync(Uint8Array.from(readFileSync('public/' + file)).buffer, '');
  scene.updateMatrixWorld();
  return scene;
}
const hanbit = await model(meta.glb), daegu = await model('models/heroes/daegu-83-tower.glb');
const front = (scene, x, y) => new Raycaster(new Vector3(x, y, 40), new Vector3(0, 0, -1))
  .intersectObject(scene)[0]?.point.z;
for (const close of [true, false]) {
  if (!close) for (const scene of [hanbit, daegu]) scene.traverse(node => {
    if (node.userData.standardCount) node.geometry.setDrawRange(0, node.userData.standardCount);
  });
  // Two recessed leaves remain in front of the stone shaft, behind the jambs.
  for (const s of [-1, 1]) {
    const door = front(hanbit, s * .52, 1.4), jamb = front(hanbit, s * 2.6, 1.4);
    assert.ok(door > 10 && jamb > door + .2, 'Hanbit entrance obscured or flush');
  }
  // Rays through each steel fan must see both steel and sky below a solid gallery.
  for (const [y, upper, end] of [[107, 112, 10], [132.5, 138, 7]]) {
    const hits = [];
    for (let x = 5.4; x <= end; x += .15) {
      hits.push(front(daegu, x, y));
      assert.ok(front(daegu, x, upper) > 0, 'missing observation gallery');
    }
    assert.ok(hits.some(z => z === undefined) && hits.some(z => z > 0), 'filled or absent fan at ' + y);
  }
}
console.log('[PASS] Hanbit entrance and both 83 Tower trusses, near and standard');
