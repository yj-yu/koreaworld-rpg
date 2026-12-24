// Exercise actual room dimensions, the runtime GLB decoder, delayed service and
// the same menu names a player sees. No GPU, clock or network dependency.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { parseGlbGeometries } from '../src/glb-lite.js';
import { buildInterior, LAYER } from '../public/interact/interiors.js';
import { mealBoard } from '../public/lib/meal-options.js';

const ctx = new Proxy({ measureText: () => ({ width: 30 }) }, { get: (o,k) => o[k] ?? (() => {}) });
globalThis.document = { createElement: () => ({ getContext: () => ctx }) };
const read = path => fs.readFileSync(new URL('../public/' + path, import.meta.url));
const J = JSON.parse(read('data/city-interact.json'));
const flush = () => new Promise(resolve => setImmediate(resolve));
const loads = [], shapes = {};
let release;
globalThis.__koopLib = {
  assetUrl: p => p,
  async loadGlbGeometries(path) {
    // Kitchen and cafe fixture arrival order is covered separately. This
    // gate must hold the first plate even if furniture starts loading first.
    if (path.startsWith('zones/interior-')) return;
    loads.push(path);
    const buf = read(path);
    assert.ok(buf.length < 20 * 1024);
    const pack = parseGlbGeometries(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length));
    assert.equal(Object.keys(pack).length, 3);
    Object.assign(shapes, pack);
    if (loads.length === 1) await new Promise(resolve => { release = resolve; });
    return pack;
  },
};
function roomFor(sk, shop) {
  const kind = J.rooms[sk];
  return buildInterior(THREE, kind, shop, J.menu[kind], sk, { real: true, low: true, board: mealBoard(J, sk, shop) });
}
const meal = room => room.group.children.at(-1);
const plate = (room, expected) => {
  const mesh = meal(room), geo = mesh.geometry;
  assert.equal(mesh.count, 1);
  assert.ok(mesh.isInstancedMesh && mesh.layers.isEnabled(LAYER));
  assert.deepEqual(geo.attributes.position.array, shapes[expected].attributes.position.array);
  assert.ok(geo.index.count / 3 <= 280, 'must stay within old customer budget');
  geo.computeBoundingBox();
  const { min, max } = geo.boundingBox;
  assert.ok(Math.abs(min.y) < .00002 && max.y < .12);
  assert.ok(Math.max(-min.x, max.x) <= .148 && Math.max(-min.z, max.z) <= .14);
};
const items = [
  ['food','와플샵','waffle'], ['food','장수왕만두','mandu'], ['food','은행골','sushi'],
  ['food','밥집','rice'], ['noodle','칠리향도삭면','noodle'], ['snack','김밥집','roll'],
  ['meat','삼겹살집','grill'], ['burger','버거집','burger'], ['food','피자집','pizza'],
];
for (const [sk, shop, id] of items) {
  const room = roomFor(sk, shop);
  const count = room.group.children.length, [x,z,yaw] = room.seats[0];
  const guest = room.trays(1);
  guest.place([{ x, z, yaw }]);
  if (id === 'waffle') {
    assert.equal(meal(room).geometry.type, 'CylinderGeometry', 'slow load does not stall service');
    const next = roomFor(sk, shop);
    next.serve(x,z,yaw);
    const prev = meal(next);
    next.dispose(); release(); await flush();
    assert.equal(meal(next), prev, 'closed room cannot receive a late model');
  }
  await flush();
  plate(room, id);
  const pose = new THREE.Matrix4();
  meal(room).getMatrixAt(0, pose);
  // Both dining hands must aim at the food, including after an asynchronous
  // switch from the simple cylinders to the matching detailed menu mesh.
  assert.equal(guest.plated,true);
  const sample=new THREE.Raycaster(undefined,new THREE.Vector3(0,-1,0));
  const surface=new THREE.Mesh(shapes[id],new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));
  for (const side of [-1,1]) {
    const mark=guest.bite(side);
    if (['waffle','burger','pizza'].includes(id)) { assert.equal(mark,undefined); continue; }
    const [right,forward,up]=mark;
    sample.ray.origin.set(right,.2,forward-.43);
    const hit=sample.intersectObject(surface)[0];
    assert.ok(hit && Math.abs(hit.point.y+.75-up)<.005,id+' utensil misses food');
  }
  surface.material.dispose();
  guest.dispose();
  room.serve(x,z,yaw,mealBoard(J, sk, shop)[0][0]);
  await flush();
  plate(room, id);
  assert.deepEqual(meal(room).instanceMatrix.array, new Float32Array(pose.elements));
  assert.equal(room.group.children.length, count + 1, 'one batch for one meal');
  if (id === 'noodle') {
    room.serve(x,z,yaw,'만두');
    await flush(); plate(room,'mandu');
    assert.equal(room.group.children.length, count + 1, 'replacement removes first meal');
  }
  room.dispose();
}
assert.equal(loads.length, 3);
const ray = new THREE.Raycaster(undefined, new THREE.Vector3(0, -1, 0));
ray.layers.set(LAYER);
const pose = new THREE.Matrix4();
let sampled = 0;
for (const sk of ['food','meat','chicken','cafe','conv']) {
  const room = roomFor(sk,'가게');
  room.group.updateMatrixWorld(true);
  const table = [];
  room.group.traverse(o => { if (o.isInstancedMesh || o.name.startsWith('room-')) table.push(o); });
  for (const [x,z,yaw,h] of room.seats) {
    const rest = J.rooms[sk] === 'rest';
    const top = rest ? .75 : sk === 'conv' ? 1.025 : h > .7 ? 1.02 : .77;
    room.serve(x,z,yaw);
    await flush();
    const mesh = meal(room);
    mesh.getMatrixAt(0,pose);
    const base = pose.elements[13] - (rest ? 0 : pose.elements[5] * .5);
    assert.ok(Math.abs(top - base) < .00002, sk + ' table contact');
    const w = rest ? .148 : .09, d = rest ? .14 : .09;
    for (const dx of [-w,0,w]) for (const dz of [-d,0,d]) {
      ray.ray.origin.set(pose.elements[12]+dx,1.1,pose.elements[14]+dz);
      const y = ray.intersectObjects(table, false)[0]?.point.y;
      assert.ok(Math.abs(y - top) < .0001, [sk,x,z,dx,dz,y].join(' '));
      sampled++;
    }
  }
  room.dispose();
}
console.log('Restaurant plates OK', Object.keys(shapes).length, 'dishes,', sampled, 'table samples');
