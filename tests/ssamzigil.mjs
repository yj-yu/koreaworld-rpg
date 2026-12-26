import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DoubleSide, Group, Raycaster, Scene, Vector3 } from 'three';
import { createWalking } from '../src/walking.js';
import { arcadeSite, arcade } from '../scripts/gen-ssamzigil.mjs';
import { heightAt } from '../scripts/bake-props.mjs';
import { verifyGlbBuffer } from '../scripts/lib/glb-watermark.mjs';
import { inspectGlb } from '../public/contribute/asset-checks.mjs';
import { landmarkMeshes, localLandmarkFiles } from './helpers/landmark-meshes.mjs';
import { decodeTerrainOverview, ROOF_PALETTE } from '../src/chunk-format.js';
import { ChunkCollider, pointInPoly } from '../src/streamer.js';
import { planChunkSigns, signMount } from '../src/signs.js';
import { WORKER_TABLES } from '../src/worker-tables.js';
import '../scripts/lib/world-static.mjs';

const read=p=>readFileSync(new URL('../public/'+p,import.meta.url));
const bin=name=>Uint8Array.from(read('chunks/'+name+'.bin')).buffer;
const id='ssamzigil', path='models/heroes/'+id+'.glb';
const site=arcadeSite(),{x,z,dem}=site;
const {meta,farShapes}=JSON.parse(read('data/landmarks-meta.json'));
const same=meta.filter(m=>m.id===id||m.glb===path||m.name==='쌈지길');
assert.equal(same.length,1);
const [hero]=same;
assert.ok(hero.inline && hero.approxDims && hero.approxFacade && hero.walkSlope && !hero.walkableRoof && !hero.far && !farShapes[id]);
assert.equal(JSON.parse(read('i18n/en.json'))[hero.name],'Ssamzigil');
const glb=read(path),stats=inspectGlb(glb),mark=verifyGlbBuffer(glb);
assert.ok(mark.passed && mark.mode==='layer1+layer2');
assert.equal(stats.drawCalls,2);
assert.ok(stats.tris<=20000 && stats.bytes<1024*1024);
const meshes=await landmarkMeshes(hero);
const restore=localLandmarkFiles();
const {createLandmarkManager}=await import('../src/landmarks/index.js');
const coll=new ChunkCollider(),lm=createLandmarkManager({scene:new Scene(),coll});
restore();
const entry=lm.get(id);
assert.ok(Math.hypot(entry.x-x,entry.z-z,entry.y-dem)<.005);
assert.equal(entry.footprints.length,hero.coll.length);
const url=new URL('../src/chunk-worker.js',import.meta.url);
let result;
globalThis.self={postMessage:m=>{result=m;},location:{href:url.href}};
await import(url.href);
function send(data){
  self.onmessage({data});
  assert.notEqual(result.type,'error',result.message);
  return result;
}
const manifest=JSON.parse(read('chunks/manifest.json'));
send({type:'init',overview:decodeTerrainOverview(bin('terrain_overview')),grid:manifest.grid,
  tables:WORKER_TABLES,roofPalette:ROOF_PALETTE});
const tile=send({type:'build',lod:'near',key:'1,-2',buffer:bin('c_1_-2'),demBuf:bin('height_0_-1')});
coll.setChunk('1,-2',tile.coll,tile.bounds);
coll.setRoad('1,-2',tile.road,tile.roadSegs,tile.roadCells);
const shops=JSON.parse(read('chunks/s_1_-2.json'));
const placed=planChunkSigns(shops,{shop:tile.shop,blds:tile.coll,heightAt,pip:pointInPoly,maxSigns:1200});
const positions=placed.filter(([f])=>Math.abs(f[0]-601.6)<.01&&Math.abs(f[1]+865.4)<.01);
const directions=[new Vector3(0,-1,0),new Vector3(0,1,0)];
const ray=(u,y,v,dir=0)=>new Raycaster(new Vector3(u-x,y-dem,v-z),directions[dir]).intersectObjects(meshes,false)[0];
const {sections,definition}=await arcade(site);
assert.deepEqual(hero.plat,definition.plat);
assert.deepEqual(hero.coll,definition.coll);
const ground=(u,v,y)=>Math.max(heightAt(u,v),lm.platformAt(u,v,y,1.2));

assert.ok(meshes.some(m=>m.material.map&&m.material.emissiveMap));
assert.ok(meshes.some(m=>m.material.transparent));
for(const {geometry:g,material} of meshes){
  const a=g.attributes.position;
  const seen=new Set(), read=i=>new Vector3().fromBufferAttribute(a,g.index?.getX(i)??i);
  for(let j=0;j<(g.index?.count??a.count);j+=3){
    const vs=[0,1,2].map(k=>read(j+k));
    const key=vs.map(v=>v.toArray().map(n=>n.toFixed(4)).join(',')).sort().join('/');
    assert.ok(!seen.has(key),'coincident faces at '+key);
    seen.add(key);
    const [A,B,C]=vs;
    assert.ok(B.sub(A).cross(C.sub(A)).lengthSq()>1e-13,'zero area at '+key);
  }
  material.side=DoubleSide;
}

