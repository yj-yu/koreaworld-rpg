// 체포 전의 제압(public/traffic-ext/subdue.js, police-foot.js): 가만히 있으면 선 채로, 뿌리치려다 지면 바닥에서, 이기면 달아난다.
// Before the cuffs: giving in, losing the struggle, breaking free, a taser hit, and what the arrest clock may count.
import assert from 'node:assert/strict';
import { createSubdue, force, FEEL } from '../public/traffic-ext/subdue.js';

const dt = 1 / 30;
function setup({ coll } = {}) {
  let t = 0; const said = [], st = { yaw: 0, doing: null }; globalThis.__game = { st };
  const S = createSubdue({ T: () => t, onToast: k => said.push(k), coll });
  const run = (sec, o = {}, rate = 0, stop = () => false) => { let due = 0, ev = ''; for (let i = 0; i < sec / dt && !stop(); i++) { t += dt; if (rate && (due += rate * dt) >= 1) { due--; S.press('pull'); } ev = S.step(dt, { hold: {}, helpers: 0, lvl: 1, able: true, px: 0, py: 0, pz: 0, ...o }) || ev; } return ev; };
  return { S, st, said, run };
}
{ // 순응: 고를 시간이 지나야 체포 시간이 가고, 선 채로 채운다
  const { S, st, run } = setup(); run(1); assert.equal(S.phase, 'grip'); assert.ok(!S.secured, '붙잡자마자 체포되지 않는다');
  run(FEEL.choose); assert.equal(S.phase, 'calm'); assert.ok(S.secured); assert.equal(st.doing, null); assert.deepEqual(S.hand(), { down: false }); assert.equal(S.phase, '');
}
{ const { S, run } = setup(); run(.3); S.press('give'); assert.equal(S.phase, 'calm', '바로 따를 수도 있다'); }
{ // 저항하다 지면 무릎을 거쳐 엎드리고, 뒤로 수갑을 찬다
  const { S, st, run } = setup(); run(.5); run(6, {}, 2, () => S.phase === 'down'); assert.equal(S.phase, 'down'); assert.ok(!S.secured, '넘어지는 동안은 아직');
  run(FEEL.fall + .1); assert.ok(S.secured); run(1.5); assert.equal(st.doing.do, 'pinned'); assert.ok(st.doing.arg.k === 1 && st.doing.arg.c === 1); S.press('pull'); assert.equal(S.phase, 'down', '누운 뒤에는 뿌리칠 수 없다');
  run(.3, { lvl: 0, hold: null }); assert.equal(S.phase, 'down', '연행이 이어받을 때까지 그대로'); assert.deepEqual(S.hand(), { down: true }); assert.equal(st.doing, null);
}
{ // 이기면 달아날 틈이 생긴다
  const { S, st, said, run } = setup(); run(.3); assert.equal(run(6, {}, 7, () => S.broke > 0), 'free'); assert.equal(S.phase, ''); assert.ok(S.free); assert.equal(st.doing, null); assert.equal(said.length, 1);
  run(FEEL.dazed + .1, { hold: null }); assert.ok(!S.free); assert.equal(S.broke, 1); run(1, { lvl: 0, hold: null }); assert.equal(S.broke, 0, '사건이 끝나면 잊는다');
}
{ // 한 사람은 초당 다섯 번이면 이기지만, 둘이 붙거나 ★이 높으면 진다. 길게 눌러 한꺼번에 세지 않는다
  const wins = (lvl, helpers, rate) => { const { S, run } = setup(); run(.2, { lvl, helpers }); run(12, { lvl, helpers }, rate, () => S.broke || S.phase === 'down'); return S.broke === 1; };
  assert.ok(wins(1, 0, 5)); assert.ok(!wins(1, 0, 2.5)); assert.ok(!wins(1, 1, 5)); assert.ok(wins(1, 1, 8)); assert.ok(!wins(5, 2, 9)); assert.ok(force(1, 0, 2) > force(1, 0, 0));
  const { S, run } = setup(); run(.2); for (let i = 0; i < 50; i++) S.press('pull'); assert.ok(S.pull <= FEEL.start + FEEL.press + 1e-9, '같은 순간의 입력은 한 번');
}
{ // 테이저에 쓰러진 사람은 누운 채로, 앉아 있던 사람은 몸싸움 없이
  const { S, run } = setup(); run(.1, { tased: true }); assert.ok(S.phase === 'down' && S.secured);
  const b = setup(); b.run(1, { able: false }); assert.equal(b.S.phase, ''); b.run(1, { able: false }); assert.equal(b.S.phase, 'calm');
}
{ // 손을 놓치면 처음부터. 벽 쪽으로 눕히지 않는다
  const { S, run } = setup(); run(1); run(.1, { hold: null }); assert.equal(S.phase, '');
  const wall = { push: p => p.z > .5 && (p.z = .5, true) }, w = setup({ coll: wall }); w.run(.3); w.run(5, {}, 1.5, () => w.S.secured); assert.ok(Math.cos(w.st.yaw) < .55 && w.S.secured, '벽을 피해 눕힌다');
}
console.log('arrest subdue ok: gives in, pinned, breaks free, taser, seated, wall');
