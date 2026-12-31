import assert from 'node:assert/strict';
import { paintedCrossings, keepCrossings, inMouth, crossingIndex, zebraLinks, crossingClear, crossingPace, onCrossing, fitsKerb, cutAtZebras } from '../public/npc/crosswalk.js';
import { finish } from '../public/lib/tile-ready.js';
import { ChunkCollider } from '../src/streamer.js';
import { signalPhaseState, signalFlash, SIGNAL_FLAG } from '../src/traffic/index.js';
import { pedestrianFlow, pedestrianLink, pedestrianRoute, retracePark, passed } from '../public/npc/walking.js';
import { turnStride } from '../public/npc/gait.js';
import { cellOf } from '../public/nav/nav.js';

// Moving proxies and parked strollers must give the same steering decisions
// whether the inputs are concatenated or inserted separately.
{
  function trace(split) {
    const flow = pedestrianFlow(() => true), dt = 1 / 30;
    const walker = { x: 0, z: 0 }, ghost = { x: .2, z: 1.6 }, prop = { x: -.2, z: 1.6 };
    return Array.from({ length: 40 }, (_, i) => {
      ghost.z -= dt;
      const ambient = i < 24 ? [ghost] : [], props = i < 12 ? [prop] : [];
      if (split) flow.frame([walker], dt, null, 0, 0, ambient, props);
      else flow.frame([walker, ...ambient, ...props], dt);
      const { fx, fz, scale, yielding } = flow.steer(walker, 0, 1, 1.3, dt);
      return [fx, fz, scale, yielding];
    });
  }
  const steps = trace(true);
  assert.deepEqual(steps, trace(false));
  assert.ok(steps.some(([x]) => x !== 0));
  assert.deepEqual(steps.at(-1), [0, 1, 1, false]);
}

// 강남역 주변 실제 보도 끝점 3곳의 거리와 Near 청크 1/4, 1/2, 3/4 지점 표면.
// 1은 차도, 2는 보도, 3은 횡단보도, 0은 지면이다.
function link(d, samples, checkRoad = true, roofAt = () => -Infinity, coverAt = () => 0) {
  const surface = x => samples[Math.round(4 * x / d) - 1];
  const coll = {
    kindAt: x => surface(x) === 3 ? 1 : surface(x),
    sidewalkAt: (x, z, detail) => surface(x) === 2 || detail === 2 && surface(x) === 3 ? .16 : -Infinity,
  };
  return pedestrianLink(coll, roofAt, coverAt, 0, 0, d, 0, d, checkRoad);
}
assert.equal(link(4.147, [1, 2, 2]), 2);
assert.equal(link(4.350, [1, 1, 1]), 2);
assert.equal(link(3.762, [1, 1, 1]), 2);
assert.equal(link(3.762, [2, 2, 2]), 1);
assert.equal(link(10, [2, 2, 2]), 1);
assert.equal(link(10, [2, 3, 2]), 2);
assert.equal(link(10, [1, 1, 1]), 0);
assert.equal(link(4, [1, 1, 1], false), 1);
assert.equal(link(4, [2, 2, 2], true, () => 4), 0);
assert.equal(link(4, [2, 2, 2], true, undefined, () => 3), 0);

// Two pavements can meet across a short, flat, unmeshed corner. Do not
// consume a traffic signal for it. A hidden lane at either edge, a bridge,
// a height discontinuity or a larger gap must keep the original gate.
function apron({lane=()=>false, height=()=>0, roof=()=>-Infinity, cover=()=>0, d=6, gap=2, deck=.16}={}) {
  const kindAt=(x,z,br)=>lane(x,z,br) ? 1 : Math.abs(x-d/2)<gap/2 ? 0 : 2;
  const sidewalkAt=(x,z)=>kindAt(x,z)===2 ? deck : -Infinity;
  return pedestrianLink({kindAt,sidewalkAt},roof,cover,0,0,d,0,d,true,()=>false,height);
}
assert.equal(apron(),1);
assert.equal(apron({lane:x=>x===2.25}),2);
for (const side of [-1,1])
  assert.equal(apron({lane:(x,z,bridge)=>bridge && x===2.25 && side*z>.3}),2);
assert.equal(apron({height:x=>x>2 ? 3 : 0}),2);
assert.equal(apron({deck:5}),2);
assert.equal(apron({roof:(x,z)=>z>.3 ? 8 : -Infinity}),2);
assert.equal(apron({cover:(x,z)=>z<-.3 ? 3 : 0}),2);
assert.equal(apron({d:9,gap:4}),2);
assert.equal(apron({roof:x=>x===2.25?8:-Infinity}),0);
assert.equal(apron({cover:x=>x===2.25?3:0}),0);

const grid = { x0: 0, z0: 0, C: 1, nx: 30, nz: 1, kind: new Uint8Array(30).fill(2), cost: new Uint8Array(30).fill(20) };
// One pulled A* segment over two roads, a narrow lane and a mapped crossing on the second road.
grid.kind.fill(3, 4, 10); grid.kind.fill(1, 14, 22);
grid.cost.fill(27, 14, 16); grid.cost.fill(21, 16, 22);
const route = xs => pedestrianRoute(xs.map(x => [x, 0]), grid, cellOf);
const { path, gates } = route([0, 29]);
assert.deepEqual(path, [0, 0, 3, 0, 15, 0, 29, 0]);
assert.deepEqual(gates[2], [6.25, 0, 6.5, 0]);
assert.deepEqual(gates[3], [18.25, 0, 6.5, 0]);
assert.equal(route([0, 4, 7, 10, 12]).gates.filter(Boolean).length, 1);
assert.equal(route([6, 11]).gates.filter(Boolean).length, 0);
assert.equal(route([3, 4, 7, 10]).gates[1][0], 6.25);
assert.equal(route([12, 15]).gates.filter(Boolean).length, 0);
assert.equal(route([29, 2]).gates.filter(Boolean).length, 2);

