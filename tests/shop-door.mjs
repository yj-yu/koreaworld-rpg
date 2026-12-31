// The shop door swings with whoever goes through it (public/interact/shop-door.js): it turns about its hinge, shuts by itself,
// leaves the picture as it was, and survives a new layout of the street in between.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { createShopDoor, HINGE, HANDLE, FRAMED, FRAMELESS, WIDE } from '../public/interact/shop-door.js';

const DT = 1 / 60, near = (a, b, e, m = '') => assert.ok(Math.abs(a - b) <= e, `${m} ${a} instead of ${b}`);
const fronts = readFileSync(new URL('../public/props/shop-fronts.js', import.meta.url), 'utf8');
assert.ok(fronts.includes(`${FRAMED}`), 'the mesh keeps its name');
assert.equal(readFileSync(new URL('../public/props/shop-alley-shapes.js', import.meta.url), 'utf8').split(`const hx = ${String(HANDLE).replace('-0', '-')}`).length, 3, 'both doors have their handle where the hand looks for it');

// two doors and a shutter box in a wall that faces +z; the framed doors are mirrored
function world(name, order = [0, 1, 2]) {
  const flip = name === FRAMED ? -1 : 1, scene = new THREE.Scene(), m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial(), 4), all = [new THREE.Matrix4().makeScale(1, 1, flip).setPosition(3, .1, 0), new THREE.Matrix4().makeScale(1, 1, flip).setPosition(6, .1, 0), new THREE.Matrix4().makeScale(1, 1, -flip).setPosition(3.1, 2.4, 0)];
  const lay = o => { o.forEach((k, i) => m.setMatrixAt(i, all[k])); m.count = o.length; }; lay(order); m.name = name; scene.add(m);
  return { scene, m, lay, door: createShopDoor({ THREE, G: () => ({ scene }) }), at: i => [...m.instanceMatrix.array.slice(i * 16, i * 16 + 16)] };
}
for (const name of [FRAMED, FRAMELESS]) {
  const w = world(name), was = w.at(0), other = w.at(1); assert.ok(!w.door.take(20, 0, 0, 1), 'no door there'); assert.ok(!w.door.take(3, 0, 0, -1), 'not from behind'); assert.ok(w.door.take(3.2, 0, 0, 1));
  const h0 = w.door.handle(true); near(Math.abs(h0.x - 3), Math.abs(HANDLE), .01, 'handle'); assert.ok(w.door.handle(true, .5).y > h0.y + .25 && w.door.handle(true, 3).y < 1.8, 'taken higher up on a slope, never beyond the bar'); let last = 0;
  for (let i = 0; i < 60; i++) { const t = w.door.swing(WIDE, DT); assert.ok(t >= last && t - last < .06, 'no jump'); last = t; } near(last, WIDE, 1e-6, 'open');
  const h1 = w.door.handle(true), hx = 3 + HINGE * w.at(1)[0]; assert.ok(h1.z > .5, `opens outward, ${h1.z.toFixed(2)} m`); near(Math.hypot(h1.x - hx, h1.z), Math.hypot(h0.x - hx, h0.z), .08, 'the handle runs on a circle round the hinge');
  assert.ok(w.door.inWay(3, .5) && !w.door.inWay(3, 3)); assert.equal(w.scene.children.length, 2, 'one pane'); assert.deepEqual(w.at(1), other, 'its neighbour stays');
  const pose = w.at(0);
  w.lay([1, 0]);
  for (const hand of w.scene.userData.doorsInUse.values()) hand.restore();
  assert.deepEqual(w.at(1), pose, 'a held door survives reshuffling');
  assert.deepEqual(w.at(0), other);
  assert.deepEqual(w.door.handle(true), h1);
  for (let i = 0; i < 60 * 8; i++) w.door.swing(0, DT); assert.equal(w.door.open, 0, 'shuts by itself'); assert.deepEqual(w.at(1), was, 'as it was, in its new row'); assert.deepEqual(w.at(0), other);
  w.door.swing(1, .3); w.door.shut(); assert.deepEqual(w.at(1), was); assert.equal(w.scene.children.length, 1, 'nothing is left behind');
}
// one leaf, one hand: the shop's own people, the player and customers each have a door object of their own
{
  const w = world(FRAMED), G = () => ({ scene: w.scene }), other = createShopDoor({ THREE, G });
  assert.equal(other.near(3, 0, 1).length, 1, 'the one in reach'); assert.ok(w.door.take(3, 0, 0, 1)); assert.ok(other.busy(3, 0, 0, 1) && !w.door.busy(3, 0, 0, 1)); assert.ok(!other.take(3, 0, 0, 1), 'somebody has it in hand');
  w.door.swing(1, .3); assert.ok(other.busy(3, 0, 0, 1), 'also while it stands open');
  // near() sees a moving centre. It is still the very same leaf.
  const moving = other.near(3, 0, 1)[0], pose = w.at(0);
  assert.ok(other.busy(moving.x, moving.z, moving.nx, moving.nz));
  assert.ok(!other.take(moving.x, moving.z, moving.nx, moving.nz), 'do not take the swinging leaf twice');
  assert.equal(w.scene.userData.doorsInUse.size, 1);
  assert.deepEqual(w.at(0), pose);
  assert.ok(other.take(6, 0, 0, 1), 'neighbour still available');
  other.shut();
  w.door.shut(); assert.ok(other.take(3, 0, 0, 1), 'free again');
  const p = other.at(.2, 1); w.m.count = 0; other.swing(1, .1); assert.deepEqual(other.at(.2, 1), p, 'the shop went out of the picture meanwhile'); assert.equal(other.handle(true), null); assert.equal(w.scene.userData.doorsInUse.size, 0);
}
console.log('shop door ok');
