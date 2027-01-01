// A narrow Seoul street fixture. Only the map knows of the crossing at x=125.
// The junction halo also discounts the asphalt 25 m west of it.
import assert from 'node:assert/strict';
import { plan, walker, cellOf } from '../public/nav/nav.js';

const bytes = new ArrayBuffer(24), d = new DataView(bytes);
new Uint8Array(bytes).set([83,88,87,75,1]); // SXWK v1
d.setUint32(6, 1, true);
d.setInt32(10, 1250, true); d.setInt32(14, 500, true);
// The pack stores the roadway axis, +X for this east-west street.
d.setInt16(18, 10000, true); d.setUint8(22, 40);
globalThis.document = { baseURI: 'https://example.invalid/' };
let requests = 0;
globalThis.fetch = async () => {
  requests++;
  return { ok: true, arrayBuffer: () => bytes, json: () => ({ rows: [[0,0,114,50]] }) };
};
globalThis.requestAnimationFrame = f => setTimeout(f, 0);

const pos = [], detail = [], idx = [];
function strip(lo, hi, type) {
  const i = pos.length / 3;
  pos.push(0,0,lo, 220,0,lo, 220,0,hi, 0,0,hi);
  detail.push(type,type,type,type);
  idx.push(i,i+1,i+2,i,i+2,i+3);
}
strip(46, 54, 0); strip(42, 46, 1); strip(54, 58, 1);
// A roadside pad also carries the stop line and turn arrows. It has
// just two triangles here, so the v=3.6 edge runs through both faces.
const uv = new Array(pos.length/3*2).fill(0);
pos.push(30,0,46, 42,0,46, 42,0,54, 30,0,54);
uv.push(-4,0, -4,12, 4,12, 4,0);
detail.push(2,2,2,2);
idx.push(12,13,14, 12,14,15);
const norm = pos.map((v, i) => +(i % 3 === 1));
const collider = { _p: new Map([[0, { pos, norm, idx, detail, uv }]]), byChunk: new Map(), extra: [] };
const st = { mode: 'walk', pos: { x: 125, z: 30 }, camYaw: -Math.PI };
const g = { streamer: { collider }, st, keys: new Set(), heightAt: () => 0, coverAt: () => 0 };
const pad = (await plan(g,42,43,125,57,{cache:false})).grid;
for (const z of [47,50,53]) {
  assert.equal(pad.kind[cellOf(pad,32,z)],3);
  assert.equal(pad.kind[cellOf(pad,39,z)],1,'an approach arrow is not a crossing');
}
assert.equal(pad.kind[cellOf(pad,125,50)],1,'do not restore an old map crossing removed by the survey');
assert.equal(requests,0,'live road data already includes crossings');
// A legacy surface has no pad geometry. Preserve the mid-block map fallback
// and the old intersection challenge on the same street.
collider._p.set(0, {pos,norm,idx:idx.slice(0,18),detail});
let safe = 0;
for (const x of [100,105,110,115,120,125]) {
  const route = await plan(g, x, 43, x, 57, { cache: false });
  assert.ok(route.ok);
  const a = route.pts.findIndex(p => p[1] >= 50);
  const [x1,z1] = route.pts[a-1], [x2,z2] = route.pts[a];
  const mid = x1 + (x2-x1) * (50-z1)/(z2-z1);
  if (Math.abs(mid - 125) <= 2.5) safe++;
}
let calls = 0;
g.traffic = { pedGo() { calls++; return false; } };
const w = walker(g, { pace: true, budget: 1e9 }), trip = w.go(125, 80);
while (w.job.busy) await new Promise(r => setTimeout(r, 1));
const grid = w.job.grid;
assert.equal(grid.cost[cellOf(grid, 125, 50)], 21);
for (const z of [47,53]) assert.equal(grid.kind[cellOf(grid,125,z)],3,'zebra reaches across the road');
for (const x of [120,130]) assert.equal(grid.kind[cellOf(grid,x,50)],1,'do not mark along the lanes');
st.pos.z = 45.4;
w.step(1/30); w.run(true);
console.log('Map-only crossing', { safe, calls, waiting: w.waiting, running: w.running });
assert.equal(safe, 6);
assert.ok(calls && w.waiting && !g.keys.size, 'a mapped crossing still has a signal');
g.traffic.pedGo = () => true;
w.step(1/30); w.run(true);
assert.ok(g.keys.has('KeyW') && !w.running, 'walk into the crossing');
w.stop();
assert.equal(await trip, 'stopped');
const remote = await plan(g, 5, 43, 5, 57, { cache: false });
assert.ok(remote.ok, 'missing links must not strand walkers');

// The faster gait needs a clear stretch ahead, not just a sidewalk underfoot.
st.pos = { x: 60, z: 44 };
st.camYaw = -Math.PI / 2;
const along = w.go(180, 44);
while (w.job.busy) await new Promise(r => setTimeout(r, 1));
w.step(1/30);
assert.ok(w.job.pavement && w.job.canRun);
w.job.grid.kind[cellOf(w.job.grid, 67, 44)] = 3;
w.step(1/30);
assert.equal(w.job.pavement, false, 'do not start a short sprint just before the crossing');
w.stop();
await along;

