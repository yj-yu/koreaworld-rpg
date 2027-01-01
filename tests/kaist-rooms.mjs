// The public lobbies of the KAIST campus: walked in and out without a browser.
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import * as THREE from 'three';
import { clears, frame, inPlan, openLobbies, solids, stand, step } from '../public/campus/rooms.js';

const json = f => JSON.parse(readFileSync(f, 'utf8')), rooms = json('public/campus/rooms.json'), en = json('public/i18n/en.json');
const { lobbies } = json('scripts/regional-landmarks/reusable/kaist-campus.json');
assert.equal(rooms.length, 8);
for (const r of rooms) {
  const l = lobbies.find(l => l.building === r.building), data = json(`public/campus/${r.id}.json`);
  assert.deepEqual([r.at, r.dir, r.reach], [l.at, l.dir, l.reach], `${r.id}: run gen-kaist-rooms`);
  assert.ok(en[r.name], `${r.name} has no English`);
  assert.ok(statSync(`public/campus/${r.id}.json`).size + statSync(`public/campus/${r.id}.webp`).size < 120e3, `${r.id} is heavy to fetch`);
  const s = solids(r, data), c = clears(r, data);
  assert.ok((s.idx.length + c.idx.length) / 3 < 24000, `${r.id}: ${(s.idx.length + c.idx.length) / 3} triangles`);
  assert.ok(s.pos.every(Number.isFinite) && s.col.every(v => v >= 0 && v <= 2) && c.pos.every(Number.isFinite));
  assert.equal(c.leaves.length, r.doors.length * 2);
  // From the pavement one walks in through every door, reaches the far end and nothing is walled off.
  const S = .2, seen = new Set(), todo = r.doors.map(([x]) => [x, .4]), key = (u, d) => Math.round(u / S) + ',' + Math.round(d / S);
  for (const [x] of r.doors) {
    let a = { u: x, d: -r.reach - .5 };
    for (let i = 0; i < 400 && a.d < .5; i++) { const b = { u: a.u, d: a.d + .05 }; a = step(r, a, b) || b; }
    assert.ok(a.d >= .5, `${r.id}: stopped at the door`);
    for (let i = 0; i < 400 && a && a.d > -r.reach - .5; i++) { const b = { u: a.u, d: a.d - .05 }; a = step(r, a, b) || b; }
    assert.ok(a.d <= -r.reach - .5, `${r.id}: cannot leave`);
  }
  while (todo.length) {
    const [u, d] = todo.pop(), k = key(u, d);
    if (d < 0 || seen.has(k) || stand(r, u, d) !== true) continue;
    seen.add(k); for (const [i, j] of [[S, 0], [-S, 0], [0, S], [0, -S]]) todo.push([u + i, d + j]);
  }
  const far = r.bands.at(-1)[2], deep = Math.max(...[...seen].map(k => k.split(',')[1] * S));
  assert.ok(deep > far * .85, `${r.id}: only ${deep} of ${far} m can be reached`);
  // Whoever runs at a wall or a table stays in the room.
  for (let t = 0; t < 40; t++) {
    let a = { u: r.doors[0][0], d: .8 };
    const w = t * Math.PI / 20;
    for (let i = 0; i < 700; i++) {
      const b = { u: a.u + Math.cos(w) * .1, d: a.d + Math.max(-.02, Math.sin(w)) * .1 };
      a = step(r, a, b) || b;
      if (a.d < .1) break;
      assert.ok(inPlan(r, a.u, a.d), `${r.id}: through the wall at ${a.u}, ${a.d}`);
    }
  }
}
assert.deepEqual(Object.values(frame({ dir: [0, -1] }, 3, 5)).map(v => v + 0), [-3, 5]);

// The rooms go with the buildings, first to the landmark and at the end out of memory.
const scene = new THREE.Scene(), file = new THREE.Group(), mark = new THREE.Group(), shell = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial());
const collider = {}, camera = new THREE.PerspectiveCamera(), game = { camera, streamer: { collider } }, asked = [];
file.add(shell); camera.position.set(1e5, 0, 0);
const hall = await openLobbies(THREE, shell, { game, load: async f => { asked.push(f); return json('public/campus/' + f); } });
assert.equal(collider.lobbies, undefined, 'the file is not in the world yet');
mark.position.set(500, 40, -200); scene.add(mark); mark.add(shell); mark.updateMatrixWorld(true);
await new Promise(go => setTimeout(go, 400));
assert.equal(collider.lobbies, hall);
assert.deepEqual(asked, ['rooms.json'], 'nothing is furnished from afar');
const r = hall.rooms.find(r => r.id === 'admin'), V = r.group.getWorldPosition(new THREE.Vector3());
assert.ok(V.distanceTo(new THREE.Vector3(500, 40, -200).add(new THREE.Vector3(...r.at))) < 1e-6);
const P = new THREE.Vector3(V.x - r.dir[0] * -6, V.y - .4, V.z - r.dir[1] * -6), st = { vy: 0, hallEye: true }, said = [], ground = () => V.y - .4;
let y = P.y, floor = null;
assert.equal(hall.walk(P, P.x, P.z, .016, st, ground), null);
assert.equal(st.hallEye, false, 'outside the camera is behind the walker again');
for (let i = 0; i < 260; i++) {
  const x = P.x, z = P.z; P.x -= r.dir[0] * .04; P.z -= r.dir[1] * .04;
  floor = hall.walk(P, x, z, .016, st, ground, t => said.push(t)); P.y = floor ?? ground();
  assert.ok(Math.abs(P.y - y) < .1, 'a step in the ramp'); y = P.y;
}
assert.ok(Math.abs(floor - V.y) < 1e-6 && st.hallEye && r.open === 0);
assert.deepEqual(said, [r.name]);
shell.geometry.dispose();
assert.ok(!collider.lobbies && !mark.children.some(o => o.name === 'campus-lobbies'));
// On a slow line the buildings are already in the world when the rooms arrive.
{
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial()), late = {}, place = new THREE.Group(); let arrive;
  const opening = openLobbies(THREE, mesh, { game: { camera, streamer: { collider: late } }, load: () => new Promise(go => { arrive = go; }) });
  scene.add(place); place.add(mesh); arrive(json('public/campus/rooms.json'));
  const hall = await opening;
  assert.ok(hall && late.lobbies === hall, 'the rooms never opened');
  mesh.geometry.dispose();
}
console.log(`[PASS] KAIST lobbies: ${rooms.map(r => r.id).join(', ')}`);
