import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {validateBytes} from 'gltf-validator';
import {inspectGlb} from '../public/contribute/asset-checks.mjs';
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {Matrix4,Ray,Vector3} from 'three';
import {Group,Scene} from 'three';
import {ChunkCollider,sampleTri} from '../src/streamer.js';
import {decodeTerrainOverview} from '../src/chunk-format.js';
import {decodeTerrainTile} from '../src/chunk-decode.js';
import {createWalking} from '../src/walking.js';
import {setLandmarkDemY,heroLandmarkExclusion,inHeroLandmarkExclusion} from '../src/districts.js';
import '../scripts/lib/world-static.mjs';
import {localLandmarkFiles} from './helpers/landmark-meshes.mjs';

// Rebuild fallback heights from the same two overviews as korea-stream.
// The west gate and both halls lie on Seoul's packaged (17,9) tile. Other detailed
// samples are 10 m grids from Terrarium z14, in metres, x increasing first.
const korea=decodeTerrainOverview(readFileSync('public/data/korea-overview.bin'));
const seoul=decodeTerrainOverview(readFileSync('public/chunks/terrain_overview.bin'));
const west=decodeTerrainTile(readFileSync('public/chunks/height_17_9.bin'));
function at(g,x,z){
  return sampleTri(g.heights,g.nx??g.n,g.nz??g.n,g.x0,g.z0,g.cell,x,z);
}
function overview(x,z){
  const {x0,z0,nx,nz,cell}=seoul;
  const d=Math.min(x-x0,z-z0,x0+(nx-1)*cell-x,z0+(nz-1)*cell-z);
  const h=at(korea,x,z);
  return h+(at(seoul,x,z)-h)*Math.max(0,Math.min(1,d/850));
}
const terrainByGate={
  'gwangju-jwaseungdang':{x:17930,z:9680,width:.96},
  'gwangju-iljanggak':{x:17960,z:9690,width:.96},
  'gwangju-oesammun':{x:17990,z:9710,width:.72,
    // 10 m terrain grid sampled in the game on both sides of the 17/18 tile seam.
    detail:[354.8,353.9,353,353.8,353,352.4,352.5,351.9,351.5,352,351.5,351]},
  'gwangju-naehaengjeon':{x:17930,z:9700,width:.54},
  'gwangju-oehaengjeon':{x:17960,z:9710,width:.31},
  'gwangju-hannamru':{x:18020,z:9750,width:.68,
    // 10 m game samples around the western tile edge, before and after the
    // two z14 DEMs arrive. This blended surface differs from both source grids.
    coarse:[349.7,350,350.6,348.8,349.2,349.7,348.1,348.4,348.4],
    border:[349.4,349.3,349.3,348.6,348.5,348.4,348,347.8,347.5],
    detail:[349.4,349.0,349.2,348.9,348.3,348.1,348.2,347.4,346.9]},
  'gwangju-jihwamun':{x:17970,z:10340,width:1.275,
    detail:[365.3,364.0,363.2,367.7,366.8,365.6,371.4,370.5,369.3,375.9,374.7,373.9]},
  'gwangju-jeonseungmun':{x:18240,z:9410,width:1.14,
    detail:[371.9,369.2,365.6,371.3,368.8,365.8,370.5,369.1,367.1]},
  'gwangju-uigmun':{x:17460,z:9070,width:.33},
  'gwangju-jwaikmun':{x:19060,z:10220,width:1.15,
    detail:[313.9,316.4,318.2,310.9,313.2,316.0,308.6,310.6,313.7,307.3,308.7,311.1]},
};
function patch(site,n,read){
  return Array.from({length:n},(_,i)=>Math.round(10*read(site.x+(i%3)*10,site.z+Math.floor(i/3)*10))/10);
}
for(const site of Object.values(terrainByGate)){
  if(site.detail)site.fallback=patch(site,site.detail.length,overview);
  else site.detail=patch(site,9,(x,z)=>at(west,x,z));
}

