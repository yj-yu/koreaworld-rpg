// node tests/hd-zebra-clearance.mjs
// Reproduce road-shader interpolation on live triangles. The white paint
// of a zebra is opaque, so test the gaps where the shader discards pixels.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { applyHdPaint } from '../public/traffic-ext/hd-paint.js';
import { compactPaintEdges, compactStripe } from '../public/traffic-ext/street-lines.js';
import { crossingKey, diagonalPads, diagonalPerimeter, raisedStrips, overlap } from '../public/traffic-ext/crossing-paint.js';
import { cornerPlanes } from '../scripts/lib/crossing-outlines.mjs';
import { diagonalArms } from '../scripts/lib/diagonal-arms.mjs';
import { paintedCrossings } from '../public/npc/crosswalk.js';
import { DIAGONALS, STATIONS } from '../public/structs/station-paint.js';
import { forkEdges } from '../public/structs/road-paint.js';
import { hdChunk } from '../public/traffic-ext/hd-roads.js';
import { buildRoadGraph, sampleEdgeAt, turnOf } from '../src/traffic/road-graph.js';
import { laneCount, laneOffset } from '../src/traffic/lanes.js';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { decodeChunk, encodeChunk, decodeTerrainOverview, ROOF_PALETTE } from '../src/chunk-format.js';
import { getWorkerBridges, setHanBridgePacked } from '../src/han-geo.js';

// The road shader's bars: a lattice of 96 cm, stretched to end with a whole bar 10 cm from the kerb.
const steps=w=>Math.floor((w+.385)/.48),lattice=(u,w)=>u*(.48*steps(w)-.24)/(w-.1);
function sample({idx,pos,detail,uv,col},x,z,accept=d=>d>=10,layers) {
  let top;
  for (let j=0;j<idx.length;j+=3) {
    const a=idx[j],b=idx[j+1],c=idx[j+2],code=detail[a];
    if (!accept(code)) continue;
    const dx=x-pos[3*a],dz=z-pos[3*a+2];
    const bx=pos[3*b]-pos[3*a],bz=pos[3*b+2]-pos[3*a+2];
    const cx=pos[3*c]-pos[3*a],cz=pos[3*c+2]-pos[3*a+2],det=bx*cz-bz*cx;
    const q=(dx*cz-dz*cx)/det,r=(bx*dz-bz*dx)/det;
    if (!(q>=-1e-6 && r>=-1e-6 && q+r<=1.000001)) continue;
    const read=fn=>fn(a)*(1-q-r)+fn(b)*q+fn(c)*r;
    const y=read(i=>pos[3*i+1]);
    if (!layers && top && top.y>=y) continue;
    const u=read(i=>uv[2*i]),v=read(i=>uv[2*i+1]),hw=read(i=>col[3*i])*30;
    const clearance=Math.min(read(i=>(col[3*i+2]>>8&255)-128),read(i=>(col[3*i+2]>>16)-64));
    const green=read(i=>col[3*i+1]),stripe=green<-.5?u+green+4:lattice(u,hw);
    const hit={y,code,u,v,hw,stripe,clearance,ink:read(i=>col[3*i+2]),fork:read(i=>(col[3*i+2]>>6)&3),j:24*green-6};
    layers?.push(hit);
    if (!top || y>top.y) top=hit;
  }
  return top;
}

