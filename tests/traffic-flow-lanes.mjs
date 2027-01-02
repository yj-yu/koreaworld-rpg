// 큰길이 끊기지 않고, 차들이 차로를 고루 쓰며, 큰 사거리 한가운데서 다시 서지 않는다. node tests/traffic-flow-lanes.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import '../scripts/lib/han-river.mjs';
import { buildRoadGraph } from '../src/traffic/index.js';
import { mkEdge } from '../src/traffic/road-graph.js';
import { laneOffset } from '../src/traffic/lanes.js';
import { temperOf } from '../public/traffic-ext/driving.js';
import { createLaneChoice } from '../public/traffic-ext/lane-choice.js';
import { realTraffic } from './helpers/real-traffic.mjs';
let clock = 1e6; performance.now = () => clock += .02; // 기계 빠르기에 따라 결과가 달라지지 않게

// 1. 막다른 큰길: 나아갈 길이 없는 끝이 줄었고, 여의도역 남쪽 차도는 이어진다 (고치기 전에는 537곳)
const J = f => JSON.parse(fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8')), man = J('public/chunks/manifest.json'), tun = J('public/data/tunnel-roads.json');
const X = ['road-links', 'side-roads', 'turn-links'].map(n => J(`public/data/${n}.json`));
const G = buildRoadGraph(man.mapRoads.concat(tun, ...X.map(q => q.roads)), man.places, man.zones, man.mapOW + '0'.repeat(tun.length) + X.map(q => q.ow).join(''), man.mapW, man);
// At Hajung the one-way slip joins Changjeon-ro before the zebra.
// Use the existing left through the junction (NGII A2239C702233).
// A direct cubic from the merge crosses the island below the viaduct.
{
  const at = (x, z) => G.nodes.findIndex(n => Math.hypot(x - n[0], z - n[1]) < 1);
  const slip = at(-4162, 2392), merge = at(-4188, 2374), corner = at(-4160, 2321);
  const west = at(-4196, 2320), service = at(-4170, 2395);
  const linked = (a, b) => a >= 0 && b >= 0 && G.nodes[a][3].some(i => !G.edges[i].dead && G.edges[i].v === b);
  assert.ok(linked(slip, merge) && linked(merge, corner) && linked(corner, west));
  assert.ok(!linked(merge, west));
  assert.ok(linked(slip, service) && linked(service, slip), 'both ways along Changjeon-ro');
}

const ends = G.edges.filter(e => !e.dead && !e.ys && e.c <= 2 && e.u >= 0 && !G.nodes[e.v][3].some(i => G.edges[i].v !== e.u));
assert.ok(ends.length < 380, `${ends.length} main roads end nowhere`);
assert.ok(!ends.some(e => Math.hypot(e.pts.at(-2) + 4739, e.pts.at(-1) - 5007) < 12), 'the southbound road at Yeouido Station goes on');
console.log(`[PASS] 1. ${ends.length} main road ends left (537 before)`);

// 2. 직진 차는 줄이 짧은 옆 차로를 고르고, 뒤에서 빨리 오는 차 앞으로는 들어가지 않는다
const e = { L: 200, el: 1 }, car = (order, s, lane, v = 0) => ({ order, active: true, edge: e, lane, lo: lane * 3.4, len: 4.7, wid: 1.9, turn: 0, motion: [s, v, 0] });
const me = car(0, 60, 0, 8), queue = [1, 2, 3, 4].map(i => car(i, 185 - i * 7, 0)), agents = [me, ...queue], LC = createLaneChoice({ agents, laneCount: () => 3, laneOffset: (_, l) => l * 3.4 });
assert.equal(LC.want(me, e, 3, 140, 1), 1, 'the empty lane beside a queue of four'); assert.ok(LC.room(me, e, 1));
agents.push(car(9, 48, 1, 14)); LC.want(me, e, 3, 140, 9); assert.ok(!LC.room(me, e, 1), 'not in front of a faster car');
const alone = createLaneChoice({ agents: [me, queue[0]], laneCount: () => 3, laneOffset: (_, l) => l * 3.4 }); assert.equal(alone.want(me, e, 3, 140, 1), 0, 'one car is no reason to change');
console.log('[PASS] 2. the shorter queue, with room');

// 3. 강남역: 교차로에 들어선 차는 상자 안에서 오래 서지 않고, 네 차로 길의 입구를 나란히 지난다 (고치기 전에는 280대가 나란히 들어가고 3대가 45초 넘게 섰고 시속 15.2 km)
globalThis.__koopTrafficX = 1;
const P = [4377, 7606], { traffic: T, st, run, tick, overlap } = await realTraffic([P], 4, true); globalThis.__game.traffic = T;
st.pos.set(P[0], 40, P[1]); T.setSimTime(1000); T.onTeleport(st.pos); for (let k = 0; k < 160; k++) { await tick(2); run(8); }
const since = new Map(), stuck = new Set(), last = new Map(), prev = new Map(); let abreast = 0, n = 0, dist = 0;
for (let i = 0; i < 30 * 120; i++) {
  run(1); if (i % 30 === 0) await tick(1);
  for (const a of T.agents) if (a.active && a.edge && Math.hypot(a.motion[4] - P[0], a.motion[6] - P[1]) < 700) {
    n++; dist += a.motion[1];
    if (a.bx >= 0 && a.bxE !== a.edge && a.motion[1] < .3) { if (!since.has(a)) since.set(a, i); else if (i - since.get(a) > 30 * 45) stuck.add(a); } else since.delete(a);
    const p = last.get(a); if (p !== a.edge) prev.set(a, p);
    if (p && p !== a.edge && a.motion[0] < 3 && T.agents.some(o => o !== a && o.active && o.edge === a.edge && prev.get(o) === p && o.lane !== a.lane && Math.abs(o.motion[0] - a.motion[0]) < 6)) abreast++;
    last.set(a, a.edge);
  }
}
const kmh = dist / n * 3.6; console.log(`Gangnam Station: ${(n / 3600).toFixed(0)} cars, ${kmh.toFixed(1)} km/h, ${abreast} entered side by side, ${stuck.size} stood in the junction over 45 s`);
assert.ok(abreast > 350, `${abreast} cars entered side by side`); assert.ok(stuck.size <= 2, `${stuck.size} cars stuck inside junctions`); assert.ok(kmh > 13, `${kmh.toFixed(1)} km/h`);
console.log('[PASS] 3. lanes used side by side');

// 4. An ordinary car tends to drive just right of centre. A rushing cab
// draws level on that side. Replay the cab at the same relative position
// while the real driver, motion and clearance rules steer the other car.
{
  // Centre the fixture away from the junction traffic.
  const x = 3760, z = 4810;
  st.pos.set(x, 0, z - 50);
  const e = mkEdge(0, 0, 1, 2, 16, [x - 200, z, x + 200, z]);
  e.cr = e.cl = 8;
  const free = T.agents.filter(a => a.active && !a.cv && !a.br && !a.isBus && !a.hw && !a.ru && !a.sr && !a.em && !a.pursuit && !a.sch && !a.run);
  const car = free.find(a => a.kind !== 'taxi' && a.wid <= 2 && temperOf(T.agents, a).side > .14);
  const cab = free.find(a => a !== car && a.kind === 'taxi');
  assert.ok(car && cab, 'a right-leaning driver and a taxi');
  const centre = laneOffset(e, 0, car.wid, 200), beside = centre + (car.wid + cab.wid) / 2 + .04;
  function place(a, lane, lo, s) {
    Object.assign(a, { edge:e, lane, lo, lv:0, _le:e, cv:null, nx:null, nf:null, swT:0, turn:0, part:null,
      kb:0, hl:null, bp:null, br:null, shy:0, ru:a === cab, sr:a === cab, wild:a === cab });
    a.motion.set([s, 9, 0, 0, x - 200 + s, 0, z + lo, 1, 0]);
  }
  place(car, 0, centre, 200);
  for (let i = 0; i < 36; i++) {
    place(cab, 1, beside, car.motion[0] - 2);
    run(1);
    assert.ok(car.active && cab.active && car.edge === e && cab.edge === e, 'both vehicles stay on the test road');
    assert.ok(overlap(car, cab) <= 0, 'driver leans into the passing cab at step ' + i);
  }
  assert.ok(car.motion[0] > 203, 'the pair advances while leaving clearance');
  for (let i = 0; i < 36; i++) {
    place(cab, 1, beside, car.motion[0] - 16);
    run(1);
  }
  assert.ok(car.lo > centre + .1, 'driver resumes usual line when clear');
}
console.log('[PASS] 4. room for a passing cab');
process.exit(0);
