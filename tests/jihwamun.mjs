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
import {localLandmarkFiles} from './helpers/landmark-meshes.mjs';

// Measured centreline elevations from sample-dem.mjs at 2 m spacing.
const gates=[
  {id:'gwangju-jihwamun',R:1.675,D:4.3,threshold:1.94,height:4.75,steps:32,drop:.19,
    samples:[-4.62,-3.91,-3.19,-2.43,-1.62,-.81,0,.82,1.67,2.52]},
  {id:'gwangju-jeonseungmun',stones:10,R:1.53,D:3.85,threshold:1.01,height:3.64,steps:18,drop:.179,
    samples:[.83,.93,.96,.8,.58,.3,0,-.32,-.69,-1.12,-1.58,-1.95,-2.33]},
  {id:'gwangju-uigmun',stones:5,R:.73,D:2.95,threshold:.77,height:2.1,steps:13,drop:.18,
    samples:[2.88,2.37,1.79,1.21,.79,.39,0,-.38,-.76,-1.14,-1.53,-1.91,-2.29]},
  {id:'gwangju-jwaikmun',stones:9,R:1.55,D:3.48,threshold:1.01,height:4,steps:12,drop:.15,
    samples:[2.18,1.83,1.46,1.07,.66,.27,0,-.21,-.43,-.65,-.81,-.92,-1.04]},
  {id:'gwangju-hannamru',threshold:.53,steps:5,drop:.19,
    left:[.95,.79,.62,.45,.31,.14,-.04,-.25,-.47,-.69,-.89,-1.11,-1.34],
    right:[.9,.76,.63,.5,.36,.23,.11,-.06,-.26,-.47,-.71,-.94,-1.07]},
  {id:'gwangju-oesammun',threshold:1.02,steps:10,drop:.17,
    left:[.81,.62,.44,.25,.04,-.13,-.29,-.45,-.54,-.68,-.82,-.96,-1.06],
    right:[1.57,1.36,1.12,.92,.71,.51,.3,.13,-.2,-.37,-.53,-.66,-.74]},
  {id:'gwangju-naehaengjeon',bays:5,threshold:1.08,steps:7,drop:.18,
    samples:[1.16,.86,.56,.31,.17,.08,0,-.08,-.14,-.22,-.3,-.37,-.4]},
  {id:'gwangju-oehaengjeon',bays:7,threshold:.96,steps:15,drop:.19,
    samples:[.95,.83,.72,.6,.48,.24,0,-.24,-.48,-.72,-1.13,-1.57,-2.01,-2.42,-2.72]}
];
const restore=localLandmarkFiles();
const readMeta=JSON.parse(readFileSync('public/data/landmarks-meta.json'));
globalThis.fetch=async()=>Response.json({...readMeta,meta:readMeta.meta.filter(m=>gates.some(g=>g.id===m.id))});
const {createLandmarkManager}=await import('../src/landmarks/index.js');
try{ for(const gate of gates)await check(gate); }finally{ restore(); }

