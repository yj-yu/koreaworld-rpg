// 차가 돌아서는 길(public/traffic-ext/turn-round.js): 실제 회전 반경보다 급하게 돌지 않고, 한순간에 뒤집히지 않는다. node tests/turn-round.mjs
// 자리: 논현동 x 5065, z 5941 (고치기 전에는 여기서 90초에 14대가 한 프레임에 173도 돌며 7 m를 건너뛰었다)
import assert from 'node:assert/strict';
import { createTurns, planTurn, radiusOf } from '../public/traffic-ext/turn-round.js';
import { realTraffic } from './helpers/real-traffic.mjs';
let clock = 1e6; performance.now = () => clock += .02; // 기계 빠르기에 따라 결과가 달라지지 않게

// 1. 길 모양. 차는 +x로 가고, 돌아갈 차로는 왼쪽(-z)으로 D m 떨어져 -x로 간다
const turn = (D, half, len = 4.7) => planTurn({ x: 0, z: 0, h: 0, R: radiusOf({ len }), lines: [{ lane: 0, at: s => [5 - s, -D, -1, 0], s0: 0, s1: 16 }], room: half && { len, wid: 1.9, left: D + half, right: half, ahead: 8 } });
const check = (P, len = 4.7) => {
  for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], s = Math.hypot(b.x - a.x, b.z - a.z), d = Math.abs(Math.atan2(Math.sin(b.h - a.h), Math.cos(b.h - a.h)));
    assert.ok(d <= (s + .01) / radiusOf({ len }) + 1e-3 && s < .3, `step ${i}: ${d.toFixed(3)} rad in ${s.toFixed(2)} m`); }
  assert.ok(Math.cos(P.at(-1).h) < -.99, 'ends facing back');
};
const wide = turn(14, 0); check(wide); assert.ok(wide.every(p => p.d > 0), 'one sweep where there is room');
const road = turn(4, 3); check(road); assert.ok(road.some(p => p.d < 0) && road.some(p => p.d > 0), 'forward, back, forward on a narrow road');
assert.ok(Math.min(...road.map(p => p.z)) > -10, 'stays about the road');
assert.equal(turn(4, 0, 11), null, 'a bus has no sweep on a narrow road without swinging far out');
console.log(`[PASS] one sweep of ${wide.at(-1).s.toFixed(0)} m, or ${road.parts} moves over ${road.at(-1).s.toFixed(0)} m`);

// 방향각이 -π와 π 사이를 넘는 길(골목에서 서쪽을 보며 물러나는 차, alleys.js): 가까운 쪽으로 돌아야 한다
for (const sign of [1, -1]) {
  const h = i => Math.atan2(Math.sin(Math.PI + sign * (i - 10) * .02), Math.cos(Math.PI + sign * (i - 10) * .02)), P = Array.from({ length: 21 }, (_, i) => ({ x: i * .25, z: 0, h: h(i), d: -1, k: 0, s: i * .25 }));
  assert.ok(P.some((p, i) => i && Math.abs(p.h - P[i - 1].h) > 6), 'the path crosses the seam'); P.s = 5; P.stop = true;
  const edge = { L: 40, pts: [10, 0, -30, 0], cumLen: [0, 40], w: 6, dx1: -1, dz1: 0 }, ag = { active: true, edge, motion: [10, 0, 0, 0, 0, 0, 0, Math.cos(P[0].h), Math.sin(P[0].h), 0, 0, 0], len: 4.7, wid: 1.9, spawnN: 1, sa: 0 };
  createTurns({ agents: [ag] }).follow(ag, P, edge); let worst = 0, far = 0, n = 0;
  for (let was = P[0].h; ag.yard && n < 900; n++) { ag.yard.drive(ag, ag.motion, 1 / 30); const now = Math.atan2(ag.motion[8], ag.motion[7]), turn = b => Math.abs(Math.atan2(Math.sin(now - b), Math.cos(now - b))); worst = Math.max(worst, turn(was)); far = Math.max(far, turn(Math.PI)); was = now; }
  assert.ok(!ag.yard, 'the reversing car arrives'); assert.ok(worst < .02 && far < .21, `backing past due west swings ${worst.toFixed(2)} rad in a frame, ${far.toFixed(2)} rad from the lane`);
}
console.log('[PASS] a car backing past due west turns the short way');

