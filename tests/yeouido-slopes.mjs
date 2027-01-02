import assert from 'node:assert/strict';
import fs from 'node:fs';
import {seogangRoad,seogangGrade} from '../public/structs/seogang-walk.js';
import {heightAt} from '../scripts/bake-props.mjs';
import {setHanRiverData} from '../src/hanriver.js';
import {HAN_BRIDGE_PROFILES, deckYAt} from '../src/han-geo.js';
setHanRiverData(JSON.parse(fs.readFileSync(new URL('../public/data/han-river.json',import.meta.url))));
const b=HAN_BRIDGE_PROFILES[8],d=b.decks[0];
const road=(s,l)=>s>=d.sA ? deckYAt(d,s) :
  heightAt(b.x1+s*b.ux-l*b.uz,b.z1+s*b.uz+l*b.ux)+.135;
for(const [s,y] of [[-30,20.035],[299,20.523],[437,21.255],[570,21.61],[684,21.225],[898,20.755]])
  assert(Math.abs(road(s,11)-y)<.01);
for(const lateral of [-16,-9,9,16]){
  for(let s=-210;s<1000;s++){
    const slope=road(s+1,lateral)-road(s,lateral);
    assert(Math.abs(slope)<.05,'Mapo grade '+[s,lateral,slope]);
    if(s<100)assert(slope>-.01,'sag at '+[s,lateral,slope]);
  }
}
console.log('PASS Mapo approach, deck survey heights and longitudinal grade');

// Cover the full 1 m bake, including roads that continue across chunk edges.
const {decodeChunk,decodeTerrainTile,fineHeight}=await import('../src/chunk-format.js');
const cache=new Map();
function binary(name){
  const p=new URL('../public/chunks/'+name+'.bin',import.meta.url);
  if(fs.existsSync(p))return Uint8Array.from(fs.readFileSync(p)).buffer;
}
function ground(x,z){
  const key=Math.floor(x/1000)+'_'+Math.floor(z/1000);
  if(!cache.has(key)){
    const data=binary('height_'+key);
    cache.set(key,data&&decodeTerrainTile(data));
  }
  const t=cache.get(key);
  return t&&fineHeight(t,x,z);
}
// The source rows for the Seogang approach span two levels. Use the
// worker's split and deck heights over the underpass. A height difference
// from the top of a slab to the road below is the clearance there.
let raised=0;
function* profiles(roads,i,j){
  for(const r of roads){
    if(r.c>=8 || r.flags&1)continue;
    if(i===-10 && j===7 && r.c===1){
      const bridge=HAN_BRIDGE_PROFILES[7];
      const points=Array.from({length:r.pts.length/2},(_,k)=>[r.pts[2*k],r.pts[2*k+1]]);
      const pieces=seogangRoad(bridge,r,points);
      if(pieces){
        for(const path of pieces){
          if(!path.arm){ yield {c:r.c,pts:path.flat()}; continue; }
          const ys=[];
          seogangGrade(bridge,path,ys,{pts:path},ground);
          assert.equal(ys.length,path.length);
          assert.ok(ys.every(Number.isFinite));
          raised++;
          yield {c:r.c,pts:path.flat(),ys};
        }
        continue;
      }
    }
    yield r;
  }
}
const samples=[[],[]], nodes=new Map();
for(let i=-13;i<=-6;i++)for(let j=6;j<=11;j++){
  const data=binary('c_'+i+'_'+j);
  if(!data)continue;
  for(const {c,pts,ys} of profiles(decodeChunk(data).roads,i,j)){
    for(let k=2;k<pts.length;k+=2){
      const x=pts[k-2],z=pts[k-1],dx=pts[k]-x,dz=pts[k+1]-z;
      const length=Math.hypot(dx,dz),u=dx/length,v=dz/length;
      if(length<.5)continue;
      for(const [a,b] of [[x,z],[x+dx,z+dz]]){
        const key=a+','+b;
        nodes.set(key,(nodes.get(key)||0)+1);
      }
      // Each elevated strip is flat across its width, linear between stations.
      const slope=ys && Math.abs(ys[k/2]-ys[k/2-1])/length;
      for(let s=.5;s<length;s++){
        if(ys){ samples[0].push(slope); continue; }
        const a=x+s*u,b=z+s*v;
        const h=[ground(a+u,b+v),ground(a-u,b-v),ground(a-v,b+u),ground(a+v,b-u)];
        if(h.every(y=>y>3.55))samples[+(c>=6)].push(Math.max(Math.abs(h[0]-h[1]),Math.abs(h[2]-h[3]))/2);
      }
    }
  }
}
assert.equal(raised,4,'two through lanes and two turns over the underpass');
const joins=[];
for(const [key,count] of nodes){
  if(count<3)continue;
  const [x,z]=key.split(',').map(Number);
  const h=[ground(x-1,z),ground(x+1,z),ground(x,z-1),ground(x,z+1)];
  if(h.every(y=>y>3.55))joins.push((Math.max(...h)-Math.min(...h))/2);
}
for(const [k,g] of [...samples,joins].entries()){
  g.sort((a,b)=>a-b);
  const q=g[Math.floor(.95*g.length)];
  assert(g.length>[44000,41000,600][k],'insufficient coverage');
  assert(q<[.08,.09,.09][k],'95th percentile grade '+[k,q]);
  assert(g.at(-1)<=.10,'maximum grade '+[k,g.at(-1)]);
  console.log(['road','path','join'][k],g.length,'p95',q,'over 10%',g.filter(v=>v>.1).length);
}
// Fixed b87405a1 locations. Never reselect samples based on the new grades.
const fixture=JSON.parse(fs.readFileSync(new URL('./yeouido-grade-samples.json',import.meta.url)));
let peakJoin=0, peakBank=0, bankCount=0;
for(const [x,z] of fixture.junctions){
  let supported=0;
  for(let i=0;i<8;i++){
    const dx=Math.cos(i*Math.PI/8), dz=Math.sin(i*Math.PI/8);
    for(const d of [-2,0,2]){
      const y1=ground(x+(d-1)*dx,z+(d-1)*dz);
      const y2=ground(x+(d+1)*dx,z+(d+1)*dz);
      if(y1==null || y2==null)continue; // Outside the original 1 m boundary.
      supported++;
      peakJoin=Math.max(peakJoin,Math.abs(y1-y2)/2);
    }
  }
  assert(supported>0 && peakJoin<=.10,'junction '+[x,z,peakJoin]);
}
for(const [x,z,u,v,n] of fixture.riverbank){
  for(let i=0;i<n;i++){
    const a=x+i*u, b=z+i*v;
    const along=ground(a+u,b+v)-ground(a-u,b-v);
    const across=ground(a-v,b+u)-ground(a+v,b-u);
    peakBank=Math.max(peakBank,Math.abs(along)/2,Math.abs(across)/2);
    assert(peakBank<=.10,'riverbank '+[a,b,peakBank]);
    bankCount++;
  }
}
assert.equal(fixture.junctions.length,30);
assert.equal(bankCount,12902);
console.log({peakJoin,peakBank,bankCount});