// Only the last metres of an ungated park trip. In particular, never
// reverse signal gates, a street link, or another person's return route.
{
  const visitor=()=>({pts:path,d:1,vi:path.length/2-1,_tv:3,_su:10,
    _np:{ch:{c:7},gates:[]},_walk:{scale:0}});
  for (const a of [
    {...visitor(),_np:{ch:{c:7},gates}},
    {...visitor(),_np:{ch:{c:7},via:[1],gates:[]}},
    {...visitor(),_np:{ch:{c:3},gates:[]}},
    {...visitor(),d:-1}, {...visitor(),vi:1}, {...visitor(),_walk:{scale:.6}}
  ]) {
    const before=structuredClone(a);
    retracePark(a,1.4);
    assert.deepEqual(a,before);
  }
  const a=visitor();
  retracePark(a,6);
  assert.equal(a.d,1);
  retracePark(a,1.4);
  assert.deepEqual([a.d,a.vi,a._tv,a._su,a._np.back],[-1,2,-1,0,true]);
  assert.strictEqual(a.pts,path);
  const visit=visitor();
  visit._walk.scale=1;
  assert.ok(retracePark(visit),'a completed trip off the network follows its own route home');
  assert.equal(visit.vi,2);
  assert.equal(visit.d,-1);
  assert.equal(retracePark(visit),undefined,'only retrace once');
}

// Gangnam Station west alley. Two neighbours roughly 70 cm apart
// converge on a vertex 5.7 m ahead. On the bare alley there is no
// separate pavement for a sidestep, so one needs to lead the queue.
function fileOut(fps, reverse, gate=false) {
  const flow = pedestrianFlow(()=>false), ch={c:5};
  const p=[.349,-.349].map(z=>({x:0,z,ch,xg:gate}));
  const people=reverse?p.slice().reverse():p;
  let gap=Infinity;
  for(let i=0;i<3*fps;i++){
    flow.frame(people,1/fps);
    for(const a of people){
      const dx=5.72-a.x, dz=-a.z, d=Math.hypot(dx,dz);
      const s=flow.steer(a,dx/d,dz/d,1.2,1/fps);
      a.x+=s.fx*s.scale*1.2/fps; a.z+=s.fz*s.scale*1.2/fps;
    }
    gap=Math.min(gap,Math.hypot(p[0].x-p[1].x,p[0].z-p[1].z));
  }
  assert.ok(gap>=.62,'keep shoulder room as the pair merges');
  return p.map(a=>a.x);
}
for(const fps of [15,30,60]){
  const ends=fileOut(fps,false);
  assert.deepEqual(ends,fileOut(fps,true),'independent of update order');
  assert.ok(Math.min(...ends)>2 && Math.abs(ends[0]-ends[1])>.62,'file out on foot');
  assert.deepEqual(fileOut(fps,false,true),[0,0],'no priority override at a crossing gate');
}

function pass(fps, mode, reverse = false) {
  const dt = 1 / fps, a = { x: -3, y: 0, z: 0 }, b = { x: mode === 'head' ? 3 : 0, y: mode === 'bridge' ? 5 : 0, z: 0 };
  const flow = pedestrianFlow((x, z) => mode !== 'blocked' && Math.abs(z) < 1.15);
  const crowd = reverse ? [b, a] : [a, b];
  let gap = Infinity, drift = 0;
  for (let i = 0; i < fps * 5; i++) {
    flow.frame(crowd, dt);
    for (const p of crowd) {
      if (p === b && mode !== 'head') continue;
      const dx = (p === a ? 6 : -6) - p.x, dz = -p.z, len = Math.hypot(dx, dz);
      const s = flow.steer(p, dx / len, dz / len, 1.4, dt);
      p.x += s.fx * s.scale * dt * 1.4; p.z += s.fz * s.scale * dt * 1.4;
      drift = Math.max(drift, Math.abs(p.z));
    }
    gap = Math.min(gap, Math.hypot(a.x - b.x, a.z - b.z));
  }
  return { gap, drift, end: a.x };
}
for (const fps of [15, 30, 60]) {
  for (const mode of ['head', 'idle', 'blocked', 'bridge']) {
    const result = pass(fps, mode), { gap, drift, end } = result;

    assert.deepEqual(result, pass(fps, mode, true));
    if (mode === 'bridge') assert.equal(drift, 0);
    else assert.ok(gap >= .56, 'pedestrian separation');
    if (mode === 'blocked') assert.ok(end <= -.61 && drift === 0);
    else assert.ok(end > 2 && drift < 1.15);
  }
}
// Two walkers head for the same point, one catching up to the other.
function pavement(input, width, fps, reverse = false) {
  const dt = 1 / fps, flow = pedestrianFlow(x => Math.abs(x) < width);
  const people = input.map(([x, z, d, speed]) => ({ x, z, d, speed, y: 0, yaw: d > 0 ? 0 : Math.PI }));
  const order = reverse ? [...people].reverse() : people;
  let gap = Infinity, jump = 0;
  for (let i = 0; i < fps * 12; i++) {
    flow.frame(order, dt);
    for (const a of order) {
      const x = -a.x, z = a.d * 36 - a.z, len = Math.hypot(x, z);
      const w = flow.steer(a, x / len, z / len, a.speed, dt);
      const pace = w.scale ? a.speed * w.scale * turnStride(a, w.fx, w.fz, dt) : 0;
      if (i) jump = Math.max(jump, Math.abs(pace - a.pace));
      a.pace = pace;
      a.x += w.fx * pace * dt;
      a.z += w.fz * pace * dt;
      assert.ok(Math.abs(a.x) < width);
    }
    for (const a of people) for (const b of people)
      if (a !== b) gap = Math.min(gap, Math.hypot(a.x - b.x, a.z - b.z));
  }
  return { gap, jump, lead: people[0].z - people[1].z, pace: people[0].pace };
}
for (const fps of [15, 30, 60]) {
  for (const width of [.36, 1.5]) {
    for (const speed of [1.5, 1.75]) {
      const pair = [[-.06, -2.7, 1, speed], [.06, 0, 1, 1.2]];
      const result = pavement(pair, width, fps);
      assert.deepEqual(pavement(pair, width, fps, true), result);
      assert.ok(result.gap > .8 && result.jump < .25, 'brake once, keep a regular stride');
      if (width > 1 && speed > 1.5) assert.ok(result.lead > 1, 'room to pass');
      else {
        assert.ok(result.lead < -1, 'follow when space or speed is limited');
        assert.ok(Math.abs(result.pace - 1.2) < .01);
      }
    }
  }
  // By the kerb the first choice is blocked for the whole pass.
  const kerb = [[.4, -2.7, 1, 1.65], [.24, 0, 1, .93]];
  const inside = pavement(kerb, .68, fps);
  assert.ok(inside.gap > .8 && inside.lead > 1, 'pass on the open side');
  // Another pedestrian can fill the side that was open one step ago.
  const three = [[.35, 0, 1, 1.65], [.85, -1.9, 1, 1.55], [.6, 12.4, -1, 1.1]];
  const merge = pavement(three, 1.6, fps);
  assert.deepEqual(merge, pavement(three, 1.6, fps, true));
  assert.ok(merge.gap > .56);
}

