// 긴급차는 길가에 붙어 선다 (public/traffic-ext/kerb.js). node tests/emergency-kerb.mjs
//  1. 길 찾기: 앞이 비면 앞으로, 앞이 막히고 뒤가 비면 뒤로 붙고, 자리가 없으면 그대로 두고, 지나는 길에 차나 사람을 스치지 않는다
//  2. 실제 서울 길과 교통에서 구급차, 순찰차, 소방차를 부르면 대부분 길가에 붙어 서고 길 가운데 남지 않는다
//  3. 편도 4차로 안쪽에서 출동한 순찰차가 구급차 뒤로 붙어 선다
import assert from 'node:assert/strict';
import { tuckPath } from '../public/traffic-ext/kerb.js';
import { gap } from '../public/traffic-ext/bypass.js';
import { realTraffic } from './helpers/real-traffic.mjs';

{ // 1. 곧은 3차로, 길가에 붙은 자리는 lo 4, 지금은 가운데 차로(lo 1)
  const way = (cars = [], dots = [], o = {}) => tuckPath({ s: 60, lo: 1, len: 5.3, wid: 1.9, from: 5, to: 150, kerb: () => 4, inner: () => -3, at: s => [s, 0, 1, 0], cost: () => 0, cars, dots, ...o });
  const car = (s, lo = 4) => [s, lo, 1, 0, 4.7, 1.85], free = (P, cars) => P.every(p => cars.every(q => gap(p.x, p.z, p.tx, p.tz, 5.3, 1.9, ...q) > 0)), ends = P => P.at(-1);
  let P = way(); assert.ok(P && ends(P).d > 0 && ends(P).s > 60, 'an empty kerb: forward to it'); assert.ok(Math.abs(ends(P).z - 4) < .05 && Math.abs(ends(P).tz) < .02, 'and it stands straight along it');
  const front = [62, 68, 74, 80, 86, 92, 98, 104, 110].map(s => car(s)); P = way(front); assert.ok(P && ends(P).d < 0 && ends(P).s < 58 && free(P, front), 'a full kerb ahead: backs into the free one behind');
  const hole = [50, 56, 62, 82, 88, 94, 100, 106].map(s => car(s)).concat([car(38), car(44)]); P = way(hole); assert.ok(P && ends(P).s > 66 && ends(P).s < 78 && free(P, hole), 'into the one free place in the row');
  const row = []; for (let s = 30; s < 115; s += 6) row.push(car(s)); assert.equal(way(row), null, 'no free place: it stays');
  P = way([], [[70, 4, .3]]); assert.ok(!P || P.every(p => Math.hypot(p.x - 70, p.z - 4) > 1), 'never over somebody on the road');
  assert.equal(way([], [], { cost: () => Infinity }), null);
  console.log('[PASS] 1. finding a way to the kerb');
}

let clock = 0; performance.now = () => clock += .01; let q = 7932; Math.random = () => (q = (q * 16807) % 2147483647) / 2147483647;
const SPOTS = [[1195, -782], [3970, -1722]], { traffic: T, st, run, tick, overlap } = await realTraffic(SPOTS, 3, true), { laneRight, laneCount } = await import('../src/traffic/lanes.js');
const off = a => Math.min(...[-.5, -.25, 0, .25, .5].map(k => laneRight(a.edge, Math.max(0, Math.min(a.edge.L, a.motion[0] + a.len * k))))) - a.wid / 2 - .3 - a.lo;
let came = 0, near = 0, mid = 0, rounds = 0; const line = [];
// 모두 바로 길가에 서면 옮길 일이 없다. 그런 때는 다른 시각에 다시 불러 본다
for (const start of [1007.3, 1000, 1014.6]) { if (rounds && T.dispatch.kerb.stats.tried) break; rounds++; for (const [X, Z] of SPOTS) {
  st.pos.set(X, 0, Z); T.onTeleport(st.pos); T.setSimTime(start); run(340); for (let k = 0; k < 300 && !T.dispatch?.bases('fire').length; k++) { await tick(20); run(1); } for (let i = 0; i < 40; i++) { await tick(3); run(5); }
  const D = T.dispatch, R = [];
  for (const kind of ['ambulance', 'police', 'firetruck']) { let r = null; for (let k = 0; k < 40 && !r; k++) { r = D.call({ kind, x: X, z: Z, y: 0, along: kind === 'firetruck' ? 16 : kind === 'ambulance' ? -7 : 6, min: 4, reach: 170, early: kind !== 'firetruck' }); await tick(2); run(10); } if (r) R.push(r); }
  for (let t = 0; t < 240; t++) { run(30); await tick(1); if (R.every(r => r.state === 'there' && !r.tuck)) break; }
  for (const r of R) if (r.state === 'there') { // 외길 골목에서는 먼저 온 차들 뒤에 설 수밖에 없을 때가 있어 가운데 남는 차로 세지 않는다
    const d = off(r.ag); came++; if (d < .75) near++; if (d > 2 && !r.ag.edge.ly) mid++; line.push(`${r.ag.kind} ${d.toFixed(2)} m`); if (process.env.SHOW) console.log(r.ag.kind, d.toFixed(2), 's', r.ag.motion[0].toFixed(0), 'of', r.ag.edge.L.toFixed(0), 'lo', r.ag.lo.toFixed(1), 'w', r.ag.edge.w, 'alley', r.ag.edge.ly?.k, 'mouth', r.ag.edge.dead); }
  for (const r of R) D.release?.(r);
} }
console.log('from the kerb: ' + line.join(', '));
assert.ok(came >= 4, 'they come: ' + came); assert.ok(near >= came - rounds, `${near} of ${came} stand at the kerb`); assert.equal(mid, 0, 'none stays in the middle of the road');
assert.ok(T.dispatch.kerb.stats.tried > 0, 'and at least one had to move over');
console.log(`[PASS] 2. ${near} of ${came} at the kerb`, JSON.stringify(T.dispatch.kerb.stats));

