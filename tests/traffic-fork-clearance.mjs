// 왕십리 급각 분기. traffic-drive와 같은 실제 청크, 정오 군중에 렌더 차종 제원을 적용한다.
// 1초 간격 검사는 정지 SUV를 관통한 18프레임을 놓칠 수 있어 30Hz로 양쪽 차체를 비교한다.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { setFleetSpecs } from '../src/fleet/specs.js';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { loadTrafficPack as loadFleetTrafficPack } from '../src/fleet/models.js';
import { createTrafficManager, turnOf } from '../src/traffic/index.js';
import { mkEdge, sampleEdgeAt } from '../src/traffic/road-graph.js';
import { laneOffset } from '../src/traffic/lanes.js';
import { createAutopilot } from '../public/traffic-ext/autopilot.js';
import { CHUNK_SIZE } from '../src/chunk-format.js';
import { createRealChunkReader } from './helpers/real-chunks.mjs';
import '../scripts/lib/world-static.mjs';
import '../scripts/lib/han-river.mjs';
globalThis.postMessage = (...a) => globalThis.self?.postMessage(...a);

const trafficMeta = JSON.parse(fs.readFileSync('public/data/traffic-meta.json', 'utf8'));
const worldStatic = JSON.parse(fs.readFileSync('public/data/world-static.json', 'utf8'));
const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8'));
const fmbBytes = fs.readFileSync('public/models/traffic-pack.fmb');
const glbBytes = fs.readFileSync('public/models/seoul-signal.glb');
const sigBytes = fs.readFileSync('public/data/seoul-signals.bin');
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);

// 실제 Near 청크(chunk-worker 출력) 도로: 차도 = c0~c5 선까지 거리 <= w/2, 보도 = 보도 리본이 있는 도로의 차도 밖 4m 띠.
// 지도 도로선(manifest.mapRoads, 교통 그래프의 근거)과 실제 그려진 차도는 폭,위치가 다른 곳이 많아 이것으로 잰다.
const CELL = 20;
const grid = new Map();
const chunkOf = await createRealChunkReader();
function loadSpot(x, z) {
  const tx0 = Math.floor(x / CHUNK_SIZE), tz0 = Math.floor(z / CHUNK_SIZE);
  for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
    const c = chunkOf(tx0 + dx, tz0 + dz);
    if (c) for (const r of c.roads) if (!r.bridge && r.c <= 5) for (let i = 1; i < r.pts.length; i++) {
      const sg = [r.pts[i - 1][0], r.pts[i - 1][1], r.pts[i][0], r.pts[i][1], r.w * 0.5, r.sidewalkRuns?.length ? 4 : 0], pad = sg[4] + sg[5];
      for (let gx = Math.floor((Math.min(sg[0], sg[2]) - pad) / CELL); gx <= Math.floor((Math.max(sg[0], sg[2]) + pad) / CELL); gx++)
        for (let gz = Math.floor((Math.min(sg[1], sg[3]) - pad) / CELL); gz <= Math.floor((Math.max(sg[1], sg[3]) + pad) / CELL); gz++) {
          const k = gx * 100003 + gz; let a = grid.get(k); if (!a) grid.set(k, a = []); a.push(sg);
        }
    }
  }
}
function classify(x, z) {
  const a = grid.get(Math.floor(x / CELL) * 100003 + Math.floor(z / CELL));
  let walk = false;
  if (a) for (const [ax, az, bx, bz, hw, sw] of a) {
    const dx = bx - ax, dz = bz - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    const d = Math.hypot(ax + dx * t - x, az + dz * t - z);
    if (d <= hw) return 1;
    if (d <= hw + sw) walk = true;
  }
  return walk ? 2 : 0;
}
const coll = {
  hasRoad: () => true,
  roadAt: (x, z) => (classify(x, z) ? 0 : -Infinity),
  sidewalkAt: (x, z) => (classify(x, z) === 2 ? 0.16 : -Infinity),
  kindAt: classify,
  push: () => null,
};

const origFetch = globalThis.fetch;
globalThis.fetch = async url => {
  const s = String(url);
  if (s.includes('traffic-pack.fmb')) return { ok: true, arrayBuffer: async () => ab(fmbBytes) };
  if (s.includes('seoul-signal.glb')) return { ok: true, arrayBuffer: async () => ab(glbBytes) };
  if (s.includes('seoul-signals.bin')) return { ok: true, arrayBuffer: async () => ab(sigBytes) };
  if (s.includes('traffic-meta.json')) return { ok: true, json: async () => trafficMeta };
  return { ok: false, status: 404 };
};

