import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createHarbours } from '../public/harbours/runtime.js';
import { lines, poseAt, STAY, IN, OUT } from '../public/harbours/service.js';
import { SIZE, world } from '../public/harbours/quay.js';

// Exercise the actual interaction, voyage transition and quay builder with
// streamed terrain available only around the requested destination.
function fixture(line, end, stage) {
  let near, seconds = line.shift + 5 * line.P + STAY + line.T + (stage === 'out' ? -4 : 4);
  const pos = new THREE.Vector3(), calls = [], advances = [];
  const g = globalThis.__game = {
    st: { pos, mode: 'walk', yaw: 0, camYaw: 0 }, hour: 12,
    cruise: { pose() {}, hide() {} },
    interact: { register(o) { near = o.near; } },
    npc: { advClock(n) { advances.push(n); } },
    teleport(x, z, prepared) { calls.push([x, z, prepared]); pos.set(x, 0, z); },
    safeTeleport() { assert.fail('unexpected fallback'); },
    streamer: { collider: {}, hasTerrainAt: () => false },
  };
  const boats = { find: () => 0, steer() {}, clear: () => [], free() {} };
  const api = createHarbours({ THREE, scene: new THREE.Scene(), boats });
  api.clock.now = () => seconds * 1000;
  const at = e => api.ports.find(p => p.l === line && p.e === e);
  const target = at(stage === 'out' ? 1 - end : end);
  const pose = poseAt(line, end, api.now(line));
  pos.set(pose.x, 3, pose.z);
  const tick = dt => api.update(dt, pos, 12);
  tick(.01);
  const prompts = [];
  near(pos.x, pos.z, prompts);
  assert.equal(prompts.length, 1, line.id + stage);
  assert.ok(prompts[0].label.includes(target.name), [line.id, end, stage, prompts[0].label,target.name]);
  function loadShore() {
    const [x, z] = calls.at(-1);
    g.streamer.hasTerrainAt = (a, b) => Math.hypot(a - x, b - z) < 180;
    const dry = (a, b) => (a - x) * Math.cos(target.yaw) - (b - z) * Math.sin(target.yaw) > SIZE[target.ship || 'ferry'].edge + 9;
    g.heightAt = (a, b) => dry(a, b) ? 2.6 : 0;
    g.coverAt = (a, b) => dry(a, b) ? 0 : 3;
  }
  return { api, pos, calls, advances, target, tick, loadShore, run: prompts[0].run,
    seek(u, cycle = 6) { seconds = line.shift + cycle * line.P + u; } };
}