{ // 3. 두 번째 현장 남쪽 편도 4차로. 교통 통제 중이던 순찰차가 앞의 구급차 뒤로 붙는다.
  // 3m 앞 신고라 멀리서부터 바깥 차로로 옮길 수 없다. 길 번호 대신 실제 구간의 시작점과 진행 방향으로 찾는다.
  const D = T.dispatch, e = T.graph.edges.find(e => !e.dead && !e.ys && e.L > 150 &&
    Math.hypot(e.pts[0] - 3997, e.pts[1] + 1050) < 6 && e.dz0 < -.95 && laneCount(e) >= 4);
  assert.ok(e, 'a multilane street south of the second call');
  const s = e.L / 2, lane = laneCount(e) - 1;
  const lead = D.post({ kind: 'ambulance', e, s: s + 17, lane });
  const patrol = D.post({ kind: 'police', e, s, lane: lane - 1 });
  assert.ok(lead && patrol, 'both posts fit on the road');
  const a = patrol.ag, m = a.motion, [x, z] = patrol.place(0, 3), { tried, tucked } = D.kerb.stats;
  assert.ok(off(a) > 2 && Math.abs(off(lead.ag)) < .75, 'the patrol starts one lane in from a parked ambulance');
  let pullingOver = false, stops = 0, closest = Infinity, step = 0, frames = 0;
  assert.ok(patrol.goTo({ x, z }, { onStop: () => stops++ }));
  for (; frames < 30 * 20 && patrol.state === 'drive'; frames++) {
    const x0 = m[4], z0 = m[6];
    run(1);
    pullingOver ||= !!patrol.tuck;
    step = Math.max(step, Math.hypot(m[4] - x0, m[6] - z0));
    for (const b of T.agents) if (b !== a && b.active && Math.abs(b.motion[5] - m[5]) < 2.5)
      closest = Math.min(closest, -overlap(a, b));
  }
  assert.equal(patrol.state, 'there');
  const parkedX = m[4], parkedZ = m[6];
  run(60);
  assert.equal(stops, 1);
  assert.ok(Math.hypot(m[4] - parkedX, m[6] - parkedZ) < .1, 'stays parked while the crew gets out');
  assert.ok(pullingOver && D.kerb.stats.tried > tried && D.kerb.stats.tucked > tucked, 'dispatch moves the patrol over');
  assert.ok(a.edge === e && lead.ag.active && lead.ag.edge === e &&
    m[0] < lead.ag.motion[0] && Math.abs(off(a)) < .75, 'the patrol parks behind the ambulance');
  assert.ok(Number.isFinite(closest) && closest > 0 && step < .35, 'no contact or jump on the way to the kerb');
  console.log(`[PASS] 3. patrol moved over in ${(frames / 30).toFixed(1)} s, closest gap ${closest.toFixed(2)} m, kerb ${off(a).toFixed(2)} m`, JSON.stringify(D.kerb.stats));
  patrol.release({ home: false });
  lead.release({ home: false });
}
process.exit(0);
