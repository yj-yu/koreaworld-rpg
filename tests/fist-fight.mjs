// 주먹 싸움(public/life/fight.js), 경찰관의 경고와 삼단봉(public/traffic-ext/police-standoff.js), 맞서는 시민(public/npc/street-reacts.js), 권리 고지(public/life/rights.js)
// Fists: the combo, reach, blocking and what a blow costs. Officers: warning, three seconds, baton, the special unit without a warning.
import assert from 'node:assert/strict';
import { createFight, COMBO, FEEL } from '../public/life/fight.js';
import { createStandoff, RULE } from '../public/traffic-ext/police-standoff.js';
import { noWall, REACH } from '../public/life/blow.js';
import { LAND, LENGTH, FIGHT_MOVES } from '../public/people/fight-moves.js';
import { brave } from '../public/npc/street-reacts.js';
import { RIGHTS } from '../public/life/rights.js';

const dt = 1 / 60;
function ring(foes = [], { hp = 100, free = true, wanted = 0, coll, agents = [] } = {}) {
  const pos = { x: 0, y: 0, z: 0, copy() {} }, st = { pos, yaw: 0, mode: 'walk', doing: null }, velVec = { x: 0, y: 0, z: 0 }, health = { player: hp }, hits = [], stars = [];
  const CA = { hp: k => health[k], of: () => health.player <= 0 ? {} : null, hurt: (k, h) => (health[k] = Math.max(0, health[k] - h)) }, W = { level: wanted, add(n) { this.level += n; stars.push(n); } };
  const people = () => foes.map(f => ({ ref: f, y: 0, kind: 'citizen', x: f.x, z: f.z, reach: f.reach, hit: (h, nx, nz) => { hits.push([h, nx, nz]); return (f.hp = (f.hp ?? 100) - h) <= 0 ? 'down' : 'hit'; } }));
  const F = createFight({ st, velVec, coll, casualties: () => CA, people, free: () => free, G: () => ({ traffic: { wanted: W, agents: [{ police: true, active: true, motion: [0, 0, 0, 0, 20, 0, 0] }, ...agents] } }) });
  const run = sec => { for (let i = 0; i < sec / dt; i++) { F.walked(dt, null); F.step(dt); } }, tap = () => { F.press(); F.release(); };
  return { F, st, velVec, health, hits, stars, run, tap };
}
for (const [m] of COMBO) assert.ok(FIGHT_MOVES.includes(m) && LAND[m] < LENGTH[m], m);
{ // 잇달아 치면 왼손, 오른손, 크게 휘두르기. 닿는 순간은 눌렀을 때가 아니라 팔이 다 뻗었을 때
  const foe = { x: 0, z: 1.1 }, w = ring([foe]); w.tap(); assert.equal(w.F.move, 'jab'); w.run(.05); assert.equal(w.hits.length, 0); w.run(.45);
  w.tap(); assert.equal(w.F.move, 'cross'); w.run(.65); w.tap(); assert.equal(w.F.move, 'hook'); w.run(1);
  assert.deepEqual(w.hits.map(h => h[0]), COMBO.map(c => c[2])); assert.ok(w.hits[0][2] > .9, '맞은 쪽으로 밀린다'); assert.equal(w.F.move, '');
  assert.deepEqual(w.stars, [1], '경찰이 보는 데서 때리면 한 번만 오른다'); w.run(2); w.tap(); assert.equal(w.F.move, 'jab', '쉬면 처음부터');
}
{ const w = ring([{ x: 0, z: 1.9 }]); w.tap(); w.run(.5); assert.equal(w.hits.length, 1, '반걸음 들어가 친다'); assert.ok(w.st.pos.z > .3 && 1.9 - w.st.pos.z >= FEEL.stand.jab - 1e-6); }
{ const w = ring([{ x: 0, z: 4 }, { x: 0, z: -1.8 }]); w.tap(); w.run(.5); assert.equal(w.hits.length, 0, '먼 사람과 등 뒤의 떨어진 사람은 맞지 않는다'); }
{ // 판매대 뒤의 상인: 판매대에 막혀 더 못 다가가도 몸을 숙여 닿는다
  const stall = { push: (p, r, y) => p.z > .5 - r && p.z < 1.2 + r && y < .95 };
  for (const [reach, coll, n] of [[undefined, stall, 0], [REACH.counter, stall, 1], [REACH.counter, undefined, 0]]) { const w = ring([{ x: 0, z: 1.63, reach }], { coll }), P = w.st.pos; w.tap(); for (let i = 0; i < 30; i++) { w.F.walked(dt, null); P.z = Math.min(P.z, .1); w.F.step(dt); } assert.equal(w.hits.length, n, `reach ${reach} ${coll ? 'over a counter' : 'in the open'}`); }
}
{ // 벽 너머의 사람은 가까워도 맞지 않는다. 낮은 울타리는 막지 않고, 벽 뒤 사람보다 조금 먼 앞사람을 겨눈다
  const wall = top => ({ push: (p, r, y) => Math.abs(p.z - .5) < .1 + r && p.x < .4 && y < top });
  for (const [top, n] of [[3, 0], [.9, 1]]) { const w = ring([{ x: 0, z: 1 }], { coll: wall(top) }); w.tap(); for (let i = 0; i < 30; i++) w.F.step(dt); assert.equal(w.hits.length, n, `wall ${top} m`); }
  const w = ring([{ x: 0, z: 1, id: 'behind' }, { x: .88, z: .55, id: 'open' }], { coll: wall(3) }); w.tap(); for (let i = 0; i < 30; i++) w.F.step(dt); assert.equal(w.hits.length, 1); assert.ok(w.hits[0][1] > .5, '벽이 없는 쪽 사람');
  const behind = { x: 0, z: 1 }; assert.ok(!noWall({ x: 0, z: 0 }, behind, 0, 1.25, wall(3)) && noWall({ x: 0, z: 0 }, behind, 0, 1.25, wall(.9)) && !noWall({ x: 0, z: 0 }, behind, 0, .5, wall(.9)));
}
{ const w = ring([{ x: 0, z: 1, hp: 10 }]); w.tap(); w.run(.5); assert.deepEqual(w.stars, [2], '쓰러뜨리면 더 무겁다'); }
for (const o of [{ free: false }, { hp: 0 }]) { const w = ring([{ x: 0, z: 1 }], o); w.tap(); w.run(.5); assert.equal(w.hits.length, 0); assert.equal(w.st.doing, null); }
{ const w = ring([{ x: 0, z: 1 }]); w.st.seat = () => true; w.tap(); w.run(.5); assert.equal(w.hits.length, 0, '앉아서는 못 친다'); }
{ // 누르고 있으면 막고, 등 뒤에서 오는 것은 막지 못한다
  const w = ring(); w.F.hurt(20, 0, -1); assert.equal(w.health.player, 80); w.run(1); w.F.press(); w.run(.9); assert.ok(w.F.guarding);
  w.F.hurt(20, 0, -1); assert.ok(Math.abs(w.health.player - (80 - 20 * FEEL.block)) < 1e-9); w.F.hurt(20, 0, 1); assert.ok(Math.abs(w.health.player - (60 - 20 * FEEL.block)) < 1e-9); w.F.release(); assert.ok(!w.F.guarding);
}
{ // 판정은 그려진 팔 길이를 따른다: 1.1 m 안은 맞고 조금만 멀어도 헛친다. 판매대 너머로는 몸을 숙이고, 그때는 휘두르지 않는다
  for (const [z, n] of [[1.05, 1], [1.2, 0], [1.3, 0]]) { const w = ring([{ x: 0, z }]); w.tap(); for (let i = 0; i < 30; i++) w.F.step(dt); assert.equal(w.hits.length, n, `${z} m`); }
  const stall = { push: (p, r, y) => p.z > .5 - r && p.z < 1.1 + r && y < .95 }, w = ring([{ x: 0, z: 1.53, reach: REACH.counter }], { coll: stall }), did = [];
  for (let k = 0; k < 3; k++) { w.tap(); did.push([w.F.move, w.st.doing.arg?.lean]); for (let i = 0; i < 40; i++) w.F.step(dt); } assert.deepEqual(did, [['jab', 1], ['cross', 1], ['cross', 1]]); assert.equal(w.hits.length, 3);
  assert.ok(FEEL.reach === REACH.fist && RULE.land === REACH.baton && RULE.reach < RULE.land && RULE.land < 1.35);
}
{ // 자동 조준: 세 걸음 앞의 사람에게 달라붙어 팔이 다 뻗는 순간 닿는다. 등 뒤로는 끌려가지 않는다
  const w = ring([{ x: 0, z: 3 }]); w.tap(); w.run(.1); assert.ok(w.st.pos.z > .5, '바로 달려든다'); w.run(.6); assert.equal(w.hits.length, 1); assert.ok(Math.abs(3 - w.st.pos.z - FEEL.stand.jab) < .02);
  const b = ring([{ x: 0, z: -2.5 }]); b.tap(); b.run(.6); assert.equal(b.hits.length, 0); assert.equal(b.st.pos.z, 0);
}
{ // 싸우던 사람을 놓지 않고, 가려는 쪽을 바꾸면 그쪽 사람을 친다
  const A = { x: -.3, z: 1.2 }, B = { x: .9, z: .9 }, w = ring([A, B]); w.tap(); w.run(.6); const [ax, az] = [w.hits[0][1], w.hits[0][2]]; assert.ok(ax < 0 && az > 0); A.z = 2.1; A.x = -.8; w.tap(); w.run(.7); assert.ok(w.hits[1][1] < 0, '더 가까운 사람이 있어도 같은 사람');
  B.x = w.st.pos.x + 1; B.z = w.st.pos.z; w.velVec.x = 2; w.tap(); w.run(.05); w.velVec.x = 0; w.run(.7); assert.ok(w.hits[2][1] > .8, '움직이는 쪽');
}
{ // 벽, 허리 높이의 울타리, 차 너머로는 끌려가지 않는다. 울타리에 막히면 그 자리에서 친다
  const bar = top => ({ push: (p, r, y) => Math.abs(p.z - 1) < .1 + r && y < top });
  for (const o of [{ coll: bar(3) }, { coll: bar(.9) }, { agents: [{ active: true, wid: 1.8, len: 4.5, motion: [0, 0, 0, 0, 0, 0, 1.5, 1, 0] }] }]) { const w = ring([{ x: 0, z: 2.8 }], o); w.tap(); w.run(.7); assert.equal(w.st.pos.z, 0); assert.equal(w.hits.length, 0); }
  let pos; const wall = { push: p => { if (p === pos && p.z > .2) { p.z = .2; return true; } return false; } }, w = ring([{ x: 0, z: 2.8 }], { coll: wall }); pos = w.st.pos; w.tap(); w.run(.9); assert.ok(pos.z <= .2 && w.hits.length === 0 && w.F.move === '', '막히면 헛치고 끝난다');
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
