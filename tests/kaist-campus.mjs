// KAIST main campus: the buildings of yj-yu/kaist-rpg in one GLB, a node for each building, drawn together by
// public/app-ext/campus-draw.js.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import * as THREE from 'three';
import { campusMesh, fineReach, joinBuildings, pickFinish, prepareCampus } from '../public/app-ext/campus-draw.js';

const json = f => JSON.parse(readFileSync(f, 'utf8'));
const { landmarks } = json('scripts/regional-landmarks/reusable/kaist-campus.json');
const world = json('public/data/world-static.json'), meta = json('public/data/landmarks-meta.json').meta, en = json('public/i18n/en.json');
const heroes = new Map(world.heroLandmarks.map(h => [h.id, h])), metas = new Map(meta.map(m => [m.id, m]));
const campus = landmarks.find(l => l.meta), buildings = landmarks.filter(l => !l.meta);
// PR #1002, fb2339c90eef38578ee12ff8f2657874103f1b5a, excluding E1.
// Keep the original catalogue and per-file POSITION bounds independent of the packed model.
const original = json('tests/fixtures/kaist-campus.json');
assert.equal(buildings.length, 170);
assert.deepEqual(buildings.filter(b => !b.hero.annex).map(b => b.hero.id).sort(), Object.keys(original).sort());
// The main gate is a model of its own and brings the gatehouse (E1).
const gate = heroes.get('daejeon-kaist-main-gate'), north = 110574, east = 111320 * Math.cos(gate.lat * Math.PI / 180);
assert.ok(!heroes.has('kaist-e1'), 'the gatehouse would stand twice');
for (const { hero } of buildings) for (const [lat, lon] of hero.exclusionPoly) assert.ok(Math.hypot((lat - gate.lat) * north, (lon - gate.lon) * east) > gate.exclusionRadius, `${hero.id} stands in the main gate`);
assert.equal(new Set(landmarks.map(l => l.hero.name)).size, landmarks.length, 'duplicate names');

const glb = readFileSync('public/' + campus.meta.glb), doc = JSON.parse(glb.toString('utf8', 20, 20 + glb.readUInt32LE(12)));
const roots = doc.scenes[doc.scene ?? 0].nodes.map(i => doc.nodes[i]);
assert.equal(roots.length, buildings.length, 'each building must be a scene root');
const nodes = new Map(roots.map(n => [n.name, n]));
assert.equal(nodes.size, buildings.length, 'one node for each building');
assert.equal(doc.materials.length, 1, 'buildings of more than one material cannot share a draw');
assert.deepEqual(metas.get(campus.hero.id), campus.meta, 'run register-reusable');
const annexes = buildings.filter(l => l.hero.annex);
assert.equal(annexes.length, 46);
assert.ok(annexes.every(l => /부속동 \d+$/.test(l.hero.name)) && buildings.every(l => !l.hero.annex === !/부속동 \d+$/.test(l.hero.name)));
assert.ok(campus.meta.coll.length >= buildings.length - 9, 'buildings lost their walls'); // the others are open sheds to walk through
assert.ok(campus.meta.coll.filter(c => c.solid).length > 80 && campus.meta.coll.every(c => !c.solid || c.solid <= c.h), 'closed buildings hide what stands behind them');
for (const { uri } of doc.images) assert.ok(existsSync('public/models/heroes/' + uri), `${uri} missing`);
assert.ok(glb.length < 11 * 1048576, `the campus is ${glb.length} bytes`);

