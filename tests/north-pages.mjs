import { strict as assert } from 'node:assert';
import { vectorSlots, unpackField } from '../public/app-ext/north-world.js';

// An occupied root waits for its first clear visit. Once present, it
// remains solid even when the player walks right up to it.
{
  const {createRows}=await import('../public/app-ext/north-windbreaks.js');
  const T=await import('three');
  const before=globalThis.document,clock=Date.now;
  const scene=new T.Scene(),held=new Set();
  const collider={
    roadAt:x=>x===32?3:undefined,
    push:p=>p.x===40,
    addExtra(a){for(const t of a){assert.ok(!held.has(t));held.add(t);}},
    removeExtra(a){for(const t of a)assert.ok(held.delete(t));},
  };
  let now=3000,year='summer',freed=0;
  const empty=()=>{};
  const ctx={beginPath:empty,moveTo:empty,lineTo:empty,quadraticCurveTo:empty,stroke:empty,
    fill:empty,clip:empty,rect:empty,save:empty,restore:empty,fillRect:empty,clearRect:empty};
  const buf=new ArrayBuffer(4+6*16),v=new DataView(buf);
  v.setUint32(0,0x4b545231);
  for(let i=0;i<6;i++){
    const at=4+i*16;
    v.setInt32(at,i*80,true);
    v.setInt32(at+4,1200,true);
    v.setInt32(at+12,73|(i<2?32768:0)|(25<<16)|(-50<<24),true);
  }
  const rows=createRows({T,scene,buf,blocked:x=>x===24});
  try{
    globalThis.document={createElement(tag){assert.equal(tag,'canvas');return {getContext(){return ctx;}};}};
    Date.now=()=>now;
    const visit=x=>rows.update({x,z:0},collider,()=>({k:year}));
    visit(-198);
    assert.equal(scene.children.length,0);
    visit(0);
    assert.equal(held.size,2);
    const [lane,field]=scene.children;
    assert.equal(lane.count,1);
    assert.equal(field.count,1);
    assert.equal(lane.material,field.material);
    const first=lane.material.map.version;
    const watch=o=>o.addEventListener('dispose',()=>freed++);
    for(const o of [lane,field,lane.geometry,field.geometry,lane.material,lane.material.map])watch(o);
    visit(-2);
    assert.equal(held.size,3);
    assert.equal(lane.count,2);
    const copy=lane.instanceMatrix.array.slice();
    for(const i of [0,8,16,24])assert.ok(Math.abs(copy[i]*.1-copy[i+2]*.2-copy[i+1])<1e-6);
    for(const m of [lane,field]){
      assert.ok(m.geometry.index.count/3<400);
      assert.ok(m.geometry.attributes.normal.array.every(Number.isFinite));
      assert.ok(m.geometry.attributes.uv.array.every(u=>u>=0&&u<=1));
    }
    visit(8);
    assert.equal(held.size,3);
    assert.ok(Array.from(held).some(q=>q.x0<8&&q.x1>8&&q.low<12&&q.top>15));
    visit(-2);
    assert.deepEqual(lane.instanceMatrix.array,copy);
    year='bare';now+=800;visit(-2);
    assert.equal(lane.material.map.version,first+1);
    assert.equal(held.size,3);
    now+=800;visit(-2);
    assert.equal(lane.material.map.version,first+1);
    visit(240);
    assert.equal(freed,6);
    assert.equal(scene.children.length,0);
    assert.equal(held.size,0);
    visit(1.7);
    assert.equal(held.size,3);
    rows.dispose();visit(-2);
    assert.equal(held.size,0);
    assert.equal(scene.children.length,0);
  }finally{
    rows.dispose();
    Date.now=clock;
    if(before===undefined)delete globalThis.document;
    else globalThis.document=before;
  }
}
// A wall delivered while the walker is near one end must wait. Exercise
// both levels across a chunk seam and release the old collision owner.
{
  const {boundaryWalls}=await import('../public/app-ext/north-court-walls.js');
  const T=await import('three');
  const before=globalThis.document;
  const scene=new T.Scene(),held=new Set(),other=new Set();
  const owner=list=>({addExtra(a){for(const h of a){assert(!list.has(h));list.add(h);}},
    removeExtra(a){for(const h of a)assert(list.delete(h));},
    roadAt(x){if(x>-226&&x<-220)return 0;}});
  const buf=new ArrayBuffer(4+4*17),v=new DataView(buf);
  v.setUint32(0,0x4b435731);
  for(let k=0;k<4;k++){
    const i=4+17*k;
    v.setInt32(i,[-2560,-1910,-2190,-3970][k],true);
    v.setInt32(i+4,2150,true);
    v.setInt32(i+8,20,true);
    v.setUint8(i+14,144);v.setInt8(i+15,-91);v.setUint8(i+16,k);
  }
  assert.throws(()=>boundaryWalls({T,scene,buf:buf.slice(0,-1)}));
  const collider=owner(held),next=owner(other);
  const moving=boundaryWalls({T,scene,buf,blocked:()=>false});
  globalThis.document={createElement:()=>({getContext:()=>({fillRect(){}})})};
  try{
    const step=(x,z,c=collider)=>moving.update({x,z},c);
    step(-249,2);
    assert.equal(held.size,1);
    step(-249,4);
    assert.equal(held.size,2);
    assert.equal(scene.children.length,2);
    const wall=[...held].find(h=>h.x0<-260);
    assert.ok(wall&&wall.low<20.59&&wall.top>23);
    step(-251,2);
    assert.ok(held.has(wall));
    step(-251,2,next);
    assert.equal(held.size,0);
    assert.equal(other.size,1);
    step(-400,-4,next);
    assert.equal(other.size,1);
    const close=scene.children[0],released=[];
    for(const item of [close.geometry,close.material,close.material.map]){
      item.addEventListener('dispose',()=>released.push(item));
    }
    step(-402,-9,next);
    assert.equal(scene.children[0],close);
    moving.dispose();moving.dispose();step(-400,4);
    assert.equal(released.length,3);
    assert.equal(scene.children.length+held.size+other.size,0);
  }finally{
    moving.dispose();
    if(before===undefined)delete globalThis.document;
    else globalThis.document=before;
  }
}

