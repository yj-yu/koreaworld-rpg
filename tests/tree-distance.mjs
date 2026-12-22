import assert from 'node:assert/strict';
import { Matrix4, MeshBasicMaterial, OrthographicCamera, Raycaster, ShaderLib, Vector3 } from 'three';
import { THREE, S, manifest, overviewBuf, createZeroHitch } from '../scripts/stream-test-world.mjs';
import { attachTrees, detachTrees } from '../src/tile-presentation.js';
import { SWAY_K, SWAY_MAX_MS } from '../src/tree-wind.js';
import { treeInstances, treePacker } from '../src/tree-shadows.js';
import { midTreeGeometry } from '../src/tree-distance.js';

// Keep the old two open five-sided cones' budget. The stem and both
// layers of needles share one draw and one transform in the forest pool.
const geometry = midTreeGeometry();
const { position, normal, color, uv } = geometry.attributes;
assert.equal(geometry.groups.length, 0);
assert.equal(geometry.index.count, 30);
assert.equal(color.count, position.count);
assert.equal(normal.count, position.count);
assert.equal(uv.count, position.count);
assert.ok(color.normalized && uv.normalized);
const rim = new Map();
let joins = 0;
const bytes = Object.values(geometry.attributes).reduce((sum, a) => sum + a.array.byteLength,
  geometry.index.array.byteLength);
assert.ok(bytes <= 512, bytes);

const p = new Vector3();
for (let i = 0; i < position.count; i++) {
  p.fromBufferAttribute(position, i);
  // Road clearance uses the smaller conifer crown radius. Keep the
  // existing 15% below-ground culling allowance even on the tallest trees.
  assert.ok(p.y >= -.15 && p.y <= 1 && Math.hypot(p.x, p.z) <= .28);
  const n = new Vector3().fromBufferAttribute(normal, i);
  assert.ok(Math.abs(n.length() - 1) < 1e-5);
  if (color.getX(i) > color.getY(i)) assert.ok(n.y < .4, 'Snow on the stem');
  const key = p.toArray().join(',');
  const prev = rim.get(key);
  if (prev !== undefined) {
    assert.notEqual(uv.getX(prev), uv.getX(i));
    assert.deepEqual(n, p.fromBufferAttribute(normal, prev), 'Visible lighting seam');
    joins++;
  } else rim.set(key, i);
}
assert.ok(joins > 0);
const a = new Vector3(), b = new Vector3(), c = new Vector3();
for (let i = 0; i < geometry.index.count; i += 3) {
  [a, b, c].forEach((v, j) => v.fromBufferAttribute(position, geometry.index.getX(i + j)));
  const n = b.sub(a).cross(c.sub(a));
  assert.ok(n.length() > 1e-5 && n.y > 0, 'Missing or reversed face');
}

const material = new MeshBasicMaterial({ vertexColors: true });
const pool = treeInstances(geometry, material, 1);
pool.count = 1;
const ray = new Raycaster(), world = new Matrix4();
let samples = 0;
for (const height of [6.5, 18]) {
  world.makeScale(height, height, height).setPosition(2355, 109, -4136);
  pool.setMatrixAt(0, world);
  pool.computeBoundingSphere();
  for (let i = 0; i < 36; i++) {
    const angle = Math.PI * i / 18;
    const dir = new Vector3(Math.cos(angle), 0, Math.sin(angle));
    for (const y of [0, .1, .25, .35, .5, .65, .8, .9]) {
      const at = new Vector3(0, y, 0).applyMatrix4(world);
      ray.set(at.addScaledVector(dir, -height), dir);
      const hit = ray.intersectObject(pool, false)[0];
      assert.ok(hit && hit.instanceId === 0, `Gap at height ${y} from direction ${i}`);
      samples++;
    }
  }
}
pool.dispose();

// One 500 m patch, four occupied corners and a clear line of sight
// between them. The tile sphere overlaps every view in this test.
const far = treeInstances(geometry, material, 4);
far.treeSlot = 'farC';
const forest = { im: far, hs: new Set() }, pack = treePacker([forest]);
const patch = { p: forest, a: new Float32Array(4 * 16), b: [-250, 8, -250, 350], on: false };
const view = new OrthographicCamera(-.01, .01, .01, -.01, .1, 900);
function aim(x, y, z = 60) {
  view.position.set(x, y, z);
  view.updateMatrixWorld();
  pack(view, true);
}
const trees = [[-436, -416], [-88, -440], [-401, -52], [-62, -80]];
for (const [i, [x, z]] of trees.entries()) {
  world.makeRotationY(i * .9).scale(new Vector3(18, 18, 18)).setPosition(x, 0, z);
  world.toArray(patch.a, 16 * i);
}
attachTrees(patch);
aim(-250, 8);
assert.equal(far.count, 0, 'Empty strip through a sparse hillside');
aim(-436, 8);
assert.equal(far.count, trees.length);
assert.equal(far.castShadow, false);
assert.deepEqual(far.instanceMatrix.array, patch.a);
const version = far.instanceMatrix.version;
for (let i = 0; i < trees.length; i++) {
  world.fromArray(patch.a, i * 16);
  for (let j = 0; j < position.count; j++) {
    p.fromBufferAttribute(position, j);
    // Aim the narrow view through every vertex at both wind extremes.
    const offset = 18 * SWAY_K * SWAY_MAX_MS ** 2 * Math.max(0, p.y - .3) ** 2;
    p.applyMatrix4(world);
    for (const dx of [-offset, offset]) {
      aim(p.x + dx, p.y);
      assert.equal(far.count, trees.length, 'Clipped a root or swaying branch');
    }
  }
}
assert.equal(far.instanceMatrix.version, version, 'Turning within one stand must not repack it');
aim(-436, 8, -460);
assert.equal(far.count, 0);
aim(-436, 8);
detachTrees(patch);
pack(view, true);
assert.equal(far.count, 0);
assert.deepEqual(far.instanceMatrix.updateRanges, []);
far.dispose();
material.dispose();
geometry.dispose();

const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera();
const stream = S.createChunkStreamer(scene, manifest, overviewBuf, null, createZeroHitch({ scene, camera }));
// onBeforeCompile receives a renderer as its second argument. Only the
// broadleaf branch has a boolean opt-in for spring and autumn colours.
for (const key of ['tree0', 'tree1', 'far']) {
  const m = stream.mats[key];
  const base = m.isMeshLambertMaterial ? ShaderLib.lambert : ShaderLib.standard;
  const shader = { ...base, uniforms: {} };
  m.onBeforeCompile(shader, { isWebGLRenderer: true });
  assert.match(shader.vertexShader, /uWind/);
  assert.match(shader.fragmentShader, /uSnowL/);
  assert.equal(shader.fragmentShader.includes('uBloom'), key === 'tree1');
  assert.equal(shader.fragmentShader.includes('uAut'), key === 'tree1');
  assert.equal(shader.vertexShader.includes('vCh'), key === 'tree1');
}
assert.equal(stream.mats.far.map, stream.mats.tree0.map);
assert.ok(stream.mats.far.map && stream.mats.far.alphaTest > 0);
console.log('Mid-distance trees', { bytes, samples });