// A lone walker meets two friends walking abreast. The lone walker gives way
// (sidesteps more), the pair keeps most of its line, and nobody overlaps.
function abreast(fps, friends) {
  const dt = 1 / fps, flow = pedestrianFlow((x, z) => Math.abs(z) < 2.5);
  const l = { x: -4, y: 0, z: .4, npc: { uuid: 'l' } }, f = { x: -4, y: 0, z: -.4, npc: { uuid: 'f' }, cmp: friends ? 'l' : 0 };
  const s = { x: 4, y: 0, z: .75, npc: { uuid: 's' } }, people = [l, f, s], z0 = new Map(people.map(p => [p, p.z]));
  let gap = Infinity; const drift = new Map(people.map(p => [p, 0]));
  for (let i = 0; i < fps * 6; i++) {
    flow.frame(people, dt);
    for (const p of people) {
      const dir = p === s ? -1 : 1, dz = (z0.get(p) - p.z) * .5;
      const len = Math.hypot(1, dz), r = flow.steer(p, dir / len, dz / len, 1.3, dt);
      p.x += r.fx * r.scale * dt * 1.3; p.z += r.fz * r.scale * dt * 1.3;
      drift.set(p, Math.max(drift.get(p), Math.abs(p.z - z0.get(p))));
    }
    for (const p of [l, f]) gap = Math.min(gap, Math.hypot(p.x - s.x, p.z - s.z));
  }
  return { gap, lone: drift.get(s), pair: Math.max(drift.get(l), drift.get(f)), passed: s.x < -2 && l.x > 2 };
}
for (const fps of [30, 60]) {
  const solo = abreast(fps, false), pair = abreast(fps, true);
  assert.ok(pair.passed && pair.gap >= .5, 'everyone passes with room');
  assert.ok(pair.lone > solo.lone && pair.lone > pair.pair, 'the lone walker gives way to a pair');
}
// The customer is waiting at the counter while two people approach from
// opposite directions. The walking pair should pass without crossing
// into the queue or repeatedly changing their mind about which side to use.
{
  function marketPass(x, pace, dt, extra = {}, counter = 0, blocked = false) {
    const a = {x, y:0, z:-4, marketWalk:true, ch:{c:6}, ...extra};
    const p = {x:0, y:0, z:4}, speed = 1.35, flow = pedestrianFlow(()=>!blocked);
    const people = counter ? [a, {x:counter, y:0, z:0}] : [a];
    let gap = Infinity, edge = 0, changes = 0, previous = 0, customer = Infinity;
    for (let i=0; i<8/dt; i++) {
      const len = Math.hypot(a.x,22-a.z), fx = -a.x/len, fz = (22-a.z)/len;
      const step = -pace*dt;
      p.z += step;
      flow.frame(people,dt,p,0,step);
      const steer = flow.steer(a,fx,fz,speed,dt,0,p,0,step);
      const distance = speed*dt*steer.scale;
      a.x += distance*steer.fx; a.z += distance*steer.fz;
      if (steer.fx*previous < -.08) changes++;
      previous = steer.fx;
      gap = Math.min(gap,Math.hypot(a.x,a.z-p.z));
      customer = Math.min(customer,Math.hypot(a.x-counter,a.z));
      edge = Math.max(edge,Math.abs(a.x));
    }
    return {gap,edge,changes,customer,finish:a.x};
  }
  for (const dt of [1/60,1/20,.1]) {
    for (const x of [-.32,0,.32]) for (const pace of [1.4,5]) {
      const {gap,edge,finish} = marketPass(x,pace,dt);
      assert.ok(gap > .62 && edge < 1 && Math.abs(finish) < .7);
    }
    for (const side of [-1,1]) {
      const {gap,customer,changes} = marketPass(.35*side,1.4,dt,{},1.25*side);
      assert.ok(gap > .62 && customer > .62 && changes < 3);
    }
  }
  assert.equal(marketPass(0,1.4,.05,{},0,true).edge,0);
  assert.equal(marketPass(0,20,.05).edge,0);
  assert.ok(marketPass(0,0,.05).gap > .62);
  for (const state of [{_rd:1},{_np:{}},{_crossWalk:1},{xg:1},{cmp:1},{marketWalk:false},{ch:{c:1}},{y:2}])
    assert.equal(marketPass(0,1.4,.05,state).edge,0);
}
for (const width of [.4, .28]) {
  const flow = pedestrianFlow((x, z) => Math.abs(z) < width);
  const pair = [{ x: -3, z: 0, dir: 1 }, { x: 3, z: 0, dir: -1 }];
  for (let t = 0; t < 300; t++) {
    flow.frame(pair, 1 / 30);
    for (const p of pair) {
      const x = p.dir * 60 - p.x, z = -p.z, len = Math.hypot(x, z);
      const s = flow.steer(p, x / len, z / len, 1.4, 1 / 30);
      if (s.yielding) p.dir *= -1;
      p.x += s.fx * s.scale * 1.4 / 30; p.z += s.fz * s.scale * 1.4 / 30;
    }
    const [a, b] = pair;
    assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > .6);
  }
  assert.ok(pair[0].x > 3 && Math.abs(pair[1].x) > 3);
  assert.equal(pair[1].dir, width === .4 ? -1 : 1);
}
console.log('[PASS] NPC pedestrian avoidance and signal gates');

