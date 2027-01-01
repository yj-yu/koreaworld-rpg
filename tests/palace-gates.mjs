// The light copies of Donhwamun, Injeongmun and Junghwamun (scripts/bake-palace-gate.mjs) that stand until their surveys have arrived:
// light, one draw, only the middle bay open, as tall as the survey, and gone as soon as the survey stands.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import * as THREE from 'three';
import { heightAt } from '../scripts/bake-props.mjs';
import { ChunkCollider } from '../src/streamer.js';
import { lightPalace } from '../src/landmarks/night.js';
import { copies, finish } from '../src/landmarks/palace-detail.js';
import { releaseAfterUpload } from '../public/lib/picture-release.js';
import { swap } from '../public/palaces/delivery.js';
import { loadLandmarks } from './helpers/landmark-block.mjs';

const { BufferAttribute, BufferGeometry, DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } = THREE;
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
// Check the material roles on the actual survey. The plaque and door
// should remain legible when the recessed woodwork is put into shade.
{
  const glb = fs.readFileSync('public/models/khs/gwanghwamun.glb');
  const {materials} = JSON.parse(glb.toString('utf8', 20, 20 + glb.readUInt32LE(12)));
  const colour = id => {
    const name = 'M_GHM_' + id;
    assert.ok(materials.some(m => m.name === name), name);
    const m = new THREE.MeshStandardMaterial({name});
    finish('gwanghwamun', m);
    lightPalace('gwanghwamun', new THREE.Mesh(new THREE.BufferGeometry(), m));
    assert.equal(m.emissiveIntensity, 0);
    if (id === 'Symbol01A1') assert.ok(Math.abs(m.emissive.g * m.color.g - .8) < 1e-6);
    if (id === 'HangingBorad1') assert.equal(m.emissive.g, .8);
    return m.color;
  };
  const stone = colour('Gate01A1'), door = colour('Gate02A1'), shade = colour('Symbol01A1');
  for (const id of ['Gate03A1','Gate04A1','Ws01A1']) assert.ok(colour(id).equals(stone));
  assert.ok(colour('Fw01A1').equals(door) && !door.equals(stone));
  assert.ok(shade.g > shade.r && shade.g < colour('Top02A1').g && shade.g < stone.g);
  assert.ok(colour('HangingBorad1').r > 1);
}
// [triangles at most, ridge above the floor, half the width of the open bay, a point on a closed door, half the length of the way through]
const GATES = { donhwamun: [11000, [16, 18.5], 1.9, 5.6, 9], injeongmun: [6800, [10.3, 11.6], 1.6, 4.4, 7], junghwamun: [6800, [9.7, 10.8], 1.6, 4.5, 7] };
const TURN = { donhwamun: -.065 };
assert.deepEqual(Object.keys(copies).sort(), ['injeongmun', 'junghwamun'], 'copies inside a palace');
for (const [name, [most, [low, high], open, door, way]] of Object.entries(GATES)) {
  const file = `public/models/heroes/palace-gate-${name}.glb`, root = (await io.readBinary(new Uint8Array(fs.readFileSync(file)))).getRoot(), [node] = root.listNodes(), prims = root.listMeshes().flatMap(m => m.listPrimitives());
  assert.equal(prims.length, 1, 'one draw');
  assert.ok(prims[0].getIndices().getCount() / 3 < most && fs.statSync(file).size < 420000, name + ' is light');
  const [w, h] = root.listTextures()[0].getSize(); assert.ok(w <= 1536 && h <= 768);
  const P = prims[0].getAttribute('POSITION'), at = new Float32Array(P.getCount() * 3);
  for (let i = 0, v = []; i < P.getCount(); i++) { P.getElement(i, v); at.set(v, i * 3); }
  const gate = new Mesh(new BufferGeometry().setAttribute('position', new BufferAttribute(at, 3)).setIndex(new BufferAttribute(new Uint32Array(prims[0].getIndices().getArray()), 1)), new MeshBasicMaterial({ side: DoubleSide }));
  gate.matrixAutoUpdate = false; gate.matrix.fromArray(node.getWorldMatrix()); gate.updateMatrixWorld(true);
  const t = TURN[name] || 0, c = Math.cos(t), s = Math.sin(t), local = (x, y, z) => new Vector3(c * x + s * z, y, c * z - s * x);
  const ray = (p, x, y, z) => new Raycaster(p, local(x, y, z)).intersectObject(gate)[0]?.distance ?? Infinity;
  for (const x of [-open, 0, open]) for (const y of [.6, 1.6]) assert.ok(ray(local(x, y, way), 0, 0, -1) > way * 2, `${name}: the middle is open at ${x}`);
  for (const side of [-1, 1]) assert.ok(ray(local(side * door, 1.5, way), 0, 0, -1) < way + 1, `${name}: a closed door`);
  for (const z of [-2, 0, 2]) assert.ok(Math.abs(ray(local(0, 1.5, z), 0, -1, 0) - 1.5) < .35, name + ': the floor');
  const ridge = 30 - ray(local(0, 30, 0), 0, -1, 0); assert.ok(ridge > low && ridge < high, `${name}: ridge at ${ridge} m`);
}
// Donhwamun is solid where it is drawn
{
  const coll = new ChunkCollider(), warn = console.warn; console.warn = () => {}; // no model is fetched here
  const { lm, models } = await loadLandmarks(coll, m => m.id === 'changdeokgung-donhwamun', heightAt);
  console.warn = warn;
  const e = lm.get('changdeokgung-donhwamun'), o = models.specs.DONHWAMUN_SPEC, c = Math.cos(o.ry), s = Math.sin(o.ry);
  assert.ok(Math.abs(e.ry + TURN.donhwamun - o.ry) < 1e-6, 'drawn and solid gate turn together');
  lm.update(e);
  const hits = (x, z) => { const p = new Vector3(e.x + c * x + s * z, 0, e.z + c * z - s * x); p.y = heightAt(p.x, p.z); return coll.push(p, .35, p.y + .5); };
  for (const x of [-1.8, 0, 1.8]) for (let z = -9; z <= 9; z += .2) assert.ok(!hits(x, z), `the way is blocked at ${x}, ${z}`);
  for (const x of [-10.5, -5.6, 5.6, 10.5]) assert.ok(hits(x, 0), 'closed at ' + x);
  for (const x of o.c1x) for (const z of o.c1z) assert.ok(hits(x + .2, z), 'solid column');
  lm.dispose();
}
// In the landmark manager the copy and survey share a parent. A pending
// picture on a mesh whose draw range is empty must never hide the survey.
for (const id of ['daehanmun', 'changdeokgung-donhwamun', 'gwanghwamun']) {
  const nearGroup = new THREE.Group(), map = new THREE.Texture({ width: 4, height: 4, close() {} });
  const base = new Mesh(new THREE.BoxGeometry(), new MeshBasicMaterial({ map }));
  nearGroup.add(base);
  const timers = [];
  let decodes = 0;
  const pics = releaseAfterUpload(map.source, null, {
    later: f => timers.push(f), textures: [map],
    decode: async () => { decodes++; return { width: 4, height: 4, close() {} }; },
  });
  const slot = { spec: [id, 0, 0, 0, 0, 14, 11] }, e = { id, khs: [slot], nearGroup, pics };
  const shown = () => !e.pics || e.pics(16);
  for (let pass = 0; pass < 2; pass++) {
    assert.ok(shown());
    assert.equal(map.image.width, 4);
    timers.shift()?.(); // the CPU copy has gone after upload
    assert.ok(shown());
    slot.obj = new THREE.Group();
    nearGroup.add(slot.obj);
    swap(THREE, e);
    assert.equal(base.geometry.drawRange.count, 0);
    assert.ok(shown(), id + ' survey hidden by the discarded picture of its copy');
    assert.equal(decodes, id === 'gwanghwamun' ? 0 : pass);
    const waiting = !slot.copyPics(190 ** 2);
    assert.equal(waiting, id !== 'gwanghwamun');
    assert.ok(shown(), id + ' survey still visible while its replacement loads');
    await Promise.resolve();
    assert.ok(slot.copyPics(190 ** 2));
    slot.obj.removeFromParent();
    slot.obj = null;
    swap(THREE, e);
    assert.equal(e.pics, pics);
    assert.ok(shown() && base.geometry.drawRange.count > 0);
  }
  assert.equal(decodes, id === 'gwanghwamun' ? 0 : 2);
}
// The plain gate of the palace model gives way to the copy as well as to the survey, and comes back without them
{
  const tri = x => [x, 0, 0, x + .1, 0, 0, x, .1, 0], g = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array([...tri(0), ...tri(40)]), 3)).setIndex([0, 1, 2, 3, 4, 5]);
  const group = new THREE.Group(); group.add(new Mesh(g));
  const slot = { spec: ['injeongmun', 0, 0, 0, 0, 11, 7] }, e = { id: 'palace-changdeokgung', nearGroup: group, khs: [slot] }, drawn = () => { swap(THREE, e); return Math.min(g.index.count, g.drawRange.count); };
  assert.equal(drawn(), 6); slot.copy = {}; assert.equal(drawn(), 3); slot.obj = {}; assert.equal(drawn(), 3); delete slot.copy; delete slot.obj; assert.equal(drawn(), 6);
}
console.log('[PASS] Donhwamun, Injeongmun, Junghwamun: light copies, open middle, closed sides, swap');
