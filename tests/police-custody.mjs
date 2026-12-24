// 체포 뒤 연행(public/traffic-ext/custody.js), 유치장(public/life/custody-room.js), 경찰서에서 나오는 순찰차(public/traffic-ext/pursuit.js):
// 벌금은 어떤 끝이든 한 번만, 경찰서가 없으면 예전 그대로, 감방 문은 열어야 지나가고, 풀려나는 자리는 차도 밖이다.
// Arrest, cell and release: the fine is taken once whatever happens, no station means the old behaviour, the cell door is solid until opened.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createService, doorstep, HOLD } from '../public/traffic-ext/custody.js';
import { custodyRoom, SPOT, W, D } from '../public/life/custody-room.js';
import { decorMaterial, joinMeshes, turnRange } from '../public/traffic-ext/patrol-cabin.js';
import { inside, pushOut } from '../public/life/stay-room.js';
import { findPath, clear } from '../public/traffic-ext/emergency-crew.js';

const sample = (e, i, o) => { const s = i[0]; o[0] = e.x0 + e.dx0 * s; o[1] = e.z0 + e.dz0 * s; o[2] = e.dx0; o[3] = e.dz0; };
const road = { L: 200, w: 8, x0: 0, z0: 0, dx0: 1, dz0: 0 };

// ---- 풀려나는 자리: 차도 밖, 건물 쪽 ----
{
  const p = doorstep({ x: 100, z: 30 }, [road], sample);
  assert.ok(p.z > road.w / 2 + 1 && p.z < 10 && Math.abs(p.x - 100) < 3, JSON.stringify(p)); assert.ok(Math.abs(Math.cos(p.yaw) + 1) < .02, '길을 바라본다');
  assert.deepEqual(doorstep({ x: 5, z: 7 }, [], sample), { x: 5, z: 7, yaw: 0 }); assert.equal(doorstep({ x: 100, z: 900 }, [road], sample).z, 900, '길이 너무 멀면 건물 자리');
}

// ---- 감방: 닫힌 문은 막고 열린 문은 지나간다 ----
{
  const pen = new Proxy({}, { get: (t, k) => k === 'measureText' ? () => ({ width: 10 }) : t[k] ?? (() => {}), set: (t, k, v) => (t[k] = v, true) });
  globalThis.document = { createElement: () => ({ getContext: () => pen, style: {} }) };   // 안내판 글자
  const r = custodyRoom(THREE), free = (x, z) => !inside(r.solid, x, z, .25) && Math.abs(x) < W / 2 - .25 && Math.abs(z) < D / 2 - .25, wall = (x, z) => !free(x, z);
  const from = SPOT.cell.slice(0, 2), to = SPOT.desk.slice(0, 2), reach = () => { const p = findPath(from, to, wall); let at = from; for (const q of p || []) { assert.ok(clear(at, q, wall)); at = q; } return Math.hypot(at[0] - to[0], at[1] - to[1]) < .5; };
  for (const [k, [x, z]] of Object.entries(SPOT)) if (k !== 'officer') assert.ok(free(x, z), k + ' is free to stand on');
  assert.ok(!reach(), '문이 닫혀 있으면 못 나간다'); r.swing(1); assert.ok(reach(), '문을 열면 감시대까지'); r.swing(0); assert.ok(!reach());
  const p = { x: W, z: 0 }; pushOut(r, p, .28); assert.ok(Math.abs(p.x) <= W / 2 - .28 + 1e-9, '바깥벽 안');
  let draws = 0, tris = 0; r.group.traverse(o => { if (o.isMesh) { draws++; tris += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3; } });
  assert.ok(draws <= 15 && tris < 200000, `${draws} draws, ${tris} triangles`); r.dispose(); delete globalThis.document;
}

// ---- 순찰차 한 메시: 문은 제 경첩에서 돌고 몸은 그대로 ----
{
  const box = (w, h, d, x, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d)); m.position.set(x, .9, z); return m; }, root = new THREE.Group(), body = box(1.8, 1, 4, 0, 0), door = box(.1, 1, 1, .9, 1.1); door.geometry.translate(0, 0, -.5);
  root.position.set(50, 3, -20); root.rotation.y = 1; root.add(body, door); const { geo, at } = joinMeshes(THREE, root, [body, door], ['position', 'normal']);
  assert.deepEqual(at, [[0, 24], [24, 48]]); assert.equal(geo.index.count, 72);
  const P = geo.attributes.position, rest = { position: P.array.slice(), normal: geo.attributes.normal.array.slice() }, near = (a, b, m) => a.forEach((v, i) => assert.ok(Math.abs(v - b[i]) < 1e-4, m));
  const want = new THREE.Vector3(); turnRange(geo, rest, at[1], [.9, 1.1], -1.1); door.rotation.y = -1.1; door.updateMatrix();
  for (let i = 0; i < 24; i++) { want.fromBufferAttribute(door.geometry.attributes.position, i).applyMatrix4(door.matrix); near(want.toArray(), [P.getX(24 + i), P.getY(24 + i), P.getZ(24 + i)], '경첩에서 돈 문과 같다'); }
  near([...rest.position.slice(0, 72)], P.array.slice(0, 72), '몸은 움직이지 않는다'); turnRange(geo, rest, at[1], [.9, 1.1], 0); near([...rest.position], P.array, '닫으면 제자리');
}

