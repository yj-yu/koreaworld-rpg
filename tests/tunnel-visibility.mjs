// Sample the real chunk worker's road triangles along the sightline from
// the default third-person car and bus cameras to their target.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {Mesh,MeshBasicMaterial,DoubleSide,Scene,BufferGeometry,BufferAttribute,Raycaster,Vector3} from 'three';
import {createTunnels} from '../public/structs/tunnels.js';
import {heightAt} from '../scripts/bake-props.mjs';
import {decodeTerrainOverview, ROOF_PALETTE} from '../src/chunk-format.js';
import {WORKER_TABLES} from '../src/worker-tables.js';
import {ChunkCollider,pickY} from '../src/streamer.js';
const read=name=>new Uint8Array(fs.readFileSync('public/'+name)).buffer;
globalThis.fetch=async path=>new Response(read(path));
const st={mode:'drive',car:{pos:new Vector3()}}, streamer={holes:new Float32Array(128)};
let ready;
const loaded=new Promise(ok=>{ready=ok;});
streamer.setHeightHook=()=>ready();
const api=createTunnels({assetUrl:p=>p,st,streamer});
// Search travel must cut the new terrain on the first frame even between 0.4 s updates.
{
  const p=st.car.pos, a=streamer.holes, x=1872.3, z=6387.4; // south Jamsu Bridge approach
  const open=(px=x,pz=z)=>{
    for(let i=0;i<a.length;i+=8){
      const dx=px-a[i], dz=pz-a[i+1], ux=a[i+2], uz=a[i+3];
      if(Math.abs(dx*ux+dz*uz)<a[i+4] && Math.abs(dx*uz-dz*ux)<a[i+5])return true;
    }
    return false;
  };
  st.mode='walk';
  api.update(1/60,p.set(x,15.86,z));
  assert.ok(!open());
  await loaded;
  api.update(1/60,p);
  assert.ok(open(),'ground still covers ramp after road data loaded');
  api.update(.5,p.set(0,0,0));
  assert.ok(!open());
  st.tpFrom=[p.x,p.z,1];
  api.update(1/60,p.set(x,15.86,z));
  assert.ok(open(),'ground still covers Jamsu on arrival');
  st.tpFrom=[x,z,2];
  api.update(1/60,p.set(0,0,0));
  assert.ok(!open(),'stale opening after return');
  // Seoul Arts Center plaza must cover both buried tubes, not their open approaches.
  st.tpFrom=[0,0,3];
  api.update(1/60,p.set(3103,58.3,9574));
  for (const [px,pz] of [[3102.98,9573.77],[3097.5,9577.1],[3080.35,9577.25],
    [3091,9508.1],[3082.3,9510.6],[3096,9530],[3083,9530],[3088.2,9499.3],[3090.2,9503],[3072.8,9473.9]]) {
    assert.ok(!open(px,pz),'buried tunnel visible at '+px+','+pz);
  }
  for (const [px,pz] of [[3068.2,9458.2],[3076.2,9455.2],[3057.4,9430],[3066.6,9430]]) {
    assert.ok(open(px,pz),'tunnel approach filled at '+px+','+pz);
  }
  st.mode='drive';
}
let res;
globalThis.self={postMessage:r=>{res=r;}};
globalThis.postMessage=self.postMessage;
await import('../src/chunk-worker.js');
const {terrain,grid}=JSON.parse(fs.readFileSync('public/chunks/manifest.json'));
await self.onmessage({data:{type:'init',grid,overview:decodeTerrainOverview(read(terrain.overview)),hanBridges:[],
  roofPalette:ROOF_PALETTE,tables:WORKER_TABLES,structs:read('data/road-structures.bin'),
  sm:new URL('../public/structs/road-structs.js',import.meta.url).href}});