// Tiny hand-checkable records in cells 0 and 947. The building has a
// nonrectangular last corner and wraps through zero in the second axis.
// The road starts below zero and has both positive and negative steps.
for (const [type,magic,record,wire] of [
  ['KPB2','SKRB',
   [4,0,33,1,20,0,232,253,22,0,236,253,184,0,43,2,183,0,40,2],
   [4,4,0,0,33,33,1,1,20,232,20,232,0,253,0,253,
    4,8,68,126,2,2,4,8,68,126,2,2,0,0,1,8,0,0,0,0,1,8,0,0]],
  ['KPR2','SKRR',
   [3,4,72,0,3,0,0,255,222,254,247,255,237,255,224,252,89,2],
   [3,3,4,4,72,72,0,0,3,3,0,0,0,222,0,222,255,254,255,254,
    238,30,45,216,238,30,45,216,1,2,6,4,1,2,6,4]],
]){
  const cell=Buffer.from([1,0,...record]);
  const a=Buffer.alloc(2060+wire.length);
  a.write(type);
  a.writeUInt32LE(4104+2*cell.length,4);
  a.writeUInt32LE(2,8);
  a.writeUInt16LE(1,12);
  a.writeUInt16LE(1,12+2*947);
  a.set(wire,2060);
  const buildings=type==='KPB2', pick=vectorSlots(a.buffer,buildings);
  const {dv,u8}=pick(947);
  const at=i=>dv.getUint32(4+i*4,true);
  assert.equal(at(1),at(947));
  assert.equal(at(948),u8.length);
  assert.deepEqual([...u8.subarray(at(947))],[...cell]);
  assert.equal(dv.getUint16(at(0),true),0,'Unvisited slots stay empty');
  assert.equal(pick(1).dv,dv);
  assert.equal(pick(947).u8,u8);
  assert.equal(pick(0).u8,u8);
  assert.deepEqual([...u8.subarray(at(0),at(1))],[...cell]);
  assert.equal(Buffer.from(u8.subarray(0,4)).toString('ascii'),magic);
  assert.equal(vectorSlots(u8.buffer,buildings)(947).dv.buffer,u8.buffer);
  assert.throws(()=>vectorSlots(a.buffer,!buildings),/type/);
  assert.throws(()=>vectorSlots(a.buffer.slice(0,-1),buildings),/planes/);
  a.writeUInt16LE(2,12);
  assert.throws(()=>vectorSlots(a.buffer,buildings),/cell count/);
}