// A pedestrian waiting near a kerb can leave only 20 cm on the preferred
// side. Probe both edges of a two-metre pavement, with room on the inside.
function kerbPass(fps, edge, offset, reverse) {
  const walker = { x:-3, z:edge*.8 }, waiting = { x:0, z:edge*(.8-offset) };
  const people = reverse ? [waiting,walker] : [walker,waiting];
  const flow = pedestrianFlow((x,z)=>Math.abs(z)<1);
  const dt = 1/fps;
  let nearest = Infinity;
  for (let t=0; t<5*fps; t++) {
    flow.frame(people,dt);
    const dx = 8-walker.x, dz = edge*.8-walker.z, len = Math.hypot(dx,dz);
    const s = flow.steer(walker,dx/len,dz/len,1.4,dt);
    walker.x += s.fx*s.scale*dt*1.4;
    walker.z += s.fz*s.scale*dt*1.4;
    assert.ok(Math.abs(walker.z)<1,'left pavement during pass');
    nearest = Math.min(nearest,Math.hypot(walker.x,walker.z-waiting.z));
  }
  assert.ok(walker.x>2.5,'stuck behind waiting citizen at '+[fps,edge,offset,walker.x]);
  assert.ok(nearest>.75,'cut through waiting citizen');
  return [walker.x,walker.z,nearest];
}
for (const fps of [15,30,60]) for (const edge of [-1,1]) for (const offset of [0,.2,.5]) {
  assert.deepEqual(kerbPass(fps,edge,offset,false),kerbPass(fps,edge,offset,true));
}
console.log('[PASS] NPC passing a stationary pedestrian by either kerb');

// A 4 m grid cell repeats at 256 m. A nearby person across the seam must
// still slow the walker down, even with a distant person in the same bucket.
for (const origin of [-256, 0, 256]) {
  const flow = pedestrianFlow(() => false);
  const walker = { x: origin - .5, z: -1 }, near = { x: origin + .5, z: -1 };
  const far = { x: near.x + 256, z: -1 };
  flow.frame([walker, near, far], 1 / 30);
  assert.ok(flow.steer(walker, 1, 0, 1.4, 1 / 30).scale < 1);
  flow.frame([walker, far], 1 / 30);
  assert.equal(flow.steer(walker, 1, 0, 1.4, 1 / 30).scale, 1);
}

