// 서울 골목에서 마주 선 차: 한 대가 비켜 갈 만한 데까지 물러나고, 골목 끝의 차는 들어설 차로만 비면 큰길로 나간다. node tests/alley-giveway.mjs
// Two cars that meet in a narrow alley: one backs up to where they can pass. A car turning right out of an alley waits only for its own lane.
import assert from 'node:assert/strict';
import { realTraffic } from './helpers/real-traffic.mjs';
let clock = 1e6; performance.now = () => clock += .02;
const X = 4994.5, Z = 6006.6, { traffic: T, st, run, tick, overlap } = await realTraffic([[X, Z]], 4, true);
document.getElementById = undefined; st.pos.set(X, 0, Z); T.onTeleport(st.pos); run(30);
for (let k = 0; k < 400 && !(T.alleys?.stats.builds && !T.alleys.busy && T.dispatch?.turns); k++) { await tick(5); run(4); }
await tick(50); run(30 * 20);
const A = T.alleys, plain = a => a.active && a.edge && !a.isBus && !a.police && !a.emg && !a.em && !a.home && !a.hw && !a.yard && !a.fz && !a.hl && a.kind !== 'garbage' && a.kind !== 'taxi' && a.len < 5.2 && a.wid < 2;
const on = e => T.agents.filter(a => a.active && (a.edge === e || a.nx === e && a.nf === a.edge));
function put(a, e, s) {
  const m = a.motion; Object.assign(a, { edge: e, _le: e, lane: 0, nf: null, nx: null, n2: null, n2e: null, n3: null, n3e: null, cv: null, yard: null, turn: 0, lo: NaN, lv: 0, respawn: 0, blockT: 0, swT: 0, stuckT: 0, bx: -1, sr: false, sq: null, goR: null, shiftE: null });
  a.spawnN++; m[0] = s; m[1] = 2; m[2] = 0;
}
const spare = far => T.agents.filter(a => plain(a) && !a.edge.ly && Math.hypot(a.motion[4] - X, a.motion[6] - Z) > far).slice(0, 2);

// 1. 좁은 골목 가운데에서 마주 선 두 차
const lanes = A.list.filter(e => !e.ly.k && !e.ly.svc && e.ly.out && e.ly.rev?.ly.out && e.id > e.ly.rev.id && e.ly.free < 4.5 && e.w > 5 && e.L > 60 && e.L < 130 && Math.hypot(e.mx - X, e.mz - Z) < 380);
let met = 0, passed = 0, touch = 0; const times = [];
for (const e of lanes) {
  if (met >= 8) break; const r = e.ly.rev; if (on(e).length || on(r).length) continue;
  const [a, b] = spare(150); if (!b) continue;
  put(a, e, e.L / 2 - 8); put(b, r, e.L / 2 - 8); const ka = a.spawnN, kb = b.spawnN; let t = 0, stood = 0;
  for (; t < 75; t += 1 / 30) {
    a.respawn = b.respawn = a.blockRecycle = b.blockRecycle = 0; // 보고 있는 차: 막혔다고 몰래 치우지 않는다
    run(1); if (!a.active || !b.active || a.spawnN !== ka || b.spawnN !== kb) break;
    if (overlap(a, b) > .3) touch++; if (a.motion[1] < .1 && b.motion[1] < .1) stood += 1 / 30;
    const p = a.motion, q = b.motion; if ((q[4] - p[4]) * p[7] + (q[6] - p[6]) * p[8] < 0 && (p[4] - q[4]) * q[7] + (p[6] - q[6]) * q[8] < 0 || Math.hypot(q[4] - p[4], q[6] - p[6]) > 40) break;
  }
  if (stood < 2) continue; // 옆이 비어 서지 않고 비켜 갔다
  met++; if (t < 60) passed++; times.push(t.toFixed(0));
}
console.log(`${passed} of ${met} pairs parted, after ${times.join(', ')} s, ${touch} overlapping frames, ${A.stats.gave} cars backed up`);
assert.ok(met >= 4, `${met} pairs met nose to nose`); assert.ok(passed >= met - 1, `${passed} of ${met} pairs part within a minute`);
assert.ok(A.stats.gave >= met / 2, 'one of them backs up'); assert.ok(touch < 10, `${touch} overlapping frames: nobody drives through the other`);

// 2. 신호 없는 골목 끝에서 오른쪽으로 나가는 차
const mouths = A.list.filter(e => !e.ly.k && !e.ly.svc && e.el < 0 && e.L > 30 && Math.hypot(e.mx - X, e.mz - Z) < 420).map(e => [e, (T.graph.nodes[e.v]?.[3] || []).map(i => T.graph.edges[i]).find(n => n.w > 14 && !n.dead && e.dx1 * n.dz0 - e.dz1 * n.dx0 > .8)]).filter(q => q[1]);
let out = 0, n = 0, worst = 0;
for (const [e, road] of mouths) {
  if (n >= 8) break; if (on(e).length || e.ly.rev && on(e.ly.rev).length) continue;
  const [a] = spare(150); if (!a) continue; put(a, e, e.L - 16); a.nf = e; a.nx = road; a.turn = 2; const k = a.spawnN; let t = 0;
  for (; t < 90 && a.active && a.spawnN === k && a.edge === e; t += 1 / 30) { a.respawn = a.blockRecycle = 0; run(1); }
  if (!a.active || a.spawnN !== k) continue; n++; if (t < 60) out++; worst = Math.max(worst, t);
}
console.log(`${out} of ${n} cars turned right onto the main road, slowest ${worst.toFixed(0)} s`);
assert.ok(n >= 4 && out >= n - 1, `${out} of ${n} cars leave the alley within a minute`);
console.log('[PASS] alley give way'); process.exit(0);
