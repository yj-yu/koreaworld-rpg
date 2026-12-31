// 긴급차는 길가에 붙어 선다 (public/traffic-ext/kerb.js). node tests/emergency-kerb.mjs
//  1. 길 찾기: 앞이 비면 앞으로, 앞이 막히고 뒤가 비면 뒤로 붙고, 자리가 없으면 그대로 두고, 지나는 길에 차나 사람을 스치지 않는다
//  2. 실제 서울 길과 교통에서 구급차, 순찰차, 소방차를 부르면 대부분 길가에 붙어 서고 길 가운데 남지 않는다
//  3. 편도 4차로 안쪽에서 출동한 순찰차가 구급차 뒤로 붙어 선다
import assert from 'node:assert/strict';
import { createKerb, tuckPath } from '../public/traffic-ext/kerb.js';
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
  // A patrol has already stopped. A second slot gives the ambulance
  // space to roll the stretcher out. With only one slot the crew can
  // still get out and treat on foot.
  const patrol = [car(74)], two = s => s === 80 ? 0 : s === 85 ? 8 : Infinity;
  assert.equal(ends(way(patrol, [], { cost: two })).s, 80);
  assert.equal(ends(way(patrol, [], { cost: two, rear: 3.5 })).s, 85);
  assert.equal(ends(way(patrol, [], { cost: s => s === 80 ? 0 : Infinity, rear: 3.5 })).s, 80);
  assert.equal(ends(way([], [[76, 4, .3]], { cost: two, rear: 3.5 })).s, 85);
  console.log('[PASS] 1. finding a way to the kerb');
}

// A crew has stepped out halfway round a right turn. A person is
// standing in the original exit. There is space to finish the turn a
// little farther into this 5.2 m alley, unless the other side is busy.
{
  const person = [8.45, .8, .85];
  function enter(dots, cars = [], left = () => -1.35, bend = false) {
    let path;
    const c = { laneRight: () => 2.6, laneMin: (_, w, s) => left(s),
      sample: (_, q, out) => { out[0] = q[0]; out[1] = bend && q[0] > 7.5 ? (q[0] - 7.5) * .2 : 0; out[2] = 1; out[3] = 0; } };
    const k = createKerb(c, { bodies: () => cars, around: () => dots, follow: (_, p) => { path = p; } });
    const ag = { len: 4.8, wid: 1.9, motion: [1,0,0,0,3,0,1.4,.6,-.8], lo: 0, edge: { ly: {}, L: 42 },
      cv: [0,6, 7.5 - (7.5 - 4.275) * 15 / 6.5,-.3, 7.5,-.3, 7.5,1] };
    const run = { ag, kind: 'ambulance', x: person[0], z: person[1], o: { early: true, min: 4, along: -7 } };
    assert.ok(k.begin(run) && k.step(run, .1));
    return path;
  }
  const normal = enter([]), wide = enter([person]);
  assert.ok(normal && normal.some(p => p.s === 7.5 && p.z === -.3), 'keep the normal exit when it is clear');
  assert.ok(wide && wide.some(p => p.x > 7.5 && p.z < -1), 'clear the person before pulling over');
  assert.ok(Math.hypot(wide[0].x - 3, wide[0].z - 1.4, wide[0].tx - .6, wide[0].tz + .8) < 1e-6);
  assert.ok(wide.at(-1).z > 1.3, 'finish at the right kerb');
  for (const [i, p] of wide.entries()) {
    if (i && p.x < 8.1) {
      const a = wide[i-1], distance = Math.hypot(p.x - a.x, p.z - a.z);
      assert.ok(p.d > 0 && distance <= .301 && distance >= 5.39 * Math.hypot(p.tx - a.tx, p.tz - a.tz));
      assert.ok(p.z - 2.4 * Math.abs(p.tz) - .95 * Math.abs(p.tx) >= -2.6);
    }
    const x = person[0] - p.x, z = person[1] - p.z;
    assert.ok(Math.hypot(Math.max(0, Math.abs(x*p.tx + z*p.tz) - 2.4),
      Math.max(0, Math.abs(x*p.tz - z*p.tx) - .95)) >= person[2], 'keep the whole body clear');
  }
  assert.equal(enter([person, [8,-1,.85]]), undefined, 'wait for both pedestrians');
  assert.equal(enter([person], [[10,-1,-1,0,4.8,1.9]]), undefined, 'wait for oncoming traffic');
  assert.equal(enter([person], [], s => s > 5 && s < 7 ? -.95 : -1.35), undefined, 'the corner would clip a narrower road');
  assert.equal(enter([person], [], undefined, true), undefined, 'no wider entry into a bend');
  console.log('[PASS] Clear the corner, pedestrians and oncoming traffic');
}