try {
  setTrafficMeta(trafficMeta);
  setFleetSpecs(worldStatic.fleetSpecs);
  await loadFleetTrafficPack('models/traffic-pack.fmb');
  globalThis.__game = { env: { tod: 'noon' }, weekday: 0 };
  const st = { pos: new THREE.Vector3(), mode: 'walk', yaw: 0, vy: 0, onGround: true };
  const traffic = createTrafficManager({ scene: new THREE.Scene(), manifest, heightAt: () => 0, coverAt: () => 0, coll, st, busLines: worldStatic.busLines });
  await traffic.readySignals;
  // 고속터미널 지상 차로는 고가와 시점만 공유한다. 두 청크의
  // 지상 진행 방향과 실제 폭을 지키고 역방향 복제 간선을 만들지 않는다.
  const start = (x,z) => manifest.mapRoads.findIndex(p =>
    p[2]===2180 && p[3]===7045 && p.at(-2)===x && p.at(-1)===z);
  const layer = (x,z) => {
    const index = start(x,z);
    assert.ok(index >= 0);
    return traffic.graph.edges.filter(e => e.ri === index);
  };
  const ground = layer(2085,6885), raised = layer(1939,6561);
  assert.equal(ground.length,1);
  assert.equal(ground[0].w,11);
  assert.deepEqual(Array.from(ground[0].pts),[2180,7045,2176,7019,2172,7012,2085,6885]);
  assert.equal(raised.length,2);
  assert.ok(raised.every(e => e.w===18));
  const { x, z } = manifest.places.find(q => q.name === '왕십리');
  st.pos.set(x, 0, z);
  loadSpot(x, z);
  traffic.onTeleport?.(st.pos);
  // 택시의 정차와 재출발을 같은 조건에서 재현한다.
  const crowd = [];
  for (let i = 0; crowd.length < 120 && i < 40000; i++) {
    const cx = x + (((i * 7919) % 500) - 250), cz = z + (((i * 104729) % 497) - 248);
    if (classify(cx, cz) === 2) crowd.push({ x: cx, y: 0, z: cz, isCrowd: true });
  }
  const npc = { active: [], crowd };
  // 간선 번호는 다른 지역 도로 변경으로도 달라진다. 북측, 남측, 서측 일방 진입로의 좌표를 고정한다.
  const approaches = [[5073, 548], [5052, 630], [5035, 562]].map(([ax, az]) => {
    const road = traffic.graph.edges.find(({ pts }) =>
      pts[0] === ax && pts[1] === az && pts.at(-2) === 5068 && pts.at(-1) === 590);
    assert.ok(road?.ow, 'Missing one-way fork at ' + [ax, az]);
    return { road, passed: new Set(), encounters: 0 };
  });
  // Track all arms, including a nearly straight handoff from the southeast.
  // The bumper check alone missed stopped vehicles snapping to a new lane.
  const previous = new Map(), hub = approaches[0].road.v;
  let samples = 0, traversals = 0, jump = 0, slide = 0;
  for (let k = 0; k < 3000; k++) {
    traffic.update(1 / 30, st.pos, null, npc);
    for (const c of crowd) if (c.st && c.wt > 0) {
      const d = Math.hypot(c.st.x - c.x, c.st.z - c.z), s = Math.min(d, 1.4 / 30);
      if (d > 0.01) {
        c.x += (c.st.x - c.x) / d * s;
        c.z += (c.st.z - c.z) / d * s;
      }
      c.wt -= 1 / 30;
    }

    const cars = traffic.agents.filter(a => a.active && a.edge && Math.hypot(a.motion[4] - 5068, a.motion[6] - 590) < 30);
    for (const a of cars) {
      const prev = previous.get(a), m = a.motion;
      if (prev?.frame === k-1 && prev.spawn === a.spawnN && prev.edge.v === hub &&
          (a.edge === prev.edge || a.edge.u === hub)) {
        const ds = Math.hypot(m[4]-prev.x, m[6]-prev.z);
        jump = Math.max(jump, ds - Math.max(m[1],prev.speed)/30);
        if (m[1] < .1 && prev.speed < .1) slide = Math.max(slide, ds);
        samples++;
        if (a.edge !== prev.edge) traversals++;
      }
      previous.set(a, { frame:k, spawn:a.spawnN, edge:a.edge, x:m[4], z:m[6], speed:m[1] });
      const entry = approaches.find(p => p.road === a.edge);
      if (!entry) continue;
      for (const b of cars) {
        if (b.edge.u !== a.edge.v || b.edge.v === a.edge.u) continue;
        const dx = b.motion[4] - a.motion[4], dz = b.motion[6] - a.motion[6];
        if (dx * dx + dz * dz > 15 * 15) continue;
        entry.encounters++;
        if (b.motion[0] > 10) entry.passed.add(b);
        const gap = Math.max(clearance(a, b, dx, dz), clearance(b, a, dx, dz));
        assert.ok(gap >= 0, 'frame ' + k + ' ' + a.kind + '/' + b.kind + ' overlap ' + -gap);
      }
    }
  }
  console.log('Wangsimni approach and seam', {samples, traversals, jump, slide});
  assert.ok(samples > 6000 && traversals >= 20 && jump < .5 && slide < .1);
  for (const {road, passed, encounters} of approaches) {
    console.log('Wangsimni 3000 frames, approach', road.id, 'encounters', encounters, 'passing cars', passed.size);
    assert.ok(encounters > 0 && passed.size > 0, 'No opposing vehicles traversed the fork');
    if (road.pts[0] === 5035) assert.ok(road.forkEnd > 0, 'Exit must narrow through the fork');
    else assert.ok(road.sr > 20 && road.sr < road.L, 'Stop line must clear the opposing exit');
  }
  // 20곳 연속 주행의 왕십리 660번째 프레임. 버스 중심이 아직 서측
  // 연결로 위에 있을 때 남측 진입 차가 버스 앞부분에 양보해야 한다.
  {
    const incoming = approaches[1].road, west = approaches[2].road;
    const exit = traffic.graph.edges[incoming.forkExit];
    const left = traffic.graph.nodes[incoming.v][3].map(i => traffic.graph.edges[i])
      .find(e => e.pts.at(-2) === 5046 && e.pts.at(-1) === 557);
    assert.ok(left && exit);
    assert.equal(turnOf(incoming,exit), 1, 'Do not use the reverse fork for a through movement');
    const bus = traffic.agents.find(a => a.kind === 'greenBus');
    const truck = traffic.agents.find(a => a.kind === 'firetruck');
    const place = (a, e, nx, lane, turn, lo, motion) => {
      Object.assign(a, { active:true, edge:e, nf:e, rc:e, nx, n2:null, n2e:null, lane, turn, lo,
        cv:null, swT:0, blockT:0, rw:0, bx:e.el, bt:0, sr:a===truck });
      a.motion.set(motion);
    };
    for (const a of traffic.agents) a.active = false;
    place(bus, west, exit, 3, 2, 3.75, [40.48,4.11,0,5,5061.55,0,591.28,.69,.73]);
    place(truck, incoming, left, 0, 1, -3.13, [28,7.96,0,5,5064.87,0,607.93,0,-1]);
    traffic.update(1/30, st.pos, null, npc);
    assert.ok(bus.cv && bus.edge === west && bus.nx === exit);
    const v = truck.motion[1];
    traffic.update(1/30, st.pos, null, npc);
    assert.ok(truck._who === 0 && truck._wr === bus && truck.motion[1] < v,
      'Opposing vehicle must brake before the turning bus changes edges');

    // 출구의 우측 차로를 달리는 버스가 옆 진입로의 폭까지 쓰지 않아야 한다.
    place(bus, exit, null, 3, 0, NaN, [22,4.1,0,5,5070,0,613,.31,.95]);
    traffic.update(1/30, st.pos, null, npc);
    assert.ok(bus.active && bus.edge === exit && bus.lo > 0 && bus.lo + bus.wid/2 <= exit.w/2,
      'The turning bus must stay on its own carriageway past the bend');

    // 왕십리 서쪽 진입로에서 왼쪽으로 가는 승용차와 두 차로 건너
    // 오른쪽으로 가는 버스. 버스 정차 때문에 승용차의 회전이 늦어지면
    // 뒤에 있는 차가 맞은편의 출구를 막는다.
    const car = traffic.agents.find(a => a.kind === 'sedan_l');
    const exitTo = (x,z) => traffic.graph.nodes[west.v][3].map(i => traffic.graph.edges[i])
      .find(e => e.pts.at(-2) === x && e.pts.at(-1) === z);
    const turnLeft = exitTo(5089,557), turnRight = exitTo(5088,635);
    assert.ok(turnLeft && turnRight && car);
    function passBus(dwell) {
      for (const a of traffic.agents) a.active = false;
      place(bus, west, turnRight, 3, 2, 3.814, [26.408,0,dwell,dwell+4,5050.825,0,584.104,.782,.623]);
      place(car, west, turnLeft, 1, 1, 1.222, [32.661,4.853,0,0,5057.899,0,585.363,.839,.544]);
      bus._dw = dwell; bus.lv = 0; car.lv = 1.05;
      let gap=Infinity;
      for (let k=0;k<8;k++) {
        traffic.update(1/30,st.pos,null,npc);
        const dx=car.motion[4]-bus.motion[4], dz=car.motion[6]-bus.motion[6];
        gap=Math.min(gap,Math.max(clearance(car,bus,-dx,-dz), clearance(bus,car,dx,dz)));
      }
      assert.ok(car.active && bus.active && gap>.2 && car.motion[0]>33.5 && car.nx===turnLeft && bus.nx===turnRight);
      if (dwell) assert.ok(bus.motion[2]>0);
      return car.lo;
    }
    assert.ok(Math.abs(passBus(0)-passBus(2)) < .01, 'The bus two lanes away must not delay a separate turn');
  }
  // 왕십리에서 초록불에 함께 출발한 버스(북측 진입, 우회전)와 해치백(남측 진입, 좌회전). 상자 안에서야 서로를 알아채면
  // 코를 맞대고 서고, 순번이 앞선 해치백이 버스를 뚫고 지나갔다(가장 깊이 2.3m). 버스가 정지선 앞에서 먼저 양보해야 한다.
  {
    const north = approaches[0].road, south = approaches[1].road, exits = traffic.graph.nodes[north.v][3].map(i => traffic.graph.edges[i]);
    const left = exits.find(e => e.id === north.forkExit), right = exits.find(e => turnOf(north, e) === 2 && e !== left && e.id !== south.forkExit && e.v !== north.u);
    assert.ok(left && right, 'The turning pair needs both exits');
    const bus = traffic.agents.find(a => a.kind === 'blueBus'), hatch = traffic.agents.find(a => a.kind === 'hatch');
    for (const a of traffic.agents) a.active = false;
    const put = (a, e, nx, lane, turn, lo, bt, motion) => {
      Object.assign(a, { active: true, edge: e, nf: e, rc: e, nx, n2: null, n2e: null, lane, turn, lo, cv: null, swT: 0, blockT: 0, rw: 0, bx: e.el, bt, sr: false, goR: null, _wr: null, _who: -1 });
      a.motion.set(motion);
    };
    put(bus, north, right, 2, 2, 3.68, 1, [17.39, 2.65, 0, 5, 5065.27, 0, 564.42, -.12, .99]);
    put(hatch, south, left, 0, 1, .23, 1.1, [19.46, 4.39, 0, 5, 5065.37, 0, 615.83, .59, -.81]);
    let gap = Infinity, passed = 0;
    for (let k = 0; k < 450; k++) {
      for (const a of traffic.agents) if (a !== bus && a !== hatch) a.active = false;
      traffic.update(1 / 30, st.pos, null, npc);
      if (!bus.active || !hatch.active) break;
      const dx = hatch.motion[4] - bus.motion[4], dz = hatch.motion[6] - bus.motion[6];
      gap = Math.min(gap, Math.max(clearance(bus, hatch, dx, dz), clearance(hatch, bus, -dx, -dz)));
      if (hatch.edge === left && hatch.motion[0] > 20) { passed = k; break; }
    }
    console.log('Wangsimni left turn past a waiting bus', { exit: right.id, gap, passed });
    assert.ok(gap > .3 && passed, 'The bus must wait at its line until the left turn is clear, gap ' + gap);
  }
  // 노량진 두 고가 진출입로는 7.5m 상판에 있고 지상 보도와 높이가 다르다.
  for (const [x,z,bx,bz] of [[-3590,5608,-3348,5636],[-3228,5616,-2943,5455]]) {
    const ramp = traffic.graph.edges.find(e => e.pts[0]===x && e.pts[1]===z &&
      e.pts.at(-2)===bx && e.pts.at(-1)===bz);
    assert.ok(ramp && ramp.w===7.5 && ramp.cr===3.75 && ramp.cl===3.75);
  }
  // 신림 급각 우회전. 두 트럭이 같은 정지선에서 출발할 때 간선이 바뀌는
  // 순간의 좌표 이동과 두 차체의 실제 모서리 간격을 30 Hz로 검사한다.
  {
    const road = traffic.graph.edges.find(e => e.pts[0] === -4482 && e.pts[1] === 9227 && e.pts.at(-2) === -4532);
    const exit = traffic.graph.nodes[road.v][3].map(i=>traffic.graph.edges[i]).find(e=>e.dx0>.98);
    st.pos.set(-4525,0,9182);
    loadSpot(st.pos.x,st.pos.z);
    traffic.onTeleport(st.pos);
    traffic.setSimTime(526.7);
    for (const a of traffic.agents) a.active = false;
    const pair = ['truck','garbage'].map((kind,i) => {
      const a = traffic.agents.find(q => q.kind === kind && q.slot === (i ? 0 : 2));
      Object.assign(a, {active:true,edge:road,nf:road,nx:exit,rc:road,n2:null,n2e:null,lane:1,turn:2,
        lo:2.38,cv:null,swT:0,blockT:0,rw:0,bx:-1,bt:1e9,sr:false,respawn:0,blockRecycle:0});
      a.motion.set(i ? [45.02,.51,0,5,-4512.49,0,9193.79,-.714,-.7] :
        [52.23,3.72,0,5,-4517.64,0,9188.75,-.714,-.7]);
      return a;
    });
    const [a,b] = pair, passed = new Set();
    let step = 0, gap = Infinity;
    // 20초: 트럭과 청소차 발진 가속도 1.3 m/s²(추정)에 급각 우회전 곡선 속도 시속 14 km(곡률로 잰 상한)로 둘째 차가 출구 20 m에 닿는 데 18초쯤 걸린다.
    for(let k=0;k<600 && passed.size<2;k++) {
      const prev = pair.map(q=>[q.motion[4],q.motion[6]]);
      traffic.update(1/30,st.pos,null);
      for(const [i,q] of pair.entries()) {
        const m = q.motion;
        step = Math.max(step,Math.hypot(m[4]-prev[i][0],m[6]-prev[i][1]));
        if(q.edge===exit && m[0]>=20) passed.add(q);
      }
      const dx = b.motion[4]-a.motion[4], dz = b.motion[6]-a.motion[6];
      gap = Math.min(gap,Math.max(clearance(a,b,dx,dz),clearance(b,a,dx,dz)));
    }
    console.log('Sillim turn', {step,gap,passed:passed.size});
    assert.ok(step < 1 && gap>=0 && passed.size===2);
  }
  // 20곳 연속 주행 중 청량리 655번째 프레임. 승객 바로 옆 차로에
  // 긴 버스가 정차했다. 나란히 달리던 택시가 연석으로 순간이동하면 안 된다.
  {
    const road = traffic.graph.edges.find(e => e.pts[0]===6088 && e.pts[1]===-1672 && e.pts.at(-2)===6029 && e.pts.at(-1)===-1612);
    assert.ok(road);
    const exit = traffic.graph.nodes[road.v][3].map(i=>traffic.graph.edges[i]).find(e=>e.dx0<0 && e.dz0>0);
    assert.ok(exit);
    st.pos.set(6071,0,-1520);
    loadSpot(st.pos.x,st.pos.z);
    traffic.onTeleport(st.pos);
    const taxi = traffic.agents.find(a=>a.kind==='taxi' && a.slot===8);
    const bus = traffic.agents.find(a=>a.kind==='greenBus' && a.slot===5);
    for (const blocked of [true,false]) {
      for (const a of traffic.agents) a.active = false;
      for (const a of [taxi,bus]) Object.assign(a, {active:true,edge:road,nf:road,nx:exit,rc:road,n2:null,n2e:null,
        lane:a===taxi?0:2,lo:a===taxi?1.68:8.34,turn:0,hc:0,hl:null,cv:null,swT:0,blockT:0,rw:0,bx:-1,bt:1e9,sr:false,respawn:0,blockRecycle:0});
      bus.active = blocked;
      taxi.motion.set([16.10,5.75,0,5,6075.30,0,-1661.96,-.716,.698]);
      bus.motion.set([18.78,0,5,5,6068.73,0,-1664.85,-.716,.698]);
      const rider = { x:6053, y:0, z:-1656, isCrowd:true };
      assert.equal(classify(rider.x,rider.z),2);
      let gap = Infinity, step = 0;
      for (let k=0;k<30;k++) {
        traffic.setSimTime(412+k/30);
        const before = taxi.lo;
        traffic.update(1/30,st.pos,null,{active:[],crowd:[rider]});
        step = Math.max(step,Math.abs(taxi.lo-before));
        if (!blocked) continue;
        const dx = bus.motion[4]-taxi.motion[4], dz = bus.motion[6]-taxi.motion[6];
        gap = Math.min(gap,Math.max(clearance(taxi,bus,dx,dz),clearance(bus,taxi,dx,dz)));
      }
      if (blocked) console.log('Cheongnyangni hail', {step,gap});
      // 비어 있으면 같은 승객을 태우러 가되 횡이동은 최대 1.8 m/s다.
      assert.ok(taxi.active && taxi.motion[0]>19 && step<=1.8/30+1e-6);
      if (blocked) assert.ok(bus.active && gap>=0 && !taxi.hl);
      else {
        assert.ok(taxi.hl?.a===rider && taxi.lo>3);
        // 다음 교차로가 좌회전이어도 승차 중에는 안쪽 차로로 복귀하지 않는다.
        taxi.turn = 1;
        taxi.sigT = 1.2;
        traffic.update(1/30,st.pos,null,{active:[],crowd:[rider]});
        assert.ok(taxi.hl?.a===rider && taxi.lane===2 && taxi.lo>3);
        // 다른 택시가 승객을 태우거나 호출이 취소되어도 차로를 건너뛰지 않는다.
        const at = taxi.lo;
        rider.ab = 1;
        traffic.update(1/30,st.pos,null,{active:[],crowd:[rider]});
        assert.ok(!taxi.hl && Math.abs(taxi.lo-at)<=1.8/30+1e-6);
      }
    }
  }
  // 고속터미널. 분리도로 안쪽 차로에서 대기하는 SUV와 맞은편에서
  // 양방향 도로로 갈라져 나가는 SUV의 모서리를 매 프레임 비교한다.
  {
    const {edges,nodes} = traffic.graph;
    const arm = (x,z) => edges.find(e => e.pts[0]===x && e.pts[1]===z && e.pts.at(-2)===2524 && e.pts.at(-1)===7005);
    const road = arm(2309,7129), up = arm(2728,6902);
    const exits = nodes[road.v][3].map(id=>edges[id]);
    const main = exits.find(e=>e.v===up.u), branch = exits.find(e=>e.pts.at(-2)===2461 && e.pts.at(-1)===7038);
    assert.ok(road.sep && branch && main);
    const [a,b,c] = [['suv',2],['suv_mid',1],['sedan',7]].map(([kind,slot]) =>
      traffic.agents.find(q=>q.kind===kind && q.slot===slot));
    const station = manifest.places.find(q=>q.name==='고속터미널');
    st.pos.set(station.x,0,station.z);
    loadSpot(st.pos.x,st.pos.z);
    traffic.onTeleport(st.pos);
    const place = (q,edge,nx,lane,lo,motion) => {
      Object.assign(q,{active:true,edge,nx,nf:edge,rc:edge,n2:null,n2e:null,lane,turn:0,lo,swT:0,bx:-1,bt:1e9,
        cv:null,respawn:0,blockRecycle:0,sr:false,rw:0,hl:null,blockT:0,_pz:NaN,otE:null,otT:0});
      q.motion.set(motion);
    };
    for (const adjacent of [false,true]) {
      for (const q of traffic.agents) q.active = false;
      place(a,road,main,0,-4.1,[246.6,0,0,5,2519.2,0,7003.7,.76,-.65]);
      // 첫 프레임에 정차 차체를 실제 연석에 맞춘 다음 접근 차량을 투입한다.
      traffic.setSimTime(351.8-1/30);
      traffic.update(1/30,st.pos,null);
      place(b,up,branch,1,5,[227.62,14.7,0,5,2522.55,0,7000.12,-.89,.45]);
      if (adjacent) place(c,road,main,2,3.5,[238,8,0,5,2517.6,0,7015.1,.76,-.65]);
      let gap = Infinity, side = Infinity, step = 0;
      const measure = (p,q) => {
        const dx=q.motion[4]-p.motion[4], dz=q.motion[6]-p.motion[6];
        return Math.max(clearance(p,q,dx,dz),clearance(q,p,dx,dz));
      };
      // 2초에서 3초로 늘림: 서 있던 차가 출발 반응 뒤 발진 가속도 2.6 m/s²(추정)로 갈림길을 넘는 데 2.6초쯤 걸린다.
      for (let k=0;k<90;k++) {
        const x = c.motion[4], z = c.motion[6];
        traffic.setSimTime(351.8+k/30);
        traffic.update(1/30,st.pos,null);
        gap = Math.min(gap,measure(a,b));
        if (adjacent) {
          side = Math.min(side,measure(a,c),measure(b,c));
          if (k) step = Math.max(step, Math.hypot(c.motion[4]-x, c.motion[6]-z));
        }
      }
      console.log('Express terminal fork', {adjacent,gap,side:adjacent ? side : null, step});
      assert.ok(a.active && b.active && a.edge===main && b.edge===branch && b.motion[0]>20 && gap>=0);
      if (adjacent) assert.ok(c.active && c.edge===main && side>=0 && step<.75);
    }

    // 옆길과 붙어 넓어 보이는 노면이 끝날 때 바깥 차로 택시의 네 모서리를 확인한다.
    const west = edges.find(e=>e.pts[0]===2333 && e.pts[1]===7089 && e.pts.at(-2)===2200 && e.pts.at(-1)===7075);
    const next = nodes[west.v][3].map(id=>edges[id]).find(e=>e.dx0<0 && e.v!==west.u);
    const taxi = traffic.agents.find(q=>q.kind==='taxi' && !q.slot);
    for (const q of traffic.agents) q.active = false;
    place(taxi,west,next,3,7.79,[38.14,14.5,0,5,2294.11,0,7087.25,-.99,.16]);
    let outside = 0;
    for (let k=0;k<120 && taxi.motion[0]<70;k++) {
      traffic.setSimTime(347.33+k/30);
      traffic.update(1/30,st.pos,null);
      const m=taxi.motion;
      for (const u of [-.45,.45]) for (const v of [-.5,.5]) {
        const x=m[4]+m[7]*taxi.len*u+m[8]*taxi.wid*v, z=m[6]+m[8]*taxi.len*u-m[7]*taxi.wid*v;
        if (classify(x,z)!==1) outside++;
      }
    }
    console.log('Express terminal taxi', {outside,s:taxi.motion[0]});
    assert.ok(taxi.active && taxi.edge===west && taxi.motion[0]>=70 && outside===0);
  }
  // 서울역 두 갈림길. 실차 주행 표본에서 신호 대기 중인 택시와 직진 트럭, 나란히 좌회전하는 승용차를 복원한다.
  {
    const {edges} = traffic.graph;
    const road = (x,z,X,Z) => edges.find(e=>e.pts[0]===x && e.pts[1]===z && e.pts.at(-2)===X && e.pts.at(-1)===Z);
    const station = manifest.places.find(q=>q.name==='서울');
    st.pos.set(station.x,0,station.z);
    loadSpot(st.pos.x,st.pos.z);
    traffic.onTeleport(st.pos);
    for (const q of traffic.agents) { q.active=false; q.spT=Infinity; }
    const place = (kind,slot,edge,nx,lane,lo,turn,motion) => {
      const q=traffic.agents.find(a=>a.kind===kind && a.slot===slot);
      Object.assign(q,{active:true,edge,nx,nf:edge,rc:edge,n2:null,n2e:null,lane,turn,lo,hc:90,swT:0,bx:-1,bt:1e9,
        cv:null,respawn:0,blockRecycle:0,sr:false,rw:0,hl:null,blockT:0,_pz:NaN,otE:null,otT:0,sigT:0});
      q.motion.set(motion);
      return q;
    };
    const measure = (a,b) => {
      const dx=b.motion[4]-a.motion[4], dz=b.motion[6]-a.motion[6];
      return Math.max(clearance(a,b,dx,dz),clearance(b,a,dx,dz));
    };
    const outsideCorners = (q, fraction=.45) => {
      const m=q.motion;
      let bad=0;
      for (const u of [-fraction,fraction]) for (const v of [-.5,.5]) {
        const x=m[4]+m[7]*q.len*u+m[8]*q.wid*v, z=m[6]+m[8]*q.len*u-m[7]*q.wid*v;
        if (classify(x,z)!==1) bad++;
      }
      return bad;
    };
    const approach=road(-549,993,-485,1052), straight=road(-485,1052,-470,1055);
    const fork=road(-485,1052,-491,1078), out=road(-491,1078,-489,1280);
    const taxi=place('taxi',9,fork,out,2,2.88,0,[7.83,0,0,5,-489.56,0,1058.98,-.225,.974]);
    const truck=place('truck',3,approach,straight,3,6.78,0,[68.33,0,0,5,-504.29,0,1046.20,.81,.59]);
    const bend=road(-469,1357,-441,1376), exit=road(-441,1376,-432,1341);
    const a=place('sedan',3,bend,exit,1,-2.53,1,[21.15,8.89,0,5,-451.57,0,1367.89,.89,.45]);
    const b=place('sedan',4,bend,exit,0,-6.84,1,[25.75,7.45,0,5,-445.97,0,1365.87,.91,.42]);
    // 이미 정지선을 지난 두 차의 진입 순서를 재현한다.
    a.bx=b.bx=bend.el; a.bt=188.467; b.bt=187.9;
    let gap=Infinity, side=Infinity, step=0, outside=0;
    const cars=[a,b,truck];
    for (let k=0;k<240;k++) {
      const prev=cars.map(q=>[q.motion[4],q.motion[6]]);
      traffic.setSimTime(189+k/30);
      traffic.update(1/30,st.pos,null);
      gap=Math.min(gap,measure(taxi,truck));
      side=Math.min(side,measure(a,b));
      for (const [i,q] of cars.entries()) {
        const m=q.motion;
        // 처음에는 저장된 좌표에서 현재 회전 곡선상의 위치를 다시 구한다.
        if (k) step=Math.max(step,Math.hypot(m[4]-prev[i][0],m[6]-prev[i][1]));
        outside+=outsideCorners(q);
      }
    }
    console.log('Seoul station fork', {gap,side,step,outside});
    assert.ok([taxi,truck,a,b].every(q=>q.active) && outside===0 && step<.6);
    assert.ok(taxi.edge===fork && taxi.motion[1]===0 && truck.edge===approach && truck.motion[0]>75 && truck.motion[1]<.3 && gap>=0);
    assert.ok(a.edge===exit && b.edge===exit && a.lane===1 && b.lane===0 && side>=0);

    // 막고 있던 차체가 사라진 뒤에는 직진 차량이 교차로로 나아가야 한다.
    taxi.active=false;
    // 4초에서 8초로 늘림: 서 있던 트럭이 발진 가속도 1.3 m/s²(추정)로 교차로에 들어서기까지 시간이 더 걸린다.
    for (let k=0;k<240 && truck.edge===approach;k++) {
      traffic.setSimTime(197+k/30);
      traffic.update(1/30,st.pos,null);
    }
    assert.ok(truck.active && truck.edge===straight);

    // 길가에 다른 도로가 겹친 곳에서 안쪽 차로의 경찰차와 바깥 차로의 트럭이 보도를 타지 않아야 한다.
    const arc=road(-433,1192,-378,1126), spur=road(-437,1116,-450,1072);
    for (const [edge,kind,slot,lane,lo,motion,start,end] of [
      [arc,'police',1,0,-6.96,[31,15,0,5,-432.69,0,1160.23,.23,-.97],199,70],
      [spur,'truck',1,3,5.54,[16,9,0,5,-436.21,0,1099.09,-.28,-.96],187,25.8],
    ]) {
      for (const q of traffic.agents) q.active=false;
      const next=traffic.graph.nodes[edge.v][3].map(id=>edges[id]).find(e=>e.v!==edge.u);
      const car=place(kind,slot,edge,next,lane,lo,0,motion);
      let bad=0, samples=0;
      for (let k=0;k<150 && car.motion[0]<end;k++) {
        traffic.setSimTime(start+k/30);
        traffic.update(1/30,st.pos,null);
        const m=car.motion;
        if (m[0]<20 || edge.L-m[0]<20) continue;
        samples++;
        bad+=outsideCorners(car);
      }
      console.log('Seoul station kerb', {kind,samples,bad});
      assert.ok(car.active && car.edge===edge && car.motion[0]>=end && samples>=10 && bad===0);
    }

    // 성수. 사이렌을 켠 구급차가 분리도로에 직진으로 들어서며 3차로에서
    // 1차로로 순간 이동해 나란히 달리던 순찰차를 관통했던 장면이다.
    const seongsu=manifest.places.find(q=>q.name==='성수');
    st.pos.set(seongsu.x,0,seongsu.z);
    loadSpot(st.pos.x,st.pos.z);
    traffic.onTeleport(st.pos);
    for (const q of traffic.agents) { q.active=false; q.spT=Infinity; }
    const entry=road(7037,2496,7147,2537), divided=road(7147,2537,7250,2577);
    const patrol=place('police',3,entry,divided,0,-5.34,0,[114.71,5.42,0,5,7146.35,0,2531.06,.94,.35]);
    const medic=place('ambulance',0,entry,divided,2,1.28,0,[115.02,3.12,0,5,7144.33,0,2537.37,.94,.35]);
    patrol.bx=medic.bx=entry.el;
    patrol.bt=282.73363;
    medic.bt=282.56667;
    medic.sr=true;
    let spacing=Infinity, jump=0;
    for (let k=0;k<30;k++) {
      const m=medic.motion, x=m[4], z=m[6];
      traffic.setSimTime(270+(441+k)/30);
      traffic.update(1/30,st.pos,null);
      spacing=Math.min(spacing,measure(patrol,medic));
      jump=Math.max(jump,Math.hypot(m[4]-x,m[6]-z));
    }
    console.log('Seongsu ambulance', {spacing,jump});
    assert.ok(patrol.active && medic.active && medic.sr && patrol.edge===divided && medic.edge===divided);
    assert.ok(patrol.lane===0 && medic.lane===2 && spacing>=0 && jump<.65);

    // 홍대입구의 버스와 SUV, 건대입구의 세 차가 나란히 같은 출구로 돈다.
    // 모든 차를 끝 차로로 보내면 안쪽 차의 회전 궤적이 바깥쪽 차를 관통한다.
    for (const name of ['홍대입구','건대입구']) {
      const hong=name==='홍대입구', stop=manifest.places.find(q=>q.name===name);
      st.pos.set(stop.x,0,stop.z);
      loadSpot(st.pos.x,st.pos.z);
      traffic.onTeleport(st.pos);
      for (const q of traffic.agents) { q.active=false; q.spT=Infinity; }
      const start=hong?road(-4560,832,-4575,863):road(8194,2884,8172,2941);
      const end=hong?road(-4575,863,-4610,891):road(8172,2941,8156,2934);
      const rows=hong?[
        ['blueBus',3,2,3.10,[23.98,3.79,0,5,-4573.23,0,852.24,-.44,.90]],
        ['suv',1,1,-.43,[19.63,13.44,0,5,-4568.17,0,849.85,-.44,.90]],
      ]:[
        ['suv_mid',4,1,-1.65625,[50.65,7.87,0,5,8177.31,0,2931.85,-.36,.933],310.2004],
        ['sedan',3,2,1.90625,[48.50,8.43,0,5,8174.76,0,2928.56,-.36,.933],310.8003],
        ['taxi',6,3,5.46875,[48.01,4.92,0,5,8171.61,0,2926.82,-.36,.933],310.6339],
      ];
      const turning=rows.map(([kind,slot,lane,lo,motion,bt])=>{
        const q=place(kind,slot,start,end,lane,lo,2,motion);
        if (bt!=null) { q.bx=start.el; q.bt=bt; }
        return q;
      });
      const passed=new Set();
      let minGap=Infinity, maxStep=0, off=0;
      // 6초에서 11초로 늘림: 발진 가속도를 실제만큼(승용 2.6, 버스와 트럭 1.3 m/s², 추정) 낮춰 회전 차량이 모두 빠져나가는 데 시간이 더 걸린다.
      for (let k=0;k<330 && passed.size<turning.length;k++) {
        const prev=turning.map(q=>[q.motion[4],q.motion[6]]);
        traffic.setSimTime((hong?150:300)+((hong?161:341)+k)/30);
        traffic.update(1/30,st.pos,null);
        for (const [i,q] of turning.entries()) {
          assert.ok(q.active);
          const m=q.motion;
          maxStep=Math.max(maxStep,Math.hypot(m[4]-prev[i][0],m[6]-prev[i][1]));
          off+=outsideCorners(q);
          for (let j=0;j<i;j++) minGap=Math.min(minGap,measure(q,turning[j]));
          if (q.edge===end && !passed.has(q)) {
            assert.equal(q.lane,rows[i][2]);
            passed.add(q);
          }
        }
      }
      console.log(name, {minGap,maxStep,off,passed:passed.size});
      assert.ok(minGap>=0 && maxStep<.8 && off===0 && passed.size===turning.length);
    }

    // 서울대입구 서쪽 직진. 같은 신호가 붙은 짧은 연결로의 정지선은
    // 첫 정지선 뒤에 있다. 진입 전에는 적색에 서고 진입한 차는 빠져나간다.
    const snu=manifest.places.find(q=>q.name==='서울대입구');
    st.pos.set(snu.x,0,snu.z);
    loadSpot(st.pos.x,st.pos.z);
    traffic.onTeleport(st.pos);
    for (const q of traffic.agents) { q.active=false; q.spT=Infinity; }
    const westIn=road(-2272,9458,-2232,9469), link=road(-2232,9469,-2224,9472), eastOut=road(-2224,9472,-2198,9481);
    assert.ok(westIn.el>=0 && westIn.el===link.el);
    for (const entered of [false,true]) {
      const car=place('suv_mid',0,westIn,link,2,1.95,0,entered?
        [32.6,3.72,0,5,-2241,0,9470,.9648,.2652]:[14,6,0,5,-2259,0,9464,.9648,.2652]);
      car.n2e=link;
      car.n2=eastOut;
      if (entered) { car.bx=westIn.el; car.bt=190.5; }
      for (let k=0;k<150 && car.edge!==eastOut;k++) {
        traffic.setSimTime(210+k/30);
        traffic.update(1/30,st.pos,null);
      }
      console.log('SNU west', {entered,edge:car.edge.id,s:car.motion[0],speed:car.motion[1]});
      assert.ok(car.active);
      if (entered) assert.ok(car.edge===eastOut);
      else assert.ok(car.edge===westIn && car.motion[0]>20 && car.motion[0]<28 && car.motion[1]<.3);
      car.active=false;
    }

    // 동쪽에서 진입한 택시가 완만한 우회전 분기를 직진으로 오인하면
    // 1차로에서 빠지면서 본선에 대기 중인 다른 택시를 가로지른다.
    const eastIn=road(-1961,9579,-2174,9474), slip=road(-2174,9474,-2207,9427);
    const westbound=road(-2174,9474,-2219,9455), nextWest=road(-2219,9455,-2227,9453);
    const queued=place('taxi',5,westbound,nextWest,2,6.80,0,[2.90,10.83,0,5,-2174.03,0,9466.61,-.92,-.39]);
    const leaving=place('taxi',9,eastIn,slip,0,-5.34,turnOf(eastIn,slip),[92.24,16.3,0,5,-2046.09,0,9543.01,-.90,-.44]);
    let smallest=Infinity, entryStep=0;
    // 운전자마다 속도가 달라(이 택시는 16.3이 아니라 15.6 m/s) 같은 거리를 지나는 데 0.5초를 더 준다.
    for (let k=0;k<363;k++) {
      const m=leaving.motion, x=m[4],z=m[6];
      traffic.setSimTime(114+k/30);
      traffic.update(1/30,st.pos,null);
      smallest=Math.min(smallest,measure(leaving,queued));
      if (leaving.edge===slip && m[0]<12) entryStep=Math.max(entryStep,Math.hypot(x-m[4],z-m[6]));
    }
    console.log('SNU east', {smallest,entryStep,progress:leaving.motion[0]});
    assert.ok(queued.active && queued.edge===westbound && queued.motion[1]<.3);
    assert.ok(leaving.active && leaving.edge===slip && leaving.motion[0]>35 && smallest>=0 && entryStep<.9);

    // 서울대입구 토요일 134.8초. 안쪽 차로로 우회전하는 승용차가 바깥
    // 차로를 가로지른다. 먼저 진입한 직진 트럭도 승용차가 지나갈 때까지 기다린다.
    for (const q of traffic.agents) q.active=false;
    {
      const straight=road(-2219,9455,-2207,9427), out=road(-2207,9427,-2176,9378);
      const turning=place('sedan_l',3,slip,out,1,-1.19,2,[50.38,2.55,0,.9,-2205.06,0,9436.07,-.33,-.94]);
      const truck=place('truck',4,straight,out,2,4.31,0,[10.27,10.62,0,0,-2212.04,0,9446.74,.37,-.93]);
      truck.bx=westIn.el;
      truck.bt=127.03;
      let gap=Infinity;
      for (let k=0;k<180;k++) {
        traffic.setSimTime(133.8+k/30);
        traffic.update(1/30,st.pos,null);
        gap=Math.min(gap,measure(turning,truck));
      }
      console.log('SNU crossing turn', {gap,turning:turning.edge.id,truck:truck.edge.id,s:truck.motion[0]});
      assert.ok(gap>=0, 'The turning car must clear the outer lane before the truck passes');
      assert.ok(turning.active && truck.active && turning.edge===out && truck.edge===out && truck.motion[0]>0);
    }

    // 서울대입구 서쪽, 평일 정오 315초 표본. 신호 대기 줄이 풀릴 때 같은 바깥
    // 차로의 두 차가 연석 폭 때문에 옆으로 2.15m 벌어졌다가 다시 만난다.
    for (const q of traffic.agents) q.active=false;
    const line = [
      place('kcar_box',5,westIn,link,2,3.575,0,[20.5427,1.8191,0,0,-2253.1408,0,9466.8949,.964205,.265156]),
      place('suv_mid',2,westIn,link,2,4.061,0,[14.1016,.6405,0,0,-2259.48,0,9465.6549,.964205,.265156]),
      place('kcar_box',4,westIn,link,2,1.906,0,[4.4527,4.8521,0,0,-2268.2122,0,9461.0187,.964205,.265156])
    ];
    for (const q of line) { q.n2e=link; q.n2=eastOut; q._wr=null; q._who=-1; }
    let queueGap=Infinity;
    for (let k=1;k<=45;k++) {
      traffic.setSimTime(315+k/30);
      traffic.update(1/30,st.pos,null);
      assert.ok(line.every(q=>q.active && q.edge===westIn && q.lane===2));
      queueGap=Math.min(queueGap,measure(line[0],line[1]),measure(line[1],line[2]));
    }
    console.log('SNU west queue', {queueGap,progress:line[2].motion[0]});
    assert.ok(line[2].motion[0]>8 && queueGap>=0);

    // 서울대입구의 분리도로 양쪽. 옆길 때문에 바깥 차로를 따라가다가
    // 직진 중인 차량의 모서리가 차도 밖으로 나가던 두 지점을 확인한다.
    const west=road(-2227,9453,-2284,9442), onward=road(-2284,9442,-2312,9440);
    for (const [edge,next,offset,state,end,limit] of [
      [eastIn,slip,6.4,[48,13,0,5,-2001,0,9552,-.90,-.44],100,.6],
      [west,onward,5.65,[13,10,0,5,-2238,0,9444,-.97,-.26],38,1.1],
    ]) for (const [kind,slot] of [['sedan',3],['truck',3],['ambulance',0]]) {
      for (const a of traffic.agents) a.active=false;
      const q=place(kind,slot,edge,next,3,offset,0,state);
      let bad=0, maxStep=0;
      for (let k=0;k<180 && q.motion[0]<end;k++) {
        const m=q.motion, x=m[4], z=m[6];
        traffic.setSimTime(227+k/30);
        traffic.update(1/30,st.pos,null);
        if (k) maxStep=Math.max(maxStep,Math.hypot(m[4]-x,m[6]-z));
        bad+=outsideCorners(q);
      }
      console.log('SNU kerb', {edge:edge.id,kind,bad,maxStep});
      assert.ok(q.active && q.edge===edge && q.motion[0]>=end && maxStep<limit && bad===0);
    }

    // 장승배기로 북행. 정차 트럭이 바깥 차로 중앙에 걸치면
    // 2.8 m를 비켜도 통과할 수 없다. 연석에 붙고 왼쪽이 비면 통과한다.
    st.pos.set(-3340,0,6580);
    loadSpot(st.pos.x,st.pos.z);
    traffic.onTeleport(st.pos);
    const path=road(-3361,6615,-3339,6448), ahead=road(-3339,6448,-3333,6271);
    // 차체 방향뿐 아니라 화면에서 보간된 회전각으로도 두 차의 외곽을 대조한다.
    const rendered = a => {
      const m = Array.from(a.motion);
      m[7]=Math.sin(m[9]); m[8]=Math.cos(m[9]);
      return {motion:m,len:a.len,wid:a.wid};
    };
    const bodyGap = (a,b) => Math.min(measure(a,b),measure(rendered(a),rendered(b)));
    const face = a => { a.motion[9]=Math.atan2(a.motion[7],a.motion[8]); };
    for (const kind of ['hatch','garbage']) for (const [adjacent,protruding] of [[true,true],[false,false],[false,true],[true,false]]) {
      for (const q of traffic.agents) { q.active=false; q.spT=Infinity; }
      const car=kind==='hatch'
        ? place(kind,1,path,ahead,1,2.5,0,[18.225,.53,0,5,-3355.46,0,6597.46,.1684,-.9858])
        : place(kind,0,path,ahead,1,2.5,0,[17.485,.492,0,5,-3355.588,0,6598.186,.1684,-.9858]);
      const van=place('kcar_box',1,path,ahead,0,-1.5,0,[18.321,0,5,5,-3359.39,0,6596.69,.1684,-.9858]);
      const t=protruding ? .485 : 3;
      const truck=place('truck',2,path,ahead,1,t,0,[24.599,0,5,5,-3356.85+.9858*t,0,6590.75+.1684*t,.1684,-.9858]);
      const stop=truck.motion[0];
      // 실제 정차 직전 남아 있던 추월 타이머로 출발 때 옆 차로에 다시 파고들지 않는다.
      if (protruding) truck.swT=1.667;
      van.active=adjacent;
      car.stuckT=0;
      for (const a of [car,van,truck]) face(a);
      let gap=Infinity,off=0,step=0,at4;
      // 9초에서 13초로 늘림: 앞 트럭이 발진 가속도 1.3 m/s²(추정)로 출발해 뒤차가 30 m를 넘는 데 시간이 더 걸린다.
      for (let k=0;k<390;k++) {
        const before=car.lo;
        traffic.setSimTime(110+k/30);
        traffic.update(1/30,st.pos,null);
        gap=Math.min(gap,bodyGap(car,truck));
        if (adjacent) gap=Math.min(gap,bodyGap(car,van));
        step=Math.max(step,Math.abs(car.lo-before));
        off+=outsideCorners(car,.5)+outsideCorners(rendered(car),.5);
        // 4초에서 4.8초로 옮김: 발진 가속도 2.6 m/s²(추정)로는 서 있는 트럭 옆을 지나기까지 조금 더 걸린다(트럭은 5초 동안 서 있다).
        // 4.97초로 한 번 더 옮김: 발이 페달을 밟아 들어가는 만큼(0.1초 남짓) 출발이 부드럽다. 트럭이 아직 서 있는 마지막 순간이다.
        if (k===149) { at4=car.motion[0]; assert.equal(truck.motion[0],stop); }
        if (protruding && k===156) assert.ok(truck.lo>=t-.001);
      }
      console.log('Jangseungbaegi stopped truck',{kind,adjacent,protruding,gap,off,step,at4,end:car.motion[0]});
      assert.ok(car.active && truck.active && (!adjacent || van.active));
      assert.ok(gap>=0 && off===0 && car.motion[0]>30 && truck.motion[0]>30);
      assert.ok(step<=1.8/30+1e-6);
      // 트럭의 정차 5초 안에 간격이 넉넉할 때만 트럭 중심을 지난다.
      // 길이 비어 있으면 그때 이미 트럭 옆으로 나서 있다(청소차는 1.3 m/s²라 아직 트럭을 다 지나지는 못한다). 막혀 있으면 4 m 넘게 뒤에서 기다린다.
      assert.ok(adjacent || protruding ? at4<stop-4 : at4>stop-4 && (kind!=='hatch' || at4>stop));
    }

    // 북쪽 일방 분기. 바깥 차로에서 우회전하는 버스의 뒤 모서리가
    // 바로 옆 직진 진입로에 서 있는 택시를 스치지 않아야 한다.
    st.pos.set(-3331,0,5930);
    loadSpot(st.pos.x,st.pos.z);
    traffic.onTeleport(st.pos);
    for (const q of traffic.agents) { q.active=false; q.spT=Infinity; }
    {
      const approach=road(-3582,5902,-3383,5886), straight=road(-3383,5886,-3334,5884);
      const branch=road(-3383,5886,-3334,5912), exit=road(-3334,5884,-3308,5882);
      const lanes=JSON.parse(fs.readFileSync('public/data/road-lanes.json','utf8')).v;
      for (const e of [straight,branch]) {
        e.nl=+lanes[e.ri*2];
        assert.equal(e.nl,1);
      }
      const bus=place('blueBus',0,approach,branch,2,3.633,2,[180,9,0,5,-3402.5,0,5891.8,.994,-.112]);
      const taxi=place('taxi',9,straight,exit,0,.75,0,[5.433,0,5,5,-3377.54,0,5886.53,.999,-.041]);
      face(bus); face(taxi);
      let gap=Infinity,off=0,jump=0,yaw=0;
      const m=bus.motion;
      // 5.5초: 갈림 곡선은 곡률로 잰 속도(횡가속 3.5 m/s²)까지 줄여 돈다.
      for (let k=0;k<165;k++) {
        const x=m[4], z=m[6], angle=m[9];
        traffic.setSimTime(67+k/30);
        traffic.update(1/30,st.pos,null);
        gap=Math.min(gap,bodyGap(bus,taxi));
        jump=Math.max(jump,Math.hypot(x-m[4],z-m[6]));
        yaw=Math.max(yaw,Math.abs(Math.atan2(Math.sin(m[9]-angle),Math.cos(m[9]-angle))));
        off+=outsideCorners(bus,.5)+outsideCorners(rendered(bus),.5);
      }
      console.log('Jangseungbaegi bus fork',{gap,off,jump,yaw,end:m[0]});
      assert.ok(jump<.65 && yaw<.08);
      assert.ok(bus.active && taxi.active && bus.edge===branch && bus.motion[0]>20 && gap>=0 && off===0);
    }

    // 우면산터널 북단. 유턴과 북행 차량이 신호 없이 같은 차로로
    // 진입한다. 두 차 모두 빠져나가고 다음 차로도 연속이어야 한다.
    st.pos.set(3074,0,9450);
    loadSpot(st.pos.x,st.pos.z);
    traffic.onTeleport(st.pos);
    for (const q of traffic.agents) { q.active=false; q.spT=Infinity; }
    {
      const bend=road(3061,9470,3086,9464), through=road(3106,9515,3086,9464);
      const lane=road(3086,9464,3058,9392), exit=road(3058,9392,3006,9280);
      const turning=place('hatch',2,bend,lane,0,-.4,turnOf(bend,lane),
        [22.726,4.913,0,3.133,3079.849,0,9470.954,.832,-.555]);
      const straight=place('sedan_l',0,through,lane,0,1.2,0,
        [43.655,3.065,0,3.133,3090.647,0,9474.641,-.243,-.97]);
      face(turning); face(straight);
      let gap=Infinity,step=0,first=null;
      for (let k=0;k<360;k++) {
        const m=straight.motion, x=m[4], z=m[6];
        traffic.setSimTime(62+k/30);
        traffic.update(1/30,st.pos,null);
        if (straight.edge===lane || turning.edge===lane) first??=straight.edge===lane?straight:turning;
        gap=Math.min(gap,bodyGap(turning,straight));
        step=Math.max(step,Math.hypot(x-m[4],z-m[6]));
        if (straight.edge===exit && m[0]>12) break;
      }
      console.log('Umyeon merge',{gap,step,throughFirst:first===straight});
      assert.ok(first===straight && gap>=0 && step<.75);
      assert.ok(straight.active && straight.edge===exit && straight.motion[0]>12);
      assert.ok(turning.active && (turning.edge===lane && turning.motion[0]>12 || turning.edge===exit));
    }

    // 유턴 직후의 버스가 첫 정류장 쪽으로 붙는 동안 차로의
    // 중심에서 연석까지 한 프레임에 건너뛰지 않아야 한다.
    for (const q of traffic.agents) { q.active=false; q.spT=Infinity; }
    {
      const {parseTransitPoints}=await import('../src/transit-points.js');
      const {fuseBusStops}=await import('../public/traffic-ext/regional.js');
      fuseBusStops(traffic.graph,parseTransitPoints(fs.readFileSync('public/data/seoul-transit-points.bin')),0);
      const bend=road(3061,9470,3086,9464), lane=road(3086,9464,3058,9392);
      const bus=place('blueBus',0,bend,lane,0,-.4,turnOf(bend,lane),
        [22.726,4.913,0,3.133,3079.849,0,9470.954,.832,-.555]);
      face(bus);
      let lateral=0,step=0,off=0;
      for (let k=0;k<240;k++) {
        const m=bus.motion, x=m[4], z=m[6], dx=m[7], dz=m[8];
        traffic.setSimTime(62+k/30);
        traffic.update(1/30,st.pos,null);
        if (bus.edge!==lane) continue;
        step=Math.max(step,Math.hypot(x-m[4],z-m[6]));
        lateral=Math.max(lateral,Math.abs((x-m[4])*dz-(z-m[6])*dx));
        off+=outsideCorners(bus,.5)+outsideCorners(rendered(bus),.5);
        if (m[0]>34) break;
      }
      console.log('Umyeon bus stop',{step,lateral,off,lo:bus.lo,stop:lane.stopS});
      assert.ok(lane.stopS>40 && lane.stopS<50);
      assert.ok(bus.active && bus.edge===lane && bus.motion[0]>34 && bus.lo>4);
      assert.ok(step<.65 && lateral<.15 && off===0);
    }

    // 우면산터널 지상로에서 좌회전한 직후 다음 우회전이 잡히는 경우.
    // 느린 정체를 가정해 속도만 4m/s로 제한한다. 좌회전 도중 새 목표
    // 차로로 점프하거나, 이후 곡선의 꺾인 점에서 차량이 튀면 안 된다.
    for (const q of traffic.agents) { q.active=false; q.spT=Infinity; }
    {
      const south=road(3033,9394,3061,9470), link=road(3061,9470,3081,9525);
      const west=road(3081,9525,3050,9543);
      const car=place('sedan',6,south,link,0,-3.27,turnOf(south,link),
        [70.25,4,0,3,3060.36,0,9458.79,.346,.938]);
      const limit=car.maxSpeed;
      car.maxSpeed=4;
      car.n2e=link; car.n2=west;
      face(car);
      let step=0,lateral=0,off=0,changed=false;
      for (let k=0;k<440;k++) {
        const m=car.motion,x=m[4],z=m[6],dx=m[7],dz=m[8];
        traffic.setSimTime(71+k/30);
        traffic.update(1/30,st.pos,null);
        if (car.edge!==link) continue;
        step=Math.max(step,Math.hypot(x-m[4],z-m[6]));
        lateral=Math.max(lateral,Math.abs((x-m[4])*dz-(z-m[6])*dx));
        off+=outsideCorners(car,.5)+outsideCorners(rendered(car),.5);
        if (car.cv?.[7] && car.lane) changed=true;
        if (m[0]>38) break;
      }
      car.maxSpeed=limit;
      console.log('Umyeon consecutive turns',{step,lateral,off,changed});
      assert.ok(car.active && car.edge===link && car.motion[0]>38 && car.lane===3 && car.lo>4);
      assert.ok(!changed && step<.45 && lateral<.12 && off===0);
    }

    // 같은 지상 분기에서 유턴하는 11m 버스의 후미가 직진 SUV와
    // 겹치지 않아야 한다. 물리 방향과 실제 화면의 회전각 모두 검사한다.
    for (const q of traffic.agents) { q.active=false; q.spT=Infinity; }
    {
      const south=road(3033,9394,3061,9470), bend=road(3061,9470,3086,9464);
      const through=road(3061,9470,3050,9543);
      const bus=place('greenBus',1,south,bend,0,-3.275,turnOf(south,bend),
        [63.077,11.5,0,0,3057.879,52.296,9452.056,.346,.938]);
      const suv=place('suv',1,south,through,1,.175,turnOf(south,through),
        [51.939,14.7,0,0,3050.791,51.599,9442.797,.346,.938]);
      face(bus); face(suv);
      let gap=Infinity,off=0,yaw=0,step=0;
      // 6.3초(큰 차 운전자는 평균보다 조금 느리다): 버스는 꺾이는 곡선(곡률로 잰 상한 시속 14 km)을 시속 41 km에서 줄여 돈다.
      for (let k=0;k<190;k++) {
        const m=bus.motion,x=m[4],z=m[6],angle=m[9];
        traffic.setSimTime(180+(416+k)/30);
        traffic.update(1/30,st.pos,null);
        gap=Math.min(gap,bodyGap(bus,suv));
        off+=outsideCorners(bus,.5)+outsideCorners(rendered(bus),.5)
          +outsideCorners(suv,.5)+outsideCorners(rendered(suv),.5);
        step=Math.max(step,Math.hypot(x-m[4],z-m[6]));
        yaw=Math.max(yaw,Math.abs(Math.atan2(Math.sin(m[9]-angle),Math.cos(m[9]-angle))));
      }
      console.log('Umyeon bus swing',{gap,off,yaw,step,bus:[bus.edge===bend,bus.motion[0],bus.motion[1]],suv:[suv.edge===through,suv.motion[0]]});
      assert.ok(bus.active && bus.edge===bend && bus.motion[0]>16);
      assert.ok(suv.active && suv.edge===through && suv.motion[0]>16);
      assert.ok(gap>=0 && off===0 && step<.7 && yaw<.09);
    }
    // 서울대입구. 두 차로가 하나로 합쳐지는 곳에서 앞차가 대기한다.
    // 바깥 차로의 승용차는 앞차 옆까지 온 다음 차체를 밀며 합류하곤 했다.
    {
      const approach=road(-1085,8547,-994,8750), exit=road(-994,8750,-903,8843);
      st.mode='drive';
      st.pos.set(-989.281,0,8754.147);
      st.car={id:'sedan_c',pos:st.pos.clone(),speed:0,steer:0,yaw:3.891};
      loadSpot(st.pos.x,st.pos.z);
      traffic.onTeleport(st.pos);
      for (const q of traffic.agents) { q.active=false; q.spT=Infinity; }
      // Reproduce the measured lane centres near the join without waiting
      // for the asynchronous HD tiles in this fixture.
      await import('../public/traffic-ext/hd-traffic.js');
      approach.hd={zones:[],ln:{n:2,at:(_,i)=>i ? 2.442 : -.589}};
      exit.hd={zones:[],ln:{n:1,at:()=>-.439}};
      const dx=approach.dx1,dz=approach.dz1;
      const car=place('sedan',6,approach,exit,1,2.442,0,
        [approach.L-8,6,0,0,-994-dx*8-dz*2.442,0,8750-dz*8+dx*2.442,dx,dz]);
      face(car);
      const front={len:4.8,wid:2,motion:[0,0,0,0,st.pos.x,0,st.pos.z,-Math.sin(st.car.yaw),-Math.cos(st.car.yaw)]};
      let gap=Infinity;
      for (let k=0;k<150;k++) {
        traffic.update(1/30,st.pos,st.car.pos);
        gap=Math.min(gap,measure(car,front));
      }
      console.log('Seoul National University Station merge',{gap,s:car.motion[0],v:car.motion[1],who:car._who});
      assert.ok(car.active && car._who===3 && car.motion[1]<.3 && gap>=0);
      st.car.pos.x+=exit.dx0*30;
      st.car.pos.z+=exit.dz0*30;
      for (let k=0;k<120;k++) traffic.update(1/30,st.pos,st.car.pos);
      assert.ok(car.active && car.edge===exit && car.motion[0]>6,'follow the departing player');
    }
    const visitHD=async (x,z) => {
      st.mode='walk'; st.car=null; st.pos.set(x,0,z);
      loadSpot(st.pos.x,st.pos.z);
      const fetchLocal=globalThis.fetch;
      try {
        globalThis.fetch=async url => String(url).includes('/data/hd/')
          ? new Response(fs.readFileSync(new URL(url))) : fetchLocal(url);
        // Finish the earlier failed tile request before loading this area.
        await new Promise(setImmediate);
        traffic.onTeleport(st.pos);
        await new Promise(setImmediate);
      } finally { globalThis.fetch=fetchLocal; }
    };
    const put=(kind,id,e,nx,lane,s,v,turn=1) => {
      const p=[];
      sampleEdgeAt(e,[s],p);
      const [x,z,tx,tz]=p, a=traffic.agents.find(q=>q.kind===kind && q.slot===id);
      const lo=laneOffset(e,lane,a.wid,s);
      const q=place(kind,id,e,nx,lane,lo,turn,[s,v,0,0,x-tz*lo,0,z+tx*lo,tx,tz]);
      q.lv=0; q.shiftE=q.pk=null;
      face(q);
      return q;
    };
    // 여의도 짧은 좌회전 진입로. 11 m 버스가 차로 변경을 시작하자마자
    // 적색에서 멈추면 뒤차는 안쪽 차로가 비었다고 보고 매 주기 앞질러 갔다.
    {
      const entry=road(-2284,5738,-1980,5851), link=road(-1980,5851,-1953,5864);
      const exit=road(-1953,5864,-1907,5841), light=traffic.graph.lights[link.el];
      assert.ok(entry.v===link.u && link.v===exit.u && turnOf(link,exit)===1 && (light[6]&1));
      await visitHD(-1972,5820);
      assert.equal(link.hd?.ln?.n,2);
      // A sedan already alongside keeps its place. A later one must
      // leave room and still follow through on the next green arrow.
      for (const delay of [0,4,14]) {
        for (const q of traffic.agents) { q.active=false; q.spT=Infinity; }
        traffic.setSimTime(84+26-light[4]);
        const bus=put('blueBus',3,link,exit,1,7.22,3.9);
        let car,gap=Infinity,busOut=0,carOut=0;
        for (let k=0;k<80*30;k++) {
          if (k===delay*30) {
            if (delay) {
              assert.ok(bus.shiftE===link && bus.lane===0 && bus.motion[1]<.1);
              car=put('sedan',4,entry,link,0,entry.L-24,6);
              car.n2=exit; car.n2e=link;
            } else car=put('sedan',4,link,exit,0,9.5,3.9);
          }
          traffic.update(1/30,st.pos);
          if (!car) continue;
          assert.ok(bus.active && car.active && !bus.respawn && !car.respawn);
          gap=Math.min(gap,bodyGap(bus,car));
          if (!busOut && bus.edge===exit) busOut=k;
          if (!carOut && car.edge===exit) carOut=k;
          if (busOut && carOut) break;
        }
        console.log('Yeouido turn queue',{delay,gap,busOut,carOut});
        assert.ok(gap>(delay ? 1 : 0) && busOut && carOut && Math.min(busOut,carOut)<36*30);
        assert.ok(delay ? busOut<carOut : carOut<busOut);
      }
    }
    // 노들로 지상 진입로와 고가 바깥 차로는 정밀지도에서 같은 차로로 합쳐진다.
    // 합류점 약 55 m 전부터 차량 두 대가 모두 30 m를 더 갈 때까지 매 프레임 잰다.
    {
      const spur=road(-1933,5831,-2339,5691), deck=road(-1701,6003,-2339,5691);
      const exit=road(-2339,5691,-2702,5525);
      await visitHD(-2350,5630);
      assert.ok(spur.v===exit.u && deck.v===exit.u && exit.hd?.ln?.n===2);
      // 지상 승용차가 2 m 앞선 경우와 순서를 바꿔 나란히 출발한 경우,
      // 최고속도가 같은 트럭 두 대가 차체를 거의 맞댔던 경우를 검사한다.
      for (const [kind,i,j,lead,hz,first] of [
        ['sedan',0,1,2,60,0], ['sedan',1,0,0,30,1], ['truck',0,5,0,20,0],
      ]) {
        for (const q of traffic.agents) { q.active=false; q.spT=Infinity; }
        const pair=[put(kind,i,spur,exit,0,spur.L-55+lead,10,0),
                    put(kind,j,deck,exit,1,deck.L-55,10,0)];
        const spawned=pair.map(q=>q.spawnN), passed=[];
        let gap=Infinity, brake=0;
        const since=[0,0]; // frames since the car's last full step: cars take turns, and the speed changes on a full step only
        for (let k=0;k<12*hz && passed.length<2;k++) {
          const speed=pair.map(q=>q.motion[1]);
          traffic.update(1/hz,st.pos);
          gap=Math.min(gap,bodyGap(...pair));
          for (const [n,q] of pair.entries()) {
            assert.ok(q.active && !q.respawn && q.spawnN===spawned[n], 'Nodeul respawn');
            assert.ok(q.motion[1]>.35, 'Nodeul stopped in a free merge');
            since[n]++;
            if (!(q._hs>0)) { brake=Math.max(brake,(speed[n]-q.motion[1])*hz/since[n]); since[n]=0; }
            if (q.edge===exit) {
              assert.equal(q.lane,1,'Nodeul outside lane');
              if (q.motion[0]>=30 && !passed.includes(n)) passed.push(n);
            } else assert.ok(q.edge===(n ? deck : spur),'Nodeul approach changed');
          }
        }
        console.log('Nodeul merge',{kind,i,j,hz,lead,gap,brake,passed});
        assert.deepEqual(passed,[first,1-first]);
        assert.ok(gap>=.5, 'Nodeul body clearance '+gap);
        assert.ok(brake<=3.01, 'Nodeul deceleration '+brake);
      }
      // 합성 직선. 배달 정차는 차로 번호를 유지한 채 연석으로 이동한다.
      // 바깥 차로 대기 차량을 지날 때 뒷부분까지 간격을 지켜야 한다.
      for (const q of traffic.agents) { q.active=false; q.spT=Infinity; }
      const line=mkEdge(spur.id,spur.u,spur.v,2,10.2,[-2184,5691,-2339,5691]);
      Object.assign(line,{ow:1,cr:5.1,cl:5.1});
      const bike=put('delivery',0,line,exit,0,50,8,0);
      const car=put('sedan',0,line,exit,2,69.75,0,0);
      const speed=car.maxSpeed, spawn=bike.spawnN;
      bike.hl={a:null,s:75,t:0};
      car.maxSpeed=0;
      let gap=Infinity;
      try {
        for (let k=0;k<119;k++) {
          traffic.update(1/30,st.pos);
          gap=Math.min(gap,bodyGap(bike,car));
        }
      } finally { car.maxSpeed=speed; }
      console.log('Delivery passing a queue',{gap,s:bike.motion[0],lateral:bike.lo});
      assert.equal(bike.spawnN,spawn);
      assert.equal(car.motion[0],69.75);
      assert.ok(bike.active && car.active && bike.edge===line && car.edge===line);
      assert.ok(bike.motion[0]>72 && bike.lo>1 && bike.lane===0 && car.lane===2 && !car.motion[2]);
      assert.ok(gap>=.05,'Delivery entering a queue '+gap);
    }
    // 잠실. 두 차로가 하나로 줄어드는 굽은 길에서 차량이 속력의
    // 두 배로 전진해 옆 차를 긁었다. 곡선 양 끝에서 실제 이동 거리를 잰다.
    {
      const entry = road(7734,6310,7644,6342), exit = road(7644,6342,7537,6392);
      await visitHD(7650,6336);
      const resetCar = () => {
        const car=place('sedan',6,entry,exit,0,2.29263,turnOf(entry,exit),
          [86.47894,8.3144,0,0,7651.75021,0,6336.81113,entry.dx1,entry.dz1,-1.33044]);
        car.lv=.91943; car.shiftE=car.pk=null; car._le=entry;
        return car;
      };
      for (const hz of [30,60]) {
        for (const a of traffic.agents) { a.active=false; a.spT=Infinity; }
        st.pos.set(7675,0,6311); // 보행자는 차도 밖에 둔다
        const car=resetCar();
        let low=Infinity, high=0;
        for (let k=0;k<hz*4;k++) {
          const m=car.motion, x=m[4], z=m[6];
          traffic.setSimTime(4758.5+k/hz);
          traffic.update(1/hz,st.pos,null);
          assert.ok(m[1]>1,'keep moving through the merge');
          const ratio=Math.hypot(m[4]-x,m[6]-z)*hz/m[1];
          low=Math.min(low,ratio);
          high=Math.max(high,ratio);
          if (car.edge===exit && m[0]>10) break;
        }
        console.log('Jamsil lane drop',{hz,low,high});
        assert.ok(car.active && car.edge===exit && car.motion[0]>10);
        assert.ok(low>.8 && high<1.2,'match distance to speed through a narrowing bend');

        // 같은 지점에서 바깥 차로의 승용차가 앞서 가는 1초를 재현한다.
        const inner=resetCar();
        const body={len:4.71,wid:1.825,motion:Array(10).fill(0)};
        st.mode='drive';
        const c=st.car={id:'sedan_c',pos:new THREE.Vector3(7648.84837,0,6334.93219),
          speed:8.81,steer:0,yaw:1.96141,onHit(){ assert.fail('contact with the car ahead'); }};
        for (let i=0;i<hz;i++) {
          const fx=-Math.sin(c.yaw), fz=-Math.cos(c.yaw);
          body.motion[4]=c.pos.x; body.motion[6]=c.pos.z;
          body.motion[7]=fx; body.motion[8]=fz; body.motion[9]=c.yaw+Math.PI;
          st.pos.copy(c.pos);
          traffic.setSimTime(4758.5+i/hz);
          traffic.update(1/hz,st.pos,c.pos);
          assert.ok(inner.active && bodyGap(inner,body)>=0,'adjacent car at the merge');
          c.pos.x+=fx*c.speed/hz; c.pos.z+=fz*c.speed/hz;
          c.yaw+=.14/hz; c.speed+=.5/hz;
        }
        st.mode='walk'; st.car=null;
      }
    }
  }

  // 사당에서 신호가 바뀔 때 정지선 앞 SUV 때문에 423 m 남은 길을
  // 8 km 돌아갔다. 같은 차량이 녹색으로 바뀐 직후 출발하는 상황이다.
  {
    const G = traffic.graph;
    await traffic.prepareAutopilot();
    const road = G.edges.find(e => e.pts[0] === -323 && e.pts[1] === 9239 && e.pts.at(-2) === -482 && e.pts.at(-1) === 9165);
    assert.ok(road?.el >= 0);
    const car = { id: 'sedan_c', pos: new THREE.Vector3(-459.518, 0, 9177.463), yaw: 7.239, speed: 0, steer: 0 };
    const motion = [159.57, 0, 0, 0, -464.933, 0, 9173.645, -.772, -.635];
    const leader = { kind: 0, x: motion[4], z: motion[6], y: 0,
      ref: { kind: 'suv', edge: road, len: 4.64, wid: 1.86, motion, _who: -1, sig: 0 } };
    let green = false, routes = 0;
    const probe = createAutopilot({ ...traffic.apm.X, st: { mode: 'drive', car },
      sig: () => green ? 0 : 1, hit: () => false, road: () => true, laneCount: () => 1, laneOff: () => 5.32,
      toast: id => { if (id === 'apGo') routes++; }, obs(x, z, r, add) { add(leader); } });
    const entry = G.edges.find(e => e.pts[0] === -482 && e.pts[1] === 9165 && e.pts[2] === -490 && e.pts[3] === 9155);
    const link = G.edges.find(e => e.pts[0] === -490 && e.pts[1] === 9155 && e.pts[2] === -496 && e.pts[3] === 9147);
    const exit = G.edges.find(e => e.pts[0] === -496 && e.pts[1] === 9147 && e.pts[2] === -514 && e.pts[3] === 9130);
    const next = e => probe.nbrs(e).map(([r]) => r);
    assert.ok(entry && link && exit && next(entry).includes(link) && next(link).includes(exit));
    assert.ok(!next(entry).includes(exit), '사당 양방향 도로의 10 m 연결로를 건너뛰지 않는다');
    const { x, z } = manifest.places.find(p => p.name === '사당');
    assert.ok(probe.set(true, x - 1200, z - 1100));
    assert.equal(probe.AP.path[0].id, road.id);
    for (let k = 0; k < 41 * 30; k++) probe.update(1/30);
    assert.equal(probe.AP.lsR, leader.ref);
    assert.ok(probe.AP.lsT > 40 && probe.AP.hold);
    green = true;
    for (let k = 0; k < 15; k++) probe.update(1/30);
    assert.equal(routes, 1, '정지선 앞차가 출발할 때까지 기다린다');
    assert.equal(probe.AP.path[0].id, road.id);
    motion[1] = 2;
    probe.update(1/30);
    assert.equal(probe.AP.lsT, 0);
    // A disabled car at the light must still allow the long timeout.
    motion[1] = 0;
    probe.update(1/30);
    probe.AP.lsT = 180;
    probe.update(1/30);
    assert.ok(routes > 1, '한 주기가 지나도 막혀 있으면 우회한다');

    // 양 끝의 한 차로는 각각 5 m와 5.5 m. 사이의 12.8 m 구간에만
    // 차로 둘이 있다. 안쪽 1.5 m로 이동했다 돌아오면 맞은편 차와 만난다.
    let count = 1;
    const through = createAutopilot({ ...traffic.apm.X, st: { mode: 'drive', car },
      sig: () => 0, hit: () => false, road: () => true, obs: () => {}, toast: () => {},
      laneCount: e => e === entry ? count : 1, laneOff: (e, l) => e === entry && !l ? 1.5 : e === link ? 5.5 : 5 });
    assert.deepEqual(through.laneRange(entry), [0, 0]);
    count = 2;
    assert.deepEqual(through.laneRange(entry), [0, 1], '새 차로 정보가 오면 다시 잰다');
    assert.deepEqual(probe.laneRange(entry), [0, 0], '다른 차의 차로 범위는 독립적이다');
    assert.ok(through.set(true, x - 1200, z - 1100));
    assert.deepEqual(through.AP.path.slice(0, 3).map(r => r.id), [road.id, entry.id, link.id]);
    car.pos.set(-479.394, 0, 9160.724);
    car.yaw = 7.22;
    through.update(1/30);
    assert.equal(through.AP.path[through.AP.k].id, entry.id);
    assert.equal(through.AP.lane, 1, '짧은 직진 구간에서 양쪽 차로 위치를 잇는다');
    assert.ok(Math.abs(through.AP.cte) < .5);
  }
} finally {
  globalThis.fetch = origFetch;
}

// Signed clearance on both axes of a. Test again on b's axes to cover all four separating axes.
function clearance(a, b, dx, dz) {
  const ux = a.motion[7], uz = a.motion[8], vx = b.motion[7], vz = b.motion[8];
  const dot = Math.abs(ux * vx + uz * vz), cross = Math.abs(ux * vz - uz * vx);
  return Math.max(
    Math.abs(dx * ux + dz * uz) - (a.len + b.len * dot + b.wid * cross) / 2,
    Math.abs(dx * uz - dz * ux) - (a.wid + b.wid * dot + b.len * cross) / 2,
  );
}