// A yard in the next cell, a blocked pad and two road conflicts.
// Keep loaded equipment solid. New sacks wait until the walker leaves.
{
  const {grainYards}=await import('../public/app-ext/north-grain-yards.js');
  const T=await import('three');
  const before=globalThis.document,clock=Date.now;
  const noop=()=>{},ctx={save:noop,restore:noop,beginPath:noop,rect:noop,clip:noop,
    ellipse:noop,fill:noop,clearRect:noop,translate:noop,fillRect:noop,moveTo:noop,lineTo:noop,stroke:noop};
  const scene=new T.Scene(),held=new Set();
  const collider={roadAt:x=>x===-272?0:undefined,push:p=>p.x===-280,
    addExtra(a){for(const p of a){assert(!held.has(p));held.add(p);}},
    removeExtra(a){for(const p of a)assert(held.delete(p));}};
  const buf=new ArrayBuffer(4+4*17),v=new DataView(buf);
  v.setUint32(0,0x4b475931);
  for(let i=0;i<4;i++){
    const at=4+i*17;
    v.setInt32(at,(-256-8*i)*10,true);
    v.setInt32(at+4,1750,true);
    v.setUint16(at+12,16384,true);
    v.setInt8(at+14,15);
    v.setInt8(at+15,-20);
  }
  const make=buf=>grainYards({T,scene,buf,blocked:x=>x===-264});
  assert.throws(()=>make(buf.slice(0,-1)),/farmyards/);
  const view=make(buf);
  let now=5000,k='autumn',freed=0;
  const go=x=>view.update({x,z:0},collider,()=>({k}));
  try{
    globalThis.document={createElement(t){assert.equal(t,'canvas');return {getContext:()=>ctx};}};
    Date.now=()=>now;
    go(0);go(-256);
    assert.equal(scene.children.length,0);
    go(-250);
    const court=scene.getObjectByName('KP farmyard 0');
    assert.equal(held.size,4);
    assert.equal(scene.getObjectByName('KP farmyard contacts').count,5);
    assert.ok(Math.abs(Math.abs(court.matrix.elements[1])-.04)<1e-9);
    assert.ok(Math.abs(court.matrix.elements[9]+.03)<1e-9);
    for(const res of [court.geometry,court.material.map,court.material])res.addEventListener('dispose',()=>freed++);
    go(-255);
    now+=600;k='bare';go(-255);
    assert.equal(held.size,4);
    assert.equal(freed,0);
    go(-245);assert.equal(held.size,5);
    assert.equal(freed,1);
    go(-70);
    assert.equal(freed,3);
    assert.equal(held.size+scene.children.length,0);
    go(-246);
    assert.equal(held.size,5);
    view.dispose();go(-250);
    assert.equal(held.size+scene.children.length,0);
    // Three yards share one opaque pass and a single contact pass.
    // Crossing a distance tie cannot rebuild an unchanged group.
    for(let i=0;i<3;i++){
      v.setInt32(4+17*i,(-256+50*i)*10,true);
      v.setUint8(20+17*i,i);
    }
    const many=make(buf);
    const move=x=>many.update({x,z:0},collider,()=>({k}));
    k='autumn';
    move(-201);
    assert.equal(scene.children.length,2);
    const group=scene.getObjectByName('KP farmyard group');
    const shadows=scene.getObjectByName('KP farmyard contacts');
    assert.equal(shadows.count,12);
    const box=new T.Box3().setFromObject(group);
    assert.ok(box.min.x< -256&&box.max.x> -156);
    let gone=0;
    group.geometry.addEventListener('dispose',()=>gone++);
    move(-235);
    assert.ok(scene.getObjectByName('KP farmyard group')===group);
    assert.equal(gone,0);
    now+=600;k='spring';move(-235);
    assert.equal(gone,1);
    assert.equal(scene.children.length,2);
    assert.equal(shadows.count,12);
    move(-30);
    assert.equal(scene.children.length,2);
    assert.ok(scene.getObjectByName('KP farmyard 2'));
    assert.equal(shadows.count,3);
    many.dispose();many.dispose();
    assert.equal(held.size+scene.children.length,0);
  }finally{
    view.dispose();Date.now=clock;
    if(before===undefined)delete globalThis.document;
    else globalThis.document=before;
  }
}

