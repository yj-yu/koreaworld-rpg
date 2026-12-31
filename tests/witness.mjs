// 사고를 본 시민의 신고(public/life/witness.js, callers.js): 고르기, 신고, 신고하던 사람이 없어질 때, 달아나던 사람, 아무도 없을 때
// 달아나기, 구경, 촬영은 tests/street-reacts.mjs와 tests/ambient-events.mjs가 본다.
// Run: node tests/witness.mjs
import assert from 'node:assert/strict';
import { createCasualties } from '../public/life/casualties.js';
import { createWitness, TALK } from '../public/life/witness.js';
import { createCallers } from '../public/life/callers.js';
import { street as events } from '../public/npc/street-events.js';
import { createReacts } from '../public/npc/street-reacts.js';

const DT = 1 / 20, road = { p: [-90, 0, 90, 0], c: 2 };
function street({ people = 0, open = () => true, spread = 1.7 } = {}) {
  let t = 0; events.clear(); const now = () => performance.now() / 1000;
  const C = createCasualties(), fires = [], W = createWitness({ casualties: () => C, wear: () => null, fires: () => fires }), all = [];
  // 동서로 뻗은 보도 하나를 걷는 사람들
  for (let i = 0; i < people; i++) all.push({ hs0: Math.imul(i + 1, 2654435761) >>> 0, npc: { uuid: 'n' + i, age: 20 + i % 45, displayName: '시민' + i }, x: (i - people / 2) * spread, y: 0, z: i % 3 * .5, yaw: 0, ch: road, pts: road.p, vi: 1, d: 1, wt: 0, gaitMode: 1, gaitSpeed: 1.2, spd: 1.2 });
  const S = { list: events.list, post: events.post, live: () => events.list, get any() { return events.any; } };
  const R = createReacts(S, { ok: (x, z) => z > -1 && z < 4, solid: () => false, turn: () => 1, free() {}, join() {} }, now), O = createCallers({ witness: W, reacts: R, open, player: () => null });
  const run = (sec, until) => { for (let i = 0; i < sec / DT && !until?.(); i++) {
    t += DT; C.step(DT); W.step(DT); R.frame(all, t); O.frame(all);
    for (const a of all) { if (a.kdT > 0) { a.kdT -= DT; continue; } const x = a.x, out = R.step(a, DT, null, 0, 0); if (!out) a.x += a.d * 1.2 * DT; a.gaitSpeed = Math.abs(a.x - x) / DT; a.gaitMode = a.gaitSpeed > .05 ? 1 : 0; }
  } };
  return { C, W, R, all, fires, run, get t() { return t; } };
}
const phones = S => S.all.filter(a => a.re?.phone);