async function check({id,bays,stones,R,D,threshold,height,steps,drop,samples,left,right}){
  const south=id==='gwangju-jihwamun',outer=id==='gwangju-oesammun',palace=outer||id==='gwangju-hannamru';
  const read=key=>JSON.parse(readFileSync('public/'+key+'.json'));
  const world=read('data/world-static'),hero=world.heroLandmarks.find(e=>e.id===id);
  const meta=read('data/landmarks-meta').meta.find(e=>e.id===id);
  const file=readFileSync('public/'+meta.glb);
  const {issues}=await validateBytes(file);
  assert.equal(issues.numErrors+issues.numWarnings,0,JSON.stringify(issues.messages.slice(0,2)));
  const stats=inspectGlb(file);
  assert.equal(stats.drawCalls,3);
  assert.ok(stats.tris<26000&&file.length<1536*1024);
  assert.ok(Math.abs(stats.max[1]-hero.h)<.06);
  const doc=await new NodeIO().registerExtensions(ALL_EXTENSIONS).readBinary(file);
  assert.equal(doc.getRoot().listTextures().length,4);
  assert.equal(doc.getRoot().listMaterials().filter(m=>m.getEmissiveTexture()).length,3);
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
  // Measure stone clearances at the outer arch, then trace the open passage.
  const V=(...p)=>new Vector3(...p);
  const lanes=outer?[-3,3]:palace?[-3.15,3.15]:[0];
  if(bays){
    for(const h of [threshold+.74,threshold+1.68]){
      const opening=u=>cast(V(u,h,6.38),V(u,h,-6));
      for(const u of [-2.85,0,2.85])assert.ok(opening(u)>10,id+' open central bays');
      for(const side of [-1,1]){
        for(const u of bays===5?[6]:[5,7])assert.ok(opening(u*side)<1.5,id+' closed wings');
      }
    }
  }else if(palace){
    for(const h of [1.26,2.37]){
      assert.ok(cast(V(0,h,4),V(0,h,-4))<4,'closed middle bay');
      for(const x of lanes)for(const dx of [-.8,0,.8])
        assert.ok(cast(V(x+dx,h,4),V(x+dx,h,-4))>8,'open side bay');
    }
  }else{
    const sill=threshold+.81;
    for(const side of [-1,1]){
      assert.ok(Math.abs(cast(V(0,sill,D+.07),V(side,sill,D+.07))-R)<.01);
      const u=side*(R-.405);
      for(const h of [.77,1.72]){
        const v=threshold+h;
        assert.ok(cast(V(u,v,D+.5),V(u,v,-D-.5))>2*D+1,id+' blocked passage');
      }
    }
    // Offset the ray from the centre joint in even-numbered arches.
    const dx=south?0:.051,ceiling=height-R+Math.sqrt(R**2-dx**2);
    assert.ok(Math.abs(cast(V(dx,threshold+.01,D+.06),V(dx,9,D+.06))-ceiling+.01)<.014);
    // A face ray lands on dressed stone at every wedge centre, then
    // reaches the recessed joint between successive voussoirs.
    if(!south){
      const jointDepth=t=>{
        const angle=t*Math.PI/stones,r=R+.19;
        const u=r*Math.cos(angle),h=threshold+height-R+r*Math.sin(angle);
        return cast(V(u,h,D+.3),V(u,h,0));
      };
      for(let i=0;i<stones;i++){
        assert.ok(jointDepth(i+.5)<.21,[id,i,'stone']);
        if(i>0)assert.ok(jointDepth(i)>.26,[id,i,'joint']);
      }
    }
  }
  const a=meta.ry,c=Math.cos(a),s=Math.sin(a);
  const dem=world.landmarkDemY[id];
  const ground=(u,v)=>{
    const profile=palace?((u-x)*c-(v-z)*s<0?left:right):samples;
    const t=Math.max(0,Math.min(profile.length-1.001,6+((u-x)*s+(v-z)*c)/2)),i=Math.floor(t);
    return dem+profile[i]+(profile[i+1]-profile[i])*(t-i);
  };
  setLandmarkDemY(world.landmarkDemY);
  const coll=new ChunkCollider(),lm=createLandmarkManager({scene:new Scene(),coll,heightAt:ground,origin:read('chunks/manifest').origin});
  const {x,y,z}=lm.get(id),noop=()=>{};
  const floor=(u,v,h,step)=>Math.max(ground(u,v),lm.platformAt(u,v,h,step,true));
  for(let i=outer?-4:0;i<=steps;i++){
    const v=outer?(i<0?-3.45+(i+.5)*.42:i===0?1:3.55+(i-.5)*.42):
      bays?(i===0?6:6.65+(i-.5)*.4):palace?(i===0?1:3.55+(i-.5)*.45):south?(i===0?3.5:2.8-(i-.5)*.42):i===0?0:D+.29+(i-.5)*.42;
    for(const u of bays?[-1.6,0,1.6]:palace?lanes:[-R+.475,0,R-.475]){
      const h=lm.platformAt(x+u*c+v*s,z+v*c-u*s,Infinity,.6,true)-y;
      assert.ok(Math.abs(h-(threshold-drop*Math.abs(i)))<.001);
      assert.ok(Math.abs(cast(V(u,h+.2,v),V(u,h-1,v))-.2)<.005);
    }
  }
  assert.equal(meta.plat.length,steps+(outer?5:1));
  const back=outer?-6:bays?-2:palace?-4.5:south?-11.2:-D-1,front=outer?8.3:bays?6.65+steps*.4+.57:palace?6.5:south?5.2:D+.29+steps*.42+.48;
  const distance=front-back-.1;
  for(const lane of lanes)for(const sign of [-1,1])for(const run of [false,true]){
    const v0=sign>0?back:front,person=new Group();
    const pos=V(x+v0*s+lane*c,0,z+v0*c-lane*s);
    pos.y=bays&&sign>0?y+threshold:ground(pos.x,pos.z);
    for(const part of ['la','ra','ll','rl'])person.userData[part]=new Group();
    const yaw=a+(sign>0?Math.PI:0);
    const st={pos,vy:0,yaw,camYaw:yaw,walkPhase:0,onGround:true,mode:'walk'};
    const keys=new Set(['KeyW']);if(run)keys.add('ShiftLeft');
    const {updateWalk}=createWalking([coll,st,{},{},keys,new Vector3()],
      [ground,floor,noop,()=>person,noop,noop,noop],{t:[],lsK:[]});
    const progress=()=>sign*((pos.x-x)*s+(pos.z-z)*c-v0);
    for(let j=0;j<800&&progress()<distance;j++){
      updateWalk(1/60);
      assert.ok(Math.abs((pos.x-x)*c-(pos.z-z)*s-lane)<.2,pos.toArray());
      assert.ok(pos.y-y<3,pos.toArray());
    }
    assert.ok(progress()>=distance,pos.toArray());
  }
  console.log('PASS',id,bays?bays+' bays,':palace?'side bays,':'arch,',steps,'treads, day and night materials, walking and running both ways');
}