const original = { document: globalThis.document, __game: globalThis.__game };
globalThis.document = { createElement: () => ({ getContext: () => ({ fillText() {}, fillRect() {} }) }) };
try {
  for (const line of lines) for (const end of [0, 1]) for (const stage of ['out', 'in']) {
    const { api, pos, calls, advances, target, tick, loadShore, run, seek } = fixture(line, end, stage);
    assert.equal(await run(), true);
    assert.equal(await run(), false);
    tick(.7);
    assert.deepEqual(calls, [[...target.at, true]]);
    assert.deepEqual(advances, stage === 'out' ? [line.min] : []);
    await Promise.resolve();
    await Promise.resolve();
    tick(1.5);
    assert.ok(api.jump, 'still waiting for the quay');
    loadShore();
    tick(1.6);
    tick(.1);
    assert.equal(api.jump, null);
    const { pl, at } = target.quay;
    const [x, z] = world(pl, at.ashore[0], at.ashore[2]);
    assert.deepEqual(pos.toArray(), [x, at.ashore[1], z]);
    assert.equal(await run(), false);
    assert.equal(calls.length, 1);
    seek(OUT + 1);
    await api.buy(target);
    const counter = target.quay.bodies.main.spots[0];
    assert.match(counter.label, /지금 타세요/);
    seek(STAY - IN + 1);
    assert.ok(counter.label.includes(Math.ceil((api.now(line).land + OUT) / 60) + '분'));
    api.dispose();
  }
  // On the Incheon approach the footprint of an inbound Baengnyeong
  // ship crosses the outbound Jawol deck. Walking toward its centre must
  // not silently change an established passenger's destination.
  const crossing = fixture(lines.find(l => l.id === 'jawol'), 0, 'out');
  const passing = lines.find(l => l.id === 'baengnyeong');
  const neighbour = poseAt(passing, 0, crossing.api.now(passing));
  crossing.pos.set(neighbour.x, 3, neighbour.z);
  crossing.tick(.01);
  assert.equal(crossing.api.ride.P.l.id, 'jawol');
  crossing.api.dispose();

  // A suspended tab can miss the entire 0.8 s transition window. The
  // ship is at the same position four seconds either side of the cut.
  for (const line of lines) {
    const { api, tick, seek, target, calls, advances } = fixture(line, 0, 'out');
    seek(STAY + line.T + 4, 5);
    tick(.05);
    assert.equal(api.jump?.to.id, target.id);
    tick(.7);
    const inbound = poseAt(line, 1, api.now(line));
    assert.deepEqual(calls, [[inbound.x, inbound.z, true]]);
    assert.deepEqual(advances, [line.min]);
    api.dispose();
  }
  // Suspend after the offshore load starts. The next boat may be at the
  // same coordinates, even though the passenger missed disembarkation.
  for (const line of lines) for (const end of [0, 1]) {
    const { api, tick, seek, target, calls, advances, pos, loadShore } = fixture(line, end, 'out');
    const g = globalThis.__game, teleport = g.teleport, pending = [];
    g.teleport = (...args) => {
      teleport(...args);
      return new Promise(resolve => pending.push(resolve));
    };
    const origin = api.ride.P;
    await api.buy(origin);
    assert.ok(origin.ticket);
    seek(STAY + line.T + 4, 5);
    tick(.05);
    tick(.7);
    assert.equal(calls.length, 1);
    assert.equal(api.jump.ashore, false);
    seek(end ? STAY + line.T + 4 : STAY + 8, 6);
    tick(.05);
    assert.deepEqual(calls[1], [...target.at, true], line.id);
    loadShore();
    pending[0]();
    await Promise.resolve();
    await Promise.resolve();
    tick(1.6);
    tick(.1);
    assert.ok(target.quay);
    assert.ok(api.jump?.ashore, 'offshore response must not release the fade');
    assert.ok(origin.ticket);
    pending[1]();
    await Promise.resolve();
    await Promise.resolve();
    tick(.1);
    assert.equal(api.jump, null);
    assert.equal(api.ride, null);
    assert.equal(origin.ticket, null);
    assert.equal(calls.length, 2);
    assert.deepEqual(advances, [line.min]);
    const { pl, at } = target.quay;
    const [x, z] = world(pl, at.ashore[0], at.ashore[2]);
    assert.deepEqual(pos.toArray(), [x, at.ashore[1], z]);
    api.dispose();
  }
  // Leaving the ship after the last rendered frame invalidates its prompt
  // and the same passenger must not be recovered on the next clock tick.
  for (const line of lines) for (const end of [0, 1]) for (const stage of ['out', 'in']) {
    for (const action of ['overboard', 'offside', 'teleport', 'switch']) {
      const { api, pos, calls, advances, tick, run, seek } = fixture(line, end, stage);
      const { K } = api.ride.P, { yaw } = api.ride.pose;
      if (action === 'overboard') pos.y = 0;
      if (action === 'offside') {
        pos.x += Math.cos(yaw) * (K.hw + 6);
        pos.z -= Math.sin(yaw) * (K.hw + 6);
      }
      if (action === 'teleport') pos.set(1000, 4, 1000);
      if (action === 'switch') globalThis.__game.st = { ...globalThis.__game.st };
      const before = pos.clone();
      assert.equal(await run(), false, [line.id, end, stage, action, 'stale prompt']);
      if (action !== 'switch') {
        if (stage === 'out') seek(STAY + line.T + 4, 5);
        else seek(STAY - IN + 2);
        tick(.05);
        assert.equal(api.jump, null, [line.id, end, stage, action, 'unexpected transfer']);
        tick(.8);
        assert.deepEqual(pos, before);
        assert.deepEqual(calls, []);
        assert.deepEqual(advances, []);
      }
      api.dispose();
    }
  }
  const stale = fixture(lines[0], 0, 'out');
  stale.seek(STAY + 3);
  assert.equal(await stale.run(), false);
  assert.equal(stale.api.jump, null);
  stale.api.dispose();
} finally {
  Object.assign(globalThis, original);
}
console.log('[PASS] direct landing and gate countdown at both ends of ' + lines.length + ' lines');
