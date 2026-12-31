// Southern car ferry booths share geometry while switching landings. A ferry
// reload, a collider swap and leaving a port need different cleanup paths.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createFerries } from '../public/traffic-ext/ferries.js';
import { createLandings } from '../public/harbours/landings.js';
import { createSolids } from '../public/traffic-ext/moving-solids.js';

const scene = new THREE.Scene(), mat = new THREE.MeshBasicMaterial();
const first = createSolids(), second = createSolids();
let ready = false, messages = 0, paints = 0;
const game = {
  hour: 8, weekday: 2, heightAt: () => 2, coverAt: () => 1,
  streamer: { hasTerrainAt: () => ready, collider: { solids: first } },
};
const host = globalThis.__game, doc = globalThis.document;
globalThis.__game = game;
const ferries = createFerries({ THREE, scene: new THREE.Scene(), assetUrl: p => p });
globalThis.document = { createElement() {
  return { getContext: () => ({ fillText() {}, fillRect() { paints++; } }) };
} };
const booths = createLandings({ THREE, scene, mat, say: () => messages++, tr: s => s });
const far = { x: 0, z: 0 };
const at = ([x, z]) => ({ x, z });

try {
  await import('../public/traffic-ext/ferries-data.js');
  const routes = ferries.routes;
  assert.equal(routes.length, 3);
  const service = { routes, state: () => ({ on: true, boarding: true, at: 'a', left: 89 }) };
  game.ferries = service;
  const start = at(routes[0].a.land);
  booths.update(1, far);
  booths.update(1, start);
  assert.equal(scene.children.length, 0, 'no terrain yet');
  ready = true;
  booths.update(1, start);
  assert.equal(first.list.length, 1);
  const prompt = first.list[0].spots[0];
  prompt.run();
  assert.equal(messages, 1);

  const booth = scene.getObjectByName('ferry-booth');
  const sign = scene.getObjectByName('ferry-booth-sign');
  const disposed = new Set();
  for (const obj of [booth.geometry, sign.geometry, sign.material, sign.material.map, mat]) {
    obj.addEventListener('dispose', () => {
      assert.ok(!disposed.has(obj), 'dispose each allocation once');
      disposed.add(obj);
    });
  }
  const before = paints;
  game.streamer.collider = null;
  booths.update(0, start);
  assert.equal(first.list.length, 0, 'removed from the registry that added it');
  game.streamer.collider = { solids: second };
  booths.update(0, start);
  assert.equal(second.list.length, 1, 'late collider binds without another approach');
  assert.equal(prompt.run(), false, 'old interaction cannot trigger in a new registry');
  assert.equal(messages, 1);
  assert.equal(paints, before, 'no sign upload for collider changes');

  for (const route of routes) for (const end of ['a', 'b']) {
    const position = at(route[end].land);
    booths.update(1, position);
    assert.equal(booths.current.r, route);
    assert.equal(booths.current.e, end);
    assert.equal(scene.getObjectByName('ferry-booth'), booth);
    assert.equal(second.list.length, 1);
  }
  const last = second.list[0].spots[0];
  delete game.ferries;
  assert.equal(last.run(), false);
  booths.update(0, far);
  assert.equal(second.list.length, 0);
  assert.equal(booths.current, null);
  assert.equal(booths.spots.size, 0);
  assert.equal(scene.children.length, 0);
  assert.equal(disposed.size, 4);
  assert.ok(!disposed.has(mat), 'material belongs to the harbour runtime');

  game.ferries = service;
  booths.update(0, start);
  const replacement = { ...routes[0] };
  service.routes = [replacement];
  booths.update(0, start);
  assert.equal(booths.current.r, replacement, 'same route ID, new data');
  for (let i = 0; i < 3; i++) {
    booths.update(1, far);
    assert.equal(scene.children.length, 0);
    assert.equal(second.list.length, 0);
    booths.update(1, start);
    assert.equal(scene.children.length, 2);
    assert.equal(second.list.length, 1);
  }
  booths.dispose();
  booths.update(1, start);
  assert.equal(booths.current, null);
  assert.equal(scene.children.length, 0);
  assert.equal(second.list.length, 0);
  console.log('harbour landing lifecycle: all six berths ok');
} finally {
  booths.dispose();
  ferries.dispose();
  mat.dispose();
  globalThis.__game = host;
  globalThis.document = doc;
}
