// Three versions of a street prop: the list matches the files, and each instance draws the one that fits its distance, the
// picture quality and the zoom, from one draw call.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { attachLevels, createLevelPage, reach, touch, useThree } from '../public/app-ext/prop-levels.js';
import { propLevels } from '../scripts/prop-levels.mjs';

const { list, text, faults } = propLevels();
assert.deepEqual(faults, []);
assert.equal(readFileSync('public/data/prop-levels.json', 'utf8'), text, 'run node scripts/prop-levels.mjs');

const wait = () => new Promise(r => setTimeout(r, 5));
const box = n => { // n boxes in the same place: a version is told apart by its triangles
  const g = new THREE.BoxGeometry(1, 1, 1), I = [...g.index.array];
  g.setIndex(Array.from({ length: n }, () => I).flat());
  g.deleteAttribute('uv'); g.computeBoundingSphere();
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(72).fill(1), 3));
  return g;
};
const scene = new THREE.Scene(), sun = new THREE.DirectionalLight(); scene.add(sun);
const camera = new THREE.PerspectiveCamera(60, 16 / 9, .1, 4000);
camera.updateMatrixWorld();
const R = reach(2 * (Math.sqrt(.75) + .01));
const at = [R.hi - 1, R.hi + 1, R.far + 1, R.end + 9];
const make = () => {
  const m = new THREE.InstancedMesh(box(2), new THREE.MeshStandardMaterial({ vertexColors: true }), 8);
  at.forEach((d, i) => { m.setMatrixAt(i, new THREE.Matrix4().setPosition(0, 0, -d)); m.setColorAt(i, new THREE.Color(i / 8, 0, 0)); });
  m.count = 4; scene.add(m);
  return m;
};
const draw = page => { page.onBeforeRender(null, scene, camera); return [...page._multiDrawCounts.slice(0, page._multiDrawCount)].map(n => n / 36); };

