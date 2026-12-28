import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createHarbours } from '../public/harbours/runtime.js';
import { lines, poseAt, STAY } from '../public/harbours/service.js';

// Hold the purse open while the player leaves, moves before the next frame,
// switches character or stays aboard. Exercise both directions of every line.
async function run(line, end, action) {
  const pos = new THREE.Vector3(), messages = [], charges = [];
  let release, requests = 0;
  const wallet = new Promise(resolve => { release = resolve; });
  const game = globalThis.__game = {
    st: { pos, mode: 'walk', yaw: 0, camYaw: 0 }, hour: 12,
    cruise: { pose() {}, hide() {} },
    streamer: { collider: {}, hasTerrainAt: () => false },
    toast: msg => messages.push(msg),
    ensureQuests() { requests++; return wallet; },
  };
  const boats = { find: () => 0, steer() {}, free() {}, clear: () => [] };
  const api = createHarbours({ THREE, scene: new THREE.Scene(), boats });
  api.clock.now = () => 1000 * (line.shift + line.P * 5 + STAY - 4);
  const loc = poseAt(line, end, api.now(line));
  const port = api.ports.find(p => p.l === line && p.e === end);
  const tick = () => api.update(.01, pos, 12);
  pos.set(loc.x, 5, loc.z);
  let sale;
  if (action === 'counter-first') sale = api.buy(port);
  tick();
  tick();
  if (action === 'reboard') {
    for (let i = 0; i < 100; i++) {
      pos.set(0, 5, 0);
      tick();
      pos.set(loc.x, 5, loc.z);
      tick();
    }
  }
  if (action === 'counter-last') sale = api.buy(port);
  assert.equal(requests, sale ? 2 : 1);
  assert.equal(api.ride.P, port);
  const paid = !!sale || action === 'aboard' || action === 'reboard';
  const broke = action === 'broke' || action === 'left-broke';
  if (action.startsWith('left')) {
    pos.set(0, 5, 0);
    tick();
    assert.equal(api.ride, null);
  }
  if (action === 'between') pos.set(0, 5, 0);
  if (action === 'switch') game.st = { ...game.st };
  if (action === 'dispose') api.dispose();
  const before = pos.clone();
  // A loaded landing allows an insufficient balance to put the rider ashore.
  port.quay = { pl: { x: loc.x, z: loc.z, c: 1, s: 0 }, at: { ashore: [40, 3, 0] } };
  release({ stats: () => ({ won: broke ? 0 : 2e6 }), addWon: n => charges.push(n) });
  await sale;
  await new Promise(setImmediate);
  assert.equal(charges.length, +paid, action);
  assert.equal(messages.length, +(paid || action === 'broke'), action);
  if (paid) {
    assert.ok(charges[0] < 0);
    assert.deepEqual(api.ticket, { l: line, e: end });
  } else assert.equal(api.ticket, null);
  assert.deepEqual(pos, action === 'broke' ? new THREE.Vector3(loc.x + 40, 3, loc.z) : before, action);
  port.quay = null;
  if (action !== 'dispose') api.dispose();
}

const original = globalThis.__game;
try {
  for (const line of lines) for (const end of [0, 1]) {
    for (const action of ['aboard', 'broke', 'left', 'left-broke', 'between', 'switch', 'dispose', 'reboard', 'counter-first', 'counter-last'])
      await run(line, end, action);
  }
} finally {
  globalThis.__game = original;
}
console.log('[PASS] delayed onboard fare settlement at', lines.length * 2, 'berths');
