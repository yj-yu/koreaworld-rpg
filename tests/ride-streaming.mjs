// The real park factories, geometry and seat controllers with a controllable network.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { setImmediate as tick } from 'node:timers/promises';
import * as THREE from 'three';
import { createRides } from '../public/rides/index.js';

const origin = JSON.parse(readFileSync('public/chunks/manifest.json')).origin;
const scene = new THREE.Scene(), pos = new THREE.Vector3(), person = new THREE.Object3D();
const st = { pos, mode: 'walk', camPitch: .1, camYaw: 0, camDist: 5 };
const providers = [], bills = [], requests = [];
const wallet = { stats: () => ({ won: 1e6 }), addWon: n => bills.push(n) };
const game = globalThis.__game = {
  manifest: { origin }, st, clockH: 14, npc: {}, keys: new Set(), heightAt: () => 70,
  getPerson: () => person, streetlights: { glow: 1, areaFronts: new Map() },
  interact: { register: p => providers.push(p) }, ensureQuests: async () => wallet,
};
globalThis.matchMedia = () => ({ matches: false });
// A session with private storage must keep an already paid ticket on a return visit.
Object.defineProperty(globalThis, 'localStorage', { configurable: true, get() { throw Error('private'); } });
function hold() {
  let resume;
  const done = new Promise(resolve => { resume = resolve; });
  return { done, resume };
}
let wait, fail;
globalThis.fetch = async (url, { signal }) => {
  requests.push({ url, signal });
  await wait?.done; // a late reply can arrive even after cancellation
  if (fail) return new Response('', { status: 503 });
  return new Response(readFileSync('public/' + url));
};
const manager = createRides({ THREE, scene, assetUrl: path => path });
const [magic, ever] = manager.parks;
const step = (dt = 1 / 60) => manager.update(dt, pos);
const move = (park, offset = 0) => { pos.set(park.place[0] + offset, 0, park.place[1]); step(); };
const away = () => { pos.set(0, 0, 0); step(); };
const near = () => {
  const out = [];
  for (const p of providers) p.near(pos.x, pos.z, out);
  return out;
};
async function until(done) {
  const start = performance.now();
  while (!done()) { assert.ok(performance.now() - start < 5000, 'park did not settle'); await tick(); }
}
async function arrive(p) {
  move(p); await until(() => p.live);
  const live = p.live; assert.equal(globalThis.__game[p.name], live);
  assert.deepEqual(scene.children.map(o => o.uuid), [live.mesh.uuid]);
  assert.equal(live.mesh.geometry.index.count / 3, p === magic ? 12383 : 24609);
  if (p === magic) pos.set(live.X + 57.55, live.Y + 2, live.Z + 51.2);
  else { const gate = live.gates[0]; pos.set(gate.x, gate.y, gate.z); }
  step(); assert.equal(providers.length, 1);
  return live;
}
function watch(mesh) {
  mesh.skeleton.computeBoneTexture();
  const objects = [mesh.material.emissiveMap, mesh.geometry, mesh.material, mesh.skeleton.boneTexture];
  const count = objects.map(() => 0);
  objects.forEach((o, i) => o.addEventListener('dispose', () => count[i]++));
  return () => {
    assert.equal(mesh.parent, null); assert.equal(mesh.visible, false);
    assert.deepEqual(count, objects.map(() => 1));
  };
}

for (let i = 0; i < 2048; i++) step();
assert.equal(requests.length + providers.length + scene.children.length, 0);
move(magic, magic.see + 1); assert.equal(requests.length, 0);
wait = hold(); move(magic); away(); assert.equal(requests[0].signal.aborted, true);
const late = wait; wait = null;
const first = await arrive(magic);
late.resume(); await tick(); await tick();
assert.equal(manager.live, first); assert.equal(scene.children.length, 1);
assert.equal(requests.length, 2);
assert.equal(game.npc.guests, first.crew.list);
assert.ok(game.streetlights.areaFronts.has('magic-island'));
const disposed = watch(first.mesh);
move(magic, magic.see * 1.1); move(magic);
assert.equal(magic.live, first); assert.equal(requests.length, 2);
let calls = 0; first.update = () => calls++;
const second = await arrive(ever); disposed();
assert.equal(game.rides, undefined); assert.equal(game.streetlights.areaFronts.size, 0);
assert.equal(game.npc.guests, second.riders.guests);
const other = game.npc.guests = [{ id: 'someone else' }];
away(); assert.equal(game.npc.guests, other);
game.npc.guests = [];
for (let i = 0; i < 2048; i++) step();
assert.equal(calls + near().length + scene.children.length, 0);