// A code-made mesh, its detailed version fetched on demand and larger than anything planned for.
{
  const mesh = make(); let asked = 0;
  sun.castShadow = false;
  const levels = attachLevels({ THREE, scene, mesh, far: box(1), hi: async () => { asked++; return box(5); } });
  await wait();
  const page = levels.page.mesh;
  assert.ok(!mesh.layers.test(camera.layers) && mesh.visible && mesh.count === 4, 'only the drawing moves to the page');
  assert.deepEqual(draw(page), [2, 2, 1], 'low quality: standard up close, nothing past two pixels');
  await wait(); assert.equal(asked, 0, 'low quality never fetches the detailed version');
  sun.castShadow = true;
  const light = new THREE.OrthographicCamera(-100, 100, 100, -100, .1, 3000);
  light.updateMatrixWorld();
  const shade = (eye = camera) => {
    page.onBeforeShadow(null, page, eye, light);
    return Array.from(page._multiDrawCounts.slice(0, page._multiDrawCount), n => n / 36);
  };
  assert.deepEqual(shade(), [2, 2, 1]); await wait();
  assert.equal(asked, 0, 'a shadow never fetches the detailed model');
  assert.deepEqual(draw(page), [2, 2, 1]); await wait();
  assert.equal(asked, 1);
  assert.deepEqual(draw(page), [5, 2, 1]);
  camera.fov = 20; camera.updateProjectionMatrix();
  assert.deepEqual(shade(), [2, 2, 1], 'zoomed shadows keep the same range and shape');
  const orbit = camera.clone();
  orbit.position.z = -34; orbit.updateMatrixWorld();
  assert.deepEqual(shade(orbit), [2, 2, 1]);
  assert.deepEqual(shade(light), [2, 2, 1], 'no main camera during a copy');
  sun.target.position.z = -34; sun.target.updateMatrixWorld();
  assert.deepEqual(shade(), [2, 2, 2, 1], 'the light moved');
  sun.target.position.z = 0; sun.target.updateMatrixWorld();
  assert.deepEqual(draw(page), [5, 5, 5, 1], 'zooming in brings the better versions and the smallest prop back');
  camera.fov = 60; camera.updateProjectionMatrix();
  assert.ok(Math.abs(page._colorsTexture.image.data[4] - 1 / 8) < 1e-6);
  mesh.count = 1; assert.deepEqual(draw(page), [5], 'follows the mesh');
  mesh.visible = false; assert.deepEqual(draw(page), []);
  levels.dispose(); assert.ok(!page.parent && mesh.layers.test(camera.layers));
  scene.remove(mesh);
}
// A pair of props in one geometry: a mirrored instance draws the folded half, the others the front one.
{
  const mesh = make(), pair = (n, front) => Object.assign(box(n), { userData: { pair: front * 36 } });
  mesh.geometry = pair(5, 2);
  mesh.setMatrixAt(1, new THREE.Matrix4().makeScale(1, 1, -1).setPosition(0, 0, -at[1])); mesh.setMatrixAt(3, new THREE.Matrix4().makeScale(1, 1, -1).setPosition(0, 0, -at[2]));
  sun.castShadow = false;
  const levels = attachLevels({ THREE, scene, mesh, far: pair(4, 3) });
  await wait();
  const page = levels.page.mesh;
  assert.deepEqual(draw(page), [2, 3, 3, 1]);
  const starts = [...page._multiDrawStarts.slice(0, 4)].map(b => b / page.geometry.index.array.BYTES_PER_ELEMENT / 36);
  assert.deepEqual(starts, [0, 2, 5, 8]);
  levels.dispose(); scene.remove(mesh); sun.castShadow = true;
}
// Props with one material in common share a page, so they are one draw. Each keeps its own versions, count and visibility.
{
  const A = make(), B = make(), C = make(); let asked = 0;
  B.material = A.material; B.instanceColor = null; C.material = A.material; C.castShadow = true;
  const [a, b, c] = [A, B, C].map((mesh, i) => attachLevels({ THREE, scene, mesh, far: box(1), hi: async () => { asked++; return box(5 + i); } }));
  await wait();
  assert.equal(draw(a.page.mesh).length, 3); assert.ok(B.layers.test(camera.layers), 'the second waits on its usual mesh');
  assert.notEqual(c.page, a.page, 'another shadow setting, another page');
  await new Promise(r => setTimeout(r, 300));
  assert.ok(a.page === b.page && !B.layers.test(camera.layers));
  const page = a.page.mesh; draw(page); await wait();
  assert.ok(asked >= 2, 'both get their detailed version');
  assert.deepEqual(draw(page), [5, 2, 1, 6, 2, 1]);
  const colour = page._colorsTexture.image.data, moved = page._matricesTexture.image.data;
  assert.deepEqual([colour[4], colour[8 * 4 + 4], colour[8 * 4 + 5]].map(v => +v.toFixed(3)), [.125, 1, 1], 'white where a mesh has no colours');
  page._matricesTexture.onUpdate(); page._matricesTexture.clearUpdateRanges();
  B.count = 2; B.setMatrixAt(1, new THREE.Matrix4().setPosition(1, 0, -at[1])); B.instanceMatrix.needsUpdate = true;
  const sent = page._matricesTexture.updateRanges, wide = page._matricesTexture.image.width * 4;
  assert.deepEqual(draw(page), [5, 2, 1, 6, 2]);
  assert.equal(moved[9 * 16 + 12], 1);
  assert.equal(sent.reduce((n, r) => n + r.count, 0), 2 * 16);
  assert.ok(sent.every(r => r.start >= 8 * 16 && r.start + r.count <= 10 * 16 && r.start % wide + r.count <= wide));
  B.visible = false; assert.deepEqual(draw(page), [5, 2, 1]); B.visible = true;
  a.dispose(); assert.ok(A.layers.test(camera.layers) && !page.parent);
  assert.deepEqual(draw(b.page.mesh), [6, 2], 'the other one stays');
  b.dispose(); c.dispose(); scene.remove(A, B, C);
}
// A page also needs the resting copies on its first layout and when another kind joins.
// Until then keep the old page and the unbatched new mesh. A late read cannot undo disposal.
{
  const A = make(), B = make(), C = make(), far = box(1);
  B.material = A.material;
  const sleepers = new Map();
  const sleep = g => {
    let resolve;
    sleepers.set(g, new Promise(r => { resolve = r; }));
    return () => { sleepers.delete(g); resolve(); };
  };
  globalThis.__koopRest = { whole(g, pending) { if (sleepers.has(g)) pending.push(sleepers.get(g)); } };
  const wake = sleep(far);
  const a = attachLevels({ THREE, scene, mesh: A, far });
  await wait();
  assert.ok(!a.page && A.layers.test(camera.layers));
  wake(); await wait();
  const old = a.page.mesh, restore = sleep(A.geometry);
  assert.deepEqual(draw(old), [2, 2, 1]);
  const b = attachLevels({ THREE, scene, mesh: B, far: box(1) });
  await new Promise(r => setTimeout(r, 300));
  assert.equal(a.page.mesh, old);
  assert.ok(old.parent && B.layers.test(camera.layers));
  restore(); await wait();
  assert.ok(!old.parent && !B.layers.test(camera.layers));
  assert.deepEqual(draw(a.page.mesh), [2, 2, 1, 2, 2, 1]);
  const late = sleep(B.geometry), joined = b.page.mesh;
  a.dispose();
  assert.ok(!joined.parent && B.layers.test(camera.layers));
  b.dispose();
  const last = sleep(C.geometry);
  const c = attachLevels({ THREE, scene, mesh: C, far: box(1) });
  await wait(); c.dispose();
  const count = scene.children.length;
  late(); last(); await wait();
  assert.equal(scene.children.length, count);
  assert.ok(B.layers.test(camera.layers) && C.layers.test(camera.layers));
  delete globalThis.__koopRest;
  scene.remove(A, B, C);
}
// Model files: the detailed version goes into the space the list keeps for it, without a new page.
{
  const mesh = make(), hi = box(4);
  const page = createLevelPage({ THREE, scene, material: mesh.material, cap: 16, name: 'x', share: true,
    sources: [{ mesh, far: box(1), room: [24, 144], load: async () => hi }] });
  page.sync(); page.show(true);
  const g = page.mesh.geometry;
  draw(page.mesh); await wait();
  assert.deepEqual(draw(page.mesh), [4, 2, 1]);
  assert.equal(page.mesh.geometry, g);
  assert.ok(g.index.updateRanges.length === 1 && mesh.geometry.attributes.position.array.buffer === g.attributes.position.array.buffer);
  page.dispose(); scene.remove(mesh);
}
// Whoever replaces a mesh's tables (street-clutter.js) starts their versions at 0 again, and a longer table before it moves its places:
// the new colours and places are sent all the same. Rubbish bags kept the colour of the crates that stood there before.
{
  const kinds = [2, 2].map(n => new THREE.InstancedMesh(box(n), new THREE.MeshStandardMaterial(), 1));
  const lay = (k, n, z, tint) => {
    const m = new THREE.Matrix4(), M = [];
    for (let i = 0; i < n; i++) M.push(...m.setPosition(i, 0, z).elements);
    kinds[k].instanceMatrix = new THREE.InstancedBufferAttribute(new Float32Array(M), 16);
    kinds[k].instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(tint), 3); kinds[k].count = n;
  };
  lay(0, 1, -5, .5); lay(1, 1, -5, .5);
  const page = createLevelPage({ THREE, scene, material: kinds[0].material, cap: 64, name: 'laid', own: true, sources: kinds.map(mesh => ({ mesh })) });
  const tables = [page.mesh._matricesTexture, page.mesh._colorsTexture], sent = () => tables.map(t => { const was = t.version; t.onUpdate(); t.clearUpdateRanges(); return was; });
  page.sync(); page.show(true); draw(page.mesh);
  let was = sent();
  lay(1, 1, -6, .25); page.sync(); draw(page.mesh);
  assert.ok(tables.every((t, i) => t.version > was[i]), 'the same number of others: places and colours are sent');
  assert.deepEqual(tables.map(t => t.updateRanges), [[{ start: 16, count: 16 }], [{ start: 4, count: 4 }]]);
  assert.deepEqual([tables[0].image.data[16 + 14], tables[1].image.data[4]], [-6, .25]);
  was = sent();
  lay(0, 3, -7, .75); page.sync(); draw(page.mesh);
  assert.ok(tables.every((t, i) => t.version > was[i]));
  assert.deepEqual([tables[0].image.data[3 * 16 + 14], tables[1].image.data[3 * 4], tables[1].image.data[0]], [-6, .25, .75], 'the second kind moved along with its colour');
  tables.push(page.mesh._indirectTexture);
  page.dispose();
  page.dispose();
  if (ArrayBuffer.prototype.transfer) assert.ok(tables.every(t => !t.image.data.byteLength));
  assert.equal(kinds[0].instanceMatrix.array.length, 3 * 16);
  assert.equal(kinds[0].instanceColor.array.length, 3 * 3);
}
// One instance that moves (touch) lands in the page, and its neighbours are not written again; two in one frame both arrive.
{
  const mesh = make(), page = createLevelPage({ THREE, scene, material: mesh.material, cap: 16, name: 'touched', sources: [{ mesh }] }); page.sync(); page.show(true); draw(page.mesh);
  const M = page.mesh._matricesTexture.image.data, e = mesh.instanceMatrix.array, z = M[2 * 16 + 14];
  const move = (i, x) => { e[i * 16 + 12] = x; touch(mesh.instanceMatrix, i); };
  const t = page.mesh._matricesTexture;
  t.onUpdate(); t.clearUpdateRanges();
  e[2 * 16 + 14] = z - 1; move(1, 3); draw(page.mesh); assert.equal(M[16 + 12], 3); assert.equal(M[2 * 16 + 14], z, 'only the one that moved');
  assert.deepEqual(t.updateRanges, [{ start: 16, count: 16 }]);
  move(0, 4); move(3, 5); draw(page.mesh); assert.deepEqual([M[12], M[16 + 12], M[3 * 16 + 12]], [4, 3, 5]);
  assert.deepEqual(t.updateRanges, [{ start: 0, count: 32 }, { start: 48, count: 16 }]);
  t.clearUpdateRanges(); t.onUpdate();
  move(1, 6); mesh.instanceMatrix.needsUpdate = true; draw(page.mesh); assert.equal(M[2 * 16 + 14], z - 1, 'a change that names nobody is looked at in full');
  for (let k = 0; k < 40; k++) { move(k % 4, k); draw(page.mesh); assert.equal(M[(k % 4) * 16 + 12], k); }
  page.dispose(); scene.remove(mesh);
}
// One arrival can replace the page while another is waiting for its arrays. A disposed page must never be written again.
for (const dispose of [false, true]) {
  const A = make(), B = make(), sources = [
    { mesh: A, far: box(1), room: [24, 144], load: () => box(4) },
    { mesh: B, far: box(1), load: () => box(5) }
  ];
  const page = createLevelPage({ THREE, scene, material: A.material, cap: 16, sources });
  page.sync(); page.show(true);
  const first = page.mesh.geometry, seen = new Set();
  let release;
  globalThis.__koopRest = { whole(g, pending) {
    seen.add(g);
    if (g === first) pending.push(new Promise(resolve => { release = resolve; }));
  } };
  draw(page.mesh); await wait();
  assert.ok(seen.has(A.geometry) && seen.has(B.geometry) && seen.has(sources[1].far));
  assert.notEqual(page.mesh.geometry, first);
  assert.deepEqual(draw(page.mesh), [2, 2, 1, 5, 2, 1]);
  if (dispose) page.dispose();
  release(); await wait();
  if (dispose) assert.ok(!sources[0].hi);
  else {
    assert.ok(seen.has(page.mesh.geometry));
    assert.deepEqual(draw(page.mesh), [4, 2, 1, 5, 2, 1]);
    page.dispose();
  }
  delete globalThis.__koopRest;
  scene.remove(A, B);
}