// Hongdae. The body may still be on the kerb when the 1 m cell has
// already changed to zebra. A thin approach can have the alley cost.
st.pos = { x:125, y:0, z:30 }; st.camYaw = -Math.PI;
collider.kindAt = (x,z) => z < 46 || z > 54 ? 2 : 1;
collider.inTrafficLane = (x,z) => z >= 46 && z <= 54;
const clear = () => st.pos.z >= 54.4;
const visit = w.go(125,56,{r:2.6,goalR:1,settle:clear});
while (w.job.busy) await new Promise(r=>setTimeout(r,1));
const g2=w.job.grid;
const kerbCell=cellOf(g2,125,45.9), laneCell=cellOf(g2,125,47.3);
g2.kind[kerbCell]=3;
g2.kind[laneCell]=1;
g2.cost[laneCell]=27;
st.pos.z=45.9;
g.traffic.pedGo=(x,z,u,v,ahead,steady)=>!!steady && !ahead;
w.step(1/30);
assert.ok(w.waiting && !g.keys.size,'hold at the real kerb through the last half second of green');
g.traffic.pedGo=()=>true;
w.step(1/30);
assert.ok(g.keys.has('KeyW'));
st.pos.z=53.6;
g.traffic.pedGo=()=>false;
w.step(1/30);
assert.ok(w.on && g.keys.has('KeyW'),'do not hand back control in traffic');
st.pos.z=54.6;
w.step(1/30);
assert.ok(!w.on && !g.keys.size);
assert.equal(await visit,'arrived');

st.pos.z=30;
let timeLeft=true;
const late=w.go(125,56,{r:2.6,goalR:1,settle:clear,canCross:()=>timeLeft});
while (w.job.busy) await new Promise(r=>setTimeout(r,1));
st.pos.z=45.4;
w.step(1/30);
assert.ok(w.waiting && !g.keys.size);
timeLeft=false;
g.traffic.pedGo=()=>true;
w.step(1/30);
assert.ok(!w.on && !g.keys.size,'stay on the kerb if the invitation will expire during the crossing');
assert.equal(await late,'failed');

// A long red, or a stream of approaching cars, cannot be outwaited
// by walking into it. Resume when the way clears, or return at the kerb.
for (const red of [true,false]) {
  st.pos.z=30;
  const trip=w.go(125,80);
  while (w.job.busy) await new Promise(r=>setTimeout(r,1));
  st.pos.z=45.4;
  g.traffic.pedGo=()=>!red;
  g.traffic.agents=red?[]:[{active:1,motion:[0,6,0,0,119,0,50,0,0,Math.PI/2]}];
  for (let tick=0;tick<(red?76:16)*30;tick++) {
    w.step(1/30);
    assert.ok(!g.keys.size && (red?w.waiting:w.yielding),'stay at the kerb');
  }
  if(red){
    for(let tick=0;tick<50*30 && w.on;tick++)w.step(1/30);
    assert.ok(!w.on && !g.keys.size);
    assert.equal(await trip,'blocked');
  } else {
    g.traffic.agents=[];
    w.step(1/30);
    assert.ok(g.keys.has('KeyW'));
    w.stop();assert.equal(await trip,'stopped');
  }
}

// On an oblique approach, a centre still on the pavement is not enough.
// Walk parallel to the kerb, turn at the marked crossing, then wait.
st.pos={x:116,y:0,z:44.6}; st.camYaw=-Math.PI/2;
g.traffic={pedGo:()=>false};
const bend=w.go(125,56,{r:2,settle:clear,canCross:()=>true});
while (w.job.busy) await new Promise(r=>setTimeout(r,1));
const turnGrid=w.job.grid;
w.job.pts=[[116,44.6],[124,45.95],[125,56]];
turnGrid.kind[cellOf(turnGrid,124,45.95)]=2;
for (let i=0; i<240 && w.on && !w.waiting; i++) {
  w.step(1/30);
  if(g.keys.has('KeyW')){
    st.pos.x-=Math.sin(st.camYaw)*1.4/30;
    st.pos.z-=Math.cos(st.camYaw)*1.4/30;
  }
}
assert.ok(w.waiting && st.pos.x>121 && st.pos.z+.4<46,'wait with both feet on the kerb');
w.stop();assert.equal(await bend,'stopped');

// A waypoint just inside the zebra points along the traffic rather
// than across it. Only the crossing axis has a red light.
st.pos={x:122.7,y:0,z:45.4};st.camYaw=Math.atan2(2.3,1.8)-Math.PI;
g.traffic.pedGo=(x,z,dx)=>Math.abs(dx)>=.65;
const skew=w.go(125,56,{r:2,settle:clear,canCross:()=>true});
while(w.job.busy) await new Promise(r=>setTimeout(r,1));
w.job.pts=[[122.7,45.4],[125,47.2],[125,56]];
const bendGrid=w.job.grid;
bendGrid.kind[cellOf(bendGrid,123.8,46.26)]=3;
w.step(1/30);
assert.ok(w.waiting && !g.keys.size,'read the light for the crossing instead of a short turn');
g.traffic.pedGo=()=>true;
w.step(1/30);
assert.ok(w.on && g.keys.has('KeyW'));
w.stop();assert.equal(await skew,'stopped');
