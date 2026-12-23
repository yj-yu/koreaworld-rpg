import assert from 'node:assert/strict';
import { Matrix4, MeshBasicMaterial, OrthographicCamera, Raycaster, ShaderLib, Vector3 } from 'three';
import { THREE, S, manifest, overviewBuf, createZeroHitch } from '../scripts/stream-test-world.mjs';
import { attachTrees, detachTrees } from '../src/tile-presentation.js';
import { SWAY_K, SWAY_MAX_MS } from '../src/tree-wind.js';
import { treeInstances, treePacker } from '../src/tree-shadows.js';
import { broadleafSpecies } from '../src/tree-species.js';
import { midTreeGeometry } from '../src/tree-distance.js';

// Keep the original street selection on both sides of the origin.
for (const x of [-104, -1, 0, 13]) for (const z of [-95, -2, 0, 71]) {
  assert.equal(broadleafSpecies(x, z), (x * 31 + z * 17) & 1 ? 'ginkgo' : 'zelkova');
}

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

// Keep a sight line between four stands in the same 500 m tile. Aim a
// narrow camera through every vertex, even at the strongest wind.
const view = new OrthographicCamera(-.01, .01, .01, -.01, .1, 900);
const trees = [[-436, -416], [-88, -440], [-401, -52], [-62, -80]];
for (const [slot, species] of [['farC'], ['farZ', 'zelkova'], ['farG', 'ginkgo']]) {
  const mesh = midTreeGeometry(species), pos = mesh.attributes.position;
  const far = treeInstances(mesh, material, 4);
  far.treeSlot = slot;
  assert.ok(mesh.index.count <= 30);
  for (let i = 0; i < pos.count; i++) {
    p.fromBufferAttribute(pos, i);
    assert.ok(Math.hypot(p.x, p.z) <= (species ? .38 : .28) && p.y >= -.15 && p.y <= 1);
    if (species) {
      const { uv } = mesh.attributes;
      if (i < 4) assert.equal(uv.getY(i), 0, 'Opaque bark');
      else {
        assert.ok(uv.getY(i) > 0);
        assert.equal(uv.getX(i) > .5, species === 'ginkgo', 'Wrong half of leaf atlas');
      }
    }
  }
  const forest = { im: far, hs: new Set() }, pack = treePacker([forest]);
  const patch = { p: forest, a: new Float32Array(4 * 16), b: [-250, 8, -250, 350], on: false };
  function aim(x, y, z = 60) {
    view.position.set(x, y, z);
    view.updateMatrixWorld();
    pack(view, true);
  }
  for (const [i, [x, z]] of trees.entries()) {
    world.makeRotationY(i * .9).scale(new Vector3(18, 18, 18)).setPosition(x, 0, z);
    world.toArray(patch.a, 16 * i);
  }
  attachTrees(patch);
  aim(-250, 8);
  assert.equal(far.visible, false);
  assert.equal(far.count, 0, 'Empty strip through a sparse hillside');
  for (let i = 0; i < trees.length; i++) {
    aim(trees[i][0], 8);
    assert.equal(far.count, 1);
    assert.equal(far.visible, true);
    assert.equal(far.castShadow, false);
    const matrix = patch.a.subarray(16 * i, 16 * i + 16);
    assert.deepEqual(far.instanceMatrix.array.subarray(0, 16), matrix);
    const version = far.instanceMatrix.version;
    world.fromArray(matrix);
    for (let j = 0; j < pos.count; j++) {
      p.fromBufferAttribute(pos, j);
      const offset = 18 * SWAY_K * SWAY_MAX_MS ** 2 * Math.max(0, p.y - .3) ** 2;
      p.applyMatrix4(world);
      for (const dx of [-offset, offset]) {
        aim(p.x + dx, p.y);
        assert.equal(far.count, 1, 'Clipped a root or swaying branch');
      }
    }
    assert.equal(far.instanceMatrix.version, version, 'Turning within one stand must not repack it');
  }
  aim(-436, 8, -460);
  assert.equal(far.count, 0);
  aim(-436, 8);
  detachTrees(patch);
  pack(view, true);
  assert.equal(far.count, 0);
  assert.deepEqual(far.instanceMatrix.updateRanges, []);
  far.dispose();
  mesh.dispose();
}