// A real two-way road has a centre vertex and a three-metre maximum
// longitudinal step. Put the whole crossing between two rows.
function mesh(...strips) {
  const pos=[],col=[],uv=[],detail=[],idx=[];
  for (const {arm=false,bend=false,deck=false,start=-10.5,end=10.5,step=3,offset=0,height=0} of strips) {
    const count=Math.ceil((end-start)/step);
    for (let i=0;i<=count;i++) {
      const v=start+(end-start)*i/count,n=detail.length;
      for (const u of [7,0,-7]) {
        const x=u+offset+(bend ? .02*v*v : 0);
        pos.push(arm?v:x,deck?6:height,arm?x:v);
        uv.push(u/5,v/5);
        col.push(.15,1,.1);
        detail.push(1120+(deck?8:0));
      }
      if (i) for (const a of [n-3,n-2]) idx.push(a,a+3,a+1,a+3,a+4,a+1);
    }
  }
  return {pos:Float32Array.from(pos),col:Float32Array.from(col),uv:Float32Array.from(uv),
    detail:Float32Array.from(detail),idx:Uint32Array.from(idx),norm:new Float32Array(pos.length)};
}
// A walk runs from kerb to kerb of our road, so its middle can slide along it from the surveyed one.
const slides=(p,x,z,d)=>Math.abs((p.x-x)*p.ux+(p.z-z)*p.uz)<3.1 && Math.abs((p.x-x)*p.uz-(p.z-z)*p.ux)<d;
const zebra=[0,0,0,1,7,1.2];
// A crossing over a cut in the asphalt can have a redundant vertex
// on a straight boundary. Preserve the sloping surface and the phase,
// including when the worker receives the right-hand triangle first.
{
  const base=38;
  function mesh() {
    return {pos:[-1,0,-1, 0,1,0, 2,2,0, 1,1,2, 4,3,0],
      uv:[1,2, 0,3, 2,3, 1,5, 4,3],norm:Array(5).fill([0,1,0]).flat(),
      col:Array(5).fill([.6,.6,.6]).flat(),detail:[3,2,2,2,2],
      idx:[0,0,0, 1,3,2, 2,3,4].map(i=>i+base)};
  }
  for(const reverse of [false,true]) {
    const m=mesh();
    if(reverse)m.idx.push(...m.idx.splice(3,3));
    compactPaintEdges(m,base,1,3);
    assert.deepEqual(m.idx,[0,0,0,1,2,3].map(i=>base+i));
    assert.deepEqual(m.pos,[-1,0,-1, 0,1,0, 1,1,2, 4,3,0]);
    assert.deepEqual(m.uv,[1,2, 0,3, 1,5, 4,3]);
    assert.deepEqual(m.detail,[3,2,2,2]);
    assert.equal(m.norm.length,12);
    assert.equal(m.col.length,12);
  }
  for(const change of [m=>m.pos[7]+=.001,m=>m.pos[8]+=.01,m=>m.uv[5]+=.001,
    m=>m.idx.push(base+1,base+2,base+4),m=>m.idx.splice(6,3,base+3,base+2,base+4)]) {
    const m=mesh();
    change(m);
    const intact=structuredClone(m);
    compactPaintEdges(m,base,1,3);
    assert.deepEqual(m,intact,'keep crests, turns, UV changes and unpaired faces');
  }
}
// Three triangles meet at a point halfway along a sloped edge.
// A centre fan, a broken fan or a changed texture must stay intact.
{
  const base=98;
  function strip(ids=[1,0,2, 1,2,3, 1,3,4]) {
    return {pos:[0,1,0, 2,2,0, 1,1.5,2, 3,2.5,2, 4,3,0],
      uv:[0,3, 2,3, 1,5, 3,5, 4,3],norm:Array(5).fill([0,1,0]).flat(),
      col:Array(15).fill(.6),detail:Array(5).fill(2),idx:ids.map(i=>i+base)};
  }
  for(const order of [undefined,[3,4,1, 0,2,1, 1,2,3]]) {
    const m=strip(order);
    compactPaintEdges(m,base,0,0);
    assert.deepEqual(m.idx,[0,1,2, 0,2,3].map(i=>base+i));
    assert.deepEqual(m.pos,[0,1,0, 1,1.5,2, 3,2.5,2, 4,3,0]);
    assert.deepEqual(m.uv,[0,3, 1,5, 3,5, 4,3]);
    assert.equal(m.detail.length,4);
  }
  for(const change of [m=>m.pos[4]+=.001,m=>m.pos[10]+=.001,m=>m.uv[7]+=.001,
    m=>m.idx.push(base+1,base+4,base),m=>m.idx.splice(3,3),
    m=>m.idx.splice(3,3,base+1,base+3,base+2)]) {
    const m=strip();
    change(m);
    const original=structuredClone(m);
    compactPaintEdges(m,base,0,0);
    assert.deepEqual(m,original,'preserve topology, winding, height and texture');
  }
}
// A long divider may spend most of the near-tile budget on internal
// triangulation. Keep the crest, the transverse slope and the UV phase
// even if the input triangles arrive in the opposite longitudinal order.
{
  const base=173,start=3,w=.08;
  const m={pos:Array(9).fill(0),norm:Array(9).fill(1),col:Array(9).fill(0),
    detail:[3,3,3],uv:Array(6).fill(0),idx:[base,base+1,base+2]};
  for(let z=-6;z<=6;z++) {
    for(const x of [-w,w]) {
      m.pos.push(x,2-.032*Math.abs(z)+.025*x,z);
      m.norm.push(0,1,0);
      m.col.push(.6,.6,.62);
      m.detail.push(4);
      m.uv.push(x,z+11.5);
    }
    const i=base+m.detail.length-4;
    if(z>-6)m.idx.splice(3,0,i,i+2,i+3,i,i+3,i+1);
  }
  for(const change of [q=>q.idx.splice(9,3),q=>q.uv[14]=0,q=>q.idx[4]=q.idx[10]]) {
    const invalid=structuredClone(m);
    change(invalid);
    const prior=structuredClone(invalid);
    compactStripe(invalid,base,start,3,w);
    assert.deepEqual(invalid,prior,'partial stripe, clipped edge or disconnected face');
  }
  compactStripe(m,base,start,3,w);
  assert.deepEqual(m.idx.slice(0,3),[base,base+1,base+2]);
  assert.deepEqual(m.detail,[3,3,3,4,4,4,4,4,4]);
  assert.equal(m.idx.length,15);
  for(let j=3;j<m.idx.length;j+=3) {
    const [a,b,c]=m.idx.slice(j,j+3).map(i=>(i-base)*3),p=m.pos;
    assert.ok((p[b+2]-p[a+2])*(p[c]-p[a])>(p[b]-p[a])*(p[c+2]-p[a+2]),'upward face');
  }
  m.idx=m.idx.map(i=>i-base);
  for(const x of [-.075,0,.075])for(let z=-6;z<=6;z+=.125) {
    const hit=sample(m,x,z,d=>d===4);
    assert.ok(hit && Math.abs(hit.v-z-11.5)<1e-6 && Math.abs(hit.u-x)<1e-6);
    assert.ok(Math.abs(hit.y-(2-.032*Math.abs(z)+.025*x))<.002);
  }
}
// Project the complete undivided street or keep its original painted
// surface. Sampling either a deck or a second ribbon is not a valid fit.
{
  const m=mesh({}),end=m.detail.length;
  const paths=[[111,2,-9,2,9],[212,-1,-9,-1,9]];
  const undivided={start:0,end,paths};
  applyHdPaint(m,{undivided,crossings:[zebra]});
  for(const x of [-1,2]) {
    assert.equal(sample(m,x,1.22,d=>d===3 || d===4),undefined);
    for(const z of [-1.36,1.36]) {
      const stripe=sample(m,x,z,d=>d===3 || d===4);
      assert.equal(stripe.code,x===2?3:4);
      assert.ok(Math.abs(stripe.v-(z+9))<.001,'preserve dash phase across the crossing');
    }
  }
  for(const [road,list] of [
    [mesh({},{offset:13}),[paths[0],[212,9,-9,9,9]]],
    [mesh({},{deck:true}),paths],
    [mesh({}),Array(500).fill(paths[0])]
  ]) {
    const original=structuredClone(road);
    applyHdPaint(road,{undivided:{start:0,end,paths:list}});
    assert.deepEqual(road,original,'a rejected trace must leave no lane mask or partial stripe');
  }
  // A dense tile can coalesce straight rows. Even there, rejecting
  // an oversized arm must leave every vertex for the next street.
  const alone=mesh({}),dense=mesh({});
  applyHdPaint(alone,{undivided:{start:0,end,paths:[[111,2,-3,2,3]]}});
  applyHdPaint(dense,{undivided:[
    {start:0,end,paths:Array(800).fill(paths[0])},
    {start:0,end,paths:[[111,2,-3,2,3]]}
  ]});
  assert.deepEqual(dense,alone,'preserve the next street after exhausting the paint budget');
}
// A stop may end against a median. Preserve the 501 across its tip,
// but an interior stop crossing, a zebra and a white divider still cut.
{
  const m=mesh({}),end=m.detail.length;
  const paths=[[111,1,-9,1,9],[211,-1,-9,-1,9]];
  applyHdPaint(m,{undivided:{start:0,end,paths},
    stops:[[1.03,-5,6,-5],[-6,0,6,0],[-1,5,6,5]]});
  for(const z of [-5.23,-4.77])assert.ok(sample(m,1,z,d=>d===3).ink<.1,'continuous yellow at bar tip');
  for(const [x,z] of [[1,.31],[-1,4.69]])
    assert.equal(sample(m,x,z,d=>d===3),undefined,'ordinary stop margin');
}
// 534 is painted beside its matching pedestrian polygon. It must not
// create a second pedestrian axis, cover a stop or bridge a missing lane.
{
  const walk=[0,0,0,1,6,1.4],bike=[0,2.5,0,1,6,1,0,0];
  const strip=(road,x=0)=>sample(road,x,2.5,d=>d===3)?.ink<0;
  const survey={bikes:[bike]};
  const m=mesh({});
  applyHdPaint(m,{crossings:[walk],survey});
  assert.ok(strip(m,-5) && strip(m,5));
  assert.equal(sample(m,0,2.5,d=>d===2),undefined);
  assert.ok(Math.abs(sample(m,0,2.5,d=>d===3).y-.028)<.001);
  for(const [road,hd] of [
    [mesh({}),{crossings:[[1,...walk.slice(1)]]}],
    [mesh({}),{crossings:[walk],stops:[[-6,2.7,6,2.7]]}],
    [mesh({}),{crossings:[walk,[0,3,0,1,6,1.4]]}],
    [mesh({end:1.4},{start:1.5,height:2}),{crossings:[walk]}],
    [mesh({end:2.3},{start:2.7}),{crossings:[walk]}],
  ]) {
    applyHdPaint(road,{...hd,survey});
    assert.ok(!road.detail.some((k,i)=>k===3 && road.col[i*3+2]<0));
  }
}
// A ground guide uses arc length, including the distance hidden under a
// crossing. A deck alone must never receive a ground-level measurement.
{
  const survey={paths:[[0,1,-9,1,-3.2,1,9],[1,-1,-9,-1,1,-3,8]]};
  const road=mesh({},{deck:true}),deck=road.detail.indexOf(1128);
  applyHdPaint(road,{survey,crossings:[zebra]},deck);
  for(const z of [-6.5,-3.1,2.5,8.8]) {
    const hit=sample(road,1,z,d=>d===4);
    assert.ok(hit && hit.u>1 && Math.abs(hit.v-4*(z+9))<.001 && Math.abs(hit.y-.022)<.001);
  }
  assert.ok(!sample(road,1,.5,d=>d===4),'no guide through zebra gaps');
  assert.ok(sample(road,-2,4.5,d=>d===4).ink>.63,'blue curve turns on the far side');
  const upper=mesh({deck:true}),before=structuredClone(upper);
  applyHdPaint(upper,{survey},0);
  assert.deepEqual(upper,before);
  const ramp=mesh({height:4},{deck:true});
  applyHdPaint(ramp,{survey},deck);
  assert.ok(!ramp.detail.includes(4),'skip ambiguous ramp heights');
  const bank=mesh({});
  applyHdPaint(bank,{survey},deck,[{x0:-4,x1b:4,z0:-10,z1b:10}]);
  assert.ok(!bank.detail.includes(4),'no projection onto an external Han bridge');
  const cut=mesh({end:-1},{start:1});
  applyHdPaint(cut,{survey});
  assert.ok(!sample(cut,1,0,d=>d===4),'no paint floating between surfaces');
}
// A city double crossing is one facility. The second band may miss
// the asphalt, or a hole may be disguised by an overlapping ribbon.
{
  const station={walks:[[0,0,0,1,7,1.5,1]]};
  for(const road of [mesh({end:.2}),mesh({offset:-6},{offset:-6},{offset:8.5})]) {
    const original=structuredClone(road);
    assert.equal(applyHdPaint(road,{station}).crossings,0);
    assert.deepEqual(road,original,'no orphan band or partial clearance');
  }
  const road=mesh({});
  assert.equal(applyHdPaint(road,{station}).crossings,2);
  for(const z of [-1.7,1.7]) {
    assert.ok(sample(road,0,z,d=>d===2));
    assert.ok(sample(road,0,z).clearance>=0);
  }
  assert.ok(!sample(road,0,0,d=>d===2));
}
// One owner paints the zebra. The same crossing must still stop the
// neighbour's lane paint without creating another pedestrian route.
{
  const station={edges:[[0,0,0,1,7,1.5,1]]};
  const road=mesh({end:.45});
  assert.equal(applyHdPaint(road,{station}).crossings,0);
  assert.ok(!road.detail.includes(2));
  for(const x of [-5,0,5]) {
    assert.ok(sample(road,x,-1.7).clearance>=0);
    assert.ok(sample(road,x,-5).clearance<0);
  }
  const deck=mesh({deck:true}),before=structuredClone(deck);
  applyHdPaint(deck,{station},0);
  assert.deepEqual(deck,before);
}
// Through lanes terminate inside each crossing, but only if all the
// reference bands were actually placed. Deck colour stays untouched.
{
  const crossings=[[0,9,0,1,7,1.4],[0,-9,0,-1,7,1.4],[9,0,1,0,7,1.4],[-9,0,-1,0,7,1.4]];
  const station={perimeters:[crossings.map(r=>r.slice(0,2))]};
  for(const n of [3,4]) {
    const arm={start:-18,end:18},road=mesh(arm,{...arm,arm:true},{deck:true,start:-2,end:2});
    const deck=road.detail.indexOf(1128);
    assert.equal(applyHdPaint(road,{station,crossings:crossings.slice(0,n)},deck).crossings,n);
    assert.equal(sample(road,0,6,d=>d===1120).j<4.3,n===4);
    assert.ok(sample(road,0,14).j>6 && sample(road,0,0).j>6);
  }
}
for (const bend of [false,true]) {
  const road=mesh({bend},{arm:true});
  const attrs=structuredClone(road), n=road.detail.length;
  const stats=applyHdPaint(road,{crossings:[zebra,[0,0,0,-1,7,1.2]]});
  assert.equal(stats.crossings,1);
  for (const a of ['pos','norm','idx','uv','detail'])
    assert.deepEqual(road[a].slice(0,attrs[a].length),attrs[a]);
  for (let i=n/2;i<n;i++) assert.equal(road.col[3*i+2],attrs.col[3*i+2],'keep the side street');
  for (const x of [-3.25,-.145,.145,3.25]) {
    for (const z of [-1.19,0,1.19]) assert.ok(sample(road,x,z).clearance>=0,'clear the whole zebra');
    for (const z of [-2,2]) assert.ok(sample(road,x,z).clearance<-.5,'restore lines on either approach');
  }
}

// Paired B2 centres and real double dividers beyond a nearby stop bar.
const signs={stops:[[1,3.3,6,3.3]],lanes:[
  [0,-9,0,9,501,121],[0,9,0,-9,501,121],
  [3.25,4,3.25,9,503,221],[3.25,9,3.25,4,503,221]
]};
const baseline=mesh({}), road=mesh({}), size=road.detail.length;
applyHdPaint(baseline,signs);
const actual=applyHdPaint(road,{...signs,crossings:[zebra]});
assert.equal(actual.stops,1);
assert.equal(actual.lanes,2);
for (let i=0;i<size;i++) assert.equal(road.col[3*i+2]&255,baseline.col[3*i+2]&255,'keep style and divider bits');
for (const [x,z] of [[3,3.3],[3.105,7],[3.395,7]]) {
  assert.ok(sample(road,x,z,d=>d===3));
  assert.ok(sample(road,x,z).clearance<-.5);
}
assert.equal(sample(road,3.25,7,d=>d===3),undefined,'no fill between double lines');

// The test ribbon's positive U points east, so traffic is heading north.
// Clip the estimated divider after the bar only if a real zebra lies
// ahead. Drawing the bar from right to left must give the same cutoff.
for (const [code,z,reverse,clear] of [[1121,3.3,false,true],[1121,3.3,true,true],
    [1121,-3.3,false,false],[1121,6.1,false,false],[1120,3.3,false,false],[1123,3.3,false,false]]) {
  const m=mesh({}),u=reverse?-5:5;
  m.detail.fill(code);
  const {stops}=applyHdPaint(m,{crossings:[zebra],stops:[[-u,z,u,z]]});
  assert.equal(stops,1);
  assert.ok(sample(m,0,z+.3).clearance<-.5,'keep the upstream divider');
  assert.equal(sample(m,0,z-.8).clearance>=0,clear);
}

const split=mesh({end:-.25},{start:.25});
assert.equal(applyHdPaint(split,{crossings:[zebra]}).crossings,1);
assert.equal(sample(split,0,0,d=>d===2),undefined,'no floating paint between disconnected faces');
for (const z of [-.7,.7]) assert.ok(sample(split,.145,z).clearance>=0);

// No HD data, insufficient coverage, an elevated road, or a separate Han
// bridge must not leave a suppression mark from a rejected crossing.
const bridge={x0:-8,x1b:8,z0:-15,z1b:15,x1:0,z1:0,ux:0,uz:1,w:10,sA:-15,sB:15};
for (const [m,hd,deck,bridges] of [
  [mesh({}),null],[mesh({step:.01}),{crossings:[[0,0,0,1,10,10]]}],[mesh({}),{crossings:[[11,0,0,1,7,1.2]]}],
  [mesh({},{deck:true}),{crossings:[zebra]},size],
  [mesh({}),{crossings:[zebra]},size,[bridge]]
]) {
  const copy=structuredClone(m);
  assert.equal(applyHdPaint(m,hd,deck,bridges).crossings,0);
  assert.deepEqual(m,copy);
}
console.log('[PASS] Curves, side streets, split faces, stop bars, paired lines, bridges and missing HD data');

