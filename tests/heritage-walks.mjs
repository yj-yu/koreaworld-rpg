// Exercise every generated route with the actual visit, prop and save code.
// The scene is flat here. The field placement check is independent of routing.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { encode, decode } from '../public/journey/save-code.js';
import * as THREE from 'three';
import { CENTRES } from '../public/journey/visit/heritage-centres.js';
import { walkAt } from '../public/journey/visit/heritage-walks.js';
import { visitLookup } from '../public/journey/visit/nearby.js';
import { SITES } from '../public/journey/visit/sites.js';
import { siteAt } from '../public/journey/visit/core.js';
import { toWorld } from '../scripts/heritage-kr/ground.mjs';

execFileSync(process.execPath, ['scripts/heritage-kr/walks.mjs', '--check'], {
  cwd: new URL('../', import.meta.url),
});
const WALKS = CENTRES.map((_, i) => walkAt(i));
const ctx = new Proxy({ measureText: () => ({ width: 100 }) }, { get: (o, k) => o[k] ?? (() => {}) });
const element = () => ({ append() {}, remove() {}, classList: { contains: () => false }, getContext: () => ctx });
globalThis.cancelAnimationFrame = () => {};
globalThis.document = { body: element(), head: element(), createElement: element, querySelector: () => null, getElementById: () => true };
const { createVisit } = await import('../public/journey/visit/index.js');
const lookup = visitLookup(toWorld);
const circles = [...SITES, ...CENTRES.map(([lat, lon, r], walk) => ({ at: [lat, lon], walk, r }))].map(s => {
  const [x, z] = toWorld(...s.at);
  return { ...s, x, z };
});
assert.equal(walkAt(CENTRES.length), undefined);
assert.equal(new Set(WALKS.map(w => w[0])).size, WALKS.length);
assert.ok(WALKS.length >= 109);
assert.equal(lookup(0, 0), null);
for (const s of circles) {
  for (const more of [0, 100, 120]) for (const offset of [-1, 1]) {
    for (let k = 0; k < 16; k++) {
      const x = s.x + Math.cos(k * Math.PI / 8) * (s.r + more + offset);
      const z = s.z + Math.sin(k * Math.PI / 8) * (s.r + more + offset);
      const actual = lookup(x, z, more), ref = siteAt(circles, x, z, more);
      assert.equal(actual?.walk ?? actual?.id, ref?.walk ?? ref?.id);
    }
  }
}
let saved = {}, rewards = 0;
const pos = { x: 0, z: 0 }, scene = new THREE.Scene();
const G = { THREE, scene, st: { pos, mode: 'walk' }, map: {}, interact: {},
  streamer: { collider: { hits: () => false } }, heightAt: () => 0, surfaceAt: () => 0, coverAt: () => 1 };
const open = () => createVisit({ G, saved, visitSites: lookup, toXZ: toWorld, reward() { rewards++; } });
let visit = open();
function move(x, z) {
  Object.assign(pos, { x, z });
  visit.step(x, z);
}
const flush = () => new Promise(resolve => setImmediate(resolve));
const issued = new Set();
for (const [i, [area, ...stops]] of WALKS.entries()) {
  assert.ok(stops.length >= 3 && stops.length <= 5);
  const [lat, lon, r] = CENTRES[i], [cx, cz] = toWorld(lat, lon);
  for (const [j, [id, name, la, lo]] of stops.entries()) {
    assert.ok(!issued.has(id), name);
    issued.add(id);
    const [x, z] = toWorld(la, lo);
    assert.ok(Math.hypot(x - cx, z - cz) < r - 120, area);
    move(x, z);
    assert.equal(visit.site.walk, i);
    const current = visit.site;
    move(x, z);
    assert.equal(visit.site, current, 'staying in a circle keeps the same activity');
    assert.equal(lookup(x, z).route, undefined, 'no retained stops on the spatial index');
    const tour = visit.act('tour');
    assert.equal(tour.info().n, j);
    assert.ok(tour.info().placed.includes(id), name);
    const actions = [];
    tour.near(actions);
    assert.equal(actions.length, 1);
    if (!i && !j) {
      let touch;
      G.hands = { do(a, b, opts) { touch = opts.touch; return true; } };
      actions[0].run();
      move(0, 0);
      touch();
      await flush();
      assert.equal(rewards, 0);
      move(x, z);
      G.hands.do = (a, b, opts) => { opts.touch(); opts.touch(); return false; };
      const fresh = [];
      visit.act('tour').near(fresh);
      fresh[0].run();
      G.hands = null;
    } else actions[0].run();
    await flush();
    assert.equal(visit.act('tour').info().n, j + 1);
    assert.equal(visit.act('tour').info().done, j === stops.length - 1);
    if (j === 0) {
      assert.ok(G.map.dest);
      move(0, 0);
      assert.equal(G.map.dest, null);
      saved = JSON.parse(JSON.stringify(saved));
      visit = open();
    }
  }
  move(0, 0);
  assert.equal(scene.children.length, 0);
}
assert.equal(rewards, issued.size + WALKS.length);
const restored = await decode(await encode(saved));
assert.deepEqual(restored.data.visit.done, saved.visit.done);
console.log('Heritage walks passed', WALKS.length, issued.size);
