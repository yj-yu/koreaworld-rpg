import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from '../src/three-ns.js';
import { sampleTri } from '../src/streamer.js';
import { decodeTerrainTile } from '../src/chunk-format.js';
import { nearWorld } from '../scripts/lib/near-world.mjs';
import { create } from '../public/sights/neungdong-zoo.js';
import { running } from '../public/sights/children-fountain.js';
import { yards, outside, track } from '../public/sights/neungdong/plan.js';
import { THINGS } from '../public/ui/things-to-do.js';
import { arrive } from '../public/ui/activity-arrival.js';
import { sculpt } from '../public/nature/kit.js';

const world = await nearWorld();
await world.around(9200, 2000, 230);
const tiles = new Map();
function heightAt(x, z) {
  const key = Math.floor(x / 1000) + '_' + Math.floor(z / 1000);
  if (!tiles.has(key)) {
    const b = fs.readFileSync('public/chunks/height_' + key + '.bin');
    tiles.set(key, decodeTerrainTile(b.buffer.slice(b.byteOffset, b.byteOffset + b.length), 1));
  }
  const t = tiles.get(key);
  return sampleTri(t.heights, t.n, t.n, t.x0, t.z0, t.cell, x, z, t.cover);
}
for (const y of yards) {
  assert.ok(!outside(y, 9.99, 25) && outside(y, 10, 25) && !outside(y, 17, 25));
  if (y.cold != null) assert.ok(!outside(y, 12, y.cold - 0.1) && outside(y, 12, y.cold));
  for (let i = 0; i < y.count; i++)
    for (let t = 0; t < 200; t += 0.1) {
      const { u, v } = track(y, i, t);
      assert.ok(Math.abs(u) < y.a * 0.8 && Math.abs(v) < y.b * 0.62);
    }
}
assert.equal(
  yards.reduce((n, y) => n + y.count, 0),
  18,
);
assert.ok(running('2026-05-03', 0, false, 10, false));
assert.ok(!running('2026-05-05', 2, true, 12, false));
assert.ok(!running('2026-05-04', 1, false, 12.5, false));
assert.ok(!running('2026-05-04', 1, false, 14, true));
assert.ok(!running('2026-01-04', 0, false, 14, false));

const scene = new THREE.Group(),
  st = { camYaw: 1, camPitch: 0.2, camDist: 7 },
  collider = world.coll;