// The first 3.6 m of a generated approach carry the zebra, the rest
// carries stop bars and arrows. A measured crossing may hit only the tail.
function approach(m,len=8,height=.022) {
  const pos=[],col=[],uv=[],detail=[],idx=[];
  for (let i=0;i<=3;i++) {
    const v=len*i/3,n=m.detail.length+detail.length;
    for(const u of [-7,0,7]) {
      pos.push(u,height,v);
      uv.push(u,v);
      col.push(7/30,0,1);
      detail.push(2);
    }
    if(i) for(const a of [n-3,n-2]) idx.push(a,a+3,a+1,a+3,a+4,a+1);
  }
  for(const [k,a] of Object.entries({pos,col,uv,detail,idx,norm:new Float32Array(pos.length)}))
    m[k]=m[k].constructor.from([...m[k],...a]);
  return m;
}
for(const [m,crossing,replaced] of [
  [approach(mesh({})),[0,8.1,0,-1,7,1.4],1],
  [approach(mesh({})),[0,10.2,0,1,7,1.4],0], // outside the approach
  [approach(mesh({})),[0,-8.1,0,1,7,1.4],0], // opposite arm
  [approach(mesh({})),[0,8.1,0,1,3,1.4],0], // only some lanes
  [approach(mesh({}),3.6),[0,8.1,0,1,7,1.4],0], // independent mid-block marking
  [approach(mesh({}),8,6),[0,8.1,0,1,7,1.4],0], // different elevation
  [approach(mesh({end:8},{start:8.2})),[0,8.1,0,1,7,1.4],0] // no live pedestrian centre
]) {
  const stats=applyHdPaint(m,{crossings:[crossing]});
  assert.equal(stats.crossings,1);
  assert.equal(stats.replaced,replaced);
  assert.equal(!!sample(m,0,1.8,d=>d===2),!replaced);
}

// A partial survey does not retire the old crossing. The incoming
// lanes are on positive U here. Do not mute traffic on the other side,
// above the survey, or where the area check rejected its triangles.
for (const [x,y,w,tail] of [[3,0,5,false],[-3,0,5,true],[3,6,5,true],[8,0,7,true]]) {
  const m=approach(mesh({}),8,y+.022);
  const {replaced}=applyHdPaint(m,{crossings:[[x,8,0,1,w,1.4]]});
  assert.equal(replaced,0);
  assert.ok(sample(m,0,1.8,d=>d===2));
  const layers=[];
  sample(m,2,7.7,d=>d===2,layers);
  assert.equal(layers.find(b=>b.v>7).ink>=.5,tail);
}

// Match only two same-direction ground arms. Preserve a reversed fork,
// unrelated/parallel roads and bridges. No normals, faces or UV edits.
function facing(other={}, reverse=false) {
  const edges=forkEdges(),pos=[],col=[];
  for (const [a,r] of [[0,{}],[.52,other]]) {
    const q=r.a??a,pts=[[0,0],[30*Math.cos(q),30*Math.sin(q)]];
    if(reverse!==!!r.flip)pts.reverse();
    edges.add({length:11},{c:1,o:true,w:9,pts,...r},pos.length/3);
    for(let j=0;j<=10;j++) for(let i=0;i<3;i++) {
      const s=(reverse!==!!r.flip?10-j:j)*3;
      pos.push(Math.cos(q)*s,1,Math.sin(q)*s);
      col.push(.1,1,0);
    }
  }
  edges.apply({pos,col});
  return col.filter((_,i)=>i%3===2);
}
for(const reverse of [false,true]) {
  const a=facing({},reverse);
  for(const arm of [0,1]) {
    const i=33*arm+(reverse?30:0)+1, step=(arm===+reverse?-1:1);
    assert.equal(a[i+step],192);
    assert.equal(a[i-step],0);
    assert.equal(a[i],0);
  }
}
for(const r of [{flip:true},{b:true},{u:1},{a:0},{a:Math.PI/2},{t:true},{w:4},{o:false}])
  assert.ok(facing(r).every(v=>!v));

const url=name=>new URL('../public/'+name,import.meta.url);
const json=name=>JSON.parse(fs.readFileSync(url(name),'utf8'));
const ab=name=>new Uint8Array(fs.readFileSync(url(name))).buffer;
const shaders=json('data/streamer-shaders.json'), frag=shaders.road[1][1];
assert.ok(shaders.misc.gl[4].includes('vec4 vRdDash') && shaders.road[0][1].includes('vec4 vRdDash'));
assert.ok(shaders.misc.gl[5].includes('mod(floor(rdBlue/256.),256.)-128.,floor(rdBlue/65536.)-64.'));
assert.ok(frag.includes('min(vRdDash.z,vRdDash.w)') && frag.includes('min(vRdDash.z,vRdDash.w));yF*=laneKeep;dashF*=laneKeep;'));
assert.ok(frag.includes('dashF*=laneKeep') && frag.includes('blueLine*=laneKeep') && !frag.includes('edgeF*=laneKeep'));