// Replay changes without drawing after every camera update. Apply only
// the declared upload ranges to a second buffer, just as WebGL does.
{
  const im = treeInstances(geometry, material, 3);
  im.treeSlot = 'farG';
  const group = { im, hs: new Set() }, fill = treePacker([group]);
  const buffer = new Float32Array(160 * 16), patches = [];
  const cam = new OrthographicCamera(-450, 450, 40, -40, .1, 1200);
  const visible = new Set();
  for (let j = 0; j < 17; j++) {
    const arr = new Float32Array(16 * (j % 5 + 1));
    for (let i = 0; i < arr.length; i += 16) {
      world.makeScale(10, 10, 10).setPosition(j * 100, 2, -10 - i);
      world.toArray(arr, i);
    }
    const h = { p: group, a: arr, vis: { visible: true } };
    attachTrees(h);
    patches.push(h);
  }
  let disposed = 0;
  im.addEventListener('dispose', () => disposed++);
  for (let t = 0; t < 224; t++) {
    const h = patches[t * 13 % patches.length];
    if (t % 3 === 0) h.vis.visible = !h.vis.visible;
    if (t % 4 === 0) {
      if (group.hs.has(h)) detachTrees(h);
      else attachTrees(h);
    }
    const x = (t * 7 % 27 - 6) * 100;
    cam.position.set(x, 2, 0);
    cam.updateMatrixWorld();
    fill(cam, false);
    assert.ok(im.instanceMatrix.updateRanges.length <= 128);
    if (t % 3 === 0 || (t >= 140 && t < 211)) continue;
    visible.clear();
    for (const row of group.hs) if (row.vis.visible && Math.abs(row.a[12] - x) < 450) {
      for (let i = 0; i < row.a.length; i += 16) visible.add(row.a.subarray(i, i + 16).join(','));
    }
    const m = im.instanceMatrix;
    for (const { start, count } of m.updateRanges) {
      assert.ok(count && start + count <= m.array.length);
      buffer.set(m.array.subarray(start, start + count), start);
    }
    m.clearUpdateRanges();
    assert.equal(im.visible, visible.size > 0);
    assert.equal(im.count, visible.size);
    for (let i = 0; i < im.count * 16; i += 16) {
      assert.ok(visible.delete(buffer.subarray(i, i + 16).join(',')), 'Stale or duplicate GPU slot');
    }
  }
  assert.equal(disposed, 1, 'Release the small buffer on growth');
  im.dispose();
}
material.dispose();
geometry.dispose();