// Unreferenced pads survive the HD replacement in the vertex buffer.
// Both carriageways have a live crossing. Its stop bar is not walkable.
function exhaust(it) {
  for (;;) { const next = it.next(); if (next.done) return next.value; }
}
const mesh = {pos:[], uv:[], col:[], idx:[], detail:[]};
for (const x of [42,-6,6]) {
  const a = mesh.detail.length;
  for (const v of [0,12.2]) for (const u of [-6,6]) {
    mesh.pos.push(x+u,0,v-1.8);
    mesh.uv.push(u,v);
    mesh.col.push(.2,0,0);
    mesh.detail.push(2);
  }
  if (x !== 42) mesh.idx.push(a,a+1,a+2,a+1,a+3,a+2);
}
const bars = exhaust(paintedCrossings(mesh)), nets = [{bars}];
assert.equal(bars.length,2);
// The graphics card takes the colours of a road away. The crossings must still be found, the same ones, and nobody may change the kept list.
{
  const road={...mesh}, got=exhaust(keepCrossings(road));
  road.col=new Float32Array(0);
  const left=exhaust(paintedCrossings(road));
  assert.equal(got,undefined); assert.deepEqual(left,bars);
  left[0].ext=3; assert.deepEqual(exhaust(paintedCrossings(road)),bars);
  const p=bars[0], at=(t,s)=>inMouth(bars.slice(0,1),p.x+t*p.ux-s*p.uz,p.z+t*p.uz+s*p.ux);
  assert.deepEqual([at(p.w+1.5,0),at(-p.w-1.5,0),at(p.w+4,0),at(p.w+1.5,p.depth/2+1)],[true,true,false,false]);
}
// A road has live pads, a discarded pad and a two-way street right at the
// minimum width. A pause cannot expose one cache without the other.
{
  const road = structuredClone(mesh), a = road.detail.length;
  road.pos.push(-6, 0, 0, 6, 0, 0, 6, 0, 4);
  road.uv.push(-1, 0, 1, 0, 1, 4);
  road.col.push(0, 0, 0, 0, 0, 0, 0, 0, 0);
  road.detail.push(960, 960, 960);
  road.idx.unshift(a, a+1, a+2);
  for (const _ of keepCrossings(road)) {
    assert.equal(road.bars, undefined);
    assert.equal(road.mid, undefined);
  }
  assert.deepEqual(road.bars, bars);
  assert.deepEqual(road.mid, new Float32Array([0, 0, 0, 2]));
}
// The worker and the sliced fallback must agree on both kinds of paint.
// Include a two way street in the same pack as a retired crossing pad.
{
  const base = mesh.detail.length, transfers = [];
  const road = {
    idx: new Uint32Array([...mesh.idx, base, base+1, base+2, base+1, base+3, base+2]),
    detail: new Float32Array([...mesh.detail, ...Array(4).fill(9*160)]),
    col: new Float32Array([...mesh.col, ...Array(12).fill(0)]),
    pos: new Float32Array([...mesh.pos, -9,0,0, 9,0,0, -9,0,20, 9,0,20]),
    uv: new Float32Array([...mesh.uv, -1.8,0, 1.8,0, -1.8,4, 1.8,4]),
  };
  const fallback = { ...road };
  exhaust(keepCrossings(fallback));
  finish({ road, lod: 'mid' }, transfers);
  assert.deepEqual(transfers, [road.mid.buffer]);
  const copy = structuredClone(road, { transfer: transfers });
  assert.equal(road.mid.byteLength, 0);
  assert.equal(copy.mid.length, 8);
  assert.equal(copy.bars.length, 2);
  assert.deepEqual(copy.mid, fallback.mid);
  assert.deepEqual(copy.bars, fallback.bars);
  copy.col = null;
  exhaust(keepCrossings(copy));
  assert.deepEqual(exhaust(paintedCrossings(copy)), fallback.bars);
  assert.deepEqual(copy.mid, fallback.mid);
}
// A wide step passes straight over a missing strip by the kerb.
// Walkable detail alone includes stop bars and arrows. Check the
// actual triangle intervals and the zebra UV boundary in either order.
{
  const coll=new ChunkCollider();
  const leg=(x,z,X,Z)=>coll.crossingPaved([x,z,0],[X,Z,0]);
  function install(gap) {
    const p={idx:[],pos:[],uv:[],norm:[],detail:[]};
    for(const [lo,hi,kind] of [[-16,-12,1],[-12,12,2],[12+gap,16,1]]) {
      const n=p.detail.length;
      for(const t of [-1.8,10.4])for(const x of [lo,hi]) {
        p.pos.push(x,0,t);
        p.uv.push(x,t+1.8);
        p.norm.push(0,1,0);
        p.detail.push(kind);
      }
      p.idx.push(n,n+1,n+2,n+1,n+3,n+2);
    }
    coll.setRoad('0,0',p);
  }
  install(0);
  assert.ok(leg(-15,-.8,15,1.6) && leg(15,1.6,-15,-.8));
  assert.ok(!leg(-15,4,15,4) && !leg(-15,0,15,2.5));
  assert.ok(leg(-15,4,-13,4));
  install(.06);
  assert.ok(!leg(-15,0,15,0) && !leg(15,0,-15,0));
  coll.setRoad('0,0',null);
  assert.ok(!leg(-15,0,15,0));
}
const key = (x,z) => Math.floor(x/19)*65536 + Math.floor(z/19);
const marks = crossingIndex(nets,key);
assert.ok(marks.paint(6,0) && !marks.paint(6,4) && !marks.paint(42,0));
const pad = {kindAt:()=>1, sidewalkAt:()=>.02};
const through = z => pedestrianLink(pad,()=>-Infinity,()=>0,1,z,11,z,10,true,marks.paint);
assert.equal(through(0),2);
assert.equal(through(4),0);
// The three normal samples miss a short incursion near one end.
const diagonal = {
  kindAt: x=>x<4 ? 0 : 1,
  sidewalkAt: (x,z,k)=>x>=4 && k===2 ? .05 : -Infinity
};
assert.equal(pedestrianLink(diagonal,()=>-Infinity,()=>0,0,0,14,0,14,true,x=>x<12),0);
assert.equal(pedestrianLink(diagonal,x=>x===2?5:-Infinity,()=>0,0,0,14,0,14,true,()=>true),0);
assert.equal(pedestrianLink(diagonal,()=>-Infinity,x=>x===2?3:0,0,0,14,0,14,true,()=>true),0);
function routeAcross({roof=()=>-Infinity,cover=()=>0,raise=()=>0,hole=()=>false,coll}={}) {
  const all = [-12.8,12.8].map(x=>({p:[x,4,x,22],y0:.18,y1:.18,c:2}));
  const edges = new Map(all.map(c=>[c,{n0:[],n1:[]}]));
  const candidates = new Map(all.map((c,i)=>[key(c.p[0],4),[i]]));
  const sw = (x,z,k=1) => hole(x,z) ? -Infinity : Math.abs(x)>=12 ? .18+raise(x) : k===2 ? .02 : -Infinity;
  exhaust(zebraLinks(nets,all,candidates,key,edges,sw,roof,()=>0,cover,marks,coll));
  return [...edges.values()].flatMap(e=>e.n0);
}
const linked = routeAcross();
assert.equal(linked.length,2);
const [ax,az,bx,bz] = linked[0][3];
assert.ok(ax < -12.5 && bx > 12.5 && Math.abs(az)+Math.abs(bz)<.01);
assert.deepEqual(linked[1][3],[bx,bz,ax,az]);
// A kerb corner can be visible only inside the last 80 cm of paint.
const corner=routeAcross({hole:(x,z)=>Math.abs(x)>=12 && z<1.1});
assert.equal(corner.length,2);
assert.ok(corner[0][3][1]>=1.1 && corner[0][3][3]>=1.1);
assert.ok(onCrossing(corner[0][6],-5,1.3) && onCrossing(corner[0][6],5,1.3));
assert.equal(onCrossing(corner[0][6],5,1.9),false);
assert.equal(routeAcross({raise:x=>x>0?4:0}).length,0);
assert.equal(routeAcross({raise:x=>x<0?-4:0}).length,0);
assert.equal(routeAcross({cover:x=>Math.abs(x)<1?3:0}).length,0);
assert.equal(routeAcross({roof:(x,z)=>z>1&&z<3?4:-Infinity}).length,0);
assert.equal(routeAcross({hole:x=>Math.abs(x)<.2}).length,0);
assert.equal(routeAcross({hole:x=>x>12.02 && x<12.08}).length,0);

// Clipping can leave a sound route just to one side. The replacement
// must still pass the ordinary roof, height and kerb checks.
const clipped={crossingPaved:(a,b)=>a[1]>.35 && b[1]>.35};
const around=routeAcross({coll:clipped});
assert.equal(around.length,2);
for (const q of around) assert.ok(q[3][1]>.35 && q[3][3]>.35);
assert.equal(routeAcross({coll:clipped,roof:(x,z)=>Math.abs(x)<1 && z>.3 ? 4 : -Infinity}).length,0);
assert.equal(routeAcross({coll:{crossingPaved:()=>false}}).length,0);
// Two skew kerbs may leave no parallel line. A small change in the
// lateral offset from one end to the other still works both ways.
const skew = routeAcross({coll:{crossingPaved:(a,b)=>
  a[1]>-.7 && a[1]<-.55 && b[1]>-.48 && b[1]<-.25}});
assert.equal(skew.length,2);
const line=skew[0][3];
assert.ok(line[1]<line[3]);
assert.deepEqual(skew[1][3],[...line.slice(2),...line.slice(0,2)]);