const ray=new Raycaster(), target=new Vector3(),eye=new Vector3(),dir=new Vector3();
const sample=a=>{a[0]=heightAt(a[0],a[1]);a[1]=heightAt(a[2],a[3]);};
for(const [x,z] of [[914.5,2405.7],[2040.1,2605.7],[451.6,10742.4]]) {
  const a=api.portals.find(p=>p.x===x && p.z===z);
  const tx=Math.floor(x/500), tz=Math.floor(z/500);
  self.onmessage({data:{type:'build',key:tx+','+tz,id:1,lod:'near',buffer:read('chunks/c_'+tx+'_'+tz+'.bin'),
    demBuf:read('chunks/height_'+Math.floor(tx/2)+'_'+Math.floor(tz/2)+'.bin')}});
  assert.equal(res.type,'built');
  const geo=new BufferGeometry();
  geo.setAttribute('position',new BufferAttribute(res.road.pos,3));
  geo.setIndex(new BufferAttribute(res.road.idx,1));
  const mesh=new Mesh(geo,new MeshBasicMaterial({side:DoubleSide}));
  const Q=st.car.pos;
  for(const d of [11,16]) {
    st.mode='fly';api.update(.02,Q);st.mode='drive';
    let before=0,after=0;
    const blocked=()=>{
      ray.set(eye,dir.subVectors(target,eye).normalize());
      ray.far=target.distanceTo(eye);
      return ray.intersectObject(mesh,false).length>0;
    };
    // The chase view should already be lowering before the portal.
    Q.set(a.x-a.ux,a.y,a.z-a.uz);
    api.update(.02,Q);
    target.copy(Q);target.y+=1.8;
    eye.set(target.x-d*Math.cos(.22)*a.ux,target.y+d*Math.sin(.22),target.z-d*Math.cos(.22)*a.uz);
    const normal=eye.y;
    api.fitCamera(eye,target,sample);
    assert.ok(eye.y<normal && eye.y>=target.y, 'no advance clearance at '+x);
    for (let i=1;i<=45;i++) {
      Q.set(a.x+i*a.ux,a.y,a.z+i*a.uz);
      api.update(.02,Q);
      assert.equal(api.inside,a.tu);
      Q.y=api.hook(Q.x,Q.z,Infinity);
      target.copy(Q);target.y+=1.8;
      eye.set(target.x-d*Math.cos(.22)*a.ux,target.y+d*Math.sin(.22),target.z-d*Math.cos(.22)*a.uz);
      eye.y=Math.max(eye.y,api.hook(eye.x,eye.z,heightAt(eye.x,eye.z))+.8);
      if(blocked()) before++;
      api.fitCamera(eye,target,sample);
      assert.ok(Number.isFinite(eye.y) && eye.y>=target.y, 'chase camera below target');
      if(blocked()) after++;
    }
    const label='tunnel '+x+','+z+' '+(d===11?'car':'bus');
    console.log(label,before,'→',after,'/ 45 blocked sightlines');
    // The low slab inside the hood of the open-hillside mouths is gone, so the plain chase view can be clear there.
    // The open cutting at 2040.1,2605.7 still needs the fitted camera.
    if(x===2040.1)assert.ok(before>0,label+' baseline has no obstructions');
    assert.equal(after,0,label+' clipped through portal');
    st.mode='fly';api.update(.02,Q);st.mode='drive';
    eye.set(-500,123,-500);
    api.fitCamera(eye,target,sample);
    assert.equal(eye.y,123,label+' retained camera cap outside');
  }
  geo.dispose();mesh.material.dispose();
}