const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera();
const stream = S.createChunkStreamer(scene, manifest, overviewBuf, null, createZeroHitch({ scene, camera }));
// onBeforeCompile receives a renderer as its second argument. Only the
// broadleaf branch has a boolean opt-in for spring and autumn colours.
for (const key of ['tree0', 'tree1', 'far', 'farLeaf']) {
  const m = stream.mats[key];
  const base = m.isMeshLambertMaterial ? ShaderLib.lambert : ShaderLib.standard;
  const shader = { ...base, uniforms: {} };
  m.onBeforeCompile(shader, { isWebGLRenderer: true });
  assert.match(shader.vertexShader, /uWind/);
  assert.match(shader.fragmentShader, /uSnowL/);
  assert.equal(shader.fragmentShader.includes('uBloom'), key === 'tree1' || key === 'farLeaf');
  assert.equal(shader.fragmentShader.includes('uAut'), key === 'tree1' || key === 'farLeaf');
  if (key === 'farLeaf') {
    const bark = shader.fragmentShader.indexOf('vMapUv.y==0.');
    assert.ok(bark > 0 && bark < shader.fragmentShader.indexOf('#include <alphatest_fragment>'));
  }
  assert.equal(shader.vertexShader.includes('vCh'), key === 'tree1' || key === 'farLeaf');
}
assert.equal(stream.mats.farLeaf.map, stream.mats.tree1.map);
assert.equal(stream.mats.farLeaf.color, stream.mats.tree1.color);
assert.equal(stream.mats.far.map, stream.mats.tree0.map);
assert.ok(stream.mats.far.map && stream.mats.far.alphaTest > 0);
// A closed forest in a near tile: each tree stands either in the full crown
// and trunk pools or in the distant pool. Lone trees stay whole much further.
{
  const pools = Object.fromEntries(['pineC', 'pineT', 'farC'].map(k => {
    const im = treeInstances(geometry, material, 8192);
    im.treeSlot = k;
    return [k, { im, hs: new Set() }];
  }));
  const near = Object.values(pools), fill = treePacker(near), rows = [];
  for (let x = 2; x < 250; x += 6) for (let z = 2; z < 500; z += 6) rows.push([x, z]);
  const forest = rows.length;
  rows.push([340, 60], [380, 160]); // lawn trees
  const a = new Float32Array(rows.length * 16);
  rows.forEach(([x, z], i) => world.makeScale(12, 12, 12).setPosition(x, 0, z).toArray(a, i * 16));
  const lod = { pine: true };
  for (const p of near) attachTrees({ p, a, b: [250, 5, 250, 400], on: false, lod });
  const cam = new OrthographicCamera(-900, 900, 900, -900, -900, 900);
  const at = (x, y, z) => { cam.position.set(x, y, z); cam.updateMatrixWorld(); fill(cam, true); };
  const keys = p => Array.from({ length: p.im.count }, (_, i) => p.im.instanceMatrix.array[i * 16 + 12] + ',' + p.im.instanceMatrix.array[i * 16 + 14]);
  at(120, 2, 120);
  const crowns = keys(pools.pineC), trunks = keys(pools.pineT), far = keys(pools.farC);
  assert.deepEqual(crowns, trunks, 'every crown keeps its trunk');
  assert.equal(new Set([...crowns, ...far]).size, rows.length, 'no tree lost');
  assert.equal(crowns.length + far.length, rows.length, 'no tree drawn twice');
  assert.ok(crowns.length < forest / 4 && crowns.length > 200, `full trees ${crowns.length}`);
  // Lone trees stay whole up to about 130 m, twice as far as forest trees, and are single thin crowns beyond.
  for (const [x, z] of rows.slice(forest)) assert.ok(far.includes(x + ',' + z), 'lone tree 230 m away is a distant one');
  at(262, 2, 110);
  for (const [x, z] of rows.slice(forest)) assert.ok(Math.hypot(x - 262, z - 110) > 80 && keys(pools.pineC).includes(x + ',' + z), 'lone tree stays whole');
  at(120, 2, 120);
  for (const [x, z] of rows) if (Math.hypot(x - 120, z - 120) < 45) assert.ok(crowns.includes(x + ',' + z));
  // Walk away and back: the same partition, never a stale copy.
  at(120, 2, 420);
  assert.equal(new Set([...keys(pools.pineC), ...keys(pools.farC)]).size, rows.length);
  at(120, 2, 120);
  assert.deepEqual(new Set(keys(pools.pineC)), new Set(crowns));
  // Trees that ask for less (the yards of apartment estates) are single thin crowns sooner.
  {
    const yard = { pine: true, reach: 45 }, b2 = new Float32Array(32), pool = { im: treeInstances(geometry, material, 8), hs: new Set() }; pool.im.treeSlot = 'pineC';
    world.makeScale(9, 9, 9).setPosition(700, 0, 20).toArray(b2); world.makeScale(9, 9, 9).setPosition(780, 0, 20).toArray(b2, 16);
    attachTrees({ p: pool, a: b2, b: [740, 5, 20, 60], on: false, lod: yard });
    cam.position.set(690, 2, 20); cam.updateMatrixWorld(); treePacker([pool])(cam, true); assert.equal(pool.im.count, 1); pool.im.dispose();
  }
  // Seen from high above, no crown is drawn leaf by leaf.
  at(120, 340, 120);
  assert.equal(pools.pineC.im.count, 0);
  for (const p of near) p.im.dispose();
}

console.log('Mid-distance trees', { bytes, samples });