let triangles = 0, afar = 0;
for (const { hero, demY, i18n } of landmarks) {
  const { id } = hero;
  assert.deepEqual(heroes.get(id), hero, `${id}: run register-reusable`);
  assert.equal(world.landmarkDemY[id], demY);
  assert.equal(en[hero.name], i18n[hero.name]);
  assert.ok(hero.lat > 36.36 && hero.lat < 36.38 && hero.lon > 127.35 && hero.lon < 127.373, `${id}: off campus`);
  assert.ok(demY > 35 && demY < 125, `${id}: ground ${demY}`);
}
for (const { hero: { id, lat, lon, h, exclusionRadius, exclusionPoly }, demY } of buildings) {
  const { bounds, ...site } = original[id] || {};
  if (bounds) assert.deepEqual({ lat, lon, h, demY, exclusionRadius, exclusionPoly }, site, `${id}: changed site or footprint`);
  assert.ok(!metas.has(id), `${id} would load a model of its own`);
  assert.ok(exclusionPoly.length >= 3);
  const n = nodes.get(id), draws = doc.meshes[n.mesh].primitives, count = doc.accessors[draws[0].indices].count, far = n.extras?.standardCount ?? count;
  assert.equal(draws.length, 1, `${id}: ${draws.length} draws`);
  assert.ok(far > 0 && far % 3 === 0 && far <= count, `${id}: ${far} of ${count}`);
  triangles += count / 3; afar += far / 3;
  // The walls start below the ground and the roof stands above it.
  const a = doc.accessors[draws[0].attributes.POSITION], [low, high] = [a.min[1], a.max[1]].map(v => campus.demY - demY + n.translation[1] + n.scale[1] * v / 32767);
  // Undo the campus offset in metres using the original map projection. Bounds are
  // min XYZ then max XYZ, rounded to 0.1 mm. Allow 1 mm for rounding.
  const offset = [(lon - campus.hero.lon) * 88237.38064104556, demY - campus.demY, (campus.hero.lat - lat) * 110950];
  assert.ok(!n.matrix && !n.rotation && a.normalized && a.componentType === 5122, `${id}: unexpected transform or POSITION format`);
  if (bounds) for (const [i, v] of [...a.min, ...a.max].entries()) {
    const axis = i % 3, local = n.translation[axis] + n.scale[axis] * v / 32767 - offset[axis];
    assert.ok(Math.abs(local - bounds[i]) <= 0.001, `${id}: ${i < 3 ? 'min' : 'max'} ${'XYZ'[axis]} ${local} m, expected ${bounds[i]} m`);
  }
  assert.ok(low < -1 && high > (/annex/.test(id) ? .3 : 2), `${id}: ${low} to ${high} m`);
}
// The ground is levelled where the models stand.
const pads = json('public/data/korea-atlas.json').cfg.pads.filter(([x, z]) => x >= 32 && x <= 36 && z >= 131 && z <= 135);
assert.ok(pads.reduce((n, p) => n + p[3].length, 0) > 3000, 'the campus terrain pads are missing');
for (const id of ['kaist-n1', 'kaist-e11', 'kaist-e14', 'kaist-e9', 'kaist-n3', 'kaist-e4']) assert.ok(nodes.has(id), `${id} missing`);
assert.ok(triangles < 800000 && afar < 340000, `campus grew to ${triangles} triangles, ${afar} from afar`);

// ---------- one draw ----------
// Three boxes in a row, twelve triangles each. The last two of each are thin parts.
const material = new THREE.MeshStandardMaterial();
const row = () => {
  const scene = new THREE.Group();
  for (const x of [0, 100, 300]) {
    const o = new THREE.Mesh(new THREE.BoxGeometry(10, 10, 10), material);
    o.name = 'b' + x; o.position.x = x; o.userData.standardCount = 30; scene.add(o);
  }
  scene.updateMatrixWorld(true);
  return scene;
};
const model = row(), all = [...model.children], { geometry, items } = await joinBuildings(THREE, all);
assert.equal(geometry.attributes.position.count, 72);
assert.deepEqual([...geometry.index.array.slice(36, 42)], [...all[1].geometry.index.array.slice(0, 6)].map(i => i + 24));
assert.deepEqual(geometry.boundingBox.max.toArray(), [305, 5, 5]);
const mesh = campusMesh({ THREE, geometry, items, nodes: all, material }), group = new THREE.Group();
group.position.set(1000, 20, -500); group.add(mesh); group.updateMatrixWorld(true);
assert.equal(mesh._matricesTexture.image.data[16 + 12], 100);