// 2. 실제 길 위: 아무 차도 한 프레임에 홱 돌지 않고, 돌아서는 차는 몇 초 안에 끝낸다
const X = 4994.5, Z = 6006.6, { traffic: T, st, run, tick } = await realTraffic([[X, Z]], 4, true); globalThis.__game.traffic = T;
st.pos.set(X, 0, Z); T.onTeleport(st.pos); for (let k = 0; k < 160; k++) { await tick(3); run(3); }
const last = new Map(), from = new Map(), took = [], swept = [], parted = []; let snaps = 0;
for (let i = 0; i < 30 * 60; i++) {
  run(1); if (i % 30 === 0) await tick(1);
  for (const a of T.agents) {
    if (!a.active || !a.edge) { last.delete(a); continue; } const m = a.motion, p = last.get(a);
    if (p && p[0] === a.spawnN && Math.abs(Math.atan2(Math.sin(m[9] - p[1]), Math.cos(m[9] - p[1]))) > .45) { snaps++; console.log('snap', a.kind, a.edge.id, m[4].toFixed(0), m[6].toFixed(0)); }
    last.set(a, [a.spawnN, m[9]]);
    if (a.yard?.by === 'turn') { if (from.get(a)?.Y !== a.yard) from.set(a, { i, Y: a.yard }); } else if (from.has(a)) { const { i: i0, Y } = from.get(a), t = (i - i0) / 30; took.push(t); (Y.P.some(p => p.d < 0) ? parted : swept).push(t); from.delete(a); }
  }
}
const mid = L => L.sort((a, b) => a - b)[L.length >> 1], S = T.dispatch.turns.stats; // 한 번에 도는 차(3초 안팎)와 골목 끝에서 앞뒤로 나누어 도는 차(11초 안팎)를 따로 잰다. 섞으면 골목에 차가 많은 날 가운뎃값이 뛴다
assert.ok(snaps <= 1, `${snaps} cars turned round within a frame (14 before)`);
assert.ok(took.length >= 5 && swept.length >= 3, `${took.length} turns, ${swept.length} in one sweep`); assert.ok(mid(swept) < 5, `one sweep takes ${mid(swept)?.toFixed(1)} s`); assert.ok(!parted.length || mid(parted) < 15, `forward and back takes ${mid(parted)?.toFixed(1)} s`);
assert.ok(!T.alleys.list.some(e => { const P = e.pts, n = P.length; return n > 4 && Math.hypot(P[n - 2] - P[n - 4], P[n - 1] - P[n - 3]) < 6 && (P[n - 2] - P[n - 4]) * (P[n - 4] - P[n - 6]) + (P[n - 1] - P[n - 3]) * (P[n - 3] - P[n - 5]) < 0; }), 'no alley folds back on itself at its end');
console.log(`[PASS] ${took.length} turns in 60 s, ${swept.length} in one sweep (${mid(swept).toFixed(1)} s), ${parted.length} forward and back (${mid(parted)?.toFixed(1)} s), ${snaps} snaps, ${S.crossed} went on across a split junction`);

// 3. 플레이어가 탄 차도 돈다: 뒷자리의 플레이어를 앞을 막은 사람으로 보면 영영 섰다 (탄 택시가 목적지 앞에서 멈춘 일)
let rode = 0;
for (let i = 0; i < 30 * 60 && rode < 3; i++) {
  run(1); const a = T.agents.find(q => q.active && q.yard?.by === 'turn' && q.len < 7 && q.yard.i < 3); if (!a) continue;
  const Y = a.yard, m = a.motion; let n = 0; for (; a.yard === Y && n < 30 * 40; n++) { st.pos.set(m[4] - m[7] * .9 - m[8] * .4, m[5], m[6] - m[8] * .9 + m[7] * .4); run(1); if (n % 30 === 0) await tick(1); }
  assert.ok(a.yard !== Y, `${a.kind} with the player aboard stands in its turn`); rode++;
}
assert.ok(rode, 'a car turned with the player aboard'); console.log(`[PASS] ${rode} cars turned with the player aboard`);
process.exit(0);
