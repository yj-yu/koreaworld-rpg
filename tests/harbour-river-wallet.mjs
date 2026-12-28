import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { createHarbours } from '../public/harbours/runtime.js';
import { FARE } from '../public/harbours/river.js';

// The river counter shares the wallet but calls pay(amount, label) directly.
const { piers } = JSON.parse(readFileSync('public/data/hangang-water.json'));
const p = piers.find(p => p.kind === 'cruise');
const { document, fetch, __game } = globalThis;
const pos = new THREE.Vector3(p.c[0], 3, p.c[1]), debits = [];
let won = FARE - 1;
globalThis.__game = {
  st: { pos }, heightAt: () => 1,
  streamer: { collider: {}, hasTerrainAt: () => true },
  hanWater: { piers: [{ ...p, x: pos.x, z: pos.z, top: 1, yaw: 0, side: 1, gate: { s: 6, w: 2.4 } }] },
  ensureQuests: async () => ({ stats: () => ({ won }), addWon: n => debits.push(n) }),
};
globalThis.fetch = async () => ({ json: async () => ({ piers: [p] }) });
globalThis.document = { createElement: () => ({ getContext: () => ({ fillRect() {}, fillText() {} }) }) };
const api = createHarbours({ THREE, scene: new THREE.Scene(), boats: { find: () => 0 } });
try {
  api.river.update(1, pos);
  await new Promise(setImmediate);
  api.river.update(1, pos);
  assert.ok(api.river.current);
  await api.river.buy();
  assert.equal(api.river.ticket, false);
  assert.deepEqual(debits, []);
  won = FARE;
  await api.river.buy();
  await api.river.buy();
  assert.equal(api.river.ticket, true);
  assert.deepEqual(debits, [-FARE]);
  assert.equal(api.ticket, null);
  console.log('[PASS] river counter charges once and rejects insufficient funds');
} finally {
  api.dispose();
  Object.assign(globalThis, { document, fetch, __game });
}
