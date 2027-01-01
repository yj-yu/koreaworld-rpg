import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {validateBytes} from 'gltf-validator';
import {inspectGlb} from '../public/contribute/asset-checks.mjs';
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {Matrix4,Ray,Vector3} from 'three';
import {Group,Scene} from 'three';
import {ChunkCollider} from '../src/streamer.js';
import {createWalking} from '../src/walking.js';
import {setLandmarkDemY} from '../src/districts.js';
import '../scripts/lib/world-static.mjs';
import {readPacks} from '../scripts/lib/regional-packs.mjs';
import {fitHwahongmun} from '../scripts/lib/hwahongmun-roads.mjs';
import {localLandmarkFiles} from './helpers/landmark-meshes.mjs';

const id='suwon-hwahongmun';
const read=key=>JSON.parse(readFileSync('public/'+key+'.json'));
const world=read('data/world-static'),hero=world.heroLandmarks.find(e=>e.id===id);
const meta=read('data/landmarks-meta').meta.find(e=>e.id===id);
const file=readFileSync('public/'+meta.glb);
const {issues}=await validateBytes(file);
assert.equal(issues.numErrors+issues.numWarnings,0,JSON.stringify(issues.messages.slice(0,2)));
const stats=inspectGlb(file);
assert.equal(stats.drawCalls,1);
assert.ok(stats.tris<32000&&file.length<1536*1024);
assert.ok(Math.abs(stats.max[1]-hero.h)<.06);
const doc=await new NodeIO().registerExtensions(ALL_EXTENSIONS).readBinary(file);
assert.equal(doc.getRoot().listTextures().length,1);
assert.equal(doc.getRoot().listMaterials().filter(m=>m.getEmissiveTexture()).length,1);
assert.ok(meta.emissiveNight>0);
const tris=[];
for(const node of doc.getRoot().listNodes()){
  const matrix=new Matrix4().fromArray(node.getWorldMatrix());
  for(const p of node.getMesh()?.listPrimitives()||[]){
    const idx=p.getIndices(),pos=p.getAttribute('POSITION');
    const vertex=i=>new Vector3().fromArray(pos.getElement(idx.getScalar(i),[])).applyMatrix4(matrix);
    for(let i=0;i<idx.getCount();i+=3)tris.push([vertex(i),vertex(i+1),vertex(i+2)]);
  }
}
function cast(from,to){
  const ray=new Ray(from,to.clone().sub(from).normalize()),hit=new Vector3();
  let distance=Infinity;
  for(const [a,b,c] of tris)if(ray.intersectTriangle(a,b,c,false,hit))distance=Math.min(distance,from.distanceTo(hit));
  return distance;
}

for(let i=-3;i<=3;i++){
  const x=i*3.5,r=(i?4:4.5)*.3085,crown=1.1+(i?7.8:8.3)*.3085;
  for(const sign of [-1,1]){
    const through=(dx,y)=>cast(new Vector3(x+dx,y,sign*6),new Vector3(x+dx,y,0))>12;
    assert.ok(through(0,crown-.04)&&!through(0,crown+.04));
    assert.ok(through(r-.04,1.75)&&!through(r+.04,1.75));
  }
}
// The rafter heels must stop over the beam, not cross the shutter bays.
for(const x of [-3.57,0,3.57]){
  for(const dx of [-.23,0,.23]){
    assert.ok(cast(new Vector3(x+dx,7,6),new Vector3(x+dx,7,-6))>12);
  }
}
for(const [a,b,c] of tris){
  const low=Math.min(a.y,b.y,c.y),high=Math.max(a.y,b.y,c.y);
  if(high>7.75&&low<6.3)assert.ok([a,b,c].every(v=>Math.abs(v.x)<5.6&&v.z>=-3.0&&v.z<=1.7),'rafter below the beam');
}
const slots=readPacks('public/korea',[0,1]);
assert.equal(fitHwahongmun(slots),false);
const roads=['6,61','7,61'].flatMap(k=>slots.get(k).roads);
assert.ok(roads.some(r=>r.c===6&&r.pts.includes(30956.4)));
assert.ok(roads.some(r=>r.pts[0]===3494.9&&r.pts.at(-2)===3499.5));
for(const {c,pts,w10} of roads)if(c<=4){
  for(let i=0;i+3<pts.length;i+=2){
    const [x,z,a,b]=pts.slice(i,i+4);
    if(Math.min(x,a)>3525||Math.max(x,a)<3460||Math.min(z,b)>30980||Math.max(z,b)<30930)continue;
    const n=Math.ceil(Math.hypot(a-x,b-z)*4);
    for(let j=0;j<=n;j++){
      const u=x+(a-x)*j/n-3494.8,v=z+(b-z)*j/n-30954;
      const dist=(l,r,t,s)=>Math.hypot(Math.max(0,l-u,u-r),Math.max(0,t-v,v-s));
      assert.ok(Math.min(dist(-13.35,13.35,-4.14,3.57),dist(-20.48,17.69,1.22,3.55))>w10/20+.35,[x,z,a,b]);
    }
  }
}
// Interpolate the same Terrarium samples used to fit the two approaches.
const samples=[[3474,59],[3482,59.04],[3494.8,59.6],[3508,60.56],[3514,61.03]];
const ground=x=>{
  const j=samples.findIndex(p=>p[0]>x);
  if(j<=0)return j===0?59:61.03;
  const [a,u]=samples[j-1],[b,v]=samples[j];
  return u+(v-u)*(x-a)/(b-a);
};
setLandmarkDemY(world.landmarkDemY);
const restore=localLandmarkFiles();
globalThis.fetch=async()=>Response.json({...read('data/landmarks-meta'),meta:[meta]});
const {createLandmarkManager}=await import('../src/landmarks/index.js');
const coll=new ChunkCollider(),lm=createLandmarkManager({scene:new Scene(),coll,heightAt:ground,origin:read('chunks/manifest').origin});
restore();
const {x,y,z}=lm.get(id),noop=()=>{};
const floor=(u,v,h,s)=>Math.max(ground(u),lm.platformAt(u,v,h,s));
for(const step of meta.plat){
  // The centreline falls on a 12 mm joint between paving stones.
  const u=(step.pts[0][0]+step.pts[1][0])/2 || .3;
  const top=lm.platformAt(x+u,z+2.4,Infinity,.6,true)-y;
  const point=new Vector3(u,top+.15,2.4);
  assert.ok(Math.abs(cast(point,new Vector3(u,-1,2.4))-.15)<.01,[u,top]);
}
for(const sign of [-1,1])for(const run of [false,true]){
  const u=x+(sign===1?-21:18.2),pos=new Vector3(u,ground(u),z+2.4),person=new Group();
  for(const part of ['la','ra','ll','rl'])person.userData[part]=new Group();
  const yaw=-sign*Math.PI/2;
  const st={pos,vy:0,yaw,camYaw:yaw,walkPhase:0,onGround:true,mode:'walk'};
  const keys=new Set(['KeyW']);if(run)keys.add('ShiftLeft');
  const {updateWalk}=createWalking([coll,st,{},{},keys,new Vector3()],
    [ground,floor,noop,()=>person,noop,noop,noop],{t:[],lsK:[]});
  for(let j=0;j<2000&&sign*(pos.x-u)<39.1;j++){
    updateWalk(1/60);
    if(Math.abs(pos.x-x)<13)assert.ok(Math.abs(pos.y-y-4.58)<.01,pos.toArray());
  }
  assert.ok(sign*(pos.x-u)>=39.1,pos.toArray());
}
console.log('PASS Hwahongmun seven arches, road clearance, walking and running both ways');
