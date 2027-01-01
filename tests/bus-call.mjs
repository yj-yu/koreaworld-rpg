import assert from 'node:assert/strict';
import * as THREE from 'three';
import { busDoors } from '../public/traffic-ext/regional.js';
import { canWaveToBus, waveToBus, stepBusDoors, frameBusExit } from '../src/traffic/bus-call.js';

const onFoot = { mode: 'walk', onGround: true, pos: { x: 18, y: 4, z: 5 } };
const atStop = (remaining = .25) => ({
  active: true, isBus: true, edge: { stopS: 101 }, doorAt: 8,
  motion: [100, 0, remaining, remaining + 4, 0, 4, 0, 1, 0],
});
for (const patch of [{ active: false }, { isBus: false }, { off: true }, { hw: true },
  { respawn: true }, { doorAt: null }, { edge: { stopS: 20 } }, { edge: { stopS: 100, dead: true } }]) {
  const bus = Object.assign(atStop(), patch);
  assert.equal(waveToBus(onFoot, bus, 10), false);
  assert.equal(bus.waitUntil, undefined);
}
for (const [d, allowed] of [[15.99, false], [16, true], [25.99, true], [26, false]]) {
  const pos = { x: 0, y: 4, z: d };
  assert.equal(canWaveToBus({ ...onFoot, pos }, atStop(), 10), allowed);
}
const moving = atStop();
moving.motion[1] = 5;
assert.equal(canWaveToBus(onFoot, moving), false);
assert.equal(canWaveToBus(onFoot, atStop(0)), false);
for (const patch of [{ mode: 'drive' }, { bike: true }, { onGround: false },
  { pos: { x: 18, y: 8, z: 5 } }, { pos: { x: 18, y: 4, z: -5 } },
  { pos: { x: 5, y: 4, z: 5 } }, { pos: { x: 27, y: 4, z: 5 } }])
  assert.equal(canWaveToBus({ ...onFoot, ...patch }, atStop()), false);

for (const hz of [15, 30, 60, 120]) {
  const bus = atStop(), normal = atStop(), boarded = atStop(), longStop = atStop(8);
  for (const a of [bus, boarded, longStop]) assert.ok(waveToBus(onFoot, a, 10));
  for (let i = 1; i <= 7 * hz; i++) {
    const now = 10 + i / hz;
    if (i === 2 * hz) boarded.waitUntil = -1;
    if (i < 6 * hz) assert.ok(waveToBus(onFoot, bus, now));
    for (const a of [bus, normal, boarded, longStop]) {
      if (a.motion[2] > 0) {
        a.motion[3] -= 1 / hz;
        stepBusDoors(a, 1 / hz, now);
      }
    }
    if (i === 3 * hz) {
      assert.equal(normal.motion[2], 0);
      assert.equal(boarded.motion[2], 0);
      assert.ok(bus.motion[2] > 0 && bus.motion[3] >= 4);
      assert.equal(bus.waitUntil, 16);
    }
  }
  assert.equal(bus.motion[2], 0);
  assert.equal(bus.doorAt, null);
  assert.equal(bus.waitUntil, 0);
  assert.ok(Math.abs(longStop.motion[2]-1)<1e-6);
}
console.log('[PASS] City bus wave, bounded stop, side, elevation, cooldown and existing riders at 15/30/60/120 Hz');

// Run the actual doorway renderer past scheduled departure. The original
// dwell can be one tick from zero while the passenger is still approaching.
const scene = new THREE.Scene(), held = atStop(.01);
Object.assign(held, { _dw: 8, len: 11 });
held.edge.kr = true;
const width = now => {
  busDoors(THREE, scene, [held], now);
  const doors = scene.getObjectByName('regional-bus-doors');
  if (!doors.count) return 0;
  const m = new THREE.Matrix4();
  doors.getMatrixAt(0, m);
  return Math.hypot(m.elements[8], m.elements[10]);
};
assert.ok(waveToBus(onFoot, held, 10));
stepBusDoors(held, 1 / 30, 11);
assert.ok(width(11) > 1, 'the front door stays open while waiting');
assert.ok(width(15.65) > .5 && width(15.65) < .6, 'door closes as the deadline approaches');
stepBusDoors(held, 1 / 30, 16);
assert.equal(width(16), 0);
const busy = atStop(8);
assert.ok(waveToBus(onFoot, busy, 10));
assert.equal(waveToBus(onFoot, busy, 16), false, 'a longer dwell cannot renew the signal');
console.log('[PASS] Bus doorway follows the driver wait, then closes');

for (const [fx,fz] of [[0,1],[0,-1],[1,0],[-1,0],[.6,.8]]) {
  const bus = {motion:[0,0,2,0,41,0,27,fx,fz],len:11,wid:2.5};
  const blocked = Math.atan2(fz,-fx);
  const st = {pos:{x:41-2.5*fz,y:0,z:27+2.5*fx},camDist:7,camYaw:blocked,camPitch:.28};
  frameBusExit(st, bus);
  assert.ok(Math.cos(st.camYaw)*fx - Math.sin(st.camYaw)*fz > 0, 'camera stays on the pavement side');
  const openYaw = st.camYaw;
  st.camYaw = blocked;
  frameBusExit(st, bus, [{...st.pos, y:8}]);
  assert.equal(st.camYaw, openYaw, 'an overpass does not narrow the view');
  for (const dist of [3,7,18]) {
    st.camYaw = blocked; st.camDist = dist;
    frameBusExit(st, bus, [{x:41-4*fz,y:0,z:27+4*fx}]);
    const lateral = 2.5 + dist * Math.cos(st.camPitch) * (Math.cos(st.camYaw)*fx - Math.sin(st.camYaw)*fz);
    assert.ok(lateral >= 1.55 && lateral < 2.5, 'the camera fits between bus and shelter');
    const placedYaw = st.camYaw;
    st.camYaw = blocked;
    frameBusExit(st, {...bus, doorAt:0}, []);
    assert.equal(st.camYaw, placedYaw, 'a late shelter must not cover a passenger stepping out');
  }
  for (const [yaw,dist,pitch] of [[blocked + Math.PI,7,.28],[blocked,.7,.28],[blocked,7,1.3],[blocked + 1.45,11,.28]]) {
    Object.assign(st, {camYaw:yaw,camDist:dist,camPitch:pitch});
    frameBusExit(st, bus);
    assert.equal(st.camYaw, yaw, 'clear boom, zoomed in, overhead or past the end of the bus');
  }
}
console.log('[PASS] Alighting clears an obstructing bus without rotating a clear view');
