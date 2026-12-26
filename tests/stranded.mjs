// 긴급차를 빼앗을 때 나오는 사람(public/carjack/driver-wear.js, public/traffic-ext/stranded.js): 맞는 옷, 함께 탄 대원, 밖에서 일하던 대원.
// Who comes out of a stolen emergency vehicle: the right clothes, the rest of the crew, and those who were at work outside.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { wearOf, linesOf } from '../public/carjack/driver-wear.js';
import { createService } from '../public/traffic-ext/stranded.js';
import { createCrew } from '../public/traffic-ext/emergency-crew.js';
import * as look from '../public/avatar/look.js';

// ---- 옷 ----
const gear = kind => wearOf({ kind })(look, 'someone').opts.gear;
assert.ok(gear('ambulance').chest.includes('rescue'), '구급대원 조끼');
assert.equal(gear('firetruck').hat[0], 'fire'); assert.ok(!gear('firetruck').chest.includes('tank'), '운전석에서는 공기호흡기를 메지 않는다');
for (const k of ['tow', 'garbage', 'sweeper', 'enforce']) assert.ok(gear(k).dye.top.Worker_Vest, k);
for (const ag of [{ kind: 'greenBus', isBus: true }, { kind: 'coach', hw: true }]) assert.ok(wearOf(ag)(look, 'someone').opts.gear.dye.top.Worker_Vest, '버스 기사 근무복'); // 외투 차림의 승객처럼 보이지 않는다
assert.equal(wearOf({ kind: 'delivery', slot: 3, im: { name: 'x', riderSlots: 1 } })(look, 'y').opts.gear.hat.length, 2, '헬멧');
for (const k of ['sedan', 'taxi', 'constructor']) { assert.equal(wearOf({ kind: k }), null); assert.equal(linesOf(k), null); }

// ---- 대원 ----
const pushes = []; let gone = 0;
globalThis.__game = { avatar: { makeDouble: async (profile, opts) => ({ opts, obj: new THREE.Object3D(), step() {}, dispose() { gone++; }, acts: { start: (name, o) => { pushes.push(name); return { g: { name }, ...o }; } } }) } };
const scene = new THREE.Scene(), st = { mode: 'walk', pos: { x: 2, y: 0, z: 0 }, car: { pos: { x: 0, y: 0, z: 0 }, speed: 0, yaw: 0 } };
const ctx = { THREE, scene, st, agents: [], coll: { push: () => false }, surf: () => 0, unseen: () => true }, S = createService(ctx);
const theft = ag => ({ ag, cx: 0, cy: 0, cz: 0, fx: 0, fz: 1, hl: (ag.len || 5.3) / 2, hw: .95, ph: 'approach' });
const run = async sec => { for (let i = 0; i < sec * 20; i++) { S.frame(.05, 0, () => {}); if (i % 5 === 0) await new Promise(r => setImmediate(r)); } };
const seen = () => S.crew.list.filter(m => m.o.visible);

assert.equal(S.inside({ kind: 'sedan' }), null); assert.equal(S.inside({ kind: 'ambulance' }), 2); assert.equal(S.inside({ kind: 'police', ofc: [1, 2] }), 0, '둘 다 내린 순찰차');
for (const [kind, n] of [['ambulance', 1], ['firetruck', 3], ['police', 1], ['swat', 3]]) { // 운전자 말고 함께 탄 사람
  const j = theft({ kind, slot: 1 }); st.mode = 'walk'; S.board(j); await run(1);
  assert.equal(S.crew.list.length, n, kind); assert.equal(seen().length, 0, '끌어내기 전에는 차 안에 있다');
  j.ph = 'pull'; await run(3); assert.equal(seen().length, n, kind + ' all out');
  st.mode = 'drive'; st.car.pos.z = 30; await run(10); st.car.pos.z = 55; await run(8);
  assert.ok(pushes.includes('call'), '무전'); pushes.length = 0;
  for (const m of seen()) assert.ok(m.x < -2 || kind === 'police' || kind === 'swat', kind + ' stands off the road, on the right');
  st.car.pos.z = 100; await run(1); assert.equal(S.groups.length, 0); assert.equal(S.crew.list.length, 0, '멀어지면 치운다'); st.car.pos.z = 0;
}
{ // 그만두면 아무도 나오지 않는다
  st.mode = 'walk'; const j = theft({ kind: 'ambulance', slot: 1 }); S.board(j); await run(9); assert.equal(S.crew.list.length, 0);
}
{ // 밖에서 일하던 구급대원은 그 몸 그대로 남고, 끌려 나온 운전자도 곁에 선다
  const own = createCrew(ctx), a = own.add({ id: 'a', dress: () => ({ profile: { body: 'm' }, opts: {} }), x: 3, z: -6 }); await new Promise(r => setTimeout(r, 30)); const body = a.n.d; assert.ok(body);
  const ag = { kind: 'ambulance', slot: 1, em: { out: () => [a].filter(m => !m.gone), give: own.give } }, j = theft(ag), before = gone;
  assert.equal(S.inside(ag), 1); S.board(j); assert.equal(S.crew.list.length, 0, '운전자뿐');
  j.ph = 'pull'; S.steal(j); assert.equal(own.list.length, 0); assert.equal(S.crew.list[0].n.d, body); a.remove(); assert.equal(gone, before, '몸을 버리지 않는다');
  const n = { o: new THREE.Group(), d: { obj: new THREE.Object3D(), step() {}, dispose() {} } }; scene.add(n.o); assert.ok(S.join(n, j)); assert.ok(!S.join(n, theft({ kind: 'sedan' })));
  await run(8); assert.equal(seen().length, 2); assert.ok(Math.hypot(S.crew.list[0].x - S.crew.list[1].x, S.crew.list[0].z - S.crew.list[1].z) < 3);
}
S.dispose(); assert.equal(globalThis.__koopStranded, undefined); assert.equal(scene.children.length, 0);
console.log('[PASS] stranded crews: clothes, colleagues, those at work outside, giving up, clearing away');
process.exit(0);
