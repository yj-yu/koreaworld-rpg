// Exercise the real lazy entry point, including a worker reply after departure.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { setImmediate as tick } from 'node:timers/promises';
import * as THREE from 'three';

const modules = new Set(), calls = [], jobs = [], providers = [], solids = new Set();
const hooks = registerHooks({ load(url, ctx, next) {
  if (url.includes('/public/rides/')) modules.add(url.split('/public/rides/')[1]);
  return next(url, ctx);
} });
// Keep the worker boundary and transferable data. Control when it finishes.
globalThis.Worker = class {
  constructor(url) { assert.match(url.pathname, /aside-worker.js$/); }
  postMessage({ i, url, name, args }, move) {
    const input = structuredClone(args, { transfer: move });
    jobs.push(async () => {
      const data = await (await import(url))[name](...input);
      assert.ok(data.__give);
      const value = structuredClone(data.value, { transfer: data.move });
      assert.ok(data.move.every(b => b.byteLength === 0));
      this.onmessage({ data: { i, value } });
    });
  }
  terminate() {}
};
const { createRides } = await import('../public/rides/index.js');
const scene = new THREE.Scene(), pos = new THREE.Vector3();
const st = { pos, mode: 'walk', camPitch: .1, camYaw: 0, camDist: 5 };
const bills = [];
const game = globalThis.__game = {
  ensureQuests: async () => ({ stats: () => ({ won: 1e6 }), addWon: amount => bills.push(amount) }),
  st, manifest: JSON.parse(readFileSync('public/chunks/manifest.json')), keys: new Set(),
  clockH: 2, heightAt: () => 70, interact: { register: p => providers.push(p) },
  coll: { addExtra: a => a.forEach(p => solids.add(p)), removeExtra: a => a.forEach(p => solids.delete(p)) },
};
globalThis.fetch = async url => { calls.push(url); throw Error('unexpected asset ' + url); };
const manager = createRides({ THREE, scene, assetUrl: p => p });
function move(p, offset = 0) {
  if (p) pos.set(p.place[0] + offset, 70, p.place[1]);
  else pos.set(0, 0, 0);
  manager.update(.02, pos);
}
function clear() {
  assert.equal(scene.children.length + solids.size + calls.length, 0);
  assert.ok(!st.seat && !st.airView);
}
async function until(condition) {
  const start = performance.now();
  while (!condition()) { assert.ok(performance.now() - start < 5000); await tick(); }
}

for (let i = 0; i < 500; i++) move();
assert.deepEqual([...modules], ['index.js']);
for (const [name, n] of [['seoulland', 1], ['gyeongjuWorld', 2]]) {
  const p = manager.parks.find(r => r.name === name);
  move(p, p.see + 1); await tick(); clear();
  move(p); await until(() => jobs.length);
  const delayed = jobs.shift(); move(); clear();
  move(p); await until(() => jobs.length);
  assert.equal(jobs.length, 1);
  await jobs.shift()(); await until(() => p.live);
  const active = p.live; move(p);
  assert.equal(scene.children.length, 1); assert.equal(solids.size, n);
  assert.equal(providers.length, 1);
  await delayed(); await tick(); assert.equal(game[name], active); assert.equal(scene.children.length, 1);
  move(p, p.see * 1.1); assert.equal(p.live, active);
  const gate = active.gates[0], out = [];
  pos.set(gate.x, gate.y, gate.z); manager.update(.02, pos);
  providers[0].near(pos.x, pos.z, out);
  const before = bills.length;
  assert.equal(out.length, 1);
  await Promise.all([out[0].run(), out[0].run()]);
  assert.equal(bills.length, before + 1); assert.equal(bills[before], name === 'seoulland' ? -52000 : -54000);
  assert.ok(st.seat() && st.airView.inside);
  move(); clear(); assert.ok(pos.equals(new THREE.Vector3()));
  await out[0].run(); clear(); assert.equal(bills.length, before + 1);
  if (name === 'seoulland') assert.ok(!modules.has('regional/gyeongju.js'));
}
manager.dispose(); hooks.deregister();
for (const m of ['magic-island.js', 'boat-way.js', 'rail-way.js', 'everland/index.js', 'everland/park.js']) {
  assert.ok(!modules.has(m), 'distant park import ' + m);
}
console.log('[PASS] Two regional parks, no remote park models or paths, late worker replies discarded.');