// Umyeon north. Both bores were extruded wider than the space between
// their axes. The opposite wall blocked the bus and its fitted camera.
{
  self.onmessage({data:{type:'build',key:'6,19',id:2,lod:'near',buffer:read('chunks/c_6_19.bin'),
    demBuf:read('chunks/height_3_9.bin')}});
  assert.equal(res.type,'built');
  const geo=new BufferGeometry();
  geo.setAttribute('position',new BufferAttribute(res.road.pos,3));
  geo.setIndex(new BufferAttribute(res.road.idx,1));
  const mesh=new Mesh(geo,new MeshBasicMaterial({side:DoubleSide}));
  // Replay the recorded bus sightline on the western bend (1 m offset,
  // 30 km/h). Refit the chase camera now that the floor runs deeper.
  const west=api.portals.find(p=>p.x===3068.2 && p.z===9458.2);
  assert.ok(west,'missing western Umyeon portal');
  const Q=st.car.pos;
  st.mode='fly';api.update(.02,Q);st.mode='drive';
  for(let s=-2;s<=2;s++) {
    Q.set(west.x+s*west.ux,west.y+.09,west.z+s*west.uz);
    api.update(1/30,Q);
  }
  assert.equal(api.inside,west.tu);
  Q.set(3084.1542,api.hook(3084.1542,9516.3513,Infinity)+.09,9516.3513);
  api.update(1/30,Q);
  target.copy(Q);target.y+=1.8;
  eye.set(3082.6923,target.y+16*Math.sin(.22),9500.8055);
  api.fitCamera(eye,target,sample);
  assert.ok(eye.y>=target.y && Number.isFinite(eye.y));
  ray.set(eye,dir.subVectors(target,eye).normalize());
  ray.far=target.distanceTo(eye);
  assert.equal(ray.intersectObject(mesh,false).length,0,'Umyeon western bus camera blocked');
  geo.dispose();mesh.material.dispose();
  const coll=new ChunkCollider();
  coll.setRoad('6,19',res.road,res.roadSegs);
  const specs=JSON.parse(fs.readFileSync('public/data/world-static.json')).fleetSpecs;
  const r=specs.find(([id])=>id==='shuttle')[3]*.88; // fleet.js, 2.50 m bus
  // A centre-line ray on the ramp misses a wider street ribbon above it.
  // Load the neighbouring tile as well and let the real fleet resolve height.
  self.onmessage({data:{type:'build',key:'6,18',id:3,lod:'near',buffer:read('chunks/c_6_18.bin'),
    demBuf:read('chunks/height_3_9.bin')}});
  assert.equal(res.type,'built');
  coll.setRoad('6,18',res.road,res.roadSegs);
  const base=new URL('../public/',import.meta.url);
  globalThis.fetch=async path=>new Response(fs.readFileSync(new URL(path,base)));
  globalThis.document={baseURI:base.href,getElementById:()=>null,createElement:()=>({
    getContext:()=>new Proxy({getTransform:()=>({e:0})},{get:(o,k)=>o[k]||(()=>{})})})};
  const {createFleetManager,setFleetSpecs,loadFleetPack}=await import('../src/fleet/index.js');
  setFleetSpecs(specs);
  await loadFleetPack('models/fleet-pack.fmb');
  st.pos=new Vector3();
  const ground=(x,z)=>api.hook(x,z,heightAt(x,z));
  const surfaceAt=(x,z,y,s=2.8)=>{
    const floor=ground(x,z);
    return Math.max(floor,pickY(floor,coll.roadAt(x,z,y+s,y),y));
  };
  const keys=new Set(), vel=new Vector3();

  // Follow the two HD approaches into the covered section. Test the
  // original ±1 m offsets and the centres of all four painted lanes.
  for(const [sx,sz,px,pz] of [[3011.2,9308.9,3068.2,9458.2],[3019.2,9305.9,3076.2,9455.2]]) {
    const a=api.portals.find(p=>p.x===px && p.z===pz);
    assert.ok(a,'missing portal at '+px+','+pz);
    const L=Math.hypot(px-sx,pz-sz);
    for(const offset of [-1,0,1,-1.675,1.675]) {
      const lane=Math.abs(offset)>1;
      const x=sx+a.uz*offset,z=sz-a.ux*offset;
      st.mode='fly';api.update(.02,Q);st.mode='drive';
      for(let d=0;d<=L+3;d+=.5) {
        Q.set(x+d*a.ux,a.y,z+d*a.uz);
        Q.y=ground(Q.x,Q.z)+.09;
        api.update(1/30,Q);
        Q.y=ground(Q.x,Q.z)+.09;
        assert.ok(!coll.push(Q.clone(),lane?r:1.65,Q.y+.6),'Umyeon blocked at '+Q.x+','+Q.z);
        assert.ok(coll.roadCeilAt(Q.x,Q.z,Q.y,Q.y+3.2)>=Q.y+3.2,'Umyeon ceiling at '+Q.x+','+Q.z);
      }
      assert.equal(api.inside,a.tu,'wrong Umyeon bore');
      if(!lane) continue;
      for(const id of ['sedan_l','shuttle']) {
        st.mode='fly';api.update(.02,Q);st.mode='drive';
        const fleet=createFleetManager({scene:new Scene(),st,coll,heightAt:ground,surfaceAt,clampWorld(){}});
        fleet.selectVehicle(id,true);
        Q.set(x,ground(x,z)+.09,z);
        Object.assign(st.car,{yaw:Math.atan2(-a.ux,-a.uz),speed:30/3.6,steer:0,drift:0,vy:0});
        st.touchDrive={gas:true,throttle:.23};
        api.update(1/30,Q);
        for(let f=0;f<720 && Math.hypot(Q.x-x,Q.z-z)<L+2;f++){
          fleet.update(1/30,keys,vel);
          api.update(1/30,Q);
          assert.ok(st.car.speed>0 && Q.y<ground(Q.x,Q.z)+.4,id+' left ramp at '+Q.x+','+Q.z);
        }
        assert.ok(Math.hypot(Q.x-x,Q.z-z)>=L+2,id+' stalled at '+x+','+z);
        fleet.dispose();
      }
    }
  }
}