// Measured centreline elevations from sample-dem.mjs at 2 m spacing.
const gates=[
  {id:'goyang-hongneung'},{id:'goyang-ikneung'},{id:'goyang-myeongneung'},{id:'goyang-gyeongneung'},
  {id:'gwangju-jwaseungdang',bays:5,lip:4.05,threshold:1.42,steps:12,drop:.19,
    samples:[2.08,1.53,1.2,.88,.58,.27,0,-.22,-.42,-.62,-.83,-1.12,-1.56]},
  {id:'gwangju-iljanggak',bays:4,lip:2.74,threshold:.86,steps:15,drop:.195,
    samples:[1.71,1.47,1.24,.98,.71,.43,0,-.5,-1,-1.49,-1.99,-2.05,-2.08]},
  {id:'gwangju-jihwamun',R:1.675,D:4.3,threshold:1.94,height:4.75,steps:32,drop:.19,
    samples:[-4.62,-3.91,-3.19,-2.43,-1.62,-.81,0,.82,1.67,2.52]},
  {id:'gwangju-jeonseungmun',stones:10,R:1.53,D:3.85,threshold:1.01,height:3.64,steps:18,drop:.167,
    samples:[.83,.93,.96,.8,.58,.3,0,-.32,-.69,-1.12,-1.58,-1.95,-2.33]},
  {id:'gwangju-uigmun',stones:5,R:.73,D:2.95,threshold:.77,height:2.1,steps:13,drop:.18,
    samples:[2.88,2.37,1.79,1.21,.79,.39,0,-.38,-.76,-1.14,-1.53,-1.91,-2.29]},
  {id:'gwangju-jwaikmun',stones:9,R:1.55,D:3.48,threshold:1.01,height:4,steps:12,drop:.17,
    samples:[2.18,1.83,1.46,1.07,.66,.27,0,-.21,-.43,-.65,-.81,-.92,-1.04]},
  {id:'gwangju-hannamru',threshold:.53,steps:5,drop:.19,
    left:[.95,.79,.62,.45,.31,.14,-.04,-.25,-.47,-.69,-.89,-1.11,-1.34],
    right:[.9,.76,.63,.5,.36,.23,.11,-.06,-.26,-.47,-.71,-.94,-1.07]},
  {id:'gwangju-oesammun',threshold:1.02,steps:10,drop:.17,
    left:[.81,.62,.44,.25,.04,-.13,-.29,-.45,-.54,-.68,-.82,-.96,-1.06],
    right:[1.57,1.36,1.12,.92,.71,.51,.3,.13,-.2,-.37,-.53,-.66,-.74]},
  {id:'gwangju-naehaengjeon',bays:5,threshold:1.08,steps:7,drop:.18,
    samples:[1.16,.86,.56,.31,.17,.08,0,-.08,-.14,-.22,-.3,-.37,-.4]},
  {id:'gwangju-oehaengjeon',bays:7,threshold:.96,steps:15,drop:.2,
    samples:[.95,.83,.72,.6,.48,.24,0,-.24,-.48,-.72,-1.13,-1.57,-2.01,-2.42,-2.72]}
];
const restore=localLandmarkFiles();
const readMeta=JSON.parse(readFileSync('public/data/landmarks-meta.json'));
globalThis.fetch=async()=>Response.json({...readMeta,meta:readMeta.meta.filter(m=>m.id==='goyang-hongneung-hongsalmun'||m.id==='goyang-myeongneung-hongsalmun'||m.id==='goyang-gyeongneung-hongsalmun'||gates.some(g=>g.id===m.id))});
const {createLandmarkManager}=await import('../src/landmarks/index.js');
try{ for(const gate of gates)await check(gate); }finally{ restore(); }