let clock = 0; performance.now = () => clock += .01; let q = 7932; Math.random = () => (q = (q * 16807) % 2147483647) / 2147483647;
const SPOTS = [[1195, -782], [3970, -1722]], { traffic: T, st, run, tick, overlap } = await realTraffic(SPOTS, 3, true), { laneRight, laneCount } = await import('../src/traffic/lanes.js');
// Start the clock with the same streets, routes and emergency services on
// every machine. Otherwise loading them during the first drive changes
// which lanes are occupied, even with the same random seed.
await Promise.all([T.readyImpacts, T.readyBusStops, T.readyRoadNames, T.readyIntersections]);
const ready = () => T.alleys && T.dispatch?.rescue && T.dispatch?.roadside && T.dispatch.bases('fire').length;
for (let i = 0; i < 300 && !ready(); i++) await tick(20);
assert.ok(ready(), 'street graph, services and stations ready');
const off = a => Math.min(...[-.5, -.25, 0, .25, .5].map(k => laneRight(a.edge, Math.max(0, Math.min(a.edge.L, a.motion[0] + a.len * k))))) - a.wid / 2 - .3 - a.lo;
// If every driver arrives in the kerb lane, repeat both streets at another
// time. Each round must meet the original arrival and stopping limits.
const { kerb } = T.dispatch, { begin } = kerb, checked = new WeakSet();
kerb.begin = r => { checked.add(r); return begin(r); };
const initial = kerb.stats.tried;
for (const start of [1007.3, 1000, 1014.6]) {
  let came = 0, near = 0, mid = 0; const line = [];
  for (const [X, Z] of SPOTS) {
    st.pos.set(X, 0, Z); T.onTeleport(st.pos); T.setSimTime(start); run(340); for (let k = 0; k < 300 && !T.dispatch?.bases('fire').length; k++) { await tick(20); run(1); } for (let i = 0; i < 40; i++) { await tick(3); run(5); }
    const D = T.dispatch, R = [];
    for (const kind of ['ambulance', 'police', 'firetruck']) { let r = null; for (let k = 0; k < 40 && !r; k++) { r = D.call({ kind, x: X, z: Z, y: 0, along: kind === 'firetruck' ? 16 : kind === 'ambulance' ? -7 : 6, min: 4, reach: 170, early: kind !== 'firetruck' }); await tick(2); run(10); } if (r) R.push(r); }
    for (let t = 0; t < 240; t++) { run(30); await tick(1); if (R.every(r => r.state === 'there' && !r.tuck)) break; }
    for (const r of R) if (r.state === 'there') { // 외길 골목에서는 먼저 온 차들 뒤에 설 수밖에 없을 때가 있어 가운데 남는 차로 세지 않는다
      assert.ok(checked.has(r), r.kind + ' driver checked the kerb before stopping');
      const d = off(r.ag); came++; if (d < .75) near++; if (d > 2 && !r.ag.edge.ly) mid++; line.push(`${r.ag.kind} ${d.toFixed(2)} m`); if (process.env.SHOW) console.log(r.ag.kind, d.toFixed(2), 's', r.ag.motion[0].toFixed(0), 'of', r.ag.edge.L.toFixed(0), 'lo', r.ag.lo.toFixed(1), 'w', r.ag.edge.w, 'alley', r.ag.edge.ly?.k, 'mouth', r.ag.edge.dead); }
    for (const r of R) r.release();
    assert.ok(R.every(r => r.state === 'end' && !D.runs.includes(r)), 'release each dispatch before travelling');
  }
  console.log('from the kerb: ' + line.join(', '));
  assert.ok(came >= 4, 'they come: ' + came); assert.ok(near >= came - 1, `${near} of ${came} stand at the kerb`); assert.equal(mid, 0, 'none stays in the middle of the road');
  console.log(`[PASS] 2. ${near} of ${came} at the kerb`, JSON.stringify(T.dispatch.kerb.stats));
  if (kerb.stats.tried > initial) break;
}
kerb.begin = begin;
assert.ok(kerb.stats.tried > initial, 'at least one arriving driver had to move over');

// 3. Exercise the ambulance manoeuvre from a real through lane, even if
// another vehicle moved over in the two visits. As at a checkpoint, dispatch
// places a vehicle out of view. Its own driver then has to park it.
{
  const D = T.dispatch, c = D.open(x => x), point = [0, 0, 0, 0];
  const { tried, tucked } = D.kerb.stats;
  let van;
  for (const e of c.edges()) {
    if (e.dead || e.ys || e.ly || e.ring || e.cf || e.L < 80 || c.laneCount(e) < 2) continue;
    const s = e.L / 2;
    point[0] = s; c.sample(e, point, point);
    const [x, z] = point, d = Math.hypot(x - st.pos.x, z - st.pos.z);
    if (d < 310 || d > 680 || c.laneRight(e, s) - c.laneOffset(e, 0, 2, s) < 3.6 ||
        T.agents.some(a => a.active && Math.hypot(x - a.motion[4], z - a.motion[6]) < 35)) continue;
    van = D.post({ kind: 'ambulance', e, s, lane: 0 });
    if (van) break;
  }
  assert.ok(van && D.kerb.off(van.ag) > 1, 'ambulance stopped in an inner lane');
  assert.ok(D.kerb.begin(van));
  for (let i = 0; i < 20 * 30 && van.tuck; i++) run(1);
  assert.equal(van.state, 'there');
  assert.ok(D.kerb.stats.tried > tried, 'the ambulance had to move over');
  assert.ok(!van.tuck && D.kerb.stats.tucked > tucked && Math.abs(off(van.ag)) < .75, 'driver has moved the ambulance to the kerb');
  van.release({ home: false });
  assert.equal(van.state, 'end');
  console.log('[PASS] 3. ambulance from the inner lane to the kerb');
}

{ // 4. 두 번째 현장 남쪽 편도 4차로. 교통 통제 중이던 순찰차가 앞의 구급차 뒤로 붙는다.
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
  console.log(`[PASS] 4. patrol moved over in ${(frames / 30).toFixed(1)} s, closest gap ${closest.toFixed(2)} m, kerb ${off(a).toFixed(2)} m`, JSON.stringify(D.kerb.stats));
  patrol.release({ home: false });
  lead.release({ home: false });
}
process.exit(0);
