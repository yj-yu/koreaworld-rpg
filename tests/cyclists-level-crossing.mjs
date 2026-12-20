// 길 자전거도 건널목 경보 중엔 선다(public/traffic-ext/cyclists-city.js xingAhead, 도로교통법 24조: 자전거도 차마).
//   1) xingAhead 단위. 2) 가짜 길(세종, 곧은 길 하나)에서 탄 사람 앞 3 m에 경보 중 찻길 점을 두면 그 사람은 제자리, 다른 사람은 감;
//      경보가 꺼지면 다시 간다.
// Run: node tests/cyclists-level-crossing.mjs
import assert from 'node:assert/strict';
import * as THREE from 'three';
const { createCityCyclists, xingAhead, XING_AHEAD } = await import('../public/traffic-ext/cyclists-city.js');
assert.equal(xingAhead(0, 0, 1, 0, [[3, 0, 0]]), true);
assert.equal(xingAhead(0, 0, 1, 0, [[-3, 0, 0]]), false, 'behind');
assert.equal(xingAhead(0, 0, 1, 0, [[3, 0, 5]]), false, 'aside');
assert.equal(xingAhead(0, 0, 1, 0, [[XING_AHEAD + 1, 0, 0]]), false, 'far');

globalThis.__game = { env: { tod: 'noon' } };
const L = 4000, pts = [-2000, 300, 2000, 300], e0 = { id: 0, kr: 1, c: 3, L, w: 8, pts, cumLen: [0, L], mx: 0, mz: 300, u: 0, v: 1, dx0: 1, dz0: 0, dx1: 1, dz1: 0 };
const e1 = { id: 1, kr: 1, c: 3, L, w: 8, pts: [2000, 300, -2000, 300], cumLen: [0, L], mx: 0, mz: 300, u: 1, v: 0, dx0: -1, dz0: 0, dx1: -1, dz1: 0 };
const edgeBuckets = new Map(), ck = (i, j) => i * 100003 + j;
for (let i = -10; i <= 10; i++) for (let j = -4; j <= 4; j++) edgeBuckets.set(ck(i, j), [0, 1]);
let shut = [];
const scene = new THREE.Scene(); scene.userData.trainsApi = () => ({ shut: () => shut });
const O = { lat: 36.48, lon: 127.289, kx: 88237.38, kz: 110950 };
const C = createCityCyclists(null, { THREE, scene, heightAt: () => 0, unseen: () => true, graph: { edges: [e0, e1], nodes: [[0, 0, 0, [0]], [0, 0, 0, [1]]], edgeBuckets }, origin: O, sido: () => '세종' });
for (let k = 0; k < 20; k++) C.update(0.1, 0, 0, 12, 1000 + k);
const on = C.riders.filter(r => r.on && r.kind === 'street');
assert.ok(on.length >= 2, `street riders at noon in Sejong (${on.length})`);
const a = on[0], [x, , z, yaw] = C.pose(a), fx = Math.sin(yaw), fz = Math.cos(yaw);
shut = [[x + fx * 3, 0, z + fz * 3]];
const s0 = a.s, others = on.slice(1).map(r => [r, r.s]);
for (let k = 0; k < 30; k++) C.update(0.1, 0, 0, 12, 2000 + k);
assert.ok(a.on && Math.abs(a.s - s0) < 1e-9, `held before the crossing (moved ${a.s - s0})`);
assert.ok(C.stats.held >= 1);
function nearby(y = 0, radius = 0.1) {
  const found = [];
  C.obs(x, y, z, radius, o => found.push(o));
  return found;
}
const held = nearby();
assert.equal(held.length, 1);
const { ref } = held[0];
assert.equal(ref.kind, 'bicycle');
assert.equal(ref.motion[1], 0, 'a waiting rider has no forward velocity');
assert.ok(Math.hypot(fx - ref.motion[7], fz - ref.motion[8]) < 1e-6);
assert.equal(nearby(6).length, 0, 'rider below the bridge');
assert.ok(others.some(([r, s]) => r.on && Math.abs(r.s - s) > 1), 'the others ride on');
shut = [];
for (let k = 0; k < 10; k++) C.update(0.1, 0, 0, 12, 3000 + k);
assert.ok(a.on && a.s - s0 > 1, `rides on once the booms rise (${a.s - s0})`);
assert.equal(nearby().length, 0, 'old position cleared');
assert.ok(nearby(0, 10).some(o => o.ref === ref && o.ref.motion[1] === a.v));
a.down = 1;
assert.ok(!nearby(0, 10).some(o => o.ref === ref), 'fallen rider removed');
a.down = 0;
a.on = false;
assert.ok(!nearby(0, 10).some(o => o.ref === ref), 'inactive rider removed');
console.log('[PASS] cyclists at level crossings: street riders wait while the alarm is on, then ride on');