{ // 신고: 본 사람 하나가 전화기를 들고 말을 마쳐야 접수된다
  const S = street({ people: 20 }), got = []; S.run(1); const at = S.t;
  const o = { id: 'h1', kind: 'hitrun', to: 112, x: 0, y: 0, z: -3, done: (ok, c) => got.push([ok, c.by?.name, S.t - at]) }, c = S.W.call(o);
  assert.equal(c.state, 'phone'); assert.equal(got.length, 0); assert.equal(S.W.call(o), c, 'one call for one id'); S.run(2); assert.equal(phones(S).length, 1); assert.ok(phones(S)[0].gl.includes('112'));
  S.run(12, () => got.length); assert.ok(got[0][0] && got[0][1]); assert.ok(got[0][2] > TALK && got[0][2] < 10, got[0][2].toFixed(1)); S.run(5); assert.equal(got.length, 1, 'told once'); assert.equal(phones(S).length, 0, 'the phone goes down');
}
{ // 고가 아래의 군중 때문에 위에서 사고를 본 사람이 신고하지 못하면 안 된다.
  const S = street({ people: 19 }); S.run(.4);
  events.post('crash', 0, -8, { y: 5 });
  assert.equal(events.at(0, -8, 0), null);
  S.run(1); assert.ok(S.all.every(a => !a.re), 'no false call or assistance from under the bridge');
  const report = { kind: 'road', to: 112, x: 0, y: 5, z: -8 };
  assert.equal(S.W.call(report).state, 'none');
  events.clear();
  events.post('crash', 0, -8, { y: 0 });
  const upper = events.post('crash', 0, -8, { y: 5 });
  const above = S.all[0]; above.y = 5;
  const c = S.W.call(report);
  assert.equal(c.who.a, above); assert.equal(above.re.e, upper);
  S.run(3); assert.ok(above.gl.includes('112'));
  S.run(10, () => c.state === 'done'); assert.equal(c.by.key, above.npc.uuid);
  const injury = S.W.call({ ...report, y: -5, kind: 'fallen', to: 119, alone: 14 });
  assert.equal(injury.state, 'look');
  S.run(16, () => injury.state === 'done');
  assert.equal(injury.state, 'done'); assert.equal(injury.by, null, 'unattended rescue still works');
}
{ // 전화하던 사람이 치이면 다른 사람이 잇는다
  const S = street({ people: 20 }), got = []; S.run(1); const c = S.W.call({ kind: 'hitrun', x: 0, y: 0, z: -3, done: ok => got.push(ok) }); S.run(3); const first = c.who.a; first.kdT = 5; S.run(1.5); assert.ok(c.who && c.who.a !== first); S.run(12); assert.deepEqual(got, [true]); assert.notEqual(c.by.key, first.npc.uuid);
}
{ // 아무도 없거나 벽 너머면: 뺑소니는 바로 false, 119는 조금 뒤에 안 보이는 사람이 신고한다
  for (const S of [street(), street({ people: 20, open: () => false }), street({ people: 3, spread: 200 })]) {
    const got = []; S.run(1); S.W.call({ kind: 'hitrun', x: 40, y: 0, z: -30, done: ok => got.push(ok) }); assert.deepEqual(got, [false]);
    const c = S.W.call({ id: 'f', kind: 'fire', to: 119, x: 40, y: 0, z: -30, alone: 14, done: ok => got.push(ok) }); S.run(13); assert.equal(got.length, 1); S.run(2); assert.deepEqual(got, [false, true]); assert.equal(c.by, null); assert.equal(c.state, 'done');
  }
}
{ // 화면에 시민이 없을 때(실내, 하늘): 마지막으로 본 사람들을 쓰지 않는다
  const S = street({ people: 20 }); S.run(1); for (let i = 0; i < 40; i++) S.W.step(DT); let said; S.W.call({ kind: 'hitrun', x: 0, y: 0, z: 0, done: ok => (said = ok) }); assert.equal(said, false);
}
{ // 옆의 불은 같은 신고로 친다. 취소하면 부르지 않는다
  const S = street({ people: 20 }), got = []; S.run(1); const o = { kind: 'fire', to: 119, y: 0, z: -3, near: 32, alone: 14 };
  const a = S.W.call({ ...o, id: 'a', x: 0, done: () => got.push('a') }), b = S.W.call({ ...o, id: 'b', x: 9, done: () => got.push('b') }); assert.equal(a, b); S.run(14); assert.deepEqual(got.sort(), ['a', 'b']);
  S.W.call({ id: 'x', kind: 'hitrun', x: 0, y: 0, z: 0, done: () => got.push('x') }); S.W.drop('x'); S.run(12); assert.equal(got.length, 2); assert.equal(phones(S).length, 0);
}
{ // 불 바로 옆에 있던 사람도 신고한다: 먼저 물러난 다음 전화를 건다. 불은 거리의 사건 목록에 오르고, 쓰러진 사람도 그렇다
  const S = street({ people: 3, spread: 1 }), got = []; S.fires.push({ id: 'a', x: 0, y: 0, z: -2, strength: 1, length: 4.6 }); S.run(.3); assert.deepEqual(events.list.map(e => e.kind), ['fire']);
  const c = S.W.call({ id: 'fire', kind: 'fire', to: 119, x: 0, y: 0, z: -2, alone: 30, done: (ok, q) => got.push(q.by) }); S.run(3); assert.ok(c.who); assert.equal(c.talk, 0, 'not while they run');
  S.run(12, () => got.length); assert.ok(got[0]?.name, 'a citizen reported it'); const a = S.all.find(q => q.npc.uuid === got[0].key); assert.ok(Math.hypot(a.x, a.z + 2) > 9, 'from a distance');
  S.fires.length = 0; events.clear(); S.C.collapse({ who: 'citizen', key: 'x', pos: { x: 1, y: 0, z: 0 } }); S.run(.5); assert.equal(events.list[0]?.kind, 'hit');
}
// 가까운 사람이 양손에 짐을 들고 있으면 빈손이 있는 행인이 신고한다.
// 다른 목격자가 없을 때는 여전히 한 명이 신고할 수 있다.
for (const people of [2, 1]) {
  const S = street({ people }), got = [];
  S.run(.2);
  const [shopper, passer] = S.all;
  Object.assign(shopper, { x: 0, z: 0, carry: { w: .082 }, sbg: 1 });
  if (passer) Object.assign(passer, { x: 2, z: 0, carry: { w: .082 } });
  S.W.call({ id: 'bags', kind: 'hitrun', x: 0, y: 0, z: -3, done: (ok, c) => got.push([ok, c.by?.key]) });
  S.run(2);
  assert.equal(phones(S).length, 1);
  assert.equal(phones(S)[0].npc.uuid, (passer || shopper).npc.uuid);
  S.run(12);
  assert.deepEqual(got, [[true, (passer || shopper).npc.uuid]]);
}
console.log('[PASS] witness: one caller, a second caller, nobody near, merged and cancelled calls, a caller who has to run first');