const camera = new THREE.PerspectiveCamera(60, 2, .5, 3000), renderer = { domElement: { height: 1000 } };
const look = (x, tx) => { camera.position.set(1000 + x, 20, -500); camera.lookAt(1000 + tx, 20, -500); camera.updateMatrixWorld(true); mesh.onBeforeRender(renderer, null, camera); return Array.from({ length: mesh._multiDrawCount }, (_, k) => [mesh._indirectTexture.image.data[k], mesh._multiDrawStarts[k], mesh._multiDrawCounts[k]]); };
assert.equal(Math.round(fineReach(camera, 1000)), 139);
assert.deepEqual(look(-20, 100), [[0, 0, 36], [1, 144, 36], [2, 288, 30]], 'near ones first, the thin parts only on the near two');
assert.deepEqual(look(330, 100), [[2, 288, 36], [1, 144, 30], [0, 0, 30]]);
assert.deepEqual(look(50, 100), [[1, 144, 36], [2, 288, 30]], 'nothing behind the camera');
renderer.occluded = () => false; camera.userData.main = true;
globalThis.__koopHorizon = { box: (x0, y0, z0, x1, y1) => x0 === 1095 && x1 === 1105 && y1 === 25 };
assert.deepEqual(look(50, 100), [[2, 288, 30]], 'nothing behind other buildings');
const sun = new THREE.OrthographicCamera(-40, 40, 40, -40, 1, 500);
sun.position.set(1100, 200, -500); sun.lookAt(1100, 20, -500); sun.updateMatrixWorld(true);
mesh.onBeforeShadow(renderer, mesh, camera, sun);
assert.deepEqual([mesh._multiDrawCount, mesh._indirectTexture.image.data[0], mesh._multiDrawCounts[0]], [1, 1, 30], 'shadows: what the sun sees, without thin parts');

// A browser without multi-draw keeps the buildings apart. All of them read their finish from the shared picture.
const plain = row();
assert.equal(await prepareCampus(THREE, plain, { extensions: { has: () => false } }), null);
assert.equal(plain.children.length, 3);
const joined = row(), one = await prepareCampus(THREE, joined, { extensions: { has: () => true } });
assert.deepEqual(joined.children, [one]);
const shader = { fragmentShader: '#include <map_fragment>\n#include <color_fragment>' };
pickFinish(new THREE.MeshStandardMaterial()).onBeforeCompile(shader);
assert.ok(!shader.fragmentShader.includes('map_fragment') && /finishes\.b;\s*#include <color_fragment>/.test(shader.fragmentShader));
// A quick departure can beat either import or its JSON. Keep the next
// visit alive while the previous responses arrive, even if fetch ignores abort.
const saved = { fetch, setInterval, clearInterval };
const requests = [], timers = new Set();
const flush = () => new Promise(resolve => setImmediate(resolve));
const until = async test => {
  const end = performance.now() + 5000;
  while (!test()) { assert(performance.now() < end, 'timed out loading campus'); await flush(); }
};
try {
  globalThis.document = { baseURI: new URL('../public/', import.meta.url).href };
  globalThis.setInterval = callback => { timers.add(callback); return callback; };
  globalThis.clearInterval = callback => timers.delete(callback);
  globalThis.fetch = (url, options) => new Promise(resolve => {
    requests.push({ signal: options?.signal, finish: () => resolve(Response.json(json(url))) });
  });
  const campusVisit = async () => prepareCampus(THREE, row(), { drawsLists: true });
  const first = await campusVisit();
  await until(() => requests.length === 2);
  first.geometry.dispose();
  assert(requests.every(r => r.signal?.aborted));
  const second = await campusVisit();
  await until(() => requests.length === 4);
  for (const r of requests.slice(2)) r.finish();
  await until(() => timers.size === 2);
  for (const r of requests.slice(0, 2)) r.finish();
  await flush();
  assert.equal(timers.size, 2, 'late rooms and yard must not start timers');
  second.geometry.dispose();
  assert.equal(timers.size, 0);
} finally {
  Object.assign(globalThis, saved);
  delete globalThis.document;
}

console.log(`[PASS] KAIST campus: ${buildings.length} buildings, ${Math.round(triangles)} triangles, ${Math.round(afar)} from afar, one draw`);
