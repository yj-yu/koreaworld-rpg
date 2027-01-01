// What the player is doing (public/avatar/avatar-motion.js), decided frame by frame without a body: jumps, falls, landings, seats, swimming,
// idle gestures and listening. How it looks is people/player.js (tests/people-player.mjs, tests/people-gestures.mjs).
import assert from 'node:assert/strict';
import { beginTalk } from '../public/npc/npc-life.js';
import { createMotion } from '../public/avatar/avatar-motion.js';

let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const mot = createMotion({ random: rnd }), mo = mot.mo, st = { mode: 'walk', onGround: true, vy: 0, yaw: 2.3 };
const frame = (dt = 1 / 60, spd = 0, busy = !!st.lifeChat) => mot.step(dt, st, null, spd, busy);
const run = (force, s, n = 30, spd = 0) => { mot.force = force; Object.assign(st, s); let r; for (let i = 0; i < n; i++) r = frame(1 / 60, spd); return r; };

// 1) 점프: 서서는 힘껏이나 만세, 달리면 한 발 앞으로, 앞발은 번갈아. 오르다 떨어지고, 닿으면 세기를 가진 착지
run(null, {}, 20); const kinds = new Set();
for (let i = 0; i < 40; i++) { const r = run(null, { onGround: false, vy: 6 }, 10); assert.ok(r.hold && mo.jumpW > .8 && mo.fallW === 0); kinds.add(mo.jv); run(null, { onGround: true, vy: 0 }, 5); }
assert.deepEqual([...kinds].sort(), [0, 2], 'two standing jumps');
run(null, { onGround: true, vy: 0 }, 10, 7); run(null, { onGround: false, vy: 6 }, 10, 7); const lead = mo.lead; assert.equal(mo.jv, 1, 'a running jump is a stride');
run(null, { onGround: true, vy: -6 }, 30, 0); run(null, { onGround: false, vy: 6 }, 5, 7); assert.notEqual(mo.lead, lead, 'the lead leg alternates');
run(null, { onGround: false, vy: -8 }, 60); assert.ok(mo.fallW > .95 && mo.jumpW < .02);
run(null, { onGround: true, vy: 0 }, 1); const soft = mo.landS; assert.ok(mo.landT > 0 && !mo.hitT); run(null, {}, 60); assert.equal(mo.landT, 0);
run(null, { onGround: false, vy: -20 }, 90); run(null, { onGround: true, vy: 0 }, 1); assert.ok(mo.landS > soft && mo.hitT > .5, 'a long fall lands harder and hurts'); run(null, {}, 90); assert.equal(mo.hitT, 0);

// 2) 앉기는 .38초에 걸쳐 앉고 일어난다. 자리의 높이와 상 방향은 그대로 전한다
for (let i = 0; i < 40; i++) { mot.sit(.45, 1.2); assert.ok(frame().hold); if (i === 10) assert.ok(mo.sitW > 0 && mo.sitW < 1); }
assert.deepEqual([mo.sitW, mo.seatHeight, mo.tableYaw], [1, .45, 1.2]); run(null, {}, 10); assert.ok(mo.sitW > 0 && mo.sitW < 1); run(null, {}, 20); assert.equal(mo.sitW, 0);

// 3) 헤엄: 입영, 평영, 자유형
for (const [k, b, c] of [[0, 0, 0], [1, 1, 0], [2, 0, 1]]) { run(null, { swimP: { on: true, k, ph: .37 } }, 180); assert.ok(mo.swW > .99 && Math.abs(mo.swB - b) < .01 && Math.abs(mo.swC - c) < .01 && mo.swPh === .37); }
delete st.swimP; run(null, {}, 300); assert.ok(mo.swW < .01);

// 4) 걷기와 달리기는 문턱에서 떨리지 않는다. 돌면 방향이 남는다
for (const hz of [30, 60, 120]) {
  let flips = 0, was = null; for (let i = 0; i < hz * 4; i++) { frame(1 / hz, i < hz ? 6 : i < hz * 2 ? 2.7 : i < hz * 3 ? 1.4 : 0); const g = mo.running ? 2 : mo.moving ? 1 : 0; if (was !== null && g !== was) flips++; was = g; }
  assert.equal(flips, 2, 'run, walk, stand without chatter'); assert.ok(mo.moveW < .05 && mo.runW < .01);
}
for (let i = 0; i < 40; i++) { st.yaw += .06; frame(1 / 60, 1.4); } assert.ok(mo.turn > .5); run(null, {}, 120); assert.ok(Math.abs(mo.turn) < .01);