// Two measured crosswalks on the street east of the ramp. Cutting the
// asphalt before HD replacement removes the first of the two.
{
  const {hdChunk,hdNear}=await import('../public/traffic-ext/hd-roads.js');
  const surfaces=[],crossings=[],coll=new ChunkCollider();
  for (const [tz,other] of [[18,19],[19,18]]) {
    const hd=await hdChunk({tx:6,tz});
    self.onmessage({data:{type:'build',key:'6,'+tz,id:4,lod:'near',hd,
      buffer:read('chunks/c_6_'+tz+'.bin'),nbBufs:[read('chunks/c_6_'+other+'.bin')],demBuf:read('chunks/height_3_9.bin')}});
    assert.equal(res.type,'built');
    const {pos,detail,idx}=res.road;
    const geo=new BufferGeometry().setAttribute('position',new BufferAttribute(pos,3)).setIndex(new BufferAttribute(idx,1));
    const mesh=new Mesh(geo,new MeshBasicMaterial({side:DoubleSide}));
    coll.setRoad('6,'+tz,res.road,res.roadSegs);
    mesh.userData.detail=detail;
    surfaces.push(mesh);
    if(tz===18)crossings.push(...hd.crossings.filter(([u,v])=>Math.hypot(u-3089,v-9501)<4));
  }
  // Re-aligned surface edges move ownership across the 500 m tile seam.
  // Check both original points as well as each strip across its full width.
  const painted=(x,z,d)=>{
    ray.set(eye.set(x,57,z),dir.set(0,-1,0));ray.far=4;
    return ray.intersectObjects(surfaces,false).some(hit=>hit.object.userData.detail[hit.face.a]===d);
  };
  for (const [x,z] of [[3099,9494],[3100,9498]])
    assert.ok(painted(x,z,2),'missing east crosswalk at '+x+','+z);
  assert.equal(crossings.length,2);
  for(let i=0;i<101;i++) {
    const s=(2*i+1)/101-1;
    for(const [x,z,u,v,w] of crossings)
      assert.ok(painted(x+v*w*s,z-u*w*s,2),'crosswalk broken above Umyeon at '+s);
    assert.ok(painted(3079+6.8*s,9498-3.2*s,3),'stop line broken above Umyeon at '+s);
  }
  // Crossing generated at the U-turn once ended on the portal wall.
  ray.set(eye.set(3084.5,58,9452.1),dir.set(0,-1,0));ray.far=8;
  const mouth=ray.intersectObjects(surfaces,false);
  assert.ok(mouth.some(h=>h.object.userData.detail[h.face.a]>=10));
  assert.ok(!mouth.some(h=>h.object.userData.detail[h.face.a]===2));
  const {links}=await hdNear(3074,9472,30);
  const turn=links.filter(([x,z,,,k])=>k===91 && Math.hypot(x-3074,z-9472)<20);
  assert.ok(turn.length>=5,'missing U-turn link at Umyeon');
  st.mode='fly';api.update(.02,st.car.pos);st.mode='drive';
  for (const [x,z,a,b] of turn) {
    const n=Math.ceil(Math.hypot(a-x,b-z)*2);
    for(let i=0;i<=n;i++) {
      const X=x+(a-x)*i/n,Z=z+(b-z)*i/n,Y=heightAt(X,Z);
      assert.ok(api.hook(X,Z,Y)>=Y-.25,'U-turn drops into ramp at '+X+','+Z);
      assert.ok(!coll.push({x:X,z:Z},2.2,Y+.6),'U-turn blocked at '+X+','+Z);
    }
  }
  for(const mesh of surfaces){mesh.geometry.dispose();mesh.material.dispose();}
}