async function check({id,bays,lip,stones,R,D,threshold,height,steps,drop,samples,left,right}){
  const south=id==='gwangju-jihwamun',outer=id==='gwangju-oesammun',palace=outer||id==='gwangju-hannamru';
  const read=key=>JSON.parse(readFileSync('public/'+key+'.json'));
  const world=read('data/world-static'),hero=world.heroLandmarks.find(e=>e.id===id);
  const meta=read('data/landmarks-meta').meta.find(e=>e.id===id);
  if(id==='gwangju-oehaengjeon'){
    // Building centres from m_1_0.bin, cell (35,19). Keep the detached rear
    // structure (5 m high) while replacing the 9.5 m hall stand-in.
    const o=read('chunks/manifest').origin;
    const ex=heroLandmarkExclusion(hero,lon=>(lon-o.lon)*o.kx,lat=>(o.lat-lat)*o.kz);
    assert.ok(inHeroLandmarkExclusion(ex,17965.703125,9719.4375),'replace the previous hall');
    assert.ok(!inHeroLandmarkExclusion(ex,17953.609375,9716.234375),'keep the rear annex');
  }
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
  if(id.startsWith('goyang-'))return checkShrine({meta,world,cast,V,id});
  const lanes=outer?[-3,3]:palace?[-3.15,3.15]:[0];
  if(lip){
    for(const u of [-3,-1,1,3]){
      const h=threshold+1.6;
      assert.ok(cast(V(u,h,lip),V(u,h,-lip))<lip,id+' closed front shutters');
    }
  }else if(bays){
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
  // Reproduce the engine's two triangles per 10 m cell after decimetre
  // rounding, including loss of the detailed tile on the way back inside.
  // The live model and its collision tops follow the centre elevation.
  const north=id==='gwangju-jeonseungmun',east=id==='gwangju-jwaikmun';
  const site=terrainByGate[id],width=site.width;
  let grid;
  function terrain(u,v){
    assert.ok(u>=site.x&&u<=site.x+20&&v>=site.z&&v<=site.z+(grid.length/3-1)*10, id+' outside sampled tile');
    return sampleTri(grid,3,grid.length/3,site.x,site.z,10,u,v);
  }
  const ground=(u,v)=>{
    if(grid)return dem+terrain(u,v)-terrain(x,z);
    const profile=palace?((u-x)*c-(v-z)*s<0?left:right):samples;
    const t=Math.max(0,Math.min(profile.length-1.001,6+((u-x)*s+(v-z)*c)/2)),i=Math.floor(t);
    return dem+profile[i]+(profile[i+1]-profile[i])*(t-i);
  };
  setLandmarkDemY(world.landmarkDemY);
  const coll=new ChunkCollider(),lm=createLandmarkManager({scene:new Scene(),coll,heightAt:ground,origin:read('chunks/manifest').origin});
  const {x,y,z}=lm.get(id),noop=()=>{};
  if(outer){
    // North edge of the separate 3.5 m building in m_1_0.bin, cell (35,19),
    // after the same 10 cm rounding as the worker. Keep the building and
    // leave 10 cm between it and both the eaves and the collision boxes.
    const u=(east,south)=>(east-x)*c-(south-z)*s;
    const edge=Math.max(u(18000.4,9745.7),u(17992.6,9744.2));
    assert.ok(Math.min(stats.min[0],...meta.coll.map(box=>box[0]))>edge+.1,'south gallery overlap');
    const o=read('chunks/manifest').origin;
    const ex=heroLandmarkExclusion(hero,lon=>(lon-o.lon)*o.kx,lat=>(o.lat-lat)*o.kz);
    assert.ok(!inHeroLandmarkExclusion(ex,17995.6,9749.6),'keep the building south of the gallery');
  }
  const floor=(u,v,h,step)=>Math.max(ground(u,v),lm.platformAt(u,v,h,step,true));
  const inner=outer?4:palace?2:north?5:east?7:south?6:0;
  for(let i=-inner;i<=steps;i++){
    const v=lip?lip+(i-.5)*.4:outer?(i<0?-3.45+(i+.5)*.42:i===0?1:3.55+(i-.5)*.42):
      bays?(i===0?6:6.65+(i-.5)*.4):palace?(i<0?-3.41+(i+.5)*.45:i===0?1:3.55+(i-.5)*.45):
      i<0?(south?4.61-(i+.5)*.42:-D-.29+(i+.5)*.42):south?(i===0?3.5:2.8-(i-.5)*.42):i===0?0:D+.29+(i-.5)*.42;
    const expected=threshold-Math.abs(i)*(i>=0||palace?drop:south?.18:.179);
    // A centred vertical ray cannot see through a hollow stair abutment.
    // Check both flanks 3 cm above the packaged terrain at the upper steps.
    if(lip&&i>0&&i<=3)for(const side of [-1,1]){
      const u=side*1.53,h=at(west,x+u*c+v*s,z+v*c-u*s)-at(west,x,z)+.03;
      const hit=cast(V(side*1.8,h,v),V(0,h,v));
      assert.ok(Math.abs(hit-.26)<.02,[id,'open stair base',i,side,hit]);
    }
    for(const u of lip?[-1,0,1]:bays?[-1.6,0,1.6]:palace?lanes:[-R+.475,0,R-.475]){
      const h=lm.platformAt(x+u*c+v*s,z+v*c-u*s,Infinity,.6,true)-y;
      assert.ok(Math.abs(h-expected)<.001);
      assert.ok(Math.abs(cast(V(u,h+.2,v),V(u,h-1,v))-.2)<.005);
    }
  }
  assert.equal(meta.plat.length,inner+steps+1);
  const back=lip?lip-.52:outer?-6:bays?-2:palace?-4.8:south?-11.2:inner?-D-.29-inner*.42-.48:-D-1;
  const front=lip?lip+steps*.4+.57:outer?8.3:bays?6.65+steps*.4+.57:palace?6.5:south?4.61+inner*.42+.48:D+.29+steps*.42+.48;
  function walk(sign,run,hz,offset,from=back,to=front){
    const distance=to-from-.1;
    const v0=sign>0?from:to,person=new Group();
    const pos=V(x+v0*s+offset*c,0,z+v0*c-offset*s);
    pos.y=bays&&v0<=6.65?y+threshold:ground(pos.x,pos.z);
    for(const part of ['la','ra','ll','rl'])person.userData[part]=new Group();
    const yaw=a+(sign>0?Math.PI:0);
    const st={pos,vy:0,yaw,camYaw:yaw,walkPhase:0,onGround:true,mode:'walk'};
    const keys=new Set(['KeyW']);if(run)keys.add('ShiftLeft');
    const {updateWalk}=createWalking([coll,st,{},{},keys,new Vector3()],
      [ground,floor,noop,()=>person,noop,noop,noop],{t:[],lsK:[]});
    const progress=()=>sign*((pos.x-x)*s+(pos.z-z)*c-v0);
    const ticks=Math.ceil((distance+1)*hz/(run?5:1.4));
    for(let j=0;j<ticks&&progress()<distance;j++){
      updateWalk(1/hz);
      assert.ok(Math.abs((pos.x-x)*c-(pos.z-z)*s-offset)<.2,pos.toArray());
      // Outside the original south approach the detailed hillside rises
      // above the tunnel. The avatar must be on the hill, not the roof.
      if(south&&grid===site.detail&&(pos.x-x)*s+(pos.z-z)*c>5.2)
        assert.ok(Math.abs(pos.y-ground(pos.x,pos.z))<.4,pos.toArray());
      else assert.ok(pos.y-y<3,pos.toArray());
    }
    return [progress()>=distance,+((pos.x-x)*s+(pos.z-z)*c).toFixed(3)];
  }
  for(const g of [null,site.detail,site.fallback,site.coarse,site.border]){
    if(g===undefined)continue;
    grid=g;
    const failures=[];
    let probes=0;
    for(const lane of lanes)for(const hz of g?[60,30,20,10]:[60])
      for(const delta of g?[0,-width,-width/2,width/2,width]:[0])
        for(const sign of [-1,1])for(const run of [false,true]){
          const offset=lane+delta;
          const [ok,v]=walk(sign,run,hz,offset);
          if(!ok)failures.push({hz,offset,sign,run,v});
          probes++;
        }
    // The gate leaves narrow the central route. Check both edges of the
    // wider stair separately, then walk through the two other open bays.
    if(bays&&!lip&&g)for(const hz of [60,30,20,10])for(const sign of [-1,1])for(const run of [false,true]){
      for(const offset of [-1.6,-1.2,1.2,1.6,-2.85,2.85]){
        const stair=Math.abs(offset)<2;
        const [ok,v]=stair?walk(sign,run,hz,offset,6.25):walk(sign,run,hz,offset,back,6.18);
        if(!ok)failures.push({hz,offset,sign,run,v});
        probes++;
      }
    }
    console.log(id,grid?grid===site.detail?'detail':grid===site.coarse?'coarse':grid===site.border?'border':'overview':'profile',probes-failures.length,'/',probes,failures.slice(0,2));
    assert.deepEqual(failures,[],id+' approach blocked');
  }
  console.log('PASS',id,bays?bays+' bays,':palace?'side bays,':'arch,',steps+inner,'treads, day and night materials, walking and running both ways');
}

// The terrain cuts across the foot of each staircase. Sample the same
// triangles as the game so both edges use their own approach grades.
function checkShrine({meta,world,cast,V,id}){
  const hong=id==='goyang-hongneung',gyeong=id==='goyang-gyeongneung',width=gyeong||hong?7.5:9.1;
  const tile=decodeTerrainTile(readFileSync('public/chunks/height_'+(hong?'-8_-8':gyeong?'-8_-7':'-7_-7')+'.bin'));
  const ground=(u,v)=>sampleTri(tile.heights,tile.n,tile.n,tile.x0,tile.z0,tile.cell,u,v,tile.cover);
  const a=meta.ry,c=Math.cos(a),s=Math.sin(a),F=gyeong?1.88:1.65;
  setLandmarkDemY(world.landmarkDemY);
  const coll=new ChunkCollider(),origin=JSON.parse(readFileSync('public/chunks/manifest.json')).origin;
  const lm=createLandmarkManager({scene:new Scene(),coll,heightAt:ground,origin});
  const {x,y,z}=lm.get(id),noop=()=>{};
  const floor=(u,v,h,step)=>Math.max(ground(u,v),lm.platformAt(u,v,h,step,true));
  const worldPoint=(u,v)=>V(x+u*c+v*s,y,z+v*c-u*s);
  const [westSteps,eastSteps]=hong?[7,10]:gyeong?[7,16]:id==='goyang-myeongneung'?[5,11]:[7,13];
  assert.equal(meta.plat.length,1+westSteps+eastSteps);
  for(const side of [-1,1]){
    for(let i=0;i<(side<0?westSteps:eastSteps);i++){
      const u=side*(width+.38*(i+.5)),h=F-.19*(i+1);
      // Probe just above the downhill ground under the top two treads.
      if(i<2){
        const low=(side<0?-.38:-1.16)+.03;
        assert.ok(cast(V(u,low,6),V(u,low,5))<.31,'missing stone under '+u);
      }
      for(const v of [3.65,4.4,5.15]){
        const p=worldPoint(u,v);
        assert.ok(Math.abs(lm.platformAt(p.x,p.z,Infinity,.6,true)-y-h)<.001);
        assert.ok(Math.abs(cast(V(u,h+.2,v),V(u,h-.1,v))-.2)<.005);
      }
    }
    for(const h of [F+.82,F+1.69]){
      const opening=cast(V(side*1.1,h,14),V(side*1.1,h,-4));
      assert.ok(hong?opening>10.7&&opening<11:opening>18);
      assert.ok(cast(V(side*3.5,h,14),V(side*3.5,h,-4))<12);
    }
    for(const run of [false,true])for(const [lane,fps] of [[4.4,60],[3.65,30],[5.15,30]]){
      const person=new Group(),pos=worldPoint(side<0?-12.6:15,lane);
      pos.y=ground(pos.x,pos.z);
      for(const part of ['la','ra','ll','rl'])person.userData[part]=new Group();
      const yaw=a+side*Math.PI/2;
      const st={pos,vy:0,yaw,camYaw:yaw,walkPhase:0,onGround:true,mode:'walk'};
      const keys=new Set(['KeyW']);if(run)keys.add('ShiftLeft');
      const {updateWalk}=createWalking([coll,st,{},{},keys,new Vector3()],
        [ground,floor,noop,()=>person,noop,noop,noop],{t:[],lsK:[]});
      const past=()=>-side*((pos.x-x)*c-(pos.z-z)*s)>(side<0?14.7:12.4);
      for(let frame=0;frame<25*fps&&!past();frame++){
        updateWalk(1/fps);
        assert.ok(Math.abs((pos.x-x)*s+(pos.z-z)*c-lane)<.2);
        assert.ok(pos.y-y<F+.2);
      }
      assert.ok(past(),[side,lane,fps,run,...pos.toArray()].join(','));
    }
  }
  if(hong||gyeong||id==='goyang-myeongneung'){
    // Enter through the red gate, follow both right-angle bends, then
    // climb to the open bay using the live walking and platform code.
    const person=new Group(),pos=worldPoint(.61,hong?68.887:gyeong?93.265:61);
    pos.y=ground(pos.x,pos.z);
    for(const part of ['la','ra','ll','rl'])person.userData[part]=new Group();
    const st={pos,vy:0,yaw:a,camYaw:a,walkPhase:0,onGround:true,mode:'walk'};
    const {updateWalk}=createWalking([coll,st,{},{},new Set(['KeyW']),new Vector3()],
      [ground,floor,noop,()=>person,noop,noop,noop],{t:[],lsK:[]});
    for(const [u,v] of [[.61,16.2],[14.7,16.2],[14.7,4.4],[0,4.4]]){
      const target=worldPoint(u,v);
      st.camYaw=Math.atan2(pos.x-target.x,pos.z-target.z);
      const remaining=()=>Math.hypot(pos.x-target.x,pos.z-target.z);
      for(let i=0;i<3600&&remaining()>.09;i++)updateWalk(1/60);
      assert.ok(remaining()<.1,'blocked before '+[u,v,remaining()]);
    }
    assert.ok(Math.abs(pos.y-y-F)<.05);
    if(hong){
      st.camYaw=a;
      for(let i=0;i<60;i++)updateWalk(1/60);
      const stop=(pos.x-x)*s+(pos.z-z)*c;
      assert.ok(stop>3.1&&stop<3.8,"door stop "+stop);
    }
  }
  console.log('PASS',id,westSteps,'west and',eastSteps,'east treads, central bay, night materials and both directions');
}
