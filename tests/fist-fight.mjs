// 주먹 싸움(public/life/fight.js), 경찰관의 경고와 삼단봉(public/traffic-ext/police-standoff.js), 맞서는 시민(public/npc/street-reacts.js), 권리 고지(public/life/rights.js)
// Fists: the combo, reach, blocking and what a blow costs. Officers: warning, three seconds, baton, the special unit without a warning.
import assert from 'node:assert/strict';
import { createFight, COMBO, FEEL } from '../public/life/fight.js';
import { createStandoff, RULE } from '../public/traffic-ext/police-standoff.js';
import { LAND, LENGTH, FIGHT_MOVES } from '../public/people/fight-moves.js';
import { brave } from '../public/npc/street-reacts.js';
import { RIGHTS } from '../public/life/rights.js';

const dt = 1 / 60;
function ring(foes = [], { hp = 100, free = true, wanted = 0 } = {}) {
  const pos = { x: 0, y: 0, z: 0, copy() {} }, st = { pos, yaw: 0, mode: 'walk', doing: null }, velVec = { x: 0, y: 0, z: 0 }, health = { player: hp }, hits = [], stars = [];
  const CA = { hp: k => health[k], of: () => health.player <= 0 ? {} : null, hurt: (k, h) => (health[k] = Math.max(0, health[k] - h)) }, W = { level: wanted, add(n) { this.level += n; stars.push(n); } };
  const people = () => foes.map(f => ({ ref: f, y: 0, kind: 'citizen', x: f.x, z: f.z, reach: f.reach, hit: (h, nx, nz) => { hits.push([h, nx, nz]); return (f.hp = (f.hp ?? 100) - h) <= 0 ? 'down' : 'hit'; } }));
  const F = createFight({ st, velVec, casualties: () => CA, people, free: () => free, G: () => ({ traffic: { wanted: W, agents: [{ police: true, active: true, motion: [0, 0, 0, 0, 20, 0, 0] }] } }) });
  const run = sec => { for (let i = 0; i < sec / dt; i++) { F.walked(dt, null); F.step(dt); } }, tap = () => { F.press(); F.release(); };
  return { F, st, health, hits, stars, run, tap };
}
for (const [m] of COMBO) assert.ok(FIGHT_MOVES.includes(m) && LAND[m] < LENGTH[m], m);
{ // 잇달아 치면 왼손, 오른손, 크게 휘두르기. 닿는 순간은 눌렀을 때가 아니라 팔이 다 뻗었을 때
  const foe = { x: 0, z: 1.1 }, w = ring([foe]); w.tap(); assert.equal(w.F.move, 'jab'); w.run(.05); assert.equal(w.hits.length, 0); w.run(.45);
  w.tap(); assert.equal(w.F.move, 'cross'); w.run(.55); w.tap(); assert.equal(w.F.move, 'hook'); w.run(.8);
  assert.deepEqual(w.hits.map(h => h[0]), COMBO.map(c => c[2])); assert.ok(w.hits[0][2] > .9, '맞은 쪽으로 밀린다'); assert.equal(w.F.move, '');
  assert.deepEqual(w.stars, [1], '경찰이 보는 데서 때리면 한 번만 오른다'); w.run(2); w.tap(); assert.equal(w.F.move, 'jab', '쉬면 처음부터');
}
{ const w = ring([{ x: 0, z: 1.9 }]); w.tap(); w.run(.5); assert.equal(w.hits.length, 1, '반걸음 들어가 친다'); assert.ok(w.st.pos.z > .3 && 1.9 - w.st.pos.z >= FEEL.stand - 1e-6); }
{ const w = ring([{ x: 0, z: 4 }, { x: 0, z: -1.8 }]); w.tap(); w.run(.5); assert.equal(w.hits.length, 0, '먼 사람과 등 뒤의 떨어진 사람은 맞지 않는다'); }
{ // 판매대 뒤의 상인: 판매대에 막혀 더 못 다가가도 몸을 숙여 닿는다
  for (const [reach, n] of [[undefined, 0], [1.8, 1]]) { const w = ring([{ x: 0, z: 1.7, reach }]), P = w.st.pos; w.tap(); for (let i = 0; i < 30; i++) { w.F.walked(dt, null); P.z = Math.min(P.z, .1); w.F.step(dt); } assert.equal(w.hits.length, n); }
}
{ const w = ring([{ x: 0, z: 1, hp: 10 }]); w.tap(); w.run(.5); assert.deepEqual(w.stars, [2], '쓰러뜨리면 더 무겁다'); }
for (const o of [{ free: false }, { hp: 0 }]) { const w = ring([{ x: 0, z: 1 }], o); w.tap(); w.run(.5); assert.equal(w.hits.length, 0); assert.equal(w.st.doing, null); }
{ const w = ring([{ x: 0, z: 1 }]); w.st.seat = () => true; w.tap(); w.run(.5); assert.equal(w.hits.length, 0, '앉아서는 못 친다'); }
{ // 누르고 있으면 막고, 등 뒤에서 오는 것은 막지 못한다
  const w = ring(); w.F.hurt(20, 0, -1); assert.equal(w.health.player, 80); w.run(1); w.F.press(); w.run(.9); assert.ok(w.F.guarding);
  w.F.hurt(20, 0, -1); assert.ok(Math.abs(w.health.player - (80 - 20 * FEEL.block)) < 1e-9); w.F.hurt(20, 0, 1); assert.ok(Math.abs(w.health.player - (60 - 20 * FEEL.block)) < 1e-9); w.F.release(); assert.ok(!w.F.guarding);
}
// ---- 경찰관 ----
function cops() {
  const said = [], cards = [], S = createStandoff({ lifeText: k => k, onToast: k => said.push(k), panel: o => cards.push(o) });
  return { S, said, cards, run(sec, o = {}) { for (let i = 0; i < sec / dt; i++) S.step(dt, { lvl: 1, near: 3, ...o }); return S.mode; } };
}
{ // 경고하고 3초. 가만히 있으면 붙잡으러 온다. 그동안 때리지 않는다
  const c = cops(); assert.equal(c.run(.1), 'warn'); assert.deepEqual(c.said, ['copStop']); assert.equal(c.run(RULE.stand - .3), 'warn'); assert.ok(!c.S.beats(false)); assert.equal(c.run(.4), 'yield'); assert.ok(!c.S.beats(false));
  assert.equal(c.run(.5, { held: true, pace: 2 }), 'yield', '붙잡힌 몸이 끌려도 저항이 아니다'); assert.equal(c.run(1, { pace: 4 }), 'resist', '붙잡히기 전에 달아나면');
}
{ // 듣고 멈출 틈은 있지만 계속 달아나면 삼단봉
  const c = cops(); assert.equal(c.run(1.2, { pace: 4 }), 'warn'); assert.equal(c.run(1.5, { pace: 4 }), 'resist'); assert.deepEqual(c.said, ['copStop', 'baton']); assert.ok(c.S.beats(false));
  c.run(.5); assert.ok(!c.S.beats(false), '멈춰 선 사람은 때리지 않는다'); assert.equal(c.run(RULE.stand), 'yield'); assert.equal(c.run(.1, { lvl: 0 }), ''); assert.equal(c.cards.at(-1), null);
}
{ const c = cops(); c.run(.5); assert.equal(c.run(.1, { struck: .05 }), 'resist', '주먹을 쓰면 바로'); }
{ const c = cops(); c.run(4); assert.equal(c.run(.1, { freed: true }), 'resist', '뿌리쳐도'); }
{ // 경찰특공대는 경고도, 3초도 없다
  const c = cops(); assert.equal(c.run(dt, { swat: true, lvl: 4 }), 'resist'); assert.equal(c.run(6, { swat: true, lvl: 4 }), 'resist'); assert.ok(c.S.beats(true)); assert.ok(!c.said.includes('copStop')); assert.ok(!c.cards.some(Boolean), '말을 걸지 않는다');
}
{ const c = cops(); c.run(1); assert.equal(c.run(RULE.forget + .2, { near: 80 }), '', '따돌리면 처음부터'); }
// ---- 시민과 권리 ----
{ let n = 0; for (let i = 0; i < 4000; i++) if (brave(i * 7919 % 100003, 35)) n++; assert.ok(n > 1000 && n < 1800, `셋에 하나쯤 맞선다 ${n}`); assert.ok(!brave(1, 80) && !brave(1, 12)); }
{ const L = RIGHTS('폭행'); for (const w of ['체포합니다', '폭행', '진술을 거부', '변호인', '변명할 기회', '체포적부심사']) assert.ok(L.some(s => s.includes(w)), w); assert.equal(RIGHTS('').length, L.length - 1); }
console.log('fist fight ok: combo, reach, guard, stars; warning, three seconds, baton, special unit; citizens; rights');
