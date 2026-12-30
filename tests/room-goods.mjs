// Chairs, stool and baked goods from public/zones/interior-goods.glb in the real rooms: what they cost, where the seats are,
// that they stay inside the sheet's own cells, and that a room without the file still stands.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { parseGlbGeometries } from '../src/glb-lite.js';
import { buildInterior, LAYER } from '../public/interact/interiors.js';
import { use } from '../public/interact/rooms/real-goods.js';

const drawn = [], ctx = new Proxy({ measureText: () => ({ width: 60 }), createLinearGradient: () => ({ addColorStop() {} }), drawImage: (...a) => drawn.push(a) }, { get: (o, k) => o[k] ?? (() => {}) });
const element = () => ({ style: {}, classList: { add() {}, toggle() {} }, querySelector: element, appendChild() {}, remove() {}, addEventListener() {}, getContext: () => ctx });
globalThis.window = globalThis; globalThis.addEventListener = () => {};
globalThis.document = { getElementById: element, body: element(), head: element(), createElement: element, addEventListener() {} };
const read = p => fs.readFileSync(new URL('../public/' + p, import.meta.url));

const file = read('zones/interior-goods.glb'), parts = parseGlbGeometries(Uint8Array.from(file).buffer), tri = g => g.index.count / 3;
assert.ok(file.length < 160000 && read('textures/interior-goods.webp').length < 100000, 'files stay small');
for (const [name, max] of Object.entries({ chair: 1000, chairLow: 700, stool: 500, stoolLow: 360, cake: 200, cakeLow: 120, croissant: 300, croissantLow: 180, bagel: 260, bagelLow: 160, donut: 360, donutLow: 240 })) {
  assert.ok(tri(parts[name]) > max * .6 && tri(parts[name]) <= max, name + ' ' + tri(parts[name]));
  assert.ok(parts[name].attributes.uv.array.every(v => v > -.001 && v < 1.001), name + ' keeps to its picture');
}

const names = { cafe: ['cafe', ['커피집', '동네 커피', '골목 커피', '햇살 카페', '느린 커피', '작은 커피', '커피 한잔', '책과 커피']], rest: ['meal', ['파스타집', '피자 가게', '브런치 식당', '스테이크집']], bakery: ['bakery', ['동네 빵집', '골목 빵집', '아침 빵집']] };
const rooms = [];
for (const [kind, [sk, list]] of Object.entries(names)) for (const name of list) for (const low of [false, true]) rooms.push([kind, sk, name, low]);
const build = ([kind, sk, name, low]) => {
  const room = buildInterior(THREE, kind, name, [['메뉴', 5000]], sk, { real: true, low, hour: 13, shop: { x: name.length * 37, z: name.charCodeAt(0) % 91 }, board: [['파스타', 12000]] });
  let draws = 0, tris = 0, bytes = 0; const textures = new Set();
  room.group.traverse(o => { if (!o.isMesh) return; draws++; tris += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3; bytes += o.geometry.index?.array.byteLength || 0; for (const a of Object.values(o.geometry.attributes)) bytes += a.array.byteLength; if (o.material.map) textures.add(o.material.map); });
  return { room, draws, tris, bytes, textures: textures.size };
};
const before = rooms.map(r => { const b = build(r); b.room.dispose(); return b; });
assert.equal(drawn.length, 0, 'nothing is painted while the file is missing');
use(parts, {});
let worst = [0, 0], swapped = 0;
rooms.forEach((r, i) => {
  drawn.length = 0; const a = build(r), b = before[i], more = a.tris - b.tris, label = r.join(' ');
  assert.equal(a.draws, b.draws, label + ' draws'); assert.equal(a.textures, b.textures, label + ' textures');
  assert.ok(more < 14000, `${label}: ${more} more triangles`); assert.ok(a.bytes - b.bytes < 1e6, label + ' memory'); worst = [Math.max(worst[0], more), Math.max(worst[1], a.bytes - b.bytes)];
  assert.deepEqual(a.room.seats, b.room.seats, label + ' seats stay'); assert.deepEqual(a.room.solid, b.room.solid, label + ' obstacles stay');
  if (drawn.length) swapped++;
  if (more) { // the surface under a guest is still where the pose expects it
    a.room.group.updateMatrixWorld(true); const ray = new THREE.Raycaster(); ray.layers.set(LAYER);
    for (const [x, z, , h = .45] of a.room.seats || []) { ray.set(new THREE.Vector3(x + .003, h + .15, z + .002), new THREE.Vector3(0, -1, 0)); const hit = ray.intersectObject(a.room.group)[0]; assert.ok(hit && Math.abs(hit.point.y - h) < .03, `${label}: seat at ${h}, surface at ${hit?.point.y}`); }
  }
  a.room.dispose();
});
assert.ok(swapped > rooms.length / 2, 'most of these rooms use the file');
console.log(`room goods: ok (at most +${worst[0]} triangles, +${(worst[1] / 1e6).toFixed(2)} MB geometry, +0 draws, +0 textures in ${rooms.length} rooms)`);