// Both approach directions share a centred lattice of about 96 cm, stretched
// so that the outermost whole bar ends 10 cm from the kerb.
assert.ok(frag.includes('abs(ac)<hw-.1){'));
assert.ok(frag.includes('float zn=floor((hw+.385)/.48),zs=vColor.g<-.5?ac+vColor.g+4.:ac*(.48*zn-.24)/(hw-.1),zf=abs(fract(abs(zs)/.96+.5*zn)-.5);'));
assert.ok(frag.includes('1.-S(.24-aa,.24+aa,zf)') && frag.includes('if(pnt<mix(.48,.03,zFar))discard;'));
assert.ok(frag.includes('if(vColor.g<-.5&&abs(vColor.b-4.)>1.)discard;'));
assert.ok(frag.includes('rdDet>1.5&&rdDet<3.5&&vColor.b<-.39'));
// One decimetre cell at Banghak contains both pedestrian axes. Keep the
// mesh and the walking routes whole through the unstriped diamond.
{
  assert.ok(frag.includes('if(vColor.g>32.){float q=abs(vColor.g-64.)-vColor.b;'));
  assert.ok(frag.includes('pnt=q<.08?step(-.08,q):pnt*step(.3,q)'));
  const a=Math.SQRT1_2,crossings=[[0,0,a,a,7,1.5],[0,0,-a,a,7,1.8]];
  const diagonals=[crossings.map(crossingKey)];
  for(const rows of [crossings,crossings.slice().reverse()]) {
    const road=mesh({},{arm:true});
    assert.equal(applyHdPaint(road,{diagonals,crossings:rows}).crossings,2);
    const walk=paintedCrossings(road);
    let step=walk.next();
    while(!step.done)step=walk.next();
    const [p,q]=step.value;
    assert.equal(step.value.length,2);
    assert.ok(Math.abs(p.ux*q.ux+p.uz*q.uz)<.001);
    for(const [,,u,v] of rows)for(const t of [-1,0,1,3]) {
      const layers=[];
      sample(road,t*v,-t*u,d=>d===2,layers);
      const hit=layers.find(r=>Math.abs(r.u-t)<.0001 && Math.abs(r.v-1.8)<.0001);
      assert.ok(hit);
      const other=Math.abs((hit.j+6)/24-64)-hit.ink;
      assert.ok(t===3 ? other>.3 : other<-.08);
      assert.ok(sample(road,t*v,-t*u).clearance>=0);
    }
  }
  // A failed second band cannot leave an outline, a cut or an extra
  // walking route on the first. Retain ordinary aligned crossings.
  for(const [road,rows,extra] of [
    [mesh({}),crossings.slice(0,1),{}],
    [mesh({}),crossings,{diagonals:[[diagonals[0][0],0]]}],
    [mesh({}),crossings,{stops:[[-4,0,4,0]]}],
    [mesh({}),crossings,{bumps:[[0,0,0,1,4,1]]}],
    [mesh({},{deck:true}),crossings,{}],
    [mesh({},{arm:true,height:.45}),crossings,{}],
    [mesh({}),[crossings[0],[0,0,-a,a,19,1.8]],{}],
    [mesh({}),[[0,0,0,1,7,1.8],[0,0,-a,a,19,1.8]],{}]
  ]) {
    const original=structuredClone(road);
    applyHdPaint(original,{crossings:rows,...extra});
    applyHdPaint(road,{diagonals:[rows.map(crossingKey)],crossings:rows,...extra});
    assert.deepEqual(road,original);
  }
  assert.equal(Object.values(DIAGONALS).flat().length,134);
}
// The oblique corners disappear without tilting the stripe grid. Use
// the packed plane precision and test both sides of a triangle seam.
{
  const row=[0,0,0,1,7,1],id=crossingKey(row);
  const ring=[-700,-100,0,1200,0,0,200,200,0,-1200,0,0,-200,-200,0];
  const planes=cornerPlanes(ring,row).map(([a,d])=>[Math.cos(a/1e4),Math.sin(a/1e4),d/1e3]);
  assert.equal(planes.length,2);
  const taper=[-700,-100,0,1040,0,0,360,200,0,-1040,0,0,-360,-200,0];
  const sides=cornerPlanes(taper,row,416000).map(([a,d])=>[Math.cos(a/1e4),Math.sin(a/1e4),d/1e3]);
  // A notch with the same hull must not be mistaken for a taper.
  const notch=[...taper.slice(0,3),520,25,0,520,-25,0,...taper.slice(6)];
  assert.equal(cornerPlanes(notch,row,390000),undefined);
  for(const [key,cuts,fit] of [[id,planes,true],[id,sides,true],[id+1,planes,false],[id,[[1,0,.12]],false]]) {
    const road=mesh({});
    assert.equal(applyHdPaint(road,{crossings:[row],survey:{outlines:[[key,cuts]]}}).crossings,1);
    for(const sign of [-1,1]) {
      assert.equal(!!sample(road,sign*6.3,-sign*.8,d=>d===2),!fit);
      const inside=cuts===sides?3.5:4.8;
      const hit=sample(road,sign*inside,-sign*.8,d=>d===2);
      assert.ok(Math.abs(hit.u-sign*inside)<.001 && Math.abs(hit.y-.022)<.001);
    }
  }
}
{
  const land={x:0,z:0,u:1,v:0,w:8,h:2,lo:0,hi:.1,ref:true};
  const pairs=[[land,{...land,u:0,v:1}]];
  const pad={i:0,x:0,z:4,dx:0,dz:1,hw:4,len:7,y:.05,dy:0};
  const bar={...land,ref:false,w:4,x:0,z:12,u:0,v:1};
  const arms=[bar,{...bar,z:-12},{...bar,z:0,x:12,u:1,v:0},{...bar,z:0,x:-12,u:1,v:0}];
  const boundary=(q,lanes)=>diagonalPerimeter(pairs[0],q,lanes);
  assert.deepEqual(boundary([...arms,{...bar,z:16}]),arms);
  assert.equal(boundary(arms.slice(1)),undefined);
  assert.equal(boundary([...arms.slice(1),{...bar,lo:4,hi:4.2}]),undefined);
  assert.equal(boundary(arms,[[0,-20,0,-7,501,111]]),undefined);
  assert.equal(boundary(arms,[[0,-20,0,-7,503,212]]),undefined);
  assert.equal(boundary(arms,[[0,-20,0,20,501,111]]),undefined);
  assert.deepEqual(boundary(arms,[[14,-20,14,20,501,111]]),arms);
  const count=(p,bands)=>{
    let n=0;
    diagonalPads(pairs,bands,[p],new Set(),()=>n++);
    return n;
  };
  assert.equal(count(pad,[]),0);
  assert.equal(count(pad,[bar]),1);
  assert.equal(count(pad,[{...bar,z:-5}]),0);
  assert.equal(count(pad,[{...bar,lo:2,hi:2.1}]),0);
  assert.equal(count({...pad,len:3.6},[bar]),0);
  const centre={...pad,len:3.6,z:-1.8};
  assert.equal(count(centre,[bar]),0);
  assert.equal(count(centre,[{...bar,z:-10},{...bar,z:10}]),1);
  const city=[[0,12,'이단']],street={c:4,flags:2,w:6,pts:[0,0,0,30]};
  const fit=(roads,hd={})=>diagonalArms(0,0,city,roads,{crossings:[],...hd});
  assert.equal(fit([street])[0][6],1);
  assert.deepEqual(fit([street,{...street,pts:[-8,30,-8,0]}]),[]);
  assert.deepEqual(fit([{...street,flags:1}]),[]);
  assert.deepEqual(fit([street],{stops:[[-6,14,6,14]]}),[]);
  assert.deepEqual(fit([street],{crossings:[[0,12,0,1,3,1.5]]}),[]);
}
const phase=(u,w)=>{
  const f=Math.abs(u)/.96+.5*steps(w);
  return Math.abs(f-Math.floor(f)-.5);
};
// A three-band crossing on one surface. The far band sorts before the
// middle one, and the first two face the same way. Match the stripe
// grid of the widest band through the middle, in any arrival order.
{
  const a=[0,-3.2,0,1,6.5,1.4],b=[.3,0,.02,Math.sqrt(1-.02**2),5.9,1.4];
  const c=[-.3,3.2,.01,-Math.sqrt(1-.01**2),6,1.4];
  for(const crossings of [[a,b,c],[b,c,a],[c,b,a]]) {
    const road=mesh({});
    assert.equal(applyHdPaint(road,{crossings}).crossings,3);
    for(const [x,z] of crossings) {
      const centre=sample(road,x,z,d=>d===2);
      // The crossing runs from kerb to kerb of this road, up to 30 cm off the surveyed centre.
      assert.ok(Math.abs(centre.u)<.31 && Math.abs(centre.v-1.8)<1e-5 && Math.abs(centre.hw-7)<.11);
      for(let t=-4.5;t<=4.5;t+=.1) {
        const h=sample(road,t,z,d=>d===2);
        // One band is turned by a degree, so allow a few centimetres.
        const first=sample(road,t,-3.2,d=>d===2);
        assert.ok(Math.abs(phase(h.stripe,h.hw)-phase(first.stripe,first.hw))<.12);
      }
    }
  }
  // Separate heights, staggered approaches, missing middle and a
  // different heading are all reasons to leave a second grid alone.
  for(const [road,other] of [
    [mesh({end:-1.6},{start:-1.6,height:1}),b],
    [mesh({}),[1.2,0,0,1,6.5,1.4]],
    [mesh({}),c],
    [mesh({}),[.2,0,.1,Math.sqrt(.99),6,1.4]]
  ]) {
    assert.equal(applyHdPaint(road,{crossings:[a,other]}).crossings,2);
    for(const [x,z] of [a,other]) {
      const h=sample(road,x,z,d=>d===2);
      assert.ok(Math.abs(h.stripe-lattice(h.u,h.hw))<1e-5);
    }
  }
}
// The B2 stop at the north end of the square crosses three ribbons.
// A nearly flat triple overlap can yield one bar, never three layers.
{
  const hd={stops:[[-6,0,6,0]]};
  const arms=[{offset:-1.45},{offset:1,height:.01},{height:.002}];
  for(const strips of [arms,arms.slice().reverse()]) {
    const road=mesh(...strips),start=road.detail.length;
    assert.equal(applyHdPaint(road,hd).stops,1);
    assert.equal(road.detail.length-start,4);
    for(const x of [-5.99,-3.7,.1,3.7,5.99]) {
      const hits=[];
      sample(road,x,.1,d=>d===3,hits);
      assert.equal(hits.length,1);
      assert.ok(Math.abs(hits[0].y-.032)<1e-6);
      assert.equal(sample(road,x,.23,d=>d===3),undefined);
    }
  }
  for(const strips of [
    [{},{},{height:.014}], [{},{},{deck:true}],
    [{offset:1.2},{offset:1.4},{offset:1.8}],
    [{offset:-7.2},{offset:-7.2},{offset:7.2},{offset:7.2},{offset:7.2}]
  ]) {
    const road=mesh(...strips),copy=structuredClone(road);
    assert.equal(applyHdPaint(road,hd).stops,0);
    assert.deepEqual(road,copy,'a level change, deck, clipped edge or missing asphalt cannot support the bar');
  }
}
// The survey covers 21 m of pavement, including a double-counted
// 7 m overlap. One end is clipped by the kerb. Reversing the input
// order must not change either the origin or the pitch of the stripes.
{
  const bands=[[0,-1.6,0,1,11,1.4],[.35,1.6,.012,-Math.sqrt(1-.012**2),10.7,1.4]];
  for(const crossings of [bands,bands.slice().reverse()]) {
    const road=mesh({offset:-3.5},{offset:3.5});
    road.detail.fill(1121);
    const {crossings:n,stops}=applyHdPaint(road,{crossings,stops:[[-6,5,6,5]]});
    assert.equal(n,2);
    assert.equal(stops,1);
    for(let x=-9;x<=9;x+=.125)for(const z of [-1.6,1.6]) {
      const hit=sample(road,x,z,d=>d===2);
      // Both bands end at the kerbs of the road, 10.5 m from its middle.
      assert.ok(hit && Math.abs(hit.hw-10.5)<.11 && Math.abs(phase(hit.stripe,hit.hw)-phase(lattice(x,10.5),10.5))<.12);
      assert.ok(sample(road,x,z).clearance>=0,'clear either asphalt layer');
    }
    for(const [x,z] of bands) {
      const hit=sample(road,x,z,d=>d===2);
      assert.ok(Math.abs(hit.u)<.36 && Math.abs(hit.v-1.8)<1e-5,'pedestrian centre in the middle of the road');
    }
  }
  for(const strips of [
    [{offset:-3.5},{offset:3.5,height:.4}],
    [{offset:-5},{offset:-5},{offset:9.2}]
  ]) {
    const road=mesh(...strips),copy=structuredClone(road);
    assert.equal(applyHdPaint(road,{crossings:[bands[0]]}).crossings,0,
      'do not fill a change of level or a hole between overlapping strips');
    assert.deepEqual(road,copy);
  }
}
for(let cm=100;cm<=2550;cm++) {
  const w=cm/100, hw=Math.fround(Math.fround(w/30)*30), end=w-.1, pitch=.96*end/(.48*steps(w)-.24);
  assert.ok(pitch>.72 && pitch<1.35 && (w<3 || Math.abs(pitch-.96)<.09),'bars of a natural width');
  for(const dir of [-1,1]) {
    assert.ok(phase(lattice(dir*(end-pitch/4),hw),hw)<.001,'outer band centred');
    assert.ok(phase(lattice(dir*(end-.02),hw),hw)<.24,'the outer band ends at the kerb');
    assert.ok(phase(lattice(dir*(end-pitch*3/4),hw),hw)>.499,'gap centred');
  }
}

// The shell pool and low-quality near geometry both upload Float32 colors.
// At the maximum tag the half-unit rounding in the vertex shader must
// preserve every old centre style, divider and dash flag.
for (let flags=0;flags<256;flags++) {
  const packed=Math.fround((127<<16)|(255<<8)|flags);
  for (let bit=2;bit<256;bit*=2)
    assert.equal(Math.floor(Math.fround(packed+.5)/bit)%2,Number(!!(flags&bit)));
}

// Both quality settings stream the same near-tile road attributes.
const manifest=json('chunks/manifest.json'),river=json('data/han-river.json');
setHanBridgePacked(river.packed,river.rail);
let msg;
globalThis.self={postMessage:m=>{msg=m}};
globalThis.fetch=async u=>new Response(fs.readFileSync(new URL(u)));
await import('../src/chunk-worker.js');
await self.onmessage({data:{type:'init',grid:manifest.grid,tables:WORKER_TABLES,
  overview:decodeTerrainOverview(ab(manifest.terrain.overview)),hanBridges:getWorkerBridges(),
  roofPalette:ROOF_PALETTE,structs:ab('data/road-structures.bin'),sm:url('structs/road-structs.js').href}});
