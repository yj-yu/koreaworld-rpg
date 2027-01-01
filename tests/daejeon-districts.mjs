// Districts of Daejeon (scripts/gen-daejeon-districts.mjs): one file and one draw each, every building in its place on the terrain.
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import * as THREE from 'three';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import { prepareDistrict } from '../public/app-ext/campus-draw.js';

const json = f => JSON.parse(readFileSync(f, 'utf8'));
const { landmarks, archetypes } = json('scripts/regional-landmarks/reusable/daejeon-districts.json'), { meta } = json('public/data/landmarks-meta.json');
const { heroLandmarks: heroes, landmarkDemY } = json('public/data/world-static.json'), en = json('public/i18n/en.json');
const districts = landmarks.filter(l => l.meta), buildings = landmarks.filter(l => !l.meta), byId = new Map(heroes.map(h => [h.id, h]));
assert.equal(districts.length, 9);
assert.equal(new Set(landmarks.map(l => l.hero.id)).size, landmarks.length);
assert.equal(archetypes.length, buildings.length);
for (const { hero, demY } of landmarks) {
  assert.deepEqual(byId.get(hero.id), hero, `${hero.id}: run register-reusable`);
  assert.equal(landmarkDemY[hero.id], demY);
  assert.ok(demY > 15 && demY < 160, `${hero.id}: ${demY} m above the sea`);
  assert.ok(en[hero.name] && !/[가-힣]/.test(en[hero.name]), `${hero.name} has no English`);
}
// No building stands in another one, neither of these nor of the models that were there before.
const inside = ([x, z], R) => { let hit = false; for (let i = 0, j = R.length - 1; i < R.length; j = i++) { const a = R[j], b = R[i]; if (a[1] > z !== b[1] > z && x < a[0] + (z - a[1]) * (b[0] - a[0]) / (b[1] - a[1])) hit = !hit; } return hit; };
const around = heroes.filter(h => h.exclusionPoly && Math.abs(h.lat - 36.37) < .2 && Math.abs(h.lon - 127.36) < .2 && !h.id.startsWith('daejeon-district-'));
for (const { hero } of buildings) for (const o of around) if (o.id !== hero.id) assert.ok(!inside([hero.lat, hero.lon], o.exclusionPoly) || !inside([o.lat, o.lon], hero.exclusionPoly), `${hero.id} and ${o.id}`);

await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
let total = 0;
for (const { hero, meta: m } of districts) {
  assert.deepEqual(meta.find(q => q.id === hero.id), m);
  const file = 'public/' + m.glb, mine = archetypes.filter(a => a.district === hero.id), root = (await io.read(file)).getRoot(), nodes = root.listNodes();
  assert.ok(statSync(file).size < 1.2 * 1048576, `${file} is heavy to fetch`);
  assert.equal(root.listMaterials().length, 1);
  assert.deepEqual(nodes.map(n => n.getName()), mine.map(a => a.id));
  assert.equal(m.coll.length, mine.length);
  assert.ok(mine.reduce((n, a) => n + a.standard, 0) < 40000, `${hero.id} is heavy from afar`);
  const group = new THREE.Group(), material = new THREE.MeshStandardMaterial(); group.name = hero.id;
  for (const n of nodes) {
    const { standardCount, nearStart = 0, feet } = n.getExtras(), p = n.getMesh().listPrimitives()[0], count = p.getIndices().getCount();
    assert.ok(feet.length >= 6 && nearStart % 3 === 0 && (!standardCount || standardCount > nearStart && standardCount < count), n.getName());
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p.getAttribute('POSITION').getArray()), 3)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(p.getIndices().getArray()), 1));
    const o = new THREE.Mesh(g, material); o.position.fromArray(n.getTranslation()); o.scale.setScalar(n.getScale()[0] / (p.getAttribute('POSITION').getNormalized() ? 32767 : 1)); o.userData = n.getExtras(); group.add(o);
  }
  // On terrain of any shape each building stands with its floor at the ground of its outline, and keeps to it when the terrain changes.
  let rise = 0;
  const heightAt = (x, z) => hero.h + 20 + .01 * x - .02 * z + rise, scene = new THREE.Scene(), place = new THREE.Group();
  const mesh = await prepareDistrict(THREE, group, { game: () => ({ heightAt }), renderer: { drawsLists: true } });
  assert.equal(mesh.settle(), 0, 'not in the world yet');
  place.position.set(300, 55, -100); scene.add(place); place.add(mesh); scene.updateMatrixWorld(true);
  assert.ok(mesh.settle() > 0); assert.equal(mesh.settle(), 0);
  const Y = () => nodes.map((_, i) => mesh._matricesTexture.image.data[i * 16 + 13]), before = Y();
  nodes.forEach((n, i) => {
    const { feet, floor } = n.getExtras(), H = []; for (let k = 0; k < feet.length; k += 2) H.push(heightAt(300 + feet[k], -100 + feet[k + 1]));
    const y = 55 + floor + before[i] - n.getTranslation()[1];
    assert.ok(y > Math.min(...H) - .05 && y < Math.max(...H) + .05, `${n.getName()} floats`);
  });
  rise = 2; assert.equal(mesh.settle(), nodes.length); Y().forEach((y, i) => assert.ok(Math.abs(y - before[i] - 2) < 1e-3));
  // Bands of windows from afar, the windows themselves nearby, never both.
  const camera = new THREE.PerspectiveCamera(60, 1.6, 1, 9000), draw = z => { camera.position.set(300, 400, z); camera.lookAt(300, 60, -100); camera.updateMatrixWorld(); mesh.onBeforeRender({}, scene, camera); return [...mesh._multiDrawCounts.slice(0, mesh._multiDrawCount)].reduce((a, b) => a + b, 0) / 3; };
  const far = draw(7000), sum = mine.reduce((n, a) => n + a.standard, 0);
  assert.ok(Math.abs(far - sum) <= sum * .02 + 40, `${hero.id}: ${far} of ${sum} from afar`);
  mesh.geometry.dispose(); total += mine.length;
}
console.log(`[PASS] ${total} buildings of Daejeon in ${districts.length} draws`);