// One transient error permits a retry but does not start a request every frame.
const warn = console.warn, errors = [];
try {
  console.warn = (...args) => errors.push(args);
  fail = true; move(ever); await until(() => errors.length);
  assert.match(String(errors[0].at(-1)), /503/);
} finally { fail = false; console.warn = warn; }
const n = requests.length;
for (let i = 0; i < 60; i++) step();
assert.equal(requests.length, n);
step(5); step(); await arrive(ever); assert.equal(requests.length, n + 1);
away();

game.clockH = 2; // a closed ride can be started by the player
for (const p of [magic, ever]) {
  const paid = bills.length;
  for (const change of [() => { pos.x += 60; }, () => { st.tpFrom = []; }, () => { game.npc.life = { n: { uuid: Symbol() } }; }, away, () => manager.below()]) {
    await arrive(p);
    const pending = hold(); game.ensureQuests = () => pending.done;
    const prompt = near().find(c => c.kind === 'ride');
    const result = prompt.run(); change(); pending.resume(wallet); await result;
    assert.ok(!st.seat && !st.airView); assert.equal(bills.length, paid);
    away(); await prompt.run(); assert.equal(bills.length, paid);
  }
  game.ensureQuests = async () => wallet;
  for (let i = 0; i < 6; i++) {
    const live = await arrive(p), from = pos.clone(), check = watch(live.mesh);
    const offers = near().filter(c => c.kind === 'ride');
    assert.equal(offers.length, 1);
    await Promise.all([offers[0].run(), offers[0].run()]);
    assert.equal(bills.length, paid + 1);
    assert.ok(st.seat() && st.airView.inside && !person.visible);
    st.airView.next(); assert.equal(st.airView.inside, false);
    const outside = p === magic ? 7 : 9;
    assert.equal(st.camDist, outside);
    if (!i) {
      game.keys.add('KeyW'); assert.equal(st.seat(), false); game.keys.clear();
      assert.ok(pos.equals(from));
    } else {
      const destination = new THREE.Vector3(0, 8, 0);
      pos.copy(destination);
      if (i === 2) step(); // distance check before the next seat tick
      else {
        if (i === 3) game.npc.life.n.uuid = Symbol(); // same zoom, different person
        if (i === 4) st.camDist = 6.25; // a new camera already chose its distance
        if (i === 5) st.metro = {};
        st.tpFrom = [];
        st.airView.next(); // late input cannot take the new view
        assert.equal(st.airView.inside, false);
        assert.equal(st.seat(), false);
      }
      assert.ok(pos.equals(destination), 'a seat cannot undo travel');
    }
    assert.ok(!st.seat && !st.airView && person.visible);
    if (i < 3) assert.equal(st.camDist, 5);
    else {
      assert.equal(st.camDist, i === 4 ? 6.25 : outside);
      delete st.metro;
      st.camDist = 5;
    }
    if (i === 0) {
      manager.below(); manager.below(); assert.equal(near().length, 0);
    } else away();
    check(); assert.equal(game[p.name], undefined); assert.equal(scene.children.length, 0);
  }
}
// A normal reload reads the original raw day strings, including the KST rollover.
const real = Date.now, items = new Map();
Date.now = () => Date.UTC(2026, 0, 1, 14, 59);
Object.defineProperty(globalThis, 'localStorage', { value: {
  getItem: key => items.get(key) ?? null, setItem: (key, value) => items.set(key, value),
} });
const reload = () => { globalThis.__game = { ...game }; };
for (const [p, key] of [[magic, 'seoulworld-rpg:rides-pass'], [ever, 'seoulworld-rpg:everland-pass']]) {
  const old = bills.length;
  for (let visit = 0; visit < 2; visit++) {
    reload(); await arrive(p); await near().find(c => c.kind === 'ride').run();
    assert.ok(st.seat); away(); assert.equal(bills.length, old + 1);
    assert.equal(items.get(key), '2026-01-01');
  }
}
Date.now = () => Date.UTC(2026, 0, 1, 15);
await arrive(magic); await near().find(c => c.kind === 'ride').run(); away();
assert.equal(items.get('seoulworld-rpg:rides-pass'), '2026-01-02');
assert.equal(items.get('seoulworld-rpg:everland-pass'), '2026-01-01');
Date.now = real; globalThis.__game = game;

wait = hold(); move(magic); manager.below(); assert.ok(requests.at(-1).signal.aborted);
wait.resume(); await tick(); await tick(); assert.equal(scene.children.length, 0);
wait = hold(); move(magic); manager.dispose(); manager.dispose();
assert.ok(requests.at(-1).signal.aborted);
wait.resume(); await tick(); await tick(); move(ever); await tick();
assert.equal(scene.children.length, 0); assert.ok(manager.parks.every(p => !p.live && !p.visit));
console.log('[PASS] Rides load, retry, transfer and retire with one prompt, safe travel and one fare per park.');