const elevation=[14,-2,0,10,-3,-5,0,7,-1];
function field(tag,v) {
  return Buffer.from([...Buffer.from(tag),64,31,64,31,...v,...v.map(x=>x>>8),0,1,2,3,4,5,6,7,8]);
}
const legacy=field('KPT1',elevation), packed=field('KPT2',[28,3,0,20,5,9,0,14,1]);
const grid=unpackField(Uint8Array.from(packed).buffer);
assert.deepEqual(grid,unpackField(Uint8Array.from(legacy).buffer));
assert.deepEqual([...grid.values],[14,12,12,24,19,14,24,26,20]);
assert.deepEqual([...grid.cover],[0,1,2,3,4,5,6,7,8]);
assert.throws(()=>unpackField(Uint8Array.from(packed.subarray(0,-1)).buffer),/size/);
// Two independent jobs. Only the two cuts of the tagged road are
// painted. Reusing a coordinate in a different array is not a match.
{
  const {traces}=await import('../public/app-ext/north-cart-traces.js');
  const a={c:5,w:3.2,flags:0},b={...a},empty=traces([b],[1+17*4]);
  const set=traces([a],[2+12*4]);
  const left=[[0,0],[3,0]],right=[[5,0],[8,0]];
  a.trace([left,right]);
  assert.equal(b.trace,undefined);
  const ways=[left,structuredClone(left),right].map(pts=>({c:5,pts,w:3.2}));
  const draw=set(ways),unmarked=empty(ways);
  const road={pos:new Float32Array(36),idx:new Uint32Array(0),
    uv:new Float32Array(24),col:new Float32Array(36),detail:new Float32Array(12)};
  for(const job of [unmarked,draw]){
    ways.forEach(({pts},i)=>job.add([pts[0],[...pts[1]]],4*i,4));
    job.end(road,[],()=>3,()=>false,()=>false);
    if(job===unmarked)assert.ok(!road.detail.some(Boolean));
  }
  assert.deepEqual(Array.from(road.detail,v=>v>0),[true,true,true,true,false,false,false,false,true,true,true,true]);
}