// 5) 가만히 서 있으면 스스로 잔동작을 고르고, 같은 동작을 연달아 하지 않고, 걸으면 바로 멈춘다
mo.fid = null; const seen = []; let last = null;
for (let i = 0; i < 60 * 70; i++) { frame(); const k = mo.fid?.k || null; if (k && k !== last) { seen.push(k); assert.ok(Math.abs(mo.fid.s) === 1); } last = k; }
assert.ok(new Set(seen).size >= 4, `idle shows varied fidgets ${seen}`); for (let i = 1; i < seen.length; i++) assert.notEqual(seen[i], seen[i - 1], 'no immediate repeat');
for (let i = 0; i < 30; i++) frame(1 / 60, 1.4); assert.equal(mo.fid, null, 'walking cancels a fidget');
for (const k of mot.fidgets) { run(null, {}, 60); mo.fid = null; run('fidget:' + k, {}, 3); assert.equal(mo.fid.k, k); } mot.force = null;
for (let i = 0; i < 60; i++) frame(1 / 60, 0, true); assert.equal(mo.fid, null, 'nobody fidgets while busy');
st.gesture = 'watch'; run(null, {}, 2); assert.equal(mo.fid?.k, 'watch', 'a place can ask for one'); st.gesture = 'none'; run(null, {}, 1); delete st.gesture; run(null, {}, 200);

// 6) 책을 읽는 동안: 손이 천천히 올라오고, 끝나면 내려간다. 잔동작은 없다
st.home = { room: { act: { book: true, t: 0, dur: 6 } } }; for (let i = 0; i < 90; i++) { frame(); st.home.room.act.t += 1 / 60; if (i === 5) assert.ok(mo.readF < .2); } assert.ok(mo.readF === 1 && !mo.fid);
st.home.room.act = null; run(null, {}, 30); assert.equal(mo.readF, 0); delete st.home;

// 7) 이야기: 걷다 서면 멈춘 뒤에 돌아보고, 상대 키에 맞춰 고개를 들고, 다시 걸으면 풀린다
const me = { x: 0, y: 0, z: 0 };
for (const hz of [15, 30, 60, 120]) {
  const start = st.yaw, aim = start + 1.2, dt = 1 / hz; for (let i = 0; i < hz; i++) frame(dt, 1.4);
  const talk = beginTalk({ npc: {}, x: Math.sin(aim), y: 0, z: Math.cos(aim), hM: 1.7 }, me, 20, 'hi', null, 'reply'); st.lifeChat = talk.focus;
  frame(dt); assert.ok(mo.arrive && talk.focus.stop === .4, 'the last step first'); talk.update(20 - dt, st, dt); assert.equal(st.yaw, start, 'not turning yet');
  for (let j = 2; j <= 2 * hz; j++) { frame(dt); talk.update(20 - j * dt, st, dt); } assert.ok(!mo.arrive && Math.abs(st.yaw - aim) < .01, 'then towards the other'); talk.release(); st.lifeChat = false; for (let i = 0; i < hz; i++) frame(dt);
}
{ // walking on during that last step lets go of it within a sixth of a second
  for (let i = 0; i < 60; i++) frame(1 / 60, 1.4); st.lifeChat = { arc: 1, yaw: 0, nod: 0 }; for (let i = 0; i < 6; i++) frame(); assert.ok(mo.arrive); st.lifeChat = false; for (let i = 0; i < 11; i++) frame(1 / 60, 1.4); assert.equal(mo.arrive, null);
}
st.yaw = 2.3; run(null, {}, 60);
for (const [mine, theirs] of [[1.9, 1.5], [1.5, 1.9]]) {
  const talk = beginTalk({ npc: {}, x: 1.5, y: 0, z: 0, hM: theirs }, me, 20, 'hi', null, null, { body: 'm', heightM: mine }); run(null, { lifeChat: talk.focus }, 60);
  assert.ok(mine > theirs ? mo.listenPitch > .1 : mo.listenPitch < -.1, 'looks down at the shorter, up at the taller'); talk.release(); st.lifeChat = false; run(null, {}, 60);
}
run(null, { lifeChat: { yaw: .5, nod: .7 } }, 40); assert.ok(mo.listenYaw > .45 && mo.listenNod === .7 && !mo.fid); st.lifeChat = false; run(null, {}, 60, 1.4); assert.ok(!mo.listenYaw && !mo.listenNod && !mo.listenPitch, 'nothing of it stays');
console.log(`avatar-motion ok: ${new Set(seen).size} kinds of fidget in 70 s: ${[...new Set(seen)].join(', ')}`);