// Fixed positions and unit tangents from the 40388b28 inland audit.
// A road becoming submerged or losing its terrain must not remove a failure.
const inland=JSON.parse(fs.readFileSync(new URL('./yeouido-inland-samples.json',import.meta.url)));
assert.equal(inland.length,535);
let peakInland=0;
for(const [x,z,u,v] of inland){
  const h=[ground(x+u,z+v),ground(x-u,z-v),ground(x-v,z+u),ground(x+v,z-u)];
  assert(h.every(y=>Number.isFinite(y)&&y>3.55),'missing inland road '+[x,z]);
  const grade=Math.max(Math.abs(h[0]-h[1]),Math.abs(h[2]-h[3]))/2;
  assert(grade<=.10,'inland grade '+[x,z,grade]);
  peakInland=Math.max(peakInland,grade);
}
console.log({peakInland,count:inland.length});

// The western carriageway crosses both fitted cells and leaves them
// for a 10 m triangle. The survey-only centre samples above skip that
// last step, and used to miss a drop of almost 6 m at the outer lane.
const {decodeSurfaceTile,sampleTri}=await import('../src/streamer.js');
const west=decodeSurfaceTile(binary('height_-7_3'));
const level=(x,z)=>fineHeight(west,x,z)??sampleTri(west.heights,west.n,west.n,west.x0,west.z0,west.cell,x,z,west.cover);
const approach=decodeChunk(binary('c_-13_7')).roads.find(({c,pts:p})=>
  c===0 && Math.hypot(p[2]+6134.2,p[3]-3609.5)<.1 && Math.hypot(p[4]+6196.9,p[5]-3538.5)<.1);