const side=placed.filter(([f])=>Math.abs(f[0]-606.5)<.01 && Math.abs(f[1]+875.3)<.01);
assert.equal(positions.length,13);
assert.equal(side.length,2);
assert.equal(positions.filter(a=>a[6]===5).length,6);
for(const sign of [...positions,...side]){
  const [f,t,w,h,lo,,k]=sign;
  // Follow the thickness of a blade and the width of each wall sign
  // on both sides of the sloping apron. No new masonry over a sign.
  const [a,b,,,,,nx,nz,tx,tz]=f;
  const depth=signMount(sign)+(k===5?.868:.22);
  for(const dx of [-1,0,1])for(const dy of [.01,.5,.99]){
    const along=t+dx*(k===5?.084:w*.489);
    const start=new Vector3(a+along*tx-x,lo+h*dy-dem,b+along*tz-z);
    const hit=new Raycaster(start,new Vector3(nx,0,nz),.013,depth).intersectObjects(meshes,false)[0];
    assert.ok(!hit,'covered sign at '+[a,b,t,lo]);
  }
}

// At street level the arch is high enough for the view through to the
// court. Collision and visible underside use the same absolute level.
for(const t of [5,6.5,8])for(const d of [3.6,5.1,6.7]){
  const u=588.5+.7505*t+.6609*d, v=-866.6+.6609*t-.7505*d;
  const y=heightAt(u,v), p={x:u,z:v};
  coll.push(p,.35,y+.5);
  assert.ok(Math.hypot(p.x-u,p.z-v)<.001);
  const ceiling=ray(u,y+.01,v,1);
  assert.ok(ceiling && ceiling.distance>4.2 && ceiling.distance<5,'entrance at '+[t,d]);
}
assert.equal(sections.length,12);
for(const [idx,{pos,h,H,start}] of sections.entries()){
  // The last turn ends at a balustrade across the terrace.
  const stop=idx===sections.length-1?.817:1;
  let prev=h+dem+start*(H-h);
  for(let j=0;j<64;j++){
    const t=start+(j+.25)*(stop-start)/64;
    const [u,v]=pos(t,1.27),y=ground(u,v,prev);
    assert.ok(Math.abs(y-prev)<.04,'step on ramp '+idx);
    prev=y;
    const p={x:u,z:v};
    coll.push(p,.35,y+.5);
    assert.ok(Math.hypot(p.x-u,p.z-v)<.001,'blocked on ramp '+idx);
    if(j%4)continue;
    const hit=ray(u,y+.10,v);
    assert.ok(hit&&Math.abs(hit.point.y+dem-y)<.002,'surface disagrees with deck '+idx);
    assert.ok((ray(u,y+.10,v,1)?.distance??Infinity)>2.25,'headroom on ramp '+idx);
  }
}

// Start in the alley. Walk all three turns without snapping to a roof,
// including the narrow section at the projecting shop signs, and walk down.
const noop = () => {};
function climb(hz, running, lane){
  const from=[586.77,-854.80];
  const end=sections.at(-1).pos(.79,lane);
  const points=[from,[600.3,-870.15],[617.2,-853.04],sections[0].pos(-.035,lane), ...sections.map(s=>s.pos(s.start,lane)),end];
  const pos=new Vector3(from[0],heightAt(...from),from[1]);
  const st={pos,onGround:true,vy:0,yaw:0,walkPhase:0};
  const person=new Group();
  for(const name of ['la','ra','ll','rl']) person.userData[name]=new Group();
  const keys=new Set(['KeyW']);
  if(running) keys.add('ShiftLeft');
  const surface=(u,v,y,step)=>Math.max(ground(u,v,y),coll.surfaceAt?.(u,v,y,step)??-Infinity);
  const {updateWalk}=createWalking([coll,st,{},{},keys,new Vector3()],
    [heightAt,surface,noop,()=>person,noop,noop,noop],{t:[],lsK:[]});
  let maxStep=0,top=0,dist=0;
  const aim=([a,b])=>Math.atan2(pos.x-a,pos.z-b);
  for (const [i,target] of points.slice(1).concat(points.slice(0,-1).reverse()).entries()){
    const [a,b]=target;
    let n=0;
    while(Math.hypot(a-pos.x,b-pos.z)>.0001){
      const {x,y,z}=pos;
      st.camYaw=aim(target);
      updateWalk(Math.min(1/hz,Math.hypot(a-x,b-z)/(running?5:1.4)));
      maxStep=Math.max(maxStep,Math.abs(y-pos.y));
      top=Math.max(top,pos.y);
      dist+=Math.hypot(x-pos.x,z-pos.z);
      if(++n>30*hz)throw new Error('blocked at '+[i,pos.x,pos.y,pos.z,a,b]);
      if(Math.abs(y-pos.y)>.22||!st.onGround)throw new Error('drop at '+[i,x,y,z,pos.x,pos.y,pos.z]);
    }
    if(i===points.length-2){
      const heading=sections.at(-1).pos(1.02,lane);
      st.camYaw=aim(heading);
      for(let n=0;n<hz;n++)updateWalk(1/hz);
      assert.ok(Math.hypot(pos.x-a,pos.z-b)>.12 && pos.y>46.5,'meet the top rail and stay on the terrace');
    }
  }
  assert.ok(maxStep<.16 && top>46.5 && top<46.8 && dist>440 && dist<460);
  assert.ok(Math.abs(pos.y-heightAt(...from))<.12);
}
for(const r of [[60,false,1.32],[30,true,1.35],[20,true,1.28]])climb(...r);
console.log('[PASS] Ssamzigil street to terrace and back, 15 signs, 3 turns, '+stats.tris+' triangles');