// Static split props use the same points in every shadow pass, even
// when the colour pass crops a tier or looks through a narrow lens.
for (const name of ['bus-stops','speed-signs']) {
  const mesh = new THREE.InstancedMesh(box(2), new THREE.MeshBasicMaterial(), 2);
  mesh.name = name; mesh.castShadow = mesh.receiveShadow = true;
  mesh.setMatrixAt(0, new THREE.Matrix4().makeTranslation(0, 0, -23));
  mesh.setMatrixAt(1, new THREE.Matrix4().makeTranslation(0, 0, -105));
  const far = box(1);
  far.userData.solid = far.index.count - 6;
  scene.add(mesh);
  const levels = attachLevels({ THREE, scene, mesh, split: true, hi: () => box(3), far });
  await wait();
  const fov = camera.fov, where = camera.position.clone();
  const draw = () => { camera.updateProjectionMatrix(); camera.updateMatrixWorld(); scene.onBeforeRender(null, scene, camera); };
  draw();
  const tier = scene.getObjectByName(name+'-std'), other = scene.getObjectByName(name+'-far');
  assert.equal(tier.castShadow,false,'colour LOD must not change the shadow');
  assert.equal(other.castShadow,false);
  const source = scene.getObjectByName(name+'-shadow');
  assert.equal(source.instanceMatrix, mesh.instanceMatrix);
  assert.equal(source.count,2);
  assert.ok(source.castShadow && source.layers.test(sun.shadow.camera.layers) && !source.layers.test(camera.layers));
  source.onBeforeShadow(); assert.equal(far.drawRange.count,far.userData.solid); source.onAfterShadow();
  assert.equal(far.drawRange.count,Infinity);
  for (const d of [80,20,0]) {
    camera.fov = d === 20 ? 12 : 65;
    camera.position.set(0,0,-d); draw();
    assert.equal(source.count,2);
    assert.equal(source.instanceMatrix.version,0);
  }
  mesh.count = 1; mesh.instanceMatrix.needsUpdate = true; draw();
  assert.equal(source.count,1); assert.equal(source.instanceMatrix.version,1);
  camera.fov=fov; camera.position.copy(where); draw();
  levels.dispose(); assert.equal(source.parent,null); scene.remove(mesh);
}