assert.equal(msg.type,'ready');
async function near(tx,tz,override,buffer,xw) {
  const chunk=(i,j)=>ab('chunks/'+manifest.chunks[i+','+j].file);
  const nbBufs=[],hd=override??await hdChunk({tx,tz});
  for (let i=-1;i<=1;i++) for (let j=-1;j<=1;j++) if (i||j) nbBufs.push(chunk(tx+i,tz+j));
  await self.onmessage({data:{type:'build',lod:'near',buffer:buffer??chunk(tx,tz),nbBufs,hd,xw,
    demBuf:ab('chunks/height_'+(tx>>1)+'_'+(tz>>1)+'.bin')}});
  assert.equal(msg.type,'built',msg.message);
  return msg.road;
}
// Garak Daelim and Hangang Park entrance. Four ordinary pairs and a
// central X. At the latter site two bands belong to the western tile.
{
  function routes(m,x,z,r) {
    const it=paintedCrossings(m);
    let step=it.next();
    while(!step.done)step=it.next();
    return step.value.filter(q=>Math.hypot(q.x-x,q.z-z)<r);
  }
  const garak=await near(25,15);
  assert.equal(routes(garak,12588.1,7590.9,22).length,10);
  // Two B3 diagonals and four B3 pairs. A second, slightly shifted
  // pair from the city register must not survive on the eastern arm.
  const block=await near(3,0),office=routes(block,1794,238,25);
  assert.equal(office.length,10);
  assert.equal(office.filter(q=>q.x>1810).length,2);
  assert.equal(office.filter(q=>q.w>10).length,2);
  const alley=m=>routes(m,1845,234,15);
  const eastWalk=alley(block);
  assert.equal(eastWalk.length,1);
  const [shortWalk]=eastWalk;
  assert.ok(Math.hypot(shortWalk.x-1843.75,shortWalk.z-225.08)<.1);
  assert.ok(Math.abs(shortWalk.ux)>.98 && Math.abs(shortWalk.w-1.7)<.01);
  assert.equal(routes(block,1871,232,8).length,2,'next B3 pair preserved');
  const rawEast=await hdChunk({tx:3,tz:0});
  assertPainted(block,STATIONS['3,0'].through.paths,'east of Jung-gu Office',0);
  const yellow=(m,x,z)=>Math.abs(sample(m,x,z,d=>d===3)?.ink-.03)<.01;
  // This used to break once at the 530 tip and again at the alley
  // where road 134 becomes the 3.2 m wider road 135.
  for(const x of [1821.45,1821.8,1844.8,1845.05,1845.3])
    assert.ok(yellow(block,x,233.98+(1849.34-x)*.074),'Jung-gu 501 at '+x);
  // Both surveyed yellow lines must clear the higher surface at the width change.
  // Interpolate the two HDR1 records independently of the fitted paths.
  const pair501=rawEast.lanes.filter(([a,b,A,B,k,t])=>k===501 && t===111 &&
    Math.min(a,A)<=1843 && Math.max(a,A)>=1848.75 && Math.max(Math.abs(b-234),Math.abs(B-234))<3);
  assert.equal(pair501.length,2);
  for(const [a,b,A,B] of pair501)for(let x=1843;x<=1848.75;x+=.25) {
    const z=b+(B-b)*(x-a)/(A-a),layers=[];
    const road=sample(block,x,z,d=>d>=10,layers),line=sample(block,x,z,d=>d===3);
    assert.ok(road && line && Math.abs(line.ink-.03)<.01 && line.y>road.y &&
      layers.every(h=>h.clearance>=0),'Jung-gu 501 above both ribbons at '+x+','+z);
  }
  const withoutEast=await near(3,0,{...rawEast,lanes:rawEast.lanes.filter(p=>p[4]!==501)});
  assert.ok(!yellow(withoutEast,1844.8,234.32) && sample(withoutEast,1844.8,234.32).clearance<0);
  const older=alley(await near(3,0,{...rawEast,stops:rawEast.stops.slice(1)}));
  assert.ok(older.some(p=>Math.hypot(p.x-1837.2,p.z-234.7)<.1 && Math.abs(p.uz)>.99),
    'unverified approach keeps its estimated crossing');
  const point=Float32Array.from([1839,234.6,-.997,.08,5.4,2]);
  assert.equal(alley(await near(3,0,null,null,point)).length,2,'an unpaired city point survives');
  // Gyeongbokgung Station. There is one crossing at each of these
  // locations even where the road changes tile inside a long stripe.
  const palace=await near(-1,-3),south=await near(-1,-2);
  const sxwk=Float32Array.from([-668.4,-1068.774,-1,-.014,6.2,1]);
  const sajik=await near(-2,-3,null,null,sxwk);
  const traces=STATIONS['-2,-3'].through.paths;
  assertPainted(sajik,traces,'Sajik-ro',0);
  // Probe both sides of each change in width, the stop ends and the
  // full taper. Leave the designated U-turn window open between them.
  for(const [i,xs] of [[0,[-754.6,-732.6,-727,-711,-680,-671,-646.2,-605,-556]],
    [1,[-755,-727,-711,-680,-671,-646.2,-605,-556]],
    [2,[-517,-509,-501.5,-499]],[3,[-517,-509,-501.6,-501.25,-499]]]) {
    const p=traces[i];
    for(const x of xs) {
      const j=p.findIndex((u,j)=>j>=3 && j%2 && (x-p[j-2])*(x-u)<=0);
      assert.ok(j>1);
      const z=p[j-1]+(x-p[j-2])*(p[j+1]-p[j-1])/(p[j]-p[j-2]);
      const layers=[];
      sample(sajik,x,z,()=>true,layers);
      assert.ok(layers.some(t=>t.code===3 && t.ink<.1),'Sajik-ro 501 at '+[x,z]);
    }
  }
  assert.ok(sample(sajik,-501.95,-1041.6,d=>d===3)?.ink>.6,'keep the west stop bar');
  assert.ok(sample(palace,-494,-1067,d=>d===1),'measured refuge between both walks');
  const opening=traces[4];
  for(let i=3;i<opening.length;i+=2) {
    const x=(opening[i-2]+opening[i])/2,z=(opening[i-1]+opening[i+1])/2;
    assert.ok(sample(sajik,x,z,d=>d===4)?.ink>.6 && !yellow(sajik,x,z),'white 502 at '+x);
  }
  const seams=[palace,south,sajik].flatMap(m=>routes(m,-470,-1046,95));
  for(const [x,z,w] of [[-494.5,-1047.2,14],[-490.3,-1047.2,14.1],
    [-386.2,-1032.4,13.9],[-390.5,-1031.8,14.5],
    [-468.3,-1014.7,4.6],[-467.8,-1017.4,4.5]]) {
    const hits=seams.filter(p=>slides(p,x,z,.15));
    assert.equal(hits.length,1,'single owner '+[x,z]);
    assert.ok(Math.abs(hits[0].w-w)<3.1);
  }
  assert.equal(seams.filter(p=>Math.hypot(p.x+471,p.z+1045)<17).length,0,'open junction');
  // The westbound return must stay inside B2 502, before both
  // 501s and the zebra. A snap to the adjacent 4 m cell can silently
  // shorten this bend. Exercise the graph with its real lane bounds.
  const m=manifest;
  const {edges}=buildRoadGraph(m.mapRoads,m.places,m.zones,m.mapOW,m.mapW,m);
  const [turn,...extra]=edges.filter(e=>e.ri===364);
  assert.ok(turn && !extra.length && Math.abs(turn.L-15.43)<.1);
  const approach=edges.find(e=>e.ri===356 && turn.u===e.v);
  assert.ok(approach && turnOf(approach,turn)===1,'return from the inside lane');
  assert.equal(turnOf(approach,edges.find(e=>e.ri===362 && e.u===turn.u)),0);
  assert.equal(turn.laneRoutes?.[0][0].ri,365);
  assert.equal(turn.laneRoutes[0][1],2);
  assert.equal(laneCount(turn),1);
  let crossed=false;
  for(let s=0;s<=turn.L;s+=.1) {
    const p=[];
    sampleEdgeAt(turn,[s],p);
    const d=laneOffset(turn,0,1.9,s);
    const x=p[0]-d*p[3],z=p[1]+d*p[2];
    if(Math.abs(z+1052.26-(x+517.18)*(.89/8.21))<.1) {
      crossed=true;
      assert.ok(x>-525.39 && x<-517.18,'outside the opening');
    }
    assert.ok(sample(sajik,x,z),'missing asphalt under the return');
  }
  assert.ok(crossed);
  // Where the worker projects the actual yellow pair, the lower
  // east tile must not expose a third, estimated line from any angle.
  for(let x=-508;x<=-497;x+=.5) {
    const z=-1050.37+.114754*(x+501.4),hits=[];
    for(const r of [sajik,palace])sample(r,x,z,d=>d>=1000 && (d&1),hits);
    assert.ok(hits.length && hits.every(h=>h.clearance>=0),'duplicate lane paint at '+x);
  }
  const profile=STATIONS['-1,-3'].islands[0][2];
  assert.ok(profile.every(([x],i)=>!i || profile[i-1][0]<x),'folded A4 refuge tip');
  // B2 530 runs to the shared 515 kerb. Check both edges of the
  // last metre as well as the centre, before and after the tile seam.
  for(let i=1;i<=68;i++)for(const off of [-.2,0,.2]) {
    const t=i/68,x=-501.4-1.1*t+off,z=-1050.1+17*t+off*1.1/17;
    const stripe=sample(sajik,x,z,d=>d===3),pave=sample(sajik,x,z,d=>d===1345);
    assert.ok(stripe && pave && Math.abs(stripe.ink-.62)<.01 && stripe.y>pave.y);
    assert.ok(pave.clearance>=0,'divider below the stop at '+i);
    if(i>=64)for(const m of [sajik,palace])assert.ok(!sample(m,x,z,d=>d===1 || d===-1));
  }
  for(const [m,x] of [[sajik,-502.6],[palace,-501.9]]) {
    const road=sample(m,x,-1033.1,d=>d===1345),walk=sample(m,x,-1032.6,d=>d===1);
    assert.ok(road && walk && walk.y-road.y>.09 && walk.y-road.y<.17);
  }
  const slip=routes(palace,-496,-1075,4);
  assert.equal(slip.length,2);
  for(const p of slip) {
    assert.ok(Math.abs(p.ux*.686-p.uz*.727)<.015 && Math.abs(p.w-2.52)<.01);
    assert.ok(Math.abs(p.depth-1.96)<.01);
  }
  const mouth=m=>routes(m,-674,-1069,15);
  const short=mouth(sajik);
  assert.equal(short.length,1);
  assert.ok(Math.abs(short[0].w-2.6)<.01 && Math.abs(short[0].ux)>.98);
  // Unrelated SXWK points remain and removing the station fit
  // restores the original worker marks.
  const moved=sxwk.slice();
  moved[0]+=3;
  assert.equal(mouth(await near(-2,-3,null,null,moved)).length,2);
  const raw=await hdChunk({tx:-2,tz:-3});
  assert.equal(mouth(await near(-2,-3,{...raw,stops:raw.stops.slice(1)},null,sxwk)).length,3);
  // A 76 percent taper at Dong Seoul Hotel and two different sheet
  // dates at Sinmyeong Elementary School. Both used to paint two
  // grids on the same patch of asphalt. Keep the full walking axes.
  for(const [tiles,tz,x,z,w,X,Z,counts] of [
    [[19,20],7,10024.437,3558.696,13.7,10035.5,3548.62,[1,7]],
    [[29],5,14926.005,2861.778,14.6,14911.5,2867.72,[10]]
  ]) {
    const hits=[];
    for(const [i,tx] of tiles.entries()) {
      const road=await near(tx,tz);
      sample(road,x,z,d=>d===2,hits);
      assert.equal(routes(road,X,Z,23).length,counts[i]);
    }
    assert.ok(hits.length && hits.every(q=>Math.abs(q.hw-w)<.02),'keep only the diagonal here');
  }
  for(const side of [-1,1])for(const r of [11,29]) {
    const hit=sample(garak,12588.1+.55*r*side,7590.9+.835*r*side);
    assert.ok(r===11?hit.j<4.3:hit.j>4.75,'keep both external centre lines');
  }
  const east=await near(-14,2),west=await near(-15,2);
  const live=m=>routes(m,-6973.14,1152.33,19);
  assert.equal(live(east).length,8);
  assert.equal(live(west).length,2);
  for(const [x,z,w] of [[-6961.728,1155.794,9.1],[-6976.58,1158.26,9.1],[-6985.499,1151.921,5]]) {
    const hits=[];
    for(const m of [east,west])sample(m,x,z,d=>d===2,hits);
    assert.ok(hits.length && hits.every(q=>Math.abs(q.hw-w)<.02),'no rectangular corner overlap');
  }
  const hd=await hdChunk({tx:-14,tz:2});
  const [, ,a,b]=STATIONS['-14,2'].skew[0];
  for(const key of [a,b]) {
    const missing={...hd,survey:{...hd.survey,outlines:hd.survey.outlines.filter(([k])=>k!==key)}};
    const road=await near(-14,2,missing);
    assert.equal(live(road).filter(q=>Math.abs(q.x+6967.6)<.1 || Math.abs(q.x+6964.6)<.1).length,0);
    // It stands back a little, clear of the zebra of the next street (public/structs/zebra-apart.js).
    assert.ok(sample(road,-6963,1163,d=>d===2),'preserve the old approach');
  }
}
// Only a small conflict with a live diagonal can trim the inside of a
// single raised crossing. Do not translate its street-side edge or
// squeeze a pair, a short crossing or a crossing against a stop bar.
{
  const border={x:0,z:0,u:0,v:1,w:7,h:2,ref:true};
  const arm=[0,3.8,0,1,3.3,2];
  function raised(group,band=border,stops=[]) {
    const rows=[];
    raisedStrips({survey:{raised:[group]},stops},[band],null,g=>rows.push(...g));
    return rows;
  }
  const [[x,z,u,v,w,h]]=raised([arm]);
  assert.ok(Math.abs(z+h-5.8)<1e-8 && h>=1.5 && !overlap({x,z,u,v,w,h:h+.09},border));
  assert.deepEqual(raised([[0,4.25,0,1,3.3,1.9]]),[[0,4.25,0,1,3.3,1.9]]);
  assert.deepEqual(raised([arm],{...border,ref:false}),[]);
  assert.deepEqual(raised([arm,[0,8.2,0,1,3.3,2]]),[]);
  assert.deepEqual(raised([[0,3.2,0,1,3.3,2]]),[]);
  assert.deepEqual(raised([[0,3.4,0,1,3.3,1.55]]),[]);
  assert.deepEqual(raised([arm],border,[[-3,5,3,5]]),[]);
}
// Both B3 diagonals at the Jongmyo entrance are surrounded by two
// measured raised crossings and two ordinary city-registered arms.
{
  const m=await near(2,-2),it=paintedCrossings(m);
  let step=it.next();
  while(!step.done)step=it.next();
  const live=step.value.filter(p=>Math.hypot(p.x-1195.44,p.z+674.91)<14);
  assert.equal(live.length,6);
  for(const [x,z] of [[1196,-676],[1196,-674.5],[1193.1,-685.1],[1198.3,-666],
      [1185.2,-675.3],[1206.9,-675.2]]) {
    assert.equal(live.filter(p=>slides(p,x,z,.18)).length,1);
    assert.ok(sample(m,x,z,d=>d===2));
  }
}
// Yellow and white stripes must both survive on the two asymmetric
// approaches. Check the real B2 coordinates in the rendered triangles.
function assertPainted(road,rows,name,offset=2) {
  for(const [type,...xy] of rows.slice(offset)) {
    let hits=0;
    for(let i=2;i<xy.length;i+=2) {
      const x=(xy[i]+xy[i-2])*.5,z=(xy[i+1]+xy[i-1])*.5;
      const m=sample(road,x,z,d=>d===(type%10===2?4:3));
      if(m && Math.abs(m.ink-(type<200 ? .03 : .62))<.01)hits++;
    }
    assert.ok(hits>0,'Missing B2 type '+type+' on '+name);
  }
}
for(const tz of [-3,-2,-1]) {
  assertPainted(await near(2,tz),STATIONS['2,'+tz].undivided,'Donhwamun-ro tile '+tz);
}
// Amsa and Anam used to have a lone diagonal and Jongno Christian
// Hall had neither. Test the actual packed bindings on sloping roads.
for(const [tx,tz,x,z] of [[26,3,13196,1816],[9,-5,4532,-2198],[4,-2,2122,-755]]) {
  const hd=await hdChunk({tx,tz}),m=await near(tx,tz,hd);
  const pair=hd.crossings.filter(([a,b])=>Math.hypot(a-x,b-z)<4);
  assert.equal(pair.length,2);
  const walk=paintedCrossings(m);
  let step=walk.next();
  while(!step.done)step=walk.next();
  for(const [a,b,u,v,w] of pair) {
    const match=step.value.filter(p=>Math.hypot(p.x-a,p.z-b)<.01 && Math.abs(p.ux*v-p.uz*u)>.999);
    assert.equal(match.length,1);
    for(const t of [-.6,0,.6]) {
      const hit=sample(m,a+t*w*v,b-t*w*u,d=>d===2);
      assert.ok(hit && hit.j>32*24-6);
    }
  }
}
// Sujin Pharmacy. The two arms of the main road are absent from B3.
// The city lists a split crossing on the northwest and a single one
// opposite it. Keep the old estimate until both diagonals are live.
{
  const [site]=STATIONS['13,-11'].arms,hd=await hdChunk({tx:13,tz:-11});
  const paths=async h=>{
    const m=await near(13,-11,h),walk=paintedCrossings(m);
    let step=walk.next();
    while(!step.done)step=walk.next();
    return (x,z,r=.08)=>step.value.filter(p=>Math.hypot(p.x-x,p.z-z)<r);
  };
  const first=await paths(hd);
  const noPair=await paths({...hd,crossings:hd.crossings.filter(p=>crossingKey(p)!==site[0])});
  assert.equal(first(6646.86,-5304.78).length,0);
  // It may stand back along its street, clear of the next zebra.
  assert.equal(noPair(6646.86,-5304.78,4).length,1);
  assert.deepEqual(site.slice(1).map(a=>a[6]),[1,0]);
  for(const [x,z,u,v,w,h,split] of site.slice(1))for(const t of split?[-h-.2,h+.2]:[0]) {
    const bands=first(x+t*u,z+t*v);
    assert.equal(bands.length,1);
    assert.ok(Math.abs(bands[0].w-w)<.01 && Math.abs(bands[0].ux*v-bands[0].uz*u)>.999);
    assert.equal(noPair(x+t*u,z+t*v).length,0);
  }
}
// Dapsimni Station. The 501s stop about 56 m apart. Follow the chord
// between the measured ends. Keep the asphalt but no yellow stripes
// across either crossing or inside the junction.
{
  const hd=await hdChunk({tx:13,tz:0}),m=await near(13,0,hd);
  const end=x=>hd.survey.medians.find(p=>Math.abs(p[2]-x)<.02).slice(2,4);
  const [x,z]=end(6750.82),[X,Z]=end(6789.38);
  const at=(road,t)=>sample(road,x+(X-x)*t,z+(Z-z)*t);
  for(let i=0;i<=112;i++) {
    const hit=at(m,i/112);
    assert.ok(hit,'Dapsimni pavement '+i);
    if(i>=11 && i<=101)assert.ok(hit.j<4.3,'do not paint across the junction');
  }
  const walk=(road,x,z)=>sample(road,x,z,d=>d===2);
  for(const [x,z] of [[6753.93,145.24],[6790.95,130.6],[6794.13,133.52]])
    assert.ok(walk(m,x,z),'registered crossing');
  assert.ok(!walk(m,6768.86,128.89) && !walk(m,6783.54,126.4),'no internal worker pads');
  const partial=await near(13,0,{...hd,crossings:hd.crossings.filter(([a,b])=>Math.hypot(a-6762.7,b-112.5)>1)});
  assert.ok(walk(partial,6768.86,128.89),'retain the fallback when the perimeter is incomplete');
  assert.ok(!at(partial,.25));
  const missing=await near(13,0,{...hd,movements:[]});
  assert.ok(!at(missing,.25) && !at(missing,.75),'long extensions need both A2 directions');
}
function gap(m,x,z,type,covered=false) {
  const base=sample(m,x,z),bar=sample(m,x,z,d=>d===2);
  assert.ok(bar && bar.v>.05 && bar.v<3.55 && Math.abs(bar.y-base.y-.022)<.001);
  assert.ok(Math.abs(bar.u)<bar.hw-.1,type+' sample inside the crossing');
  const other=sample(m,x,z,d=>d>=3&&d<=5);
  assert.ok(!other || other.y<base.y || (other.code===4 && other.v%8>(other.u>1?4:3)),'no second painted surface');
  const ac=base.u*5;
  if (type==='yellow') {
    assert.equal(base.code,1760+3/32);
    assert.ok(base.j>4.75 && Math.abs(ac-(covered ? .145 : -.145))<.04);
  } else if (type==='bus' && !covered) {
    assert.equal(base.code,1219+4/32);
    assert.ok(base.j>5.05 && Math.abs(ac+3.55+.12)<.035);
  } else if (type==='median') {
    // A divided bus corridor has two one-way ribbons whose left edges
    // form a median. Leave ordinary one-way and curbside markings alone.
    assert.equal(base.code,1219+4/32);
    assert.ok(base.j>4.75 && Math.abs(ac+7.6-.52)<.02);
  } else {
    assert.equal(base.code,1235+4/32);
    assert.ok(base.j>5.95 && base.j<11.5);
    if (type==='white') assert.ok(Math.abs(ac)<.035);
    else assert.ok(Math.abs(ac+3.6+.12)<.035);
  }
  assert.ok(base.clearance>=0,type+' marking under the crossing');
}
// Jongno 3-ga, 37.57026, 126.99195, looking northeast into the junction.
const jongno=await near(2,-1);
// Probe the road under the crossing on both sides of its lines.
gap(jongno,1265.602,-446.6415,'white',true);
gap(jongno,1231.2489,-435.304,'bus',true);
gap(jongno,1226.8749,-437.1493,'median',true);
gap(jongno,1266.4295,-434.553,'white');
gap(jongno,1226.6849,-440.544,'bus');
gap(jongno,1231.1699,-437.5389,'median');
for(const [x,z] of [[1226.9,-436.7],[1231.1,-438.1],[1262.2,-440.7],[1265.9,-441.4]]) {
  const stripe=sample(jongno,x,z,d=>d===2);
  assert.ok(stripe && Math.abs(stripe.v-1.8)<.01,'retain both measured bands on each side');
}
for(const [x,z] of [[1239.34,-432.32],[1238.42,-445.06],[1235.89,-432]]) {
  assert.equal(sample(jongno,x,z,d=>d===2),undefined,'retire duplicate approaches including stop bars');
}
// The north arm is B3.534832 and municipal record 2049. The former
// estimate sat 10 m inside the junction on the same approach.
assert.ok(sample(jongno,1244.96,-467.42,d=>d===2),'retain the surveyed northern arm');
assert.equal(sample(jongno,1247.7,-457.1,d=>d===2),undefined,'no second crossing on the north arm');
{
  const hd=await hdChunk({tx:2,tz:-1});
  const original=await near(2,-1,{...hd,survey:{...hd.survey,raised:[]}});
  assert.ok(sample(original,1247.7,-457.1,d=>d===2),'retain the northern estimate without the new survey');
}
// West of Seoul National University Station, 37.48237, 126.95082.
const snu=await near(-5,18);
gap(snu,-2396.7159,9336.2489,'yellow',true);
gap(snu,-2398.3633,9335.745,'yellow');
assert.ok(sample(snu,-2370,9339.5).clearance<-.5,'keep the centre line along the next straight');
// South of the default camera an 8 m road forks from a 9.9 m carriageway.
// Its through kerb line crossed the branch for 13.9 m. Sample every 10 cm
// along that paint, including the uncovered kerb beyond the split.
assert.ok(frag.includes('ow<.5||vRdDash.x+2.*vRdDash.y<1.25'));
const [vx,vz]=[1.7,-23.5], length=Math.hypot(vx,vz);
for(let k=0;k<=178;k++) {
  const x=-2228.5+(vx*k/10-vz*4.48)/length,z=9505.3+(vz*k/10+vx*4.48)/length;
  const kerb=sample(snu,x,z,d=>d===801),branch=sample(snu,x,z,d=>d===641);
  assert.ok(kerb && Math.abs(kerb.u*5-4.48)<.015 && kerb.j>1.3);
  if (branch && Math.abs(branch.u*5)<3.48)
    assert.ok(kerb.fork>=1.25,'kerb crosses the outgoing carriageway');
  if (k>=161) assert.ok(kerb.fork<1.25,'kerb must resume outside the branch');
}
for(const u of [-4.48,-1.5,1.5]) {
  const x=-2228.5+(vx*8-vz*u)/length,z=9505.3+(vz*8+vx*u)/length;
  const keep=sample(snu,x,z,d=>d===801);
  assert.ok(keep.fork<1.25 && keep.j>5.95,'do not open the opposite kerb or through lanes');
}