// A farm track, maintenance access and loose sand can have the same width.
// Keep stale paint off a fitted bridge or a concrete residential street.
{
  const {cartRoads}=await import('../public/app-ext/north-cart-book.js');
  const {fit}=await import('../public/app-ext/north-cart-traces.js');
  const {quarters}=await import('../public/app-ext/north-cart-grids.js');
  const [key,mask]=Object.entries(quarters).find(([,m])=>m&&m!==65535);
  const [gx,gz]=key.split('_').map(Number);
  const cells=Array.from({length:16},(_,j)=>j);
  const here=cells.find(i=>mask&(1<<i)),away=cells.find(i=>!(mask&(1<<i)));
  const where=j=>[gx*32+(j&3)*8,gz*32+(j>>2)*8];
  const offset=where(here),index=((offset[1]&31)*32+(offset[0]&31))<<17;
  const bits=[1+12*4,2+17*4+128,3+12*4+384];
  const read=new TextEncoder().encode(JSON.stringify({[key]:['page',index+bits[0],...bits.slice(1)]}));
  let n=0;
  const book=cartRoads(async name=>{n++;assert.equal(name,'cart-roads');return read;});
  assert.equal(book.prepare(...where(away),'page'),undefined);
  assert.equal(book.paint(...offset),undefined);
  assert.equal(n,0);
  await Promise.all([book.prepare(...offset,'page'),book.prepare(...offset,'page')]);
  const tag=book.paint(...offset);
  assert.equal(n,1);assert.deepEqual(tag.list,bits);
  assert.ok(tag.path.includes('north-cart-traces.js'));
  assert.equal(book.paint(offset[0]+1,offset[1]),undefined);
  const streets=[{c:5,w:3.2},{c:1,w:12},{c:5,w:3.7},{c:5,w:3.2},{c:5,w:3.2}];
  fit(streets,tag.list);
  assert.deepEqual(streets.map(q=>q.trackBed||0),[1,0,2,0,3]);
  const covered=[{c:5,w:3.2,flags:1},{c:5,w:3.2},{c:5,w:3.2},{c:5,w:3.2,flags:64}];
  fit(covered,tag.list);
  assert.ok(!covered.some(q=>q.trackBed));
  const old=cartRoads(async()=>read);
  await old.prepare(...offset,'repacked');
  assert.equal(old.paint(...offset),undefined);
  const failed=cartRoads(async()=>{throw new Error('offline');});
  await failed.prepare(...offset,'page');
  assert.equal(failed.paint(...offset),undefined);
}

// Two grades meet along the native diagonal. The terrain fitter can
// insert a vertex on that diagonal before the tyres are painted.
{
  const {tread}=await import('../public/app-ext/north-cart-traces.js');
  for(const w of [2.5,3.2,3.7,4.6])for(const kind of [1,2,3]){
    const a=w*.5;
    const pos=new Float32Array([0,a*.5,a,0,-a*.5,-a,3,1-a*.5,a,3,1+a*.5,-a,1.5,.5-a*.5,0]);
    const idx=new Uint32Array([1,4,3,4,2,3,1,0,4,4,0,2]);
    const road={pos,idx,uv:new Float32Array([a*.2,0,-a*.2,0,a*.2,.6,-a*.2,.6,0,.3]),
      col:new Float32Array(15),detail:new Float32Array(5),norm:new Float32Array(15)};
    const before=structuredClone(road);
    const transfers=Object.values(road).map(q=>q.buffer);
    tread(road,[[0,4,kind,w]]);
    assert.equal(road.idx,idx);
    for(const key of ['pos','idx','norm'])assert.deepEqual(road[key],before[key]);
    assert.equal(road.pos,pos);
    assert.equal(transfers.length,new Set(transfers).size);
    for(const array of Object.values(road)){
      assert.ok(transfers.includes(array.buffer));
      assert.ok(array.every(Number.isFinite));
    }
    const v=road.detail.length;
    assert.ok(road.idx.every(i=>i<v));
    assert.equal(road.col.length,v*3);
    assert.equal(road.norm.length,v*3);
    assert.equal(road.uv.length,v*2);
    for(let i=0;i<v;i++){
      const [x,y,z]=road.pos.subarray(3*i,3*i+3);
      assert.equal(road.uv[2*i+1],-16-kind);
      assert.ok(Math.abs(road.detail[i]-w/50)<1e-6);
      assert.ok(Math.abs(z-road.uv[2*i]*5)<1e-6);
      const t=x/3;
      const height=t+.5-z/w<=1?z*.5+t*(1-a):1-.5*z+(1-t)*(-1-a);
      assert.ok(Math.abs(y-height)<1e-5,[x,z,y,height].join(','));
    }
    let area=0;
    for(let i=0;i<road.idx.length;i+=3){
      const [[x,,z],[u,,b],[p,,r]]=Array.from(road.idx.subarray(i,i+3),j=>road.pos.subarray(j*3,j*3+3));
      const signed=(b-z)*(p-x)-(u-x)*(r-z);
      assert.ok(signed>=0);
      area+=signed*.5;
    }
    assert.ok(Math.abs(area-3*w)<1e-5,area);
  }
}

