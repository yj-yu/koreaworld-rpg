// 승강장 사람들의 부품(public/props-ext/platform-people/): 자리, 수, 움직임, 그리기 연결. 반듯한 100 m x 8 m 승강장에서 본다.
import assert from 'node:assert/strict';
import { doorsOf, exitAt, inside, lane, sideOf, span, toPlat, toWorld, waitSpots } from '../public/props-ext/platform-people/layout.js';
import { peopleFor, READY, share, sizeOf, steadyFor, waitingFor, whole, WINDOW } from '../public/props-ext/platform-people/demand.js';
import { createWalker, facing, sendToDoors, stepWalker } from '../public/props-ext/platform-people/walkers.js';
import { createStage, look } from '../public/props-ext/platform-people/stage.js';
const near = (a, b, e, m) => assert.ok(Math.abs(a - b) <= e, `${m}: ${a} vs ${b}`);
const P = [100, 200, .6, .8, 100, 41.6, null]; P[6] = [[-50, -4], [50, -4], [50, 4], [-50, 4]].flatMap(([t, o]) => toWorld(P, t, o).map(v => v * 10));
const run = o => { const a = toWorld(P, -500, o), b = toWorld(P, 500, o); return { pts: [[...a, 40], [...b, 40]], D: [0, 1000], L: 1000 }; };
// 자리
{ const [t, o] = toPlat(P, ...toWorld(P, 12, -3)); near(t, 12, 1e-9, 't'); near(o, -3, 1e-9, 'o'); }
near(span(P, 0)[0], -4, .01, 'one edge'); assert.equal(span(P, 49), null, 'not at the very end'); assert.equal(sideOf(P, run(6), 500), 1); assert.equal(sideOf(P, run(-6), 500), -1);
near(inside(P, 1, 0, 1), 3, .01, 'a metre from the edge'); near(inside(P, -1, 0, 1), -3, .01, 'other side'); assert.ok(lane(P, 1, 0) > 0 && lane(P, -1, 0) < 0 && lane(P, 1, 0) < 2.7, 'the lane keeps to its half and behind the yellow line');
assert.equal(exitAt(P, ...toWorld(P, 300, 20)), 45); near(exitAt(P, ...toWorld(P, -8, 40)), -8, 1e-9, 'by the station building');
{ const s = waitSpots(P, 1, 12, i => (i * .37) % 1); assert.equal(s.length, 12); for (const a of s) { assert.ok(a.o <= 2.66 && a.o > 0, `behind the line: ${a.o}`); assert.ok(s.every(b => a === b || Math.hypot(a.t - b.t, a.o - b.o) > .75), 'not on top of each other'); } }
// 기관차에는 문이 없고 객차 한 량에 둘
const train = { r: run(6), dir: 1, u: 530, dwell: 45, pi: 0, cars: [{ part: 2, L: 19.5, o: 9.75 }, { part: 3, L: 23.5, o: 32 }, { part: 3, L: 23.5, o: 56.3 }] };
{ const d = doorsOf(train, P); assert.equal(d.length, 4); near(Math.abs(d[0].t - d[1].t), 21.3, .01, 'doors at both ends of a coach'); assert.equal(doorsOf({ ...train, dir: -1 }, P).length, 4); assert.equal(doorsOf({ ...train, u: 900 }, P).length, 0, 'no doors off the platform'); }
// 수
assert.ok(peopleFor('KTX', 90, 8, false) > peopleFor('무궁화호', 90, 8, false)); assert.ok(peopleFor('KTX', 200, 18, false) > peopleFor('KTX', 20, 18, false)); assert.ok(peopleFor('KTX', 90, 14, true) > peopleFor('KTX', 90, 14, false)); assert.ok(peopleFor('KTX', 90, 2, false) < 2);
assert.ok(sizeOf(1) >= .4 && sizeOf(1000) <= 1.7); assert.equal(waitingFor([{ in: READY, people: 5 }]), 5); assert.equal(waitingFor([{ in: WINDOW + 1, people: 5 }]), 0); assert.ok(waitingFor([{ in: 8, people: 5 }]) < 5); assert.equal(steadyFor([]), 0); assert.equal(steadyFor([4, 6, 8, 99].map(people => ({ people }))), 6);
assert.equal(whole(2.4, .3), 3); assert.equal(whole(2.4, .5), 2); assert.deepEqual(share([3, 4], 10), [3, 4]); { const s = share([30, 10, 0, .5], 12); assert.ok(s[0] > s[1] && s[2] === 0 && s[3] === 1); }
// 움직임: 걸어 들어와 기다리고, 문으로 타고, 내린 사람은 나간다. 걷는 동안 선로에 내려가지 않는다
const go = (w, secs, env, each = () => {}) => { for (let i = 0; i < secs * 20 && !w.gone; i++) { stepWalker(w, .05, env); each(w); } return w; }, env = { exit: 45, player: null }, on = w => assert.ok(w.t > -50 && w.t < 50 && Math.abs(w.o) <= 4, `on the platform ${w.t} ${w.o}`);
{
  const w = createWalker(1, P, 1, 'in', 45, 2, { u: .5, spot: { t: 5, o: 2.2 } }); go(w, 60, env, on); assert.equal(w.state, 'wait'); near(w.t, 5, .01, 'at its place'); near(Math.cos(w.yaw - facing(w)), 1, .01, 'faces the track');
  assert.equal(sendToDoors([w], [{ t: 9 }, { t: 30 }], 2), 1); assert.equal(w.door, 9, 'the nearest door'); let last = 0; go(w, 30, env, q => { if (!q.gone) last = q.o; }); assert.ok(w.gone && last > 4, 'steps into the train');
  const q = Array.from({ length: 4 }, (_, i) => createWalker(i, P, 1, 'wait', 9 + i * .1, 2, { u: .5 })); sendToDoors(q, [{ t: 9 }], 0); assert.deepEqual(q.map(a => a.delay).map(v => +v.toFixed(1)), [0, 1.6, 3.2, 4.8], 'one after another'); assert.equal(sendToDoors(q, []), 0);
  const a = createWalker(9, P, 1, 'alight', 0, 5.5, { u: .5, door: 0, delay: 1 }); stepWalker(a, .05, env); assert.ok(a.hidden, 'still inside'); go(a, 5, env); assert.equal(a.state, 'out'); go(a, 60, env, on); assert.ok(a.gone); near(a.t, 45, .1, 'at the way out');
  const b = createWalker(10, P, 1, 'out', 40, 1, { u: .5 }); go(b, 8, { exit: 45, player: [44, 0] }); assert.ok(!b.gone && b.exit < 0, 'does not vanish in front of the player');
}
// 그리기: 다른 곳의 손님을 밀어내지 않고, 자리가 비면 쓰고, 치우면 비운다
{
  const N = { guests: [], guestOnly: false }, s = createStage(() => N), one = { id: 1, u: .5, x: 1, y: 2, z: 3, yaw: 0, moving: true };
  assert.ok(s.show([one, { ...one, id: 2, hidden: true }])); assert.equal(N.guests, s.list); assert.equal(s.list.length, 1); assert.equal(s.list[0].mode, 'walk'); const q = s.list[0]; s.show([{ ...one, moving: false }]); assert.equal(s.list[0], q, 'the same body'); assert.equal(q.mode, 'stand');
  s.clear(); assert.deepEqual(N.guests, []); const shop = [{ id: 'a' }]; N.guests = shop; assert.ok(!s.free && !s.show([one])); assert.equal(N.guests, shop); s.clear(); assert.equal(N.guests, shop); N.guests = []; N.guestOnly = true; assert.ok(!s.free);
  assert.ok(new Set(Array.from({ length: 40 }, (_, i) => look(i, (i * .61) % 1).age)).size > 3);
}
console.log('[PASS] platform people parts: places behind the yellow line, numbers, walking, boarding queues and sharing the citizen renderer');