// A skewed measured stop line on the outgoing arm. Before the fix
// its synthetic divider continued another 1.5 m beyond the stop bar.
assert.ok(sample(snu,-2219.82,9492.58,d=>d===3),'retain the measured stop');
assert.ok(sample(snu,-2220.05,9492.91,d=>d===641).clearance<-.5);
for(const [x,z] of [[-2219.60,9492.25],[-2219.26,9491.75],[-2218.81,9491.09]]) {
  const p=sample(snu,x,z,d=>d===641);
  assert.ok(Math.abs(p.u)<.01 && p.j>5.95 && p.clearance>=0,'divider beyond the stop bar');
}

// The default mobile camera at 37.481169, 126.952919 looks past two
// adjacent measured crossings. A generated stop bar and arrow used to
// fill the gaps in both. Keep the independent pedestrian pad and the
// non-overlapping bar to the west. Check the interpolated shader gate.
for(const [x,z,v] of [[-2212.505,9472.102,10.5],[-2207.764,9474.276,5.3],[-2247.368,9460.896,8.5]]) {
  const layers=[];
  sample(snu,x,z,d=>d===2,layers);
  const bar=layers.find(p=>p.v<3.6), tail=layers.find(p=>p.v>5);
  assert.ok(bar,'measured zebra');
  // The crossing now spans the whole road, so it can retire the generated approach altogether.
  if(!tail)continue;
  assert.ok(Math.abs(bar.y-tail.y)<.02,'same-level zebra');
  assert.ok(Math.abs(tail.v-v)<.01 && tail.ink<.5,'generated stop or arrow in a measured gap');
}
// The estimated zebra a few metres from a measured one that spans the same road goes with its approach.
for(const [x,z] of [[-2205.691,9478.771],[-2242.151,9466.63],[-2244.436,9462.24]])
  assert.equal(sample(snu,x,z,d=>d===2),undefined,'no second zebra beside a measured one');
