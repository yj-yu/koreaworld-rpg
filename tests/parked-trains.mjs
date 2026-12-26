// Trains stabled in Seoul's depots: every one stands on a drawn track, clear of its neighbours and of the sheds.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import * as THREE from 'three';
import { PARKED, PITCH, createParkedTrains, placeTrain } from '../public/props-ext/parked-trains.js';
import { DEPOT_SHEDS, ROUND } from '../public/props-ext/depot-sheds.js';

const grid = new Map();
// Seoul's tiles, and the nationwide one that holds the Dobong depot
const lists = readdirSync('public/rail').flatMap(f => Object.values(JSON.parse(readFileSync('public/rail/' + f)).t || {})).concat([JSON.parse(readFileSync('public/korea/rw_0_-1.json')).t]);
for (const list of lists) for (const [, a] of list) {
  let p = [a[0] / 10, a[1] / 10, a[2] / 100];
  for (let i = 3; i + 2 < a.length; i += 3) {
    const q = [p[0] + a[i] / 10, p[1] + a[i + 1] / 10, p[2] + a[i + 2] / 100], dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz);
    if (l) for (const key of new Set(Array.from({ length: Math.ceil(l / 5) + 1 }, (_, k, n = Math.ceil(l / 5)) => Math.floor((p[0] + dx * k / n) / 20) + ',' + Math.floor((p[1] + dz * k / n) / 20))))
      (grid.get(key) || grid.set(key, []).get(key)).push([...p.slice(0, 3), dx, dz, q[2] - p[2], l, false]);
    p = q;
  }
}

const cars = [];
for (const yard of PARKED) for (const t of yard.trains) {
  const run = placeTrain(grid, t, yard.pitch);
  assert.ok(run, 'track under the train at ' + t.slice(0, 2));
  assert.equal(run.length, t[4]);
  run.forEach((c, i) => {
    if (i) { const d = Math.hypot(c[0] - run[i - 1][0], c[1] - run[i - 1][1]); assert.ok(Math.abs(d - (yard.pitch || PITCH)) < .5, 'car spacing ' + d); }
    cars.push([c, t, (yard.pitch || PITCH) / PITCH]);
  });
}
assert.ok(cars.length > 300, cars.length + ' cars');
const spots = ([[x, z, , ux, uz], , k]) => [-9.7, -5, 0, 5, 9.7].map(v => v * k).map(s => [x + ux * s, z + uz * s]);
for (let i = 0; i < cars.length; i++) {
  for (let j = i + 1; j < cars.length; j++) {
    if (cars[i][1] === cars[j][1] || Math.hypot(cars[i][0][0] - cars[j][0][0], cars[i][0][1] - cars[j][0][1]) > 28) continue;
    for (const a of spots(cars[i])) for (const b of spots(cars[j])) assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) > 3.2, 'trains apart at ' + a + ' ' + cars[i][1] + ' | ' + cars[j][1]);
  }
  for (const { o, u, l, w } of DEPOT_SHEDS) for (const [x, z] of spots(cars[i])) {
    const a = (x - o[0]) * u[0] + (z - o[1]) * u[1], b = -(x - o[0]) * u[1] + (z - o[1]) * u[0];
    assert.ok(a < -1 || a > l + 1 || b < -1.6 || b > w + 1.6, 'outside the shed at ' + [x, z]);
  }
}

// Bays of uneven width add up to the shed
for (const S of DEPOT_SHEDS) if (S.b) { assert.equal(S.b.length, S.n); assert.ok(Math.abs(S.b.reduce((a, v) => a + v) - S.w) < .05, 'bay widths'); }

// Parked trains keep clear of the round building of the Guro yard
for (const c of cars) for (const [x, z] of spots(c)) assert.ok(Math.hypot(x - ROUND.x, z - ROUND.z) > ROUND.r + 1.6, 'outside the round building');

// One draw a yard, a light car, solid while it stands and gone with the track
const extra = [], scene = new THREE.Scene();
globalThis.__game = { streamer: { collider: { extra, addExtra(l) { extra.push(...l); } } } };
const parked = createParkedTrains(THREE, scene), [x, z] = PARKED[0].trains[0], plan = parked.plan(grid, x, z, () => false).next().value;
parked.show(plan);
assert.equal(scene.children.length, 1);
assert.equal(extra.length, plan.length);
const tris = parked.mesh.geometry.index.count / 3;
assert.ok(tris < 130 && tris * plan.length < 20000, `${tris} triangles a car, ${plan.length} cars`);
const { position, normal } = parked.mesh.geometry.attributes, index = parked.mesh.geometry.index, v = k => new THREE.Vector3().fromBufferAttribute(position, k);
for (let i = 0; i < index.count; i += 3) {
  const [a, b, c] = [0, 1, 2].map(k => index.getX(i + k)), n = v(b).sub(v(a)).cross(v(c).sub(v(a)));
  assert.ok(n.dot(new THREE.Vector3().fromBufferAttribute(normal, a)) > 0, 'face ' + i / 3 + ' looks outwards');
}
parked.show(parked.plan(grid, 0, 0, () => false).next().value);
assert.equal(scene.children.length + extra.length, 0, 'nothing away from the depots');
console.log('PASS parked-trains', cars.length, 'cars,', tris, 'triangles each, up to', Math.max(...PARKED.map(y => y.trains.reduce((n, t) => n + t[4], 0))), 'in one yard');