// Both pieces of a cut pavement already have a crossing link to the
// other side. They share a landing, even if only one end won the search.
for (const reverse of [false,true]) {
  const points = reverse ? [12.8,18,12.8,-4] : [12.8,-4,12.8,18];
  const left={p:[-12.8,0,-12.8,18],c:2,y0:.18,y1:.18,l:18,x:-12.8,z:9,u:[0,18]};
  const right={p:points,c:2,y0:.18,y1:.18,l:22,x:12.8,z:7,u:[0,22]};
  const all=[left,right];
  cutAtZebras(all,bars);
  assert.equal(all.length,3);
  const edges=new Map(all.map(c=>[c,{n0:[],n1:[]}]));
  const choices=edges.get(left).n0, candidates=new Map();
  for (const [i,c] of all.entries()) {
    const end=i===0 ? 0 : Number(i===1 ? reverse : !reverse);
    const k=key(c.p[end ? c.p.length-2 : 0],0);
    if (!candidates.has(k)) candidates.set(k,[]);
    candidates.get(k).push(i);
    if (i) {
      choices.push([c,end,true]);
      edges.get(c)[end?'n1':'n0'].push([left,0,true]);
    }
  }
  const sw=(x,z,k=1)=>Math.abs(x)>=12 ? .18 : k===2 ? .02 : -Infinity;
  exhaust(zebraLinks(nets,all,candidates,key,edges,sw,()=>-Infinity,()=>0,()=>0,marks));
  const atCut=choices.filter(([c,e])=>c.p[e ? c.p.length-1 : 1]===0);
  assert.equal(atCut.length,2);
  assert.equal(new Set(atCut.map(l=>l[0])).size,2);
  for (const [c,e,,line,,,pad] of atCut) {
    assert.ok(line && pad,'both arms use the paint');
    const back=edges.get(c)[e?'n1':'n0'];
    assert.equal(back.length,1);
    assert.equal(back[0][0],left);
    assert.deepEqual(back[0][3],[...line.slice(2),...line.slice(0,2)]);
    assert.equal(back[0][6],pad);
  }
}

// A direct link at the same corner can start metres beyond the closest
// chain. Both ends need uninterrupted pavement to the alternate route.
function cornerLink({missing=false, elevated=false, safe=false, oneWay=false, skew=false, gap=false}={}) {
  const all=[[-12.8,0],[12.8,0],[-12.9,3],[12.9,skew?-4:4]].map(([x,z])=>
    ({p:[x,z,x,z+32],c:2,y0:.18,y1:.18}));
  const [,,left,right]=all;
  if (elevated) right.y0+=4;
  const edges=new Map(all.map(c=>[c,{n0:[],n1:[]}]));
  const grid=new Map();
  for (let i=0;i<all.length;i++) {
    const k=key(...all[i].p);
    if (!grid.has(k)) grid.set(k,[]);
    grid.get(k).push(i);
  }
  const direct=[right,0,true], back=[left,0,true];
  edges.get(left).n0.push(direct);
  if (!oneWay) edges.get(right).n0.push(back);
  const sw=(x,z,k=1)=>Math.abs(x)>=12 ? .18 : k===2 ? .02 : -Infinity;
  const coll={crossingPaved(a,b,pavementOnly) {
    if (pavementOnly) {
      if (skew && Math.min(Math.abs(a[1]),Math.abs(b[1]))<.9) return false;
      return !missing || a[0]<0;
    }
    return safe || Math.abs(a[1]-b[1])<.01 ||
      skew && !gap && Math.max(Math.abs(a[1]),Math.abs(b[1]))<1.5;
  }};
  exhaust(zebraLinks(nets,all,grid,key,edges,sw,()=>-Infinity,()=>0,()=>0,marks,coll));
  assert.equal(edges.get(left).n0[0],direct);
  const returns=edges.get(right).n0.filter(q=>q[0]===left && q[1]===0);
  assert.deepEqual(returns,oneWay?[]:[back]);
  return [direct,back];
}
{
  const [direct,back]=cornerLink();
  assert.deepEqual(direct[3],[ax,az,bx,bz]);
  assert.deepEqual(back[3],[bx,bz,ax,az]);
  for (const opts of [{missing:true},{elevated:true},{safe:true},{oneWay:true}])
    assert.equal(cornerLink(opts)[0][3],undefined);
  // The centre works for the main paths, but both corner approaches
  // need their own landing inside the paint, on opposite sides.
  const [out,home]=cornerLink({skew:true});
  assert.ok(out[3],'approach both ends inside the marked width');
  const [x,z,u,w]=out[3];
  assert.ok(x<-12.5 && u>12.5 && z>.9 && z<1.24 && w<-.9 && w>-1.24);
  assert.deepEqual(home[3],[u,w,x,z]);
  assert.equal(home[6],out[6]);
  for (const opts of [{gap:true},{missing:true},{elevated:true},{oneWay:true},{safe:true}])
    assert.equal(cornerLink({skew:true,...opts})[0][3],undefined);
}

// A moving car, the far end of a stopped queue and a clear flyover.
const walker = {x:-12,y:2,z:0,spd:1.2,_np:{}};
const car = {active:true,len:4.6,wid:1.9,motion:[0,4,0,0,-9,2,-9,0,1]};
const safe = () => crossingClear(walker,{agents:[car]},null,0,0,24,0);
assert.equal(safe(),false);
car.motion[6]=9;
assert.equal(safe(),true);
car.motion[1]=car.motion[6]=0;
car.motion[4]=10;
assert.equal(safe(),false);
car.motion[5]=6;
assert.equal(safe(),true);

// At a slanted kerb, use the surveyed shift in local coordinates. An
// ordinary crossing still has its full width and no special signal gate.
{
  const pad={x:8,z:-13,ux:.6,uz:.8,site:{start:-11,end:10,shift:.45,gateSlope:.1}};
  const allowed=(s,u)=>fitsKerb(pad,pad.x+s*.6+u*.8,pad.z+s*.8-u*.6);
  for(const sign of [-1,1]) {
    assert.ok(allowed(9.1,.45+sign*.099));
    assert.ok(!allowed(9.1,.45+sign*.101));
    assert.ok(allowed(2,.45+sign*.75));
    assert.ok(!allowed(2,.45+sign*.85));
  }
  assert.ok(fitsKerb({},0,0) && fitsKerb(null,0,0));
  assert.equal(crossingPace(.8,20),20/17);
  assert.equal(crossingPace(1.7,20),1.7);
  const via=[null,0,true,null,false,false,pad];
  for (const sign of [-1,1]) {
    const person={spd:1.3,_np:{}};
    assert.ok(crossingClear(person,{},null,8,-13,12*sign,16*sign));
    assert.equal(crossingClear(person,{},null,8,-13,12*sign,16*sign,via),false);
  }
}