for(const [x,z] of [[-2201.302,9442.13]])
  assert.ok(sample(snu,x,z,d=>d===2).ink>=.5,'keep the clear stop bar and unrelated approach');
console.log('[PASS] Actual Jongno white and blue stripes and Seoul Natl Univ station double yellow');

// Sadang. The B3 survey has two adjacent crossings at each outer
// approach and none inside the junction. Sample near triangles on both
// sides of the chunk seam, even if they were built independently.
const strips=[await near(0,19),await near(0,20)];
for (const [x,z,ux,uz,w] of [
  [326.7,9954.3,-.044,.999,18.3],[326.3,9950,-.043,.999,18.2],
  [324.1,10002.3,.055,-.998,17.2],[324.7,10006.7,.054,-.999,16.5]
]) {
  let ink=0;
  for (let i=-84;i<=84;i++) {
    const t=i*.1,layers=[];
    for (const road of strips) sample(road,x+t*uz,z-t*ux,d=>d===2,layers);
    const a=layers[0];
    assert.ok(a && Math.abs(a.hw-w)<3.1 && Math.abs(a.v-1.8)<.02,'measured zebra missing at '+[x,z,t]);
    const d=phase(a.stripe,a.hw);
    for (const b of layers) {
      assert.ok(Math.abs(d-phase(b.stripe,b.hw))<.001,'another active pad under the measured stripe');
    }
    ink+=d<.24;
  }
  assert.ok(ink>=70 && ink<=92,'keep the white stripes and clear gaps at '+z);
}
for (const [x,z,r] of [[312.74,9978.875,.02766],[332.68,9981.02,.06289]]) {
  for (let i=-84;i<=84;i++) for (const road of strips)
    assert.equal(sample(road,x+i*.1*Math.cos(r),z+i*.1*Math.sin(r),d=>d===2),
      undefined,'spurious crossing inside Sadang '+[x,z,i]);
}
console.log('[PASS] Sadang measured crossings and clear junction under the flyover');

// Recreate the two original short links to keep the mirrored phase
// regression. Directions, lengths and widths are from the previous bake.
const original=decodeChunk(ab('chunks/c_0_19.bin'));
for (const [x,z,u,v,w] of [[313.1,9965.9,312.4,9991.2,19],[331.9,9993.4,333.5,9968,19.4]]) {
  const links=original.roads.filter(r=>r.c===1 && r.flags===6 && Math.hypot(r.pts[0]-x,r.pts[1]-z)<.05);
  assert.equal(links.length,1);
  Object.assign(links[0],{pts:[x,z,u,v],w});
}
const sadang=await near(0,19,undefined,encodeChunk(0,19,original.buildings,original.roads));
sadang.idx=sadang.idx.filter(i=>sadang.detail[i]===2);
assert.equal(sadang.idx.length%3,0);
for(const [x,z,w,r] of [[312.74,9978.875,9.5,.02766],[332.68,9981.02,9.7,.06289]]) {
  let ink=0;
  for(let i=1;i<=84;i++) {
    const layers=[], t=i*.1;
    const a=sample(sadang,x+t*Math.cos(r),z+t*Math.sin(r),d=>d===2,layers);
    assert.ok(a && Math.abs(a.hw-w)<.01 && a.v>.05 && a.v<3.55);
    const d=phase(a.stripe,a.hw);
    ink+=d<.24;
    for(const b of layers) if (Math.abs(a.y-b.y)<.002) {
      assert.ok(Math.abs(d-phase(b.stripe,b.hw))<.001,'opposite approaches disagree');
      assert.equal(d<.24,phase(b.stripe,b.hw)<.24,'white stripe fills a gap');
    }
  }
  assert.ok(ink>=35 && ink<=46,'retain the gaps between full stripes');
}
console.log('[PASS] Sadang opposing approaches share the same zebra phase');

