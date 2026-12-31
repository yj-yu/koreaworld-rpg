// Two adjoining fronts of 6.4 m and 2.8 m. The bakery board is closer to
// BOTH handles. Customers in street-scenes.js sample 1.4 m outside a leaf.
import assert from 'node:assert/strict';
import { atShopDoor, shopAtFront } from '../public/interact/doorway.js';

const door = x => ({ x, z: 0, y: 3, nx: 0, nz: 1 });
const left = door(-.8), right = door(.8), second = door(-5);
const front = (name, sk, x, doors) => ({ name, sk, x, z: .2, nx: 0, nz: 1, signY: 6.1, clockId: name, doors });
const cafe = front('한빛커피', 'cafe', -3.2, [second, left]);
const bread = front('더브레드', 'bakery', 1.4, [right]);
const data = { shopDoors: [.8, 0, 0, 1, -.8, 0, 0, 1], shopEntrances: new WeakMap() };
let closed;
function visit(d, shops = [bread, cafe], scene = data, customer = true) {
  const p = { x: d.x + 1.4 * d.nx, z: d.z + 1.4 * d.nz, y: d.y };
  const out = shops.map(s => ({ ...s, d: Math.hypot(s.x - p.x, s.z - p.z) }));
  return shopAtFront(out, p, scene, (k, s) => s.clockId !== closed, customer);
}
assert.equal(atShopDoor(cafe.doors, { ...left, z: 1.4 }), undefined, 'player reach unchanged');
assert.deepEqual(visit(left), { name: cafe.name, sk: cafe.sk, clockId: cafe.clockId, door: true, x: -.8, z: 0, nx: 0, nz: 1 });
assert.equal(visit(second).x, second.x);
assert.equal(visit(right, [cafe, bread]).name, bread.name);
assert.equal(visit(left, [bread]), null, 'missing tenant');
assert.equal(visit(left, [{ ...cafe, doors: undefined }]), null, 'retired entrance');
const opposite = { ...bread, x: left.x, z: 2.6, nz: -1, doors: [{ ...left, z: 2.8, nz: -1 }] };
assert.equal(visit(left, [cafe, opposite]), null, 'ambiguous alley');
assert.equal(visit({ ...left, y: 5 }), null, 'other landing');
assert.equal(visit({ ...left, nz: -1 }), null, 'behind wall');
closed = cafe.clockId;
assert.equal(visit(left), null, 'closed cafe with open neighbour');
assert.equal(visit(right).name, bread.name);
closed = undefined;
assert.equal(visit(left, [bread, cafe], data, false).x, left.x, 'keeper at the cafe');
const word = front('커피', 'cafe', -.8);
word.word = true;
assert.equal(visit(left, [word], data).x, left.x);
assert.equal(visit(right, [word], data), null, 'wrong frame for the word');
assert.equal(visit(left, [word], { shopDoors: [] }).name, word.name, 'sign only');