// A 45-degree approach and its normal both project onto the same
// light axis. This is an ordinary green, not an all-axis scramble.
function cornerPhase(flags,t,x,z) {
  const light=[0,0,1,0,0,0,flags];
  const go=(_,__,dx,dz,advance)=>{
    const axis=Math.abs(dx)>=.65*Math.hypot(dx,dz)?0:1;
    return signalPhaseState(light,t+advance,axis).ped>.9 && !signalFlash();
  };
  assert.ok(go(0,0,x,z,0) && go(0,0,x,z,.5));
  return crossingClear(walker,{pedLight:()=>light},go,0,0,x,z);
}
assert.ok(cornerPhase(SIGNAL_FLAG.LEFT_ARROW,.2,5,5));
assert.ok(cornerPhase(SIGNAL_FLAG.LEFT_ARROW,.2,-9,9));
// At 48.8, a ten-second probe already sees the next cycle. An
// eight-second crossing would run into that green and must wait.
assert.equal(cornerPhase(SIGNAL_FLAG.DIAGONAL,48.8,0,9.6),false);

// The 21 s road phases can be followed by a shorter scramble. Verify
// both axes and the second steady interval on a no-arrow signal.
for (const flags of [0,SIGNAL_FLAG.LEFT_ARROW,SIGNAL_FLAG.DIAGONAL]) for (const axis of [0,1]) {
  let admitted=0;
  const light = [0,0,1,0,0,0,flags];
  const cycle = flags & SIGNAL_FLAG.DIAGONAL ? 55 : 42;
  const x = axis ? 0 : 32, z = axis ? 32 : 0;
  for (let f=0; f<30*cycle; f++) {
    const t=f/30;
    const go = (_,__,dx,dz,advance) => signalPhaseState(light,t+advance,dx ? 0 : 1).ped>.9 && !signalFlash();
    if (!go(0,0,x,z,0) || !go(0,0,x,z,.5) || !crossingClear(walker,null,go,0,0,x,z)) continue;
    assert.ok(t>=axis*21 && t+32/walker._np.speed<(axis+1)*21);
    admitted++;
  }
  assert.ok(admitted>=30);
}
console.log('[PASS] Live zebra, kerbs, height separation, vehicle gaps and crossing phase');

// 유모차 자리(own = 미는 사람): 마주 오는 사람은 유모차를 비켜 가고, 미는 사람은 자기 유모차 때문에 멈칫하지 않는다
{
  const flow = pedestrianFlow(() => true), ch = { c: 5 }, dt = 1 / 30;
  const pusher = { x: 0, y: 0, z: 0, ch, strl: true }, walker = { x: 4, y: 0, z: .1, ch }, prop = { x: .7, y: 0, z: 0 };
  let minD = Infinity;
  for (let i = 0; i < 90; i++) {
    prop.x = pusher.x + .7; prop.z = pusher.z;
    flow.frame([pusher, walker, prop], dt);
    if (i === 0) prop._walk.own = pusher._walk;
    const sp = flow.steer(pusher, 1, 0, 1, dt), sw = flow.steer(walker, -1, 0, 1.3, dt);
    if (i > 0) assert.ok(sp.scale > .9 || Math.hypot(walker.x - pusher.x, walker.z - pusher.z) < 3, 'pusher not braking for its own stroller');
    pusher.x += sp.fx * sp.scale * dt; pusher.z += sp.fz * sp.scale * dt;
    walker.x += sw.fx * sw.scale * 1.3 * dt; walker.z += sw.fz * sw.scale * 1.3 * dt;
    minD = Math.min(minD, Math.hypot(walker.x - prop.x, walker.z - prop.z));
  }
  assert.ok(minD > .4, 'oncoming walker steers around the stroller ' + minD.toFixed(2));
  // 벤치 앞에 세워 둔 유모차(앉은 부모, 움직이지 않음)도 비켜 간다
  { const fl = pedestrianFlow(() => true), w2 = { x: 4, y: 0, z: .05, ch }, parked = { x: 0, y: 0, z: 0 }; let m2 = Infinity;
    for (let i = 0; i < 180; i++) { fl.frame([w2, parked], dt); if (i === 0) parked._walk.own = parked; const sw = fl.steer(w2, -1, 0, 1.3, dt); w2.x += sw.fx * sw.scale * 1.3 * dt; w2.z += sw.fz * sw.scale * 1.3 * dt; m2 = Math.min(m2, Math.hypot(w2.x, w2.z)); }
    assert.ok(m2 > .4 && w2.x < -1, 'walker passes a parked stroller ' + m2.toFixed(2) + ' ' + w2.x.toFixed(1)); }
  console.log('[PASS] strollers: others pass around, the pusher keeps going (min gap ' + minD.toFixed(2) + ' m)');
}

// Stepping over to an overlapping piece of pavement: on to the first point still ahead, not back to its end.
{
  const p = [0, 0, 2, 0, 5, 0, 30, 0];
  assert.equal(passed(p, 0, 1, 3, .5), 2);
  assert.equal(passed(p, 0, 1, -1, .5), 0, 'before its start');
  assert.equal(passed(p, 0, 1, 3, 8), 0, 'a line somewhere else');
  assert.equal(passed(p, 3, -1, 28, 0), 2, 'from its far end');
  assert.equal(passed([0, 0, 2, 0, 3, 0], 0, 1, 9, 0), 2, 'never past the last point');
}