// ---- 연행: 가짜 몸으로 처음부터 끝까지 ----
const tick = () => new Promise(r => setImmediate(r));
function world({ bases = [{ name: '시험경찰서', x: 900, z: 30 }], mode = 'walk' } = {}) {
  const body = () => ({ size: 1, obj: new THREE.Object3D(), dispose() {}, step() {}, acts: { start: name => ({ g: { name } }) } }), person = new THREE.Object3D();
  globalThis.__game = { avatar: { makeDouble: async () => body() }, getPerson: () => person, velVec: new THREE.Vector3() };
  const st = { pos: new THREE.Vector3(10, 0, 9), mode, yaw: 0, walkPhase: 0, metro: null, seat: null, stay: null }, calls = [], toasts = [];
  const dispatch = { nearest: (k, x, z, max) => bases.find(b => k === 'police' && Math.hypot(b.x - x, b.z - z) < max) || null, call: o => { calls.push(o); return null; }, adopt: () => null };
  const S = createService({ THREE, scene: new THREE.Scene(), st, dispatch, toast: t => toasts.push(t), agents: [], coll: { push: () => false }, surf: () => 0, sample, eachNear: (x, z, f) => f(road), veil() {}, spawnAgent: () => false });
  let paid = 0; const go = async (sec, f) => { for (let i = 0; i < sec * 20 && !f?.(); i++) { S.frame(.05, i * .05, () => {}); if (S.busy) st.seat?.(.05); if (i % 10 === 0) await tick(); } };
  return { S, st, calls, toasts, go, arrest: (o = {}) => S.arrest(1, { fine: 50000, settle: () => paid++, ...o }), get paid() { return paid; } };
}
assert.ok(HOLD.length >= 6 && HOLD.every((s, i) => s <= 90 && (!i || s >= HOLD[i - 1])), '★마다 길어지되 90초를 넘지 않는다');
for (const o of [{ bases: [] }, { bases: [{ name: '먼 곳', x: 80000, z: 0 }] }, { mode: 'fly' }]) { const w = world(o); assert.equal(w.arrest(), false, '예전처럼 그 자리에서'); assert.equal(w.S.busy, false); assert.equal(w.paid, 0); }
{ // 순찰차가 끝내 오지 않으면 바로 경찰서로. 방을 열 수 없는 곳이어도 갇히지 않고 벌금은 한 번
  const w = world(); assert.equal(w.arrest(), true); assert.equal(w.arrest(), false, '두 번 잡히지 않는다');
  await w.go(12, () => w.S.job?.cuffed); assert.ok(w.S.job?.cuffed, '수갑'); assert.equal(w.paid, 0, '아직 내지 않는다'); assert.ok(w.st.seat && w.st.stay, '움직일 수 없다');
  await w.go(5); assert.ok(w.toasts.some(t => t.includes('변호인')), '권리 고지'); assert.ok(w.calls.length && w.calls.every(c => c.kind === 'police'), '순찰차를 부른다');
  await w.go(150, () => !w.S.busy); assert.equal(w.S.busy, false); assert.equal(w.paid, 1); assert.equal(w.st.seat, null); assert.equal(w.st.stay, null); w.S.dispose(); assert.equal(w.paid, 1);
}
for (const [name, act] of Object.entries({ fly: w => { w.st.mode = 'fly'; }, teleport: w => { w.st.pos.x += 500; }, dispose: w => w.S.dispose(), skip: w => { w.S.job.skip = true; } })) {
  const w = world(); w.arrest(); await w.go(3); act(w); await w.go(3, () => !w.S.busy);
  assert.equal(w.S.busy, false, name); assert.equal(w.paid, 1, name); assert.equal(w.st.seat, null, name); assert.equal(w.S.crew.members?.length || 0, 0, name);
}
{ const w = world(); w.arrest({ ready: () => false }); await w.go(12, () => !w.S.busy); assert.equal(w.paid, 1, '차에서 내리지 못해도 끝난다'); }
// ---- 유리와 무늬의 셰이더: 배포본은 three의 셰이더도 줄여서 void main(){ 로 쓴다. 자리를 못 찾으면 차 안 무늬가 통째로 안 그려진다 ----
for (const main of ['void main() {', 'void main(){']) {
  const shader = { uniforms: {}, fragmentShader: `#include <common>\n${main}\n#include <map_fragment>\n#include <color_fragment>\n}` };
  decorMaterial(THREE, null, { value: new THREE.Vector2() }).onBeforeCompile(shader);
  assert.ok(shader.fragmentShader.indexOf('uniform vec2 uLit;') >= 0 && shader.fragmentShader.indexOf('uniform vec2 uLit;') < shader.fragmentShader.indexOf('void main'), main);
}
console.log('police custody ok: doorstep, cell door, the fine once in six endings, no station no custody');
