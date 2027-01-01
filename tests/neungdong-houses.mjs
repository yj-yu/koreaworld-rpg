import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from '../src/three-ns.js';
import { doors } from '../public/sights/neungdong/doors.js';
import { plan } from '../public/sights/neungdong/gallery.js';
import { visit } from '../public/sights/neungdong/visit.js';
import { here } from '../public/online/place.js';
import { interruptVisitors } from '../public/lib/visitor.js';

const en = JSON.parse(fs.readFileSync('public/i18n/en.json', 'utf8'));
const tr = (s) => en[s] ?? s;
const assets = [],
  labels = [];
globalThis.fetch = async (url) => {
  assets.push(url.pathname.split('/').pop());
  return new Response(fs.readFileSync(url));
};
// Use the actual visit, room camera, rig and walking controls without a WebGL driver.
const noop = () => {};
globalThis.addEventListener = noop;
globalThis.ResizeObserver = class {
  observe() {}
  disconnect() {}
};
globalThis.document = {
  getElementById: noop,
  head: { append: noop, appendChild: noop },
  body: { append: noop, appendChild: noop, classList: { add: noop, remove: noop } },
  createElement: () => ({
    ownerDocument: document,
    dataset: {},
    classList: { contains: () => false, toggle: noop },
    append: noop,
    prepend: noop,
    remove: noop,
    setAttribute: noop,
    addEventListener: noop,
    replaceChildren: (title, note) => labels.push([title.textContent, note]),
    getContext: () => ({ scale: noop, fillRect: noop, fillText: noop }),
  }),
  defaultView: { addEventListener: noop },
};
const camera = new THREE.PerspectiveCamera(55, 0.46, 0.22, 500);
const pos = new THREE.Vector3();
const st = { mode: 'walk', pos, yaw: 2, camYaw: 0.81, camPitch: 0.25, camDist: 5 };
const render = noop;
const g = { camera, st, scene: new THREE.Scene(), renderer: { render }, keys: new Set() };
const ctx = { THREE, st, G: () => g, cue: noop, tr, signal: new AbortController().signal };
let observations = 0;
for (const door of doors) {
  const layout = plan(door.id),
    before = new THREE.Vector3(door.x, door.y, door.z + 3);
  pos.copy(before);
  assets.length = 0;
  const room = await visit(ctx, door, () => true, noop);
  assert.ok(room && here() && st.home?.active);
  assert.deepEqual(assets, door.id === 'garden' ? [] : ['neungdong-' + door.id + '.bin']);
  const draw = () => g.renderer.render(g.scene, camera);
  draw();
  const meshes = here().scene.children.filter((m) => m.isMesh);
  assert.equal(meshes.length, 1 + assets.length);
  const geometry = meshes.map((m) => m.geometry);
  const bytes = geometry.reduce(
    (n, a) => n + a.index.array.byteLength + Object.values(a.attributes).reduce((b, v) => b + v.array.byteLength, 0),
    0,
  );
  // One 256x256 RGBA atlas (with mipmaps) and a bone texture, at most 32x32 RGBA32F.
  const total = bytes + Math.ceil((256 * 256 * 16) / 3) + 16384;
  console.log(
    door.id,
    meshes.length,
    'draws',
    geometry.reduce((n, g) => n + g.index.count / 3, 0),
    'triangles',
    total,
    'bytes upper bound',
  );
  assert.ok(total < 2e6);
  const tags = new Set(meshes[0].geometry.attributes.color.array.filter((v, i) => i % 4 === 3));
  for (const tag of tags) assert.ok(tag <= 37, 'Only plates encode corner indices');
  for (const tag of { garden: [34, 35], aviary: [36], tropical: [37] }[door.id]) assert.ok(tags.has(tag));
  let freed = 0;
  for (const mesh of meshes) {
    mesh.geometry.addEventListener('dispose', () => freed++);
    assert.ok(mesh.geometry.index.array.every((i) => i < mesh.geometry.attributes.position.count));
  }
  const move = () => {
    g.keys.add('KeyW');
    st.seat(0.05);
    g.keys.clear();
    draw();
    assert.ok(Math.abs(pos.y - door.y - layout.floor(pos.z - door.z)) < 0.001);
  };
  for (const p of layout.displays) {
    while (pos.z > door.z + p.z + 0.08) move();
    const out = [];
    st.home.near(out);
    const action = out.sort((a, b) => a.d - b.d)[0];
    assert.ok(action.label.includes(tr(p.name)), action.label);
    action.run();
    draw();
    assert.deepEqual(labels.at(-1), [en[p.name], en[p.note]]);
    assert.ok(camera.position.distanceTo(new THREE.Vector3(door.x + p.x, door.y + p.y + p.h, door.z + p.z)) < p.d * 2.5);
    observations++;
  }
  if (door.id !== 'aviary') assert.equal(pos.y, door.y + 3);
  const stale = [];
  move();
  st.home.near(stale);
  st.home.exit();
  room.leave();
  assert.equal(freed, meshes.length);
  assert.deepEqual(pos, before);
  assert.equal(g.renderer.render, render);
  assert.equal(camera.near, 0.22);
  assert.equal(st.camYaw, 0.81);
  assert.equal(st.camDist, 5);
  assert.ok(!st.seat && !st.home && !here());
  const count = labels.length;
  stale[0].run();
  assert.equal(labels.length, count);
}
assert.equal(observations, 13);
const garden = doors.find((d) => d.id === 'garden');
assert.equal(await visit(ctx, garden, () => false, noop), undefined);
await visit(ctx, garden, () => true, noop);
interruptVisitors(st);
pos.set(7, 4, 11);
assert.equal(st.seat(0.016), false);
assert.deepEqual(pos.toArray(), [7, 4, 11]);
assert.ok(!here() && !st.home && !st.seat && g.renderer.render === render);
console.log('Indoor viewing and return OK');