// A4 footway, Gwanghwamun Square. Check the actual visible triangles,
// including the two approaches sharing the kerb near -545.1.
{
  const north=await near(-1,-2),south=await near(-1,-1);
  const top=(m,x,z)=>sample(m,x,z,()=>true);
  // The turning lane starts on a single yellow that forks into
  // a pair. Its white divider must leave room at the tip of the fork.
  const solid=(m,x,z)=>sample(m,x,z,d=>d===3)?.ink;
  // Five approaches have separate lane groups. Invalidating one
  // survey must restore that road only, leaving the others painted.
  const entry=STATIONS['-1,-2'],arms=[entry.undivided,...entry.branches,entry.kerbed];
  assert.equal(arms.length,5);
  for(const row of arms.slice(0,4))assertPainted(north,row,'Seoul police headquarters');
  assertPainted(north,arms[4],'Sejong-daero east arm');
  const cur=await hdChunk({tx:-1,tz:-2});
  const staleEast=await near(-1,-2,{...cur,lanes:cur.lanes.filter(([x,z])=>Math.hypot(x+368,z+842)>=25)});
  assert.ok(Math.abs(solid(north,-426.37,-842.715)-.03)<.001);
  assert.equal(solid(staleEast,-426.37,-842.715),undefined);
  assert.ok(sample(staleEast,-426.37,-842.715).clearance<0);
  for(const [x,z] of [[-466.54,-602.945],[-496.145,-850.095],[-465.515,-904.475]])
    assert.ok(Math.abs(solid(staleEast,x,z)-.03)<.001,'retain adjacent arm '+[x,z]);
  // The footway tapers past two building corners. Both changes of
  // width must have a continuous walking surface.
  for(let x=-380;x<=-328;x+=.5) {
    const z=x<-379?-839.6:x<-340?-839.6-(x+379)/39:-840.6-(x+340)*1.7/29;
    assert.ok(sample(north,x,z-6.6,d=>d===1),'pavement at '+x);
  }
  for(const [m,x,z] of [[south,-473.55,-480.5],[south,-472.89,-445],
      [south,-472.58,-445],[south,-470.35,-525],[north,-466.54,-594],
      [north,-465.79,-788],[north,-465.41,-788]]) {
    assert.ok(Math.abs(solid(m,x,z)-.03)<.001,'yellow trace at '+[x,z]);
    assert.ok(sample(m,x,z).clearance>=0,'no centre paint underneath');
  }
  assert.equal(solid(south,-472.735,-445),undefined,'keep the gap between yellow strokes');
  assert.equal(sample(south,-474.39,-467.14,d=>d===4),undefined);
  assert.equal(sample(south,-474.55,-465,d=>d===4)?.code,4);
  for(const x of [-479.29,-476.28])assert.ok(solid(south,x,-431)>.6,'solid before stop');
  assert.equal(solid(north,-466,-661),undefined,'speed hump');
  assert.equal(solid(north,-465,-824.5),undefined,'zebra');
  const data=await hdChunk({tx:-1,tz:-1});
  const lanes=data.lanes.filter(([x,z])=>Math.hypot(x+474.4,z+467.2)>.1);
  assert.ok(lanes.length<data.lanes.length);
  const stale=await near(-1,-1,{...data,lanes});
  assert.equal(solid(stale,-472.89,-445),undefined,'changed survey');
  assert.ok(sample(stale,-476,-445).clearance<0,'restore procedural paint');
  // Eight B3 bands at six side entrances. A walking axis under the
  // sidewalk is insufficient. Sample the uppermost face, including
  // the outer two quarters of the transverse section.
  for(const [x,z,u,v,w,h] of [
    [-474.91,-560.95,1,.017,2.6,.98],[-460.98,-567.7,1,0,4.2,1.39],
    [-457.8,-567.7,1,0,4.2,1.39],[-461.41,-616.4,1,0,2.6,1.52],
    [-475.91,-638.09,-.975,.221,4.25,1.09],[-460.48,-691.8,1,0,4.4,1.25],
    [-479.51,-731.2,1,0,5.2,1.43],[-476.25,-731.2,1,0,5.2,1.43]
  ])for(const f of [-.85,0,.85])for(const g of [-.7,0,.7]) {
    const band=top(north,x+v*w*f+u*h*g,z-u*w*f+v*h*g);
    assert.equal(band?.code,2,'unobstructed side crossing '+[x,z,f,g]);
    assert.ok(Math.abs(band.hw-w)<.01);
  }
  // Preserve the opposite kerb, including with a cold HD cache.
  const plain=await near(-1,-2,{});
  for(const m of [north,plain]) {
    for(const [x,z] of [[-473.5,-692],[-460.4,-731.4],[-462,-638.2],[-474.7,-616.4]])
      assert.equal(top(m,x,z)?.code,1,'opposite pavement '+[x,z]);
    assert.notEqual(top(m,-461.4,-616.4)?.code,1,'entrance');
    for(const [x,z] of [[-463,-561],[-474,-644],[-461.91,-573]])
      assert.ok(top(m,x,z),'gap inside kerb '+[x,z]);
  }
  // The Saemunan-ro approach in the southern tile continues 59 m
  // past its boundary. Only its pavement carries the raised pair.
  for(const [x,z] of [[-469.36,-550.22],[-469.09,-553.41]]) {
    const band=top(south,x,z);
    assert.equal(band?.code,2);
    assert.ok(Math.abs(band.v-1.8)<.02 && band.hw>5);
    assert.equal(sample(north,x,z,d=>d===2),undefined,'no duplicate from northern tile');
  }
  assert.ok(top(south,-469.2,-551.8).code>=10,'gap between zebras');
  // The other half of this kerb belongs to the tile west of the
  // junction. Keep asphalt on the inside of the curve and paving outside.
  const west=await near(-2,-1);
  assert.equal(top(west,-485,-418.4)?.code,0,'asphalt under north-west corner');
  assert.equal(top(west,-485,-419.8)?.code,1,'curved pavement past the seam');
  // A building from (7,-2) projects west into (6,-2). The corner
  // owned by (6,-1) must respect that diagonal neighbour as well.
  const diagonal=await near(6,-1);
  assert.equal(sample(diagonal,3492.178,-517.474,d=>d===1),undefined);
  // Two white bands beside the red strip at the square and a pair
  // facing the same way east of the southern junction.
  for(const [road,tz,centres] of [
    [north,-2,[[-76.7,-858.1],[-76.2,-853.8]]],
    [north,-2,[[-69.1,-677.4],[-68.6,-674.1]]],
    [south,-1,[[-59.9,-405.5],[-56.7,-406.1]]]
  ]) {
    const {crossings}=await hdChunk({tx:-1,tz});
    const [a,b,u,v,w]=crossings.find(([x,z])=>Math.hypot(x-centres[0][0],z-centres[0][1])<.05);
    const paint={...road,idx:road.idx.filter(i=>road.detail[i]===2)};
    const [X,Z]=centres[1],sep=(X-a)*u+(Z-b)*v;
    // Each band ends with a whole bar at its own kerb, so the bars of the two may drift apart by a part of a bar.
    for(const s of [0,sep]) {
      const own=sample(paint,a+s*u,b+s*v,d=>d===2),bars=[],asphalt=[],runs=[];
      let run=0;
      for(let i=-900;i<=900;i++) {
        const t=i*.02,h=sample(paint,a+v*t+s*u,b-u*t+s*v,d=>d===2);
        // Only bands on the grid of a neighbour (green below -.5) carry their limits in blue.
        const band=!!h && Math.abs(h.hw-own.hw)<.001;
        if(band)asphalt.push(t);
        const visible=band && Math.abs(h.u)<h.hw-.1 && (h.j>-18 || Math.abs(h.ink-4)<1) && phase(h.stripe,h.hw)<.24;
        if(visible) {
          bars.push(t);
          run++;
        } else if(run) {
          runs.push(run);
          run=0;
        }
      }
      assert.ok(runs.length>=13 && runs.slice(1,-1).every(n=>n>=21 && n<=26),'only whole bars '+centres+' '+runs);
      // At a rounded corner the kerb may cut the last bar off, leaving less than one gap.
      const gaps=[0,-1].map(k=>Math.abs(bars.at(k)-asphalt.at(k)));
      assert.ok(gaps.every(d=>d<.6),'bars reach the kerb '+centres+' '+gaps);
    }
  }
  assert.ok(top(north,-69,-671.6).ink<-.8 && top(north,-69,-671.6).code===2);
  for(const [x,z] of [[-67,-553.35],[-77,-850.8],[-61.85,-405.9],[-60.8,-421.9]]) {
    const h=top(z<-500?north:south,x,z);
    assert.ok(h?.code===3 && h.ink<-.39,'534 reaches the visible pavement at '+[x,z]);
  }
  // The two 534s are placed last. Without the optional lane counts,
  // more divider strokes compete for the same vertex allowance.
  const waiting=await near(-1,-2,{...cur,paint:undefined});
  for(const [x,z] of [[-67,-553.35],[-77,-850.8]]) {
    const h=top(waiting,x,z);
    assert.ok(h?.code===3 && h.ink<-.39,'keep 534 while loading at '+[x,z]);
  }
  assertPainted(waiting,arms[4],'retain the side street while loading');
  const alley=await near(0,-2);
  // Probe both edges of every bar and the middle of every gap.
  // Verify shader phase and vertical clearance across the slope.
  const {hw:lane,u:off}=top(alley,12.2,-681.3),count=Math.floor((lane+.385)/.48),step=(lane-.1)/(.48*count-.24);
  for(const t of [-.85,0,.85])for(let i=-3;i<=3;i++) {
    for(const ds of [-.21,0,.21,.48]) {
      if(ds===.48 && i===3)continue;
      const s=(i*.96+ds)*step-off,x=12.2+s-.0147*t,z=-681.3+.0147*s+t;
      const h=top(alley,x,z),base=sample(alley,x,z,d=>d===0);
      assert.equal(h?.code,2,'unobstructed zebra at '+[x,z]);
      assert.equal(phase(h.stripe,h.hw)<.24,ds!==.48,'bar spacing at '+[x,z]);
      assert.ok(base && Math.abs(h.y-base.y-.022)<.001,'on the parking aisle at '+[x,z]);
    }
  }
  for(const z of [-645,-592,-546,-545.15,-545.05,-544,-520,-496]) {
    const visible=(x,accept=()=>true)=>[north,south].map(m=>sample(m,x,z,accept)).filter(Boolean).sort((a,b)=>b.y-a.y)[0];
    assert.equal(visible(-81)?.code,1,'walkable square edge at '+z);
    // The X=-76 pavement probe can graze the 8 cm paint edge. Check
    // each dash on its B2 axis and bracket both edges independently.
    const lane=visible(-76,d=>d!==4);
    if(z===-645 || z===-496) {
      const x=z===-645?-76.09:-75.94,hit=visible(x);
      assert.equal(hit?.code,4);
      const base=visible(x,d=>d!==4);
      assert.ok(Math.abs(hit.ink-.62)<.001 && hit.y>base.y && hit.y-base.y<.03);
      assert.equal(hit.v%8<3,z===-496);
      for(const side of [-1,1]) {
        assert.equal(visible(x+.05*side)?.code,4);
        assert.ok(visible(x+.11*side)?.code>=10);
      }
    } else assert.equal(visible(-76)?.code,lane?.code);
    assert.ok(lane?.code>=10,'open traffic lane at '+z);
    assert.ok((lane.ink&16)!==0,'no fourth lane at the footway '+z);
    assert.ok(lane.clearance>=0,'no inferred dividers below the B2 paths at '+z);
    assert.ok(visible(-76.6)?.code>=10,'inside the third lane at '+z);
  }
  // The old pavement terminated over the paint. A single B2 530 now
  // covers the full width without a second layer at the turning lane.
  for(const x of [-74.35,-71.42,-68.4,-65.44,-62.45]) {
    const hits=[],z=-844.6+.1*(x+74.5)/12.1;
    sample(north,x,z,d=>d===3,hits);
    assert.equal(hits.length,1,'one stop bar at '+x);
    assert.ok(hits[0].y>sample(north,x,z).y);
    assert.ok(top(north,x,z-.3).code>=10);
  }
  // Both asphalt fans meet underneath the same measured A4 bend.
  for(const [x,z] of [[-61.25,-859],[-60.8,-859.45],[-60.2,-859.55]]) {
    assert.equal(top(north,x,z)?.code,0,'continuous asphalt up to the bend at '+[x,z]);
    assert.equal(top(north,x+1.5,z)?.code,1,'A4 walk beyond the bend at '+[x,z]);
  }
  const unchanged=cur.lanes.filter(([x,z,,,k])=>k!==501 || Math.hypot(x+69,z+608.9)>.02);
  assert.equal(unchanged.length,cur.lanes.length-1);
  const staleSquare=await near(-1,-2,{...cur,lanes:unchanged});
  assert.equal(solid(staleSquare,-69.53,-641),undefined);
  assert.ok(Math.abs(solid(staleSquare,-74.66,-785)-.03)<.001,'keep the independent northern pair');
  assert.ok(sample(staleSquare,-76,-645).clearance<0,'restore the fallback on a stale 501');
  assert.ok(Math.abs(solid(staleSquare,-426.37,-842.715)-.03)<.001,'retain the side street');
  for(const [x,z] of [[-100,-408.5],[-95.5,-408.5],[-60,-416.3],[-56,-416.3]]) {
    const h=top(south,x,z);
    assert.equal(h?.code,1,'A4 refuge at '+[x,z]);
    for(const side of [-1,1])for(let i=0;i<=6;i++) {
      const q=z+side*(3.3+i*.25),bar=top(south,x,q);
      assert.equal(bar?.code,2,'a crossing reaches either side of '+[x,q]);
      const layers=[],road=sample(south,x,q,d=>d>=10,layers);
      assert.ok(bar.y-road.y>.008,'visible above overlapping lanes '+[x,q]);
      assert.ok(layers.some(h=>Math.abs(bar.y-h.y-.022)<.001),'on pavement '+[x,q]);
    }
  }
}
console.log('[PASS] Sejong-daero sidewalk, lane count and both pedestrian refuges');