// An earlier stop can retire while a newer one still needs the scene.
// Check that the last departure leaves the original callback in place.
{
  const world = new THREE.Scene(), camera = new THREE.PerspectiveCamera(), base = [], material = new THREE.MeshBasicMaterial();
  const before = world.onBeforeRender = function (...args) { base.push([this, ...args]); };
  function add(name) {
    const mesh = new THREE.InstancedMesh(box(2), material, 1);
    mesh.name = name;
    mesh.setMatrixAt(0, new THREE.Matrix4().makeTranslation(0, 0, -12));
    world.add(mesh);
    const levels = attachLevels({ THREE, scene: world, mesh, split: true, far: box(1) });
    return () => { levels.dispose(); world.remove(mesh); };
  }
  const leaveA = add('bus-stops'), leaveB = add('speed-signs');
  await wait();
  leaveA();
  world.onBeforeRender(null, world, camera, 7);
  assert.equal(base.length, 1);
  assert.ok(base[0][0] === world && base[0][2] === world && base[0][3] === camera && base[0][4] === 7);
  assert.ok(world.children.some(m => m.name.startsWith('speed-signs-') && m.count));
  leaveB();
  assert.equal(world.children.length, 0);
  assert.equal(world.onBeforeRender, before, 'no disposed stop remains in the next frame');
  const leaveC = add('street');
  await wait();
  const first = world.onBeforeRender, other = world.onBeforeRender = function () { first.apply(this, arguments); };
  const leaveD = add('shelter');
  await wait();
  leaveC(); leaveD();
  assert.equal(world.onBeforeRender, other);
  other.call(world, null, world, camera);
  assert.equal(base.length, 2, 'a later hook still reaches the original once');
  assert.equal(world.children.length, 0);
}