const g = { heightAt, streamer: { collider }, weather: { liveData: { tempC: 22 } } };
const en = JSON.parse(fs.readFileSync('public/i18n/en.json', 'utf8'));
let note;
globalThis.document = { createElement: () => ({ getContext: () => ({ scale() {}, fillRect() {}, fillText() {} }) }) };
const ctx = {
  THREE,
  scene,
  st,
  sculpt,
  G: () => g,
  foot: true,
  hour: 12,
  tr: (s) => en[s] ?? s,
  say: (s) => {
    note = ctx.tr(s);
  },
  mesh(shape) {
    const geo = new THREE.BufferGeometry();
    const { p, c, v } = shape.done();
    geo.setAttribute('position', new THREE.BufferAttribute(p, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(c, 4, true));
    geo.setAttribute('normal', new THREE.BufferAttribute(v, 4, true));
    return new THREE.Mesh(geo);
  },
};
const originalFetch = globalThis.fetch;
globalThis.fetch = async (url, options) =>
  url instanceof URL && url.protocol === 'file:' && url.pathname.endsWith('/models/neungdong-herd.bin')
    ? new Response(fs.readFileSync(url))
    : originalFetch(url, options);
const abort = new AbortController();
ctx.signal = abort.signal;
const pending = create(ctx);
abort.abort();
await pending;
assert.equal(scene.children.length, 0);
assert.equal(collider.extra.length, 0);
for (let visit = 0; visit < 3; visit++) {
  ctx.signal = new AbortController().signal;
  const zoo = await create(ctx);
  const [pens, herd] = scene.children;
  assert.equal(collider.extra.length, 10);
  assert.equal(scene.children.length, 2);
  if (!visit) {
    const bytes = [pens, herd].reduce(
      (sum, { geometry: g }) =>
        sum + g.index.array.byteLength + Object.values(g.attributes).reduce((n, a) => n + a.array.byteLength, 0),
      0,
    );
    const { width, height } = pens.material.map.image;
    const total = bytes + Math.ceil((width * height * 4 * 4) / 3);

    assert.ok(total < 2e6, String(total));
    assert.ok(herd.skeleton.bones.length < 256);
    for (const m of [pens, herd]) {
      const g = m.geometry;
      assert.ok(g.index.array.every((i) => i < g.attributes.position.count));
    }
    console.log('Triangles', pens.geometry.index.count / 3, herd.geometry.index.count / 3, 'bytes with sign atlas', total);
  }
  const roots = herd.skeleton.bones.filter((b) => !b.parent);
  assert.equal(roots.length, 18);
  // A lost inverse bind doubles the limb offsets. Test a point on each
  // joint rather than relying on the root matrix or triangle counts.
  for (let i = 0; i < herd.skeleton.bones.length; i++) {
    const b = herd.skeleton.bones[i];
    if (!b.parent) continue;
    const index = herd.skeleton.bones.indexOf(b.parent);
    const delta = new THREE.Vector3()
      .setFromMatrixPosition(herd.skeleton.boneInverses[index])
      .sub(new THREE.Vector3().setFromMatrixPosition(herd.skeleton.boneInverses[i]));
    // Only the contact shadows move up and down relative to the root.
    if (delta.lengthSq() === 0 && b.position.x === 0 && b.position.z === 0) continue;
    assert.ok(delta.distanceTo(b.position) < 0.00001);
  }
  zoo.tick(0.1);
  assert.ok(roots.every((b) => b.matrixWorld.elements.every(Number.isFinite)));
  for (const y of yards) {
    const [x, z] = y.at(-y.a * 0.48, y.b + 2.35);
    ctx.P = { x, z };
    assert.equal(collider.hits(ctx.P, 0.45), false, y.kind + ' approach');
    assert.ok(collider.hits(y, 0.45), y.kind);
    const out = [];
    zoo.near(x, z, out);
    assert.equal(out.length, 1);
    assert.equal(out[0].label, 'Watch the ' + en[y.name]);
    out[0].run();
    const camera = new THREE.PerspectiveCamera(65, 1, 0.3, 24000),
      target = new THREE.Vector3();
    for (const ratio of [390 / 844, 1100 / 680]) {
      camera.aspect = ratio;
      st.watchAnimal(camera, target, 0.016);
      assert.ok(camera.position.distanceTo(target) > 0.5);
      if (y.count === 2) {
        const front = roots[yards.slice(0, yards.indexOf(y)).reduce((n, y) => n + y.count, 0) + 1].position;
        assert.equal(target.x, front.x);
        assert.equal(target.z, front.z);
      }
      if (y.kind === 'elephant') {
        camera.updateProjectionMatrix();
        camera.lookAt(target);
        camera.updateMatrixWorld();
        const vertices = herd.geometry.attributes;
        const point = new THREE.Vector3();
        const elephantRoot = roots[yards.slice(0, yards.indexOf(y)).reduce((n, y) => n + y.count, 0)];
        let seen = 0;
        for (let i = 0; i < vertices.position.count; i++) {
          const joint = herd.skeleton.bones[vertices.skinIndex.getX(i)];
          let root = joint;
          while (root.parent) root = root.parent;
          if (root !== elephantRoot) continue;
          point.fromBufferAttribute(vertices.position, i);
          herd.applyBoneTransform(i, point).project(camera);
          assert.ok(Math.abs(point.x) < 1 && Math.abs(point.y) < 1 && point.z < 1, 'animal outside frame');
          seen++;
        }
        assert.ok(seen > 0);
      }
    }
    const suppressed = [];
    zoo.near(x, z, suppressed);
    assert.equal(suppressed.length, 0);
    assert.equal(st.camYaw, 1);
    st.camPitch += 0.01;
    st.watchAnimal(camera, target, 0.016);
    assert.equal(st.watchAnimal, undefined);
    out[0].run();
    st.watchAnimal(camera, target, 5);
    assert.equal(st.watchAnimal, undefined);
    assert.ok(Number.isFinite(st.camYaw) && note && !/[가-힣]/.test(note), note);
  }
  g.weather.liveData.tempC = -5;
  zoo.poll();
  assert.equal(roots.filter((b) => b.scale.x > 0).length, 8);
  const elephant = yards.find((y) => y.kind === 'elephant');
  const [x, z] = elephant.at(-elephant.a * 0.48, elephant.b + 2.35);
  ctx.P = { x, z };
  const offers = [];
  zoo.near(x, z, offers);
  offers[0].run();
  assert.match(note, /5°C/);
  ctx.hour = 17;
  offers[0].run();
  assert.match(note, /10 am to 5 pm/);
  zoo.tick(0.1);
  assert.equal(herd.visible, false);
  ctx.hour = 12;
  g.weather.liveData.tempC = 22;
  zoo.poll();
  assert.equal(herd.visible, true);
  zoo.dispose();
  note = null;
  offers[0].run();
  assert.equal(note, null);
  assert.equal(scene.children.length, 0);
  assert.equal(collider.extra.length, 0);
}
console.log('Neungdong zoo OK');

// Cross the zoo boundary through the real travel and interaction hooks.
const { createSights } = await import('../public/sights/index.js');
let input;
const pos = new THREE.Vector3();
globalThis.__game = {
  ...g,
  scene,
  THREE,
  st: { pos, mode: 'walk' },
  hour: 12,
  manifest: world.manifest,
  interact: {
    register(service) {
      input = service;
    },
  },
};
const sights = createSights(scene);
async function visit(x, z) {
  pos.set(x, heightAt(x, z), z);
  scene.userData.nearby.step(0.6, pos);
  await Promise.all(sights.all.map((s) => s.wait));
  scene.userData.nearby.step(0.6, pos);
}
// Check the centre line of each path, including the
// handoff between the two lazy sights. Each sample is closer than a step.
const { west, walks } = await import('../public/sights/neungdong/avenue.js');
await world.around(8950, 1920, 420);
function checkRoute(paths) {
  for (const path of paths)
    for (let i = 1; i < path.length; i++) {
      const [x, z] = path[i - 1],
        dx = path[i][0] - x,
        dz = path[i][1] - z,
        n = Math.ceil(Math.hypot(dx, dz) / 0.28);
      for (let j = 0; j <= n; j++) {
        const p = { x: x + (j * dx) / n, z: z + (j * dz) / n };
        assert.ok(!collider.hits(p, 0.45), 'blocked at ' + p.x + ' ' + p.z);
      }
    }
}
await visit(9002, 1861);
assert.equal(collider.extra.length, 16);
const pondHeight = () => collider.solids.top(8735, 1866, Infinity);
assert.ok(Math.abs(pondHeight() - 19.98) < 0.01, 'pond boardwalk above water');
// Walk through the sharp northern elbow where the inside rails once
// cut across the deck. The same strip must hold the player both ways.
for (const [dx, dz] of [
  [4, 20],
  [-16, 12],
]) {
  for (let i = 0; i <= 80; i++) {
    const x = 8733 + (dx * i) / 80,
      z = 1856 + (dz * i) / 80;
    const y = collider.solids.top(x, z, Infinity);
    assert.ok(Math.abs(y - 19.98) < 0.01, 'unbroken deck at ' + x + ', ' + z);
    const p = { x, z };
    collider.solids.push(p, 0.35, y + 0.5, y, {});
    assert.ok(Math.hypot(p.x - x, p.z - z) < 0.001, 'free bend at ' + x + ', ' + z);
  }
}
checkRoute([...west, ...walks]);
for (const y of yards) {
  const [x, z] = y.at(-0.48 * y.a, y.b + 0.77);
  assert.ok(collider.hits({ x, z }, 0.35), y.kind + ' visitor barrier');
}
const approach = scene.children.filter((m) => m.name.startsWith('sight-children-'));
assert.equal(approach.length, 2);
const signMap = approach.find((o) => o.material.map).material.map.image;
const approachBytes =
  Math.ceil((signMap.width * signMap.height * 16) / 3) +
  approach.reduce(
    (sum, { geometry: g }) =>
      sum + g.index.array.byteLength + Object.values(g.attributes).reduce((n, a) => n + a.array.byteLength, 0),
    0,
  );
console.log(
  'Entrance and fountain',
  approachBytes,
  'bytes',
  approach.map((o) => o.geometry.index.count / 3),
);
assert.ok(approachBytes < 2000000);
const elephant = yards.find((y) => y.kind === 'elephant');
for (let i = 0; i < 2; i++) {
  await visit(...elephant.at(-elephant.a * 0.48, elephant.b + 2.35));
  assert.ok(scene.getObjectByName('sight-neungdong-animals')?.visible);
  const out = [];
  input.near(pos.x, pos.z, out);
  assert.equal(out[0].label, '아시아코끼리 관찰하기');
  await visit(8843, 1900);
  assert.ok(scene.getObjectByName('sight-children-basin'));
  assert.ok(!scene.getObjectByName('sight-neungdong-animals'));
  assert.equal(collider.extra.length, 6);
}
// The help jump must hand off to the nearby sight, not wait for a generic entrance.
const stops = THINGS.flatMap(([, rows]) => rows).find(([label]) => label === '서울어린이대공원 동물 관찰')[2];
assert.equal(stops.length, 5);
const origin = world.manifest.origin;
const indoor = THINGS.flatMap(([, rows]) => rows).find(([label]) => label === '서울어린이대공원 실내 관람')[2];
assert.equal(indoor.length, 3);
for (const [name, lat, lon, id] of [...stops, ...indoor]) {
  await visit((lon - origin.lon) * origin.kx, (origin.lat - lat) * origin.kz);
  arrive(globalThis.__game, id, name, pos);
  const trip = globalThis.__game.st.activityTrip;
  assert.equal(trip.select([]).icon, '⌛');
  const out = [];
  input.near(pos.x, pos.z, out);
  assert.equal(out.length, 1, name);
  assert.equal(trip.select(out), out[0], name);
  assert.equal(trip.preparing(), false);
}
sights.dispose();
assert.equal(pondHeight(), -Infinity);
assert.equal(collider.extra.length, 0);
assert.equal(scene.children.length, 0);
globalThis.fetch = originalFetch;
globalThis.fetch = originalFetch;
console.log('Zoo and fountain travel OK');
