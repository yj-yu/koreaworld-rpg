import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createHarbours } from '../public/harbours/runtime.js';
import { lines, STAY, IN, OUT } from '../public/harbours/service.js';
import { SIZE, world, poseQuay } from '../public/harbours/quay.js';

// Game clock and terrain are controlled, but the port, mesh, ticket,
// timetable and registered collision bodies are the production ones.
async function fixture(line, end, create = createHarbours) {
  const pos = new THREE.Vector3(), g = globalThis.__game = {
    st: { pos, mode: 'walk', yaw: 0, camYaw: 0 }, hour: 12,
    cruise: { pose() {}, hide() {} },
    streamer: { collider: {}, hasTerrainAt: () => false },
  };
  const boats = { find: () => 0, steer() {}, clear: () => [], free() {} };
  const api = create({ THREE, scene: new THREE.Scene(), boats });
  api.clock.sync = () => {};
  const port = api.ports.find(p => p.l === line && p.e === end), [cx, cz] = port.at;
  const c = Math.cos(port.yaw), s = Math.sin(port.yaw);
  g.streamer.hasTerrainAt = (x, z) => Math.hypot(x - cx, z - cz) < 180;
  const dry = (x, z) => (x - cx) * c - (z - cz) * s > SIZE[port.ship || 'ferry'].edge + 9;
  g.heightAt = (x, z) => dry(x, z) ? 2.6 : 0;
  g.coverAt = (x, z) => dry(x, z) ? 0 : 3;
  pos.set(cx + 40 * c, 2.7, cz - 40 * s);
  let seconds;
  api.clock.now = () => seconds * 1000;
  function tick(u) {
    seconds = line.shift + 5 * line.P + u;
    api.update(.05, pos, 12);
  }
  tick(0);
  const q = port.quay;
  await api.buy(port);
  const [gx, gy, gz] = q.at.gate, [x, z] = world(q.pl, gx, gz);
  pos.set(x, gy, z);
  return { api, q, tick };
}

const original = { document: globalThis.document, __game: globalThis.__game };
globalThis.document = { createElement: () => ({ getContext: () => ({ fillText() {}, fillRect() {} }) }) };
try {
  for (const line of lines) for (const end of [0, 1]) {
    const { api, q, tick } = await fixture(line, end);
    const { gang, gate } = q.bodies, m = q.motion, p = m.pos;
    assert.equal(gang.on, false);
    const fixed = p.array.slice(0, m.start);
    assert.ok(m.rest.byteLength < p.array.byteLength / 2);
    assert.equal(m.arm[1], m.gang[0]);
    let paint;
    for (let i = 1; i < STAY * 20; i++) {
      const u = i / 20;
      tick(u);
      if (u > OUT && u < STAY - IN) {
        assert.equal(gate.on, false);
        assert.equal(gang.on, true);
        assert.equal(m.lift, 0);
        paint ??= q.tex.version;
        assert.equal(q.tex.version, paint);
      } else {
        assert.equal(gate.on, true);
      }
      assert.ok(p.updateRanges.length <= 1);
    }
    assert.ok(q.tex.version > paint);
    // Catch up after a pause, without waiting for hundreds of local frames.
    tick(OUT + 1);
    assert.equal(gang.on, true);
    tick(STAY + 45);
    assert.equal(gang.on, false);
    assert.equal(gate.on, true);
    assert.equal(m.lift, 1);

    // A frame with only gate motion must not dirty the whole pier. If
    // the camera looks away, pending changes survive until the upload.
    p.clearUpdateRanges();
    poseQuay(m, 1, .5);
    assert.deepEqual(p.updateRanges, [{ start: m.start, count: (m.arm[1] - m.arm[0]) * 3 }]);
    poseQuay(m, .5, .5);
    assert.deepEqual(p.updateRanges, [{ start: m.start, count: m.rest.length }]);
    poseQuay(m, 0, 0);
    assert.deepEqual(p.array.subarray(m.start, m.start + m.rest.length), m.rest);
    assert.deepEqual(p.array.subarray(0, m.start), fixed);
    api.dispose();
  }
} finally {
  Object.assign(globalThis, original);
}
console.log('PASS harbour boarding and geometry across', lines.length * 2, 'berths');