// Morphing meshes are split over three instanced meshes that keep each instance's weight.
{
  const m = make(), mesh = new THREE.InstancedMesh(box(2), m.material, 8);
  scene.remove(m);
  const morph = g => { g.morphAttributes.position = [g.attributes.position.clone()]; return g; };
  morph(mesh.geometry); mesh.updateMorphTargets();
  at.forEach((d, i) => { mesh.setMatrixAt(i, new THREE.Matrix4().setPosition(0, 0, -d)); mesh.setMorphAt(i, { morphTargetInfluences: [i / 4] }); });
  mesh.count = 4; mesh.name = 'fold'; scene.add(mesh);
  useThree(THREE);
  const levels = attachLevels({ scene, mesh, far: morph(box(1)), hi: () => morph(box(3)) });
  await wait(); scene.onBeforeRender(null, scene, camera); await wait(); scene.onBeforeRender(null, scene, camera);
  const [hi, std, far] = ['hi', 'std', 'far'].map(t => scene.getObjectByName('fold-' + t));
  assert.deepEqual([hi.count, std.count, far.count], [1, 1, 1]);
  const w = { morphTargetInfluences: [0] }; far.getMorphAt(0, w);
  assert.equal(w.morphTargetInfluences[0], .5);
  levels.dispose(); assert.ok(!hi.parent && mesh.layers.test(camera.layers));
}
// So are meshes whose shader reads the instance attributes, and every mesh where multi-draw is missing.
for (const split of [true, false]) {
  const mesh = make(), renderer = { extensions: { has: () => false } };
  mesh.name = 'plain'; scene.remove(mesh);
  const levels = attachLevels({ scene, mesh, split, far: box(1), hi: () => box(3) });
  await wait();
  if (!split) { levels.page.mesh.onBeforeRender(renderer, scene, camera); assert.equal(levels.page.mesh._multiDrawCount, 0); await wait(); assert.ok(!levels.page.mesh.visible); }
  const look = async () => { for (let i = 0; i < 2; i++) { scene.onBeforeRender(renderer, scene, camera); await wait(); } return ['hi', 'std', 'far'].map(t => scene.getObjectByName('plain-' + t)); };
  assert.ok((await look()).every(m => !m?.visible), 'nothing while the mesh is out of the scene');
  scene.add(mesh);
  const tiers = await look(), c = new THREE.Color();
  assert.deepEqual(tiers.map(m => m.visible && m.count), [1, 1, 1]);
  tiers[2].getColorAt(0, c); assert.ok(Math.abs(c.r - 2 / 8) < 1e-6);
  levels.dispose(); scene.remove(mesh);
  assert.ok(tiers.every(m => !m.parent) && mesh.layers.test(camera.layers));
}
// A box and the door folded behind it, in one geometry: without the shared page (WebGPU) each instance draws its own half as well.
{
  const g = box(2), all = g.index.count, front = all / 2; g.userData.pair = front;
  const mesh = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial(), 3); mesh.name = 'pair'; scene.add(mesh);
  [1, -1, 1].forEach((z, i) => mesh.setMatrixAt(i, new THREE.Matrix4().makeScale(1, 1, z).setPosition(0, 0, -3)));
  const levels = attachLevels({ scene, mesh, split: true, far: g }); await wait();
  for (let i = 0; i < 2; i++) { scene.onBeforeRender(null, scene, camera); await wait(); }
  const [a, b] = ['pair-std', 'pair-std-back'].map(n => scene.getObjectByName(n));
  assert.deepEqual([a.count, a.geometry.drawRange.start, a.geometry.drawRange.count], [2, 0, front]);
  assert.deepEqual([b.count, b.geometry.drawRange.start, b.geometry.drawRange.count], [1, front, all - front]);
  assert.equal(g.drawRange.count, Infinity, 'the shared geometry keeps its own range');
  levels.dispose(); scene.remove(mesh); assert.ok(!a.parent && !b.parent);
}
// A page whose lists are replaced (street-clutter.js) sends places and colours again. The card used to keep the old colours: a heap of
// rubbish bags took over a shop board's tint and turned green.
{
  const sources = [0, 1].map(() => { const mesh = new THREE.InstancedMesh(box(2), new THREE.MeshBasicMaterial(), 1); mesh.setColorAt(0, new THREE.Color(0, 0, 0)); mesh.count = 0; new THREE.Group().add(mesh); return { mesh }; });
  const page = createLevelPage({ THREE, scene, material: sources[0].mesh.material, name: 'lists', cap: 64, own: true, sources });
  const card = {}, tables = { places: page.mesh._matricesTexture, colours: page.mesh._colorsTexture };
  const upload = () => { for (const [k, t] of Object.entries(tables)) {
    const now = t.image.data; if (card[k + 'v'] === t.version) continue;
    if (t.whole || !card[k]) card[k] = now.slice(); else for (const { start, count } of t.updateRanges) card[k].set(now.subarray(start, start + count), start);
    card[k + 'v'] = t.version; t.clearUpdateRanges(); t.onUpdate?.();
  } };
  const lists = (...rows) => {
    rows.forEach(([n, tint, z], k) => { const m = sources[k].mesh, M = new THREE.Matrix4().makeTranslation(tint, 0, z);
      m.instanceMatrix = new THREE.InstancedBufferAttribute(new Float32Array(Array(n).fill(M.elements).flat()), 16);
      m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(tint), 3); m.count = n; });
    page.sync(); page.show(true); draw(page.mesh); upload();
    let at = 0; for (const [n, tint, z] of rows) for (let i = 0; i < n; i++, at++) {
      assert.equal(card.colours[at * 4], tint, 'colour of the new list on the card');
      assert.deepEqual([...card.places.slice(at * 16 + 12, at * 16 + 15)], [tint, 0, z], 'place of the new list on the card');
    }
  };
  lists([3, .25, -4], [2, .5, -4]);
  lists([6, .25, -4], [2, .5, -4]); // the second list moves along
  lists([6, .75, -5], [2, .125, -5]); // as many as before, other things
  lists([1, .25, -4], [9, .5, -4]);
  page.dispose();
}
console.log(`[PASS] prop versions: ${Object.keys(list).length} props listed, distance, quality, zoom, late detail, morphs, split meshes and cleanup`);