assert(approach && Math.abs(approach.w-17.4)<.01);
function quarterSteps(x,z,X,Z,offsets){
  const length=Math.hypot(X-x,Z-z),u=(X-x)/length,v=(Z-z)/length;
  let peak=0;
  for(const d of offsets){
    const lane=s=>level(x+s*u-d*v,z+s*v+d*u);
    let y=lane(0);
    for(let s=.25;s<=length;s+=.25){
      const next=lane(s);
      peak=Math.max(peak,Math.abs(next-y));
      y=next;
    }
  }
  return peak;
}
const step=quarterSteps(...approach.pts.slice(2,6),[-8.7,-5.8,-2.9,0,2.9,5.8,8.7]);
assert(step<=.025,'Olympic-daero step over 25 cm '+step);

// Where the two carriageways meet, check both strips of the embankment.
// A diagonal cutting across the crest used to lower the outside lane.
const link=decodeChunk(binary('c_-13_6')).roads.find(({c,pts:p})=>
  c===0 && Math.hypot(p[0]+6232.6,p[1]-3503.6)<.1 && Math.hypot(p[2]+6255.3,p[3]-3491.7)<.1);
assert(link && Math.abs(link.w-17.4)<.01);
assert(Math.hypot(approach.pts[6]-link.pts[0],approach.pts[7]-link.pts[1])<.1);
const across=[-8.7,-7,-5.8,-2.9,0,2.9,5.8,7,8.7];
const crestStep=quarterSteps(...approach.pts.slice(4,8),across);
const linkStep=quarterSteps(...link.pts.slice(0,4),across);
assert(crestStep<=.025 && linkStep<=.025,'Bank crest step over 25 cm '+[crestStep,linkStep]);

// The worker receives a cloned copy of the lower paths. Check it
// against the draw and collision surface, including each bank edge.
const {decodeBaseTile,quadFlip}=await import('../src/chunk-base.js');
const {tile:workerTile}=await import('../src/survey-surface.js');
const {lowTiles}=await import('../src/streamer.js');
const buffer=binary('height_-7_3'), low=structuredClone(lowTiles([buffer]));
assert.equal(low.length,1);
const worker=workerTile(buffer,decodeBaseTile,low);
for(const t of [west,worker,low[0]]){
  const {heights,cover,n,x0,z0,cell}=t;
  for(let j=0;j<6;j++)for(let k=-1;k<3;k++){
    const x=-6270+10*(j+k),z=3450+10*j,i=(z-z0)/cell*n+(x-x0)/cell;
    assert([i,i+1,i+n,i+n+1].every(q=>cover[q]!==3));
    assert.equal(quadFlip(heights,cover,i,n),k===0 || k===1,'Bank diagonal '+[x,z]);
  }
}

// The wide bend upstream crosses three dry posts just above the
// cycleway. A dip between the posts used to expose the road from below.
const bend=decodeChunk(binary('c_-13_6')).roads.find(({c,pts:p})=>
  c===0 && Math.hypot(p[0]+6255.3,p[1]-3491.7)<.1 && Math.hypot(p[2]+6280.1,p[3]-3472.6)<.1);
assert(bend && Math.abs(bend.w-20.5)<.01);
const bendStep=quarterSteps(...bend.pts.slice(0,4),[-.5,-.45,-.4,-.3,0,.3,.4,.45,.5].map(k=>k*bend.w));
assert(bendStep<=.025,'Olympic-daero upstream bend step over 25 cm '+bendStep);

// Fixed portions of the lower paths at z=3500 and the bend below the
// highway. Follow each centre in both chunks and sample either side.
let pathStep=0,sideStep=0;
for(const [x,z,X,Z,w] of [
  [-6165.2,3525.5,-6230.5,3467.2,3.1],
  [-6230.5,3467.2,-6260.3,3439.4,3.1],
  [-6260.3,3439.4,-6288,3410.9,3.1],
  [-6146,3551.1,-6165.2,3525.5,3.1],
  [-6168.2,3514.2,-6207.9,3475.3,2.6],
  [-6207.9,3475.3,-6261,3429.8,2.6],
  [-6261,3429.8,-6271.6,3418.1,2.6],
  [-6154.8,3532.8,-6168.2,3514.2,2.6],
]){
  pathStep=Math.max(pathStep,quarterSteps(x,z,X,Z,[0]));
  sideStep=Math.max(sideStep,quarterSteps(x,z,X,Z,[-w*.4,w*.4]));
}
assert(pathStep<=.03 && sideStep<=.06,'Lower paths step over 25 cm '+[pathStep,sideStep]);
console.log('West approach, largest rise or drop in 25 cm',{step,crestStep,linkStep,bendStep,pathStep,sideStep});
