import assert from 'node:assert/strict';
import { Matrix4, MeshBasicMaterial, OrthographicCamera, ShaderLib, Vector3 } from 'three';
import { THREE, S, manifest, overviewBuf, createZeroHitch } from '../scripts/stream-test-world.mjs';
import { attachTrees, detachTrees } from '../src/tile-presentation.js';
import { SWAY_K, SWAY_MAX_MS } from '../src/tree-wind.js';
import { prepareStands, treeInstances, treePacker } from '../src/tree-shadows.js';
import { broadleafSpecies } from '../src/tree-species.js';
import { midTreeGeometry, sprayVertices, CROWN_V, LEAF_F, THROUGH_F } from '../src/tree-distance.js';

// Keep the original street selection on both sides of the origin.
for (const x of [-104, -1, 0, 13]) for (const z of [-95, -2, 0, 71]) {
  assert.equal(broadleafSpecies(x, z), (x * 31 + z * 17) & 1 ? 'ginkgo' : 'zelkova');
}

// Keep the old budget of ten triangles: a stem of three and three sprays of two
// share one draw and one transform in the forest pool.
const geometry = midTreeGeometry();
const material = new MeshBasicMaterial({ vertexColors: true });
const world = new Matrix4(), p = new Vector3();
let bytes = 0, samples = 0;
for (const species of ['pine', 'zelkova', 'ginkgo']) {
  const g = midTreeGeometry(species), { position, normal, color, uv, corner } = g.attributes;
  assert.equal(g.groups.length, 0);
  assert.equal(g.index.count, 27);
  for (const a of [normal, color, uv, corner]) assert.equal(a.count, position.count);
  assert.ok(color.normalized && uv.normalized && corner.normalized);
  bytes = Object.values(g.attributes).reduce((sum, a) => sum + a.array.byteLength, g.index.array.byteLength);
  assert.ok(bytes <= 576, bytes);
  // Road clearance uses the smaller conifer crown radius.
  const reach = species === 'pine' ? .28 : .38;
  for (let i = 0; i < position.count; i++) {
    const n = new Vector3().fromBufferAttribute(normal, i);
    assert.ok(Math.abs(n.length() - 1) < 1e-5);
    if (i < 4) { assert.equal(corner.getX(i), 0); assert.ok(n.y < .4, 'Snow on the stem'); }
  }
  // The same turn as CROWN_V, from the valley, the side and the air.
  for (const pitch of [-.3, 0, .6, 1.4]) for (let k = 0; k < 12; k++) {
    const yaw = k * Math.PI / 6, eye = new Vector3(Math.cos(yaw) * Math.cos(pitch), Math.sin(pitch), Math.sin(yaw) * Math.cos(pitch));
    const side = new Vector3(eye.z, 0, -eye.x).normalize(), lift = eye.clone().cross(side);
    for (let i = 4; i < position.count; i += 4) {
      const at = [0, 1, 2, 3].map(j => {
        const c = [corner.getX(i + j), corner.getY(i + j)], mid = new Vector3().fromBufferAttribute(position, i + j).sub(p.set(...c, 0));
        assert.ok(Math.hypot(mid.x, mid.z) + Math.abs(c[0]) <= reach, 'A crown wider than its clearance');
        assert.ok(mid.y + Math.abs(c[1]) <= 1.01 && mid.y - Math.abs(c[1]) > .2);
        samples++;
        return mid.addScaledVector(side, c[0]).addScaledVector(lift, c[1]);
      });
      const face = at[1].sub(at[0]).cross(at[2].sub(at[0]));
      assert.ok(face.dot(eye) > .01, 'A spray seen from behind or on its edge');
    }
  }
  g.dispose();
}
{
  // Every anchor the rules are written over must still be there.
  const s = { uniforms: {}, vertexShader: ShaderLib.lambert.vertexShader, fragmentShader: ShaderLib.lambert.fragmentShader };
  sprayVertices(s);
  assert.ok(s.vertexShader.includes(CROWN_V) && s.vertexShader.includes('transformed=sprayAt;') && s.vertexShader.includes('attribute vec2 corner;'));
  assert.ok(s.vertexShader.indexOf('#include <uv_vertex>') < s.vertexShader.indexOf(CROWN_V), 'the mirrored picture comes after the plain one');
  assert.ok(s.vertexShader.indexOf(CROWN_V) < s.vertexShader.indexOf('#include <defaultnormal_vertex>'));
  assert.match(LEAF_F, /if\(uAut>0\.\)/, 'the autumn mix ends with the season of the place');
}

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
    assert.ok(Math.hypot(p.x, p.z) <= (species ? .38 : .28) && p.y >= -.15 && p.y <= 1.01);
    const { uv } = mesh.attributes;
    if (i < 4) assert.equal(uv.getY(i), 0, 'Opaque bark');
    else {
      assert.ok(uv.getY(i) > 0);
      assert.equal(uv.getY(i) > .5, !!species, 'Pines lie in the lower half of the picture');
      assert.equal(uv.getX(i) > .5, species === 'ginkgo', 'Wrong half of leaf atlas');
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

// More than 24,576 trees of the same species can be in view. Bringing
// in a few more rows must not replace the entire buffer on each reveal.
{
  const im = treeInstances(geometry, material, 24576);
  im.treeSlot = 'farG';
  const pool = { im, hs: new Set() }, pack = treePacker([pool]);
  const cam = new OrthographicCamera(-120, 120, 40, -40, .1, 200);
  let drops = 0;
  im.addEventListener('dispose', () => drops++);
  const plant = (x, n = 1) => {
    const a = new Float32Array(n * 16);
    for (let i = 0; i < n; i++) world.makeTranslation(x, 0, -1 - i % 100).toArray(a, i * 16);
    attachTrees({ p:pool, a });
    pack(cam, false);
  };
  plant(5, 24576);
  for (let i = 0; i < 16; i++) plant(10 + i);
  assert.equal(drops, 1);
  assert.ok(im.instanceMatrix.count - im.count < 4096, 'bounded spare rows');
  assert.equal(im.count, 24592);
  const x = i => im.instanceMatrix.array[i * 16 + 12];
  for (let i = 0; i < im.count; i++) assert.equal(x(i), i < 24576 ? 5 : 10 + i - 24576);
  // A complete change of view without a draw in between. There are
  // no surviving rows for the old pending writes to update.
  for (const patch of pool.hs) detachTrees(patch);
  plant(80, 3);
  assert.equal(im.count, 3);
  assert.deepEqual(im.instanceMatrix.updateRanges, [{ start:0, count:48 }]);
  assert.deepEqual([x(0), x(1), x(2)], [80,80,80]);
  assert.equal(pool.order.length, 3);
  im.dispose();
}

// A forest tile can move through one screen edge as a whole. The
// invisible patch needs no LOD work in the distant pool. The first
// visible pass must use the latest focus, even if it changed off screen.
{
  const im = treeInstances(geometry, material, 16);
  im.treeSlot = 'farC';
  const pool = { im, hs: new Set() }, pack = treePacker([pool]);
  const cam = new OrthographicCamera(-300, 300, 40, -40, .1, 700);
  assert.notEqual(im.instanceMatrix.usage, THREE.DynamicDrawUsage, 'only edits should trigger WebGPU writes');
  const a = new Float32Array(9 * 16);
  for (let j = 0; j < 9; j++) world.makeScale(10, 10, 10).setPosition(j * 50 - 200, 0, -250).toArray(a, 16 * j);
  const h = { p: pool, lod: { pine: true }, a };
  prepareStands(h);
  attachTrees(h);
  let tests = 0;
  for (const c of h.lod.cells) {
    const bounds = c.bounds;
    Object.defineProperty(c, 'bounds', { get() { tests++; return bounds; } });
  }
  const view = (x, z = 0) => {
    cam.position.x = x;
    cam.updateMatrixWorld();
    tests = 0;
    pack(cam, false, { x: 0, y: 0, z });
    return im.count;
  };
  assert.equal(view(800), 0);
  assert.equal(tests, 0, 'outside the view');
  assert.equal(view(0), 9);
  assert.equal(view(2), 9);
  assert.equal(tests, 0, 'all crowns inside the view');
  assert.equal(view(103.99), 9, 'the outermost needles remain in view');
  assert.equal(view(104.01), 8);
  assert.equal(view(800, -250), 0);
  assert.equal(tests, 0);
  assert.equal(view(0, -250), 4, 'the five closest trees belong to the full pool');
  assert.equal(view(0), 9);
  detachTrees(h);
  im.dispose();
}

// Losing a dense stand must not upload the clean trees on either side.
// Another tile can still be evicted before the first edit reaches the GPU.
{
  const im = treeInstances(geometry, material, 8192);
  im.treeSlot = 'farG';
  const pool = { im, hs: new Set() }, pack = treePacker([pool]);
  const cam = new OrthographicCamera(-120, 120, 40, -40, .1, 700);
  const patches = [64, 129, 51, 6, 16, 4096, 129, 512].map((n, j) => {
    const a = new Float32Array(n * 16);
    for (let i = 0; i < n; i++) world.makeTranslation(j * 10, 0, -1 - i / 8).toArray(a, i * 16);
    const h = { p: pool, a };
    attachTrees(h);
    return h;
  });
  pack(cam, false);
  const m = im.instanceMatrix, gpu = m.array.slice();
  m.clearUpdateRanges();
  for (const i of [1, 3]) {
    detachTrees(patches[i]);
    pack(cam, false);
    assert.equal(m.updateRanges.length, 1);
    const { start, count } = m.updateRanges[0];
    assert.equal(start, 64 * 16);
    assert.equal(start + count, (i === 1 ? 193 : 250) * 16);
  }
  // Another dense stand leaves before the draw. Skip the 4096
  // clean trees in the middle when sending both sets of edits.
  detachTrees(patches[6]);
  pack(cam, false);
  assert.equal(im.count, 4739);
  assert.deepEqual(m.updateRanges, [{ start: 64 * 16, count: 186 * 16 }, { start: 4362 * 16, count: 129 * 16 }]);
  for (const { start, count } of m.updateRanges) gpu.set(m.array.subarray(start, start + count), start);
  assert.deepEqual(gpu.subarray(0, 16 * im.count), m.array.subarray(0, 16 * im.count));
  m.clearUpdateRanges();
  // A new frame can use sparse writes again.
  detachTrees(patches[0]);
  detachTrees(patches[4]);
  pack(cam, false);
  assert.deepEqual(m.updateRanges, [{ start: 0, count: 64 * 16 }, { start: 250 * 16, count: 16 * 16 }]);
  m.clearUpdateRanges();
  const version = m.version;
  pack(cam, false);
  assert.equal(m.version, version);
  assert.equal(m.updateRanges.length, 0);
  im.dispose();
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
  if (key.startsWith('far')) {
    assert.ok(shader.vertexShader.includes('transformed=sprayAt;') && shader.fragmentShader.includes('vTone*7.3'), 'round crowns, two or three hues');
    const bark = shader.fragmentShader.indexOf('vMapUv.y==0.');
    assert.ok(bark > 0 && bark < shader.fragmentShader.indexOf('#include <alphatest_fragment>'));
  }
  assert.equal(shader.vertexShader.includes('vCh'), key === 'tree1' || key === 'farLeaf');
}
assert.equal(stream.mats.farLeaf.map, stream.mats.far.map, 'one picture for every distant tree');
assert.equal(stream.mats.farLeaf.color, stream.mats.tree1.color);
assert.ok(stream.mats.far.map.image.width <= 512);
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
  // A phone with the High setting: the same split of the wood, only closer in, and lone trees stay as they are.
  {
    let phone = true; const pack = treePacker(near, () => 1, () => phone), go = (x, z) => { cam.position.set(x, 2, z); cam.updateMatrixWorld(); pack(cam, true); };
    go(120, 120);
    const few = keys(pools.pineC), rest = keys(pools.farC);
    assert.equal(new Set([...few, ...rest]).size, rows.length); assert.equal(few.length + rest.length, rows.length);
    assert.ok(few.length < crowns.length * .45, `full trees on a phone ${few.length} of ${crowns.length}`);
    for (const [x, z] of rows) if (Math.hypot(x - 120, z - 120) < 23) assert.ok(few.includes(x + ',' + z));
    go(262, 110);
    for (const [x, z] of rows.slice(forest)) assert.ok(keys(pools.pineC).includes(x + ',' + z), 'lone tree stays whole on a phone');
    phone = false; go(120, 120);
    assert.equal(keys(pools.pineC).length, crowns.length, 'the setting counts at once');
  }
  // Seen from high above, no crown is drawn leaf by leaf.
  at(120, 340, 120);
  assert.equal(pools.pineC.im.count, 0);
  for (const p of near) p.im.dispose();
}

console.log('Mid-distance trees', { bytes, samples });

// A crown with the sun behind it is lit through its leaves. Bare twigs are not.
for (const leafy of [true, false]) {
  const s = { uniforms: {}, vertexShader: ShaderLib.lambert.vertexShader, fragmentShader: ShaderLib.lambert.fragmentShader };
  sprayVertices(s, leafy && { value: 0 });
  assert.equal(s.fragmentShader.includes(THROUGH_F), leafy, 'light through the leaves');
  assert.equal(s.fragmentShader.split('#include <lights_fragment_end>').length, 2);
}