// A pavement with people both ways: whoever is between two others keeps to one side instead of dodging each in turn, which looked like a tremble.
{
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, L = 60, W = 2, N = 40, dt = 1 / 30, flow = pedestrianFlow((x, z) => Math.abs(z) < W);
  const P = Array.from({ length: N }, (_, i) => ({ x: rnd() * L, z: (rnd() * 2 - 1) * W * .8, d: i & 1 ? 1 : -1, v: 1.1 + rnd() * .5, turned: 0, yaw: null }));
  let flips = 0, gone = 0, ideal = 0; const minutes = 120 * N / 60;
  for (let t = 0; t < 120 / dt; t++) {
    flow.frame(P, dt);
    for (const p of P) {
      const dx = p.d * 8, dz = p.d * .4 - p.z, l = Math.hypot(dx, dz), r = flow.steer(p, dx / l, dz / l, p.v, dt); if (r.yielding) p.d *= -1;
      const q = p.v * dt * r.scale; p.x = (p.x + r.fx * q + L) % L; p.z += r.fz * q; gone += r.fx * q * p.d; ideal += p.v * dt;
      const yaw = Math.atan2(r.fx, r.fz), by = p.yaw === null ? 0 : Math.atan2(Math.sin(yaw - p.yaw), Math.cos(yaw - p.yaw)), now = Math.abs(by) > .3 ? by : 0; if (p.turned * now < 0) flips++; p.turned = now; p.yaw = yaw;
    }
  }
  console.log(`two-way pavement: ${(flips / minutes).toFixed(1)} direction flips a person minute, ${(100 * gone / ideal).toFixed()}% of the free pace`);
  assert.ok(flips / minutes < 10, 'nobody trembles between two people'); assert.ok(gone / ideal > .5, 'and people still get on');
}

// carjack.js keeps notes on the citizens it steers round things. npc.js must not use the same names: a shared one made
// citizens who walked freely believe they were stuck, and turn round every ten seconds.
{
  const { readFileSync } = await import('node:fs'), read = f => readFileSync(new URL(`../public/${f}`, import.meta.url), 'utf8');
  const npc = read('npc/npc.js').replace(/function Citizen\(\) \{[\s\S]*?\n\}/, '');
  const names = new Set(read('carjack/carjack.js').match(/\ba\._[a-z]\w*/gi));
  assert.ok(names.size > 8);
  for (const n of names) assert.ok(!new RegExp(`\\${n.slice(1)}\\b`).test(npc), `${n} is written by carjack.js and used in npc.js`);
}

// A walk starts on a validated sidewalk sample and retains its crossing.
{
  const { faceCommute, commuteTurn } = await import('../public/npc/walking.js');
  const p = [20,10, 40,10, 80,10], ch = {p};
  const actor = {ch,pts:p,vi:1,d:-1,x:54,z:10.5,activity:'commute_transit',npc:{walkTo:[480,12]}};
  faceCommute(actor);
  assert.deepEqual([actor.vi,actor.d,actor.x,actor.z],[2,1,54,10.5]);
  assert.equal(actor.yaw,Math.PI/2);
  faceCommute(actor);
  assert.equal(actor.vi,2);
  actor.npc.walkTo = [6,10];
  faceCommute(actor);
  assert.deepEqual([actor.vi,actor.d,actor.x,actor.z],[1,-1,54,10.5]);
  assert.equal(actor.yaw,-Math.PI/2);
  actor.x=40; actor.z=10;
  const left=[{p:[-110,10, 40,10]},1];
  const right=[{p:[40,10, 60,10]},0];
  const cross=[{p:[40,19, 0,19]},0,1,[40,10,40,19]];
  const ways=[right,cross,left];
  assert.equal(commuteTurn(actor,ways,right),left,'long street towards home');
  actor.npc.walkTo=[100,10];
  assert.equal(commuteTurn(actor,ways,left),right,'towards school');
  actor.npc.walkTo=[36,21];
  assert.equal(commuteTurn(actor,ways,left),cross,'choose the existing kerb crossing');
  assert.equal(commuteTurn(actor,[left],left),left,'do not invent a missing crossing');
  assert.deepEqual(cross[3],[40,10,40,19]);
  actor.activity='errand_shop';
  assert.equal(commuteTurn(actor,ways,right),right,'an errand keeps its existing route');
  actor.activity='commute_transit'; actor.npc.walkTo=undefined;
  assert.equal(commuteTurn(actor,ways,right),right);
}

// A walker passing a stop keeps going, even if closer than a real rider.
{
  const { createBusRiders, createShelterWait, createMetroFlow } = await import('../public/npc/regional-crowd.js');
  const { doorPoint } = await import('../public/traffic-ext/bus-doors.js');
  const ctx = { px:0, pz:0, h:19.5, wkEnd:false, unseen:()=>false };
  const walker = (x,z,commute) => ({ x,z,y:0,hs0:3,activity:'commute_transit',npc:{commute} });
  const mouth = { x:0, z:0, yaw:0, mx:0, mz:-2.6, y:0 };
  const school = walker(.1,0,'walk'), local = walker(.4,0);
  createMetroFlow({rate:()=>[0,60]}).frame(1,0,[mouth],[school,local],ctx);
  assert(!school._rd);
  assert.equal(local._rd,5);
  for (const seoul of [true,false]) {
    const stop = {x:-3.4,z:4,tx:0,tz:1}, line = createShelterWait(null,{seoul});
    const pupil = walker(-3.4,4.5,'walk'), here = walker(-3.4,15.5);
    for (let i=0;i<70;i++) line.frame(.1,i/10,18,[stop],[],[pupil,here],ctx);
    assert(!pupil.st && !pupil._rd);
    assert.equal(here._rd,10);
    const bus = {active:true,isBus:true,slot:2,len:11,spawnN:1,edge:{id:7,kr:!seoul},
      doorAt:0,_dw:7,motion:[0,0,7,28,0,0,0,0,1]};
    const [x,z] = doorPoint(bus,0,2.55);
    const walking = walker(x,z,'walk'), ready = walker(x,z);
    createBusRiders({seoul}).frame(.05,0,[bus],[walking,ready],ctx);
    assert(!walking.st && !walking._rd);
    assert.equal(ready._rd,1);
  }
}
