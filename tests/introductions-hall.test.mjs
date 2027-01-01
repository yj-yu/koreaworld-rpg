import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { hallSeats, makeHall } from '../public/interact/rooms/wedding.js';
import { hallFraming, hallView } from '../public/god/introductions/wedding-hall.js';
import { front, aisle } from '../public/god/introductions/wedding-seats.js';

const people = Array.from({ length: 8 }, (_, i) => ({ family: i < 2, elderly: i === 1 }));
const full = people.map((_, i) => i);
const empty = Array(8).fill(null);

test('seats face their own table and the room mirrors the aisle and front preferences', () => {
  const order = [5, 2, null, 7, 0, 1, 4, null];
  const seats = hallSeats(order);
  assert.deepEqual(seats.map(s => s.id), order);
  for (const { x, z, yaw, index } of seats) {
    assert.equal(front(index), z < .95);
    assert.equal(aisle(index), Math.abs(x) < 2.14);
    const radius = Math.hypot(.82, .82);
    assert.ok(Math.abs(x + radius * Math.sin(yaw) - Math.sign(x) * 2.14) < 1e-6);
    assert.ok(Math.abs(z + radius * Math.cos(yaw) - .95) < 1e-6);
  }
  assert.throws(() => hallSeats([1, 2]), RangeError);
});

test('guest count changes figure instances without adding meshes, textures or geometry batches', () => {
  const halls = [empty, [0, ...empty.slice(1)], full].map(ids => makeHall(THREE, people, ids));
  const size = hall => hall.group.children.reduce((n, m) => n + m.count, 0);
  assert.ok(size(halls[1]) > size(halls[0]));
  assert.ok(size(halls[2]) > size(halls[1]));
  for (const hall of halls) {
    assert.equal(hall.group.children.length, 4);
    const unique = new Set();
    let triangles = 0;
    for (const mesh of hall.group.children) {
      assert.ok(mesh.isInstancedMesh);
      assert.ok(mesh.instanceMatrix.array.every(Number.isFinite));
      assert.ok(mesh.instanceColor.array.every(Number.isFinite));
      assert.equal(mesh.material.map, null);
      unique.add(mesh.material);
      triangles += mesh.geometry.index.count / 3 * mesh.count;
    }
    assert.equal(unique.size, 1);
    assert.ok(triangles < 70000);
    hall.release();
  }
});

test('all outer corners stay visible throughout orbit and overhead views', () => {
  const hall = makeHall(THREE, people, full);
  const bounds = new THREE.Box3().setFromObject(hall.group);
  const camera = new THREE.OrthographicCamera(-6, 6, 4.5, -4.5, .2, 50);
  const focus = new THREE.Vector3(0, 1.6, 0);
  for (let i = -8; i <= 8; i++) {
    for (let j = 0; j <= 6; j++) {
      const yaw = i * 1.24 / 8, tilt = .22 + j * (1.45 - .22) / 6;
      camera.position.set(16 * Math.sin(yaw) * Math.cos(tilt), 16 * Math.sin(tilt),
        16 * Math.cos(yaw) * Math.cos(tilt)).add(focus);
      camera.lookAt(focus);
      camera.zoom = hallFraming(yaw, tilt);
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
      for (const a of [bounds.min, bounds.max]) for (const b of [bounds.min, bounds.max]) {
        for (const c of [bounds.min, bounds.max]) {
          const v = new THREE.Vector3(a.x, b.y, c.z).project(camera);
          assert.ok(Math.max(Math.abs(v.x), Math.abs(v.y), Math.abs(v.z)) <= .96);
        }
      }
    }
  }
  hall.release();
});

test('release the preview buffers, material and instanced attributes exactly once', () => {
  const hall = makeHall(THREE, people, full);
  const counts = { geo: 0, mesh: 0, mat: 0 };
  hall.group.children[0].material.addEventListener('dispose', () => counts.mat++);
  for (const mesh of hall.group.children) {
    mesh.geometry.addEventListener('dispose', () => counts.geo++);
    mesh.addEventListener('dispose', () => counts.mesh++);
  }
  hall.release();
  hall.release();
  assert.equal(hall.group.children.length, 0);
  assert.deepEqual(counts, { geo: 4, mesh: 4, mat: 1 });
});

test('missing game renderer and unavailable WebGL both allow the seating plan fallback', () => {
  assert.equal(hallView(null, {}, {}, empty), null);
  assert.equal(hallView(THREE, { getContext: () => null }, {}, empty), null);
});