// A narrow verge meeting water, a front step and another road. Only
// ground between these exclusions can carry a clump or a stone.
{
  const {verge}=await import('../public/app-ext/north-cart-traces.js');
  const {cartVerge}=await import('../public/app-ext/north-cart-book.js');
  const T=await import('three');
  const mod=await import('../public/app-ext/north-cart-verge.js');
  const before=globalThis.__game;
  const road={pos:new Float32Array(Array.from({length:8},(_,i)=>[100+3*i,10,101.6,100+3*i,10,98.4]).flat())};
  const transfers=[];
  verge(road,transfers,[[0,16,1,3.2,0]],
    (x,z,c)=>c?(Math.abs(x-103)<1?3:Math.abs(x-115)<1?0:11):10.03,x=>x===106,x=>x===109);
  assert.equal(road.verge.length%2,0);
  const marks=[...road.verge].filter((_,i)=>i%2===0);
  assert.deepEqual([...new Set(marks.map(i=>i&1048575))],[8,10,12]);
  for(const m of marks)if(m&1<<21)assert.equal(m>>22,30);
  assert.deepEqual(transfers,[road.verge.buffer]);
  assert.equal(road.verge[0]>>22,30);
  const scene=new T.Scene(),controller=new AbortController();
  let open,n=0;
  const hold=new Promise(ok=>open=ok);
  const observer=cartVerge(name=>{
    n++;assert.equal(name,'north-cart-verge.js');
    return hold;
  },scene,controller.signal);
  const collider={hasRoad:(x,z)=>x||z?null:road};
  const visit=(x,k='summer')=>observer.update({x,z:100},collider,()=>({k}));
  globalThis.__game={THREE:T};
  try{
    visit(405);
    assert.equal(n,0);
    visit(112);visit(110);
    assert.equal(n,1);
    visit(1100);
    open(mod);
    await hold;
    assert.equal(scene.children.length,0);
    visit(110);
    assert.equal(scene.children.length,2);
    const stems=scene.getObjectByName('north-cart-grasses');
    assert.ok(stems.count>=4);
    // The same upward normals should shade both sides of each blade.
    // A double sided material flips them on the reverse.
    assert.equal(stems.material.side,T.FrontSide);
    const tris=stems.geometry.index.array,half=tris.length/2;
    assert.equal(half%3,0);
    for(let i=0;i<half;i+=3){
      assert.equal(tris[i],tris[half+i]);
      assert.equal(tris[i+1],tris[half+i+2]);
      assert.equal(tris[i+2],tris[half+i+1]);
    }
    let triangles=0;
    for(const mesh of scene.children)triangles+=mesh.instanceMatrix.count*mesh.geometry.index.count/3;
    assert.ok(triangles<38000,triangles);
    const first=stems.instanceMatrix.array.slice();
    let freed=0;
    for(const m of scene.children){
      m.geometry.addEventListener('dispose',()=>freed++);
      assert.ok(m.instanceMatrix.array.every(Number.isFinite));
    }
    visit(122,'bare');
    assert.notDeepEqual(stems.instanceMatrix.array,first);
    visit(500);
    assert.equal(freed,2);
    assert.equal(scene.children.length,0);
    visit(110);
    assert.equal(n,1);
    assert.deepEqual(scene.getObjectByName('north-cart-grasses').instanceMatrix.array,first);
    controller.abort();
    observer.release();
    visit(110);
    assert.equal(scene.children.length,0);
  }finally{
    observer.release();
    if(before===undefined)delete globalThis.__game;
    else globalThis.__game=before;
  }
}
console.log('[PASS] Northern page formats, signed terrain, random access and legacy cells');
