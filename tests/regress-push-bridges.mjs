import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from '../src/three-ns.js';
import { buildHanRiverSystem, HAN_RIVER_URL, setHanRiverData } from '../src/hanriver.js';
import { bridgeSurfaceAt, HAN_BRIDGE_PROFILES } from '../src/han-geo.js';
import { SEOUL_ORIGIN } from '../src/districts.js';

setHanRiverData(JSON.parse(readFileSync(new URL('../public/' + HAN_RIVER_URL, import.meta.url), 'utf8')));
assert.equal(HAN_BRIDGE_PROFILES.length, 27);
for (const bridge of HAN_BRIDGE_PROFILES) {
  assert.ok(bridge.decks.length >= 1);
  const deck = bridge.decks[0], s = (deck.sa + deck.sb) / 2;
  const y = bridgeSurfaceAt(bridge.x1 + s * bridge.ux, bridge.z1 + s * bridge.uz, 0);
  assert.equal(y, deck.D, 'the bridge midpoint must expose the upper deck surface');
}

const scene = new THREE.Scene();
const river = buildHanRiverSystem(scene, SEOUL_ORIGIN);
const countVisible = () => river.group.children.filter(mesh => mesh.isMesh && mesh.visible).length;
assert.equal(river.bridgeCount, 27);
assert.ok(river.fountainMesh);
river.update(0, null, 'noon');
assert.equal(countVisible(), 3);
for (let i = 0; i < 4; i++) {
  river.update(i, null, 'night');
  assert.equal(countVisible(), 5);
  river.update(i, null, 'night', true);
  assert.equal(countVisible(), 3);
}
const disposed = new Map();
const resources = new Set(river.group.children.flatMap(mesh => [mesh.geometry, mesh.material]));
for (const resource of resources) resource.addEventListener('dispose', () => disposed.set(resource, (disposed.get(resource) || 0) + 1));
river.dispose();
river.dispose();
assert.equal(scene.children.length, 0);
assert.equal(disposed.size, resources.size);
assert.ok([...disposed.values()].every(count => count === 1));
console.log('[PASS] Push8 bridge surface coverage, mesh budget and idempotent teardown');
