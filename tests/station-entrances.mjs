// Samseong Station. Decode the delivered meshes and follow the passenger
// court, the separate screen and all three runs of mall seating at shoe height.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { DoubleSide, Group, Raycaster, Scene, Vector3 } from 'three';
import { decodeTerrainOverview, decodeTerrainTile } from '../src/chunk-format.js';
import { createWalking } from '../src/walking.js';
import { createRealChunkReader } from './helpers/real-chunks.mjs';
import { ChunkCollider, sampleTri } from '../src/streamer.js';
import { landmarkMeshes, localLandmarkFiles } from './helpers/landmark-meshes.mjs';
import '../scripts/lib/world-static.mjs';

const read = file => readFileSync('public/'+file);
const meta = JSON.parse(read('data/landmarks-meta.json'));
const ids = ['samseong-parnas','samseong-artium','samseong-plaza'];
const sites = ids.map(id => {
  const matches = meta.meta.filter(m=>m.id===id);
  assert.equal(matches.length,1);
  return matches[0];
});
const tile = decodeTerrainTile(Uint8Array.from(read('chunks/height_7_6.bin')).buffer);
const heightAt = (x,z)=>sampleTri(tile.heights,tile.n,tile.n,tile.x0,tile.z0,tile.cell,x,z,tile.cover);
const coll = new ChunkCollider();
const restore = localLandmarkFiles();
globalThis.fetch = async()=>Response.json({...meta,meta:sites});
const {createLandmarkManager} = await import('../src/landmarks/index.js');
const lm = createLandmarkManager({scene:new Scene(),heightAt,coll});
restore();
async function decode(site) {
  const meshes = await landmarkMeshes(site);
  const {x,y,z,ry} = lm.get(site.id);
  const c=Math.cos(ry),s=Math.sin(ry);
  for(const m of meshes) m.material.side = DoubleSide;
  const pos=(u,v)=>({x:x+c*u+s*v,z:z+c*v-s*u});
  const ray = (u,v,h,dx,dy,dz,far) => {
    const p=pos(u,v);
    const start=new Vector3(p.x-x,h-y-(site.yOff||0),p.z-z);
    const axis=new Vector3(c*dx+s*dz,dy,c*dz-s*dx);
    return new Raycaster(start,axis,.0001,far).intersectObjects(meshes);
  };
  return {meshes,pos,ray,x,y,z};
}
const parnas = await decode(sites[0]);
const artium = await decode(sites[1]);
const plaza = await decode(sites[2]);

function texture(site) {
  const glb=read(site.glb), n=glb.readUInt32LE(12);
  const header=JSON.parse(glb.subarray(20,20+n));
  assert.equal(header.images.length,1);
  const view=header.bufferViews[header.images[0].bufferView];
  const off=28+n+(view.byteOffset||0);
  return PNG.sync.read(glb.subarray(off,off+view.byteLength));
}
const shop=texture(sites[2]);

// The six light boxes have headroom above the doors in the street view.
// Measure the top of every piece and its collision, including the west end.
const walls=lm.get(ids[2]).footprints.slice(23,26);
const runs=[[37.5,47.75],[51.25,59.5],[63,72.5]];
let steps=0, floor=0, maxDelta=0;
function contact(model,u,v,d) {
  const p=model.pos(u,v), g=heightAt(p.x,p.z), expected=g+d;
  const h=lm.platformAt(p.x,p.z,g,.56,true);
  assert.ok(Math.abs(h-expected)<.002,'unsupported surface '+[u,v,h,expected]);
  const [hit]=model.ray(u,v,expected+.082,0,-1,0,.14);
  assert.ok(hit,'open paving '+[u,v]);
  if(model===artium) assert.ok(hit.object.material.userData.receiveShadow,'stair shadows');
  const delta=Math.abs(.082-hit.distance);
  assert.ok(delta<.007,'contact mismatch '+[u,v,delta]);
  assert.ok(!coll.push({...p},.29,h+.038),'footpath blocked '+[u,v]);
  maxDelta=Math.max(maxDelta,delta);
  floor++;
}
for(const [i,[lo,hi]] of runs.entries()) {
  for(const f of [.25,.75]) {
    const v=lo+f*(hi-lo);
    // The original light pattern continues around the two visible sides
    // of each pier. Its upper reflector stays distinct from the ribbon.
    const atlasUV=hit=>{
      const light=hit?.object.material.emissiveMap;
      assert.ok(light?.channel===1);
      light.updateMatrix();
      return light.transformUv(hit.uv1.clone());
    };
    const readPier=offset=>atlasUV(plaza.ray(17-47,v-41,walls[i].top-offset,-1,0,0,2)[0]);
    const center=readPier(2);
    const sides=[-1,1].map(d=>atlasUV(plaza.ray(15.1-47,v-41+d,walls[i].top-2,0,0,-d,.4)[0]));
    assert.ok((center.x-sides[0].x)*(center.x-sides[1].x)<0 && Math.abs(sides[0].x-sides[1].x)>.049);
    const brightness=uv=>{
      const k=4*(Math.floor(uv.y*shop.height)*shop.width+Math.floor(uv.x*shop.width));
      return (shop.data[k]+shop.data[k+1]+shop.data[k+2])/3;
    };
    const levels=Array.from({length:15},(_,j)=>brightness(readPier(.78+.16*j)));
    assert.ok(Math.max(...levels)>216 && Math.min(...levels)<98,'washed out retail display');

    // Fully planted beds meet the top step at both ends. Sample along
    // the centre so individual disconnected peaks would leave gaps.
    for(let k=-4;k<=4;k++) {
      const z=v+k*.226, p=artium.pos(22.8,z);
      const [hit]=artium.ray(22.8,z,heightAt(p.x,p.z)+1.13,0,-1,0,.52);
      assert.ok(hit && hit.distance<.49,'gap in planting '+[i,f,k]);
    }
  }
  for(const t of [.14,.5,.86]) {
    const v=lo+(hi-lo)*t;
    const fp=walls[i],roof=artium.pos(14.44,v);
    const ground=heightAt(roof.x,roof.z);
    assert.ok(fp.top-ground>=3.9 && fp.top-ground<5.1,'mall parapet height '+[i,v,fp.top,ground,fp.top-ground]);
    const [cap]=plaza.ray(14.44-47,v-41,fp.top+1,0,-1,0,1.2);
    assert.ok(cap && Math.abs(cap.distance-1)<.006,'retail roof');
    let prior=.043;
    for(const [u,d] of [[20.89,.17],[21.34,.297],[21.73,.424],[22.14,.548],
                        [23.39,.548],[23.83,.424],[24.25,.297],[24.71,.17]]) {
      contact(artium,u,v,d);
      assert.ok(Math.abs(d-prior)<.13);
      prior=d;
      steps++;
    }
  }
}

// The well slopes gently with the real terrain. Its grid uses a different
// evening UV from the paving and carries the actor through the centre.
const tex=texture(sites[0]);
let dark=0,light=0;
for(let i=0;i<=48;i++) {
  const u=44.12+i/6,v=35.22;
  contact(parnas,u,v,.309);
  const [hit]=parnas.ray(u,v,parnas.y+3,0,-1,0,3);
  const map=hit.object.material.emissiveMap;
  assert.ok(map && map.channel===1 && hit.object.material.userData.receiveShadow);
  map.updateMatrix();
  const uv=map.transformUv(hit.uv1);
  const k=4*(Math.floor(uv.y*tex.height)*tex.width+Math.floor(uv.x*tex.width));
  if(tex.data[k]<55) dark++;
  if(tex.data[k]>145) light++;
}
assert.ok(dark>=2 && light>15,'missing inset lights or steel grid');
for(const [u,v] of [[65,1],[72,11],[65.4,26],[64.6,37],[35.2,18.2],
                    [51,16.8],[54,53],[60.5,57],[28,63],[55.5,72.7],[17.8,79]]) {
  contact(parnas,u,v,.035);
}
for(const [u,v] of [[68.64,-12.08],[70.24,3.88],[69.1,11.02],[70.78,26.97],
                    [31.2,55.8],[34.8,69.9],[50.1,70.7]]) {
  contact(parnas,u,v,.204);
}

// The thin office canopy ends before the existing utility pole
// (bake_7_6, Parnas-local coordinates). The roof remains over the doors.
assert.ok(!parnas.ray(51.873,10.806,27.4,0,1,0,6.9).length,'pole clearance');
assert.ok(parnas.ray(48,13.4,27.4,0,1,0,7).length,'canopy coverage');

// The separate cabinet replaces the lower hotel-wall panel. The higher
// hotel display remains on the existing elevation.
const front=(x,z,y,d)=>parnas.ray(x,z,parnas.y+y,-1,0,0,d)[0];
const display=front(57,55.52,17,7);
assert.ok(display?.object.material.emissiveMap && Math.abs(display.distance-5.005)<.022);
assert.ok(!front(4.33,26,22,4)?.object.material.emissiveMap);
assert.ok(front(4.33,26,53,4)?.object.material.emissiveMap);
const p=parnas.pos(51.12,55.52);
assert.ok(coll.push({...p},.34,heightAt(p.x,p.z)+.19));
const [top]=parnas.ray(51.12,55.52,parnas.y+35,0,-1,0,10);
assert.ok(top && Math.abs(35-top.distance-29.919)<.009);
assert.ok(Math.abs(coll.roofAt(p.x,p.z,Infinity)-(parnas.y+29.919))<.008);

// Follow the direct blue path, both directions over the stair treads,
// the two intervening crossings and each pair of lobby doors. Check
// normal walking and running with the worker's actual nearby solids.
const bin=key=>Uint8Array.from(read('chunks/'+key+'.bin')).buffer;
const overview=decodeTerrainOverview(bin('terrain_overview'));
const load=await createRealChunkReader({init:{overview},variant:'parnas'});
const chunk=load(14,12,{demBuf:bin('height_7_6'),extraDemBufs:['height_6_6','height_7_5','height_6_5'].map(bin)});
coll.setChunk('14,12',chunk.coll);
const surface=(x,z,y,step)=>Math.max(heightAt(x,z),lm.platformAt(x,z,y,step));
let frames=0, peak=0;
function walk(a,b) {
  const yaw=Math.atan2(a.x-b.x,a.z-b.z), length=Math.hypot(b.x-a.x,b.z-a.z);
  const noop=()=>{};
  for(const speed of [1.4,5]) {
    const pos=new Vector3(a.x,surface(a.x,a.z),a.z);
    const st={pos,yaw,camYaw:yaw,vy:0,walkPhase:0,onGround:true,mode:'walk'};
    const person=new Group(), keys=new Set(['KeyW']);
    for(const limb of ['la','ra','ll','rl']) person.userData[limb]=new Group();
    if(speed===5) keys.add('ShiftLeft');
    const {updateWalk}=createWalking([coll,st,{},{},keys,new Vector3()],
      [heightAt,surface,noop,()=>person,noop,noop,noop],{t:[],lsK:[]});
    const n=Math.ceil(length*30/speed);
    for(const back of [false,true]) {
      st.camYaw=yaw+(back?Math.PI:0);
      for(let i=0;i<n;i++) {
        const h=pos.y;
        updateWalk(length/(n*speed));
        const delta=Math.abs(pos.y-h);
        peak=Math.max(peak,delta);
        assert.ok(st.onGround && delta<.29,'footing '+[pos.x,pos.z,h,pos.y]);
        frames++;
      }
      const end=back?a:b;
      assert.ok(Math.hypot(pos.x-end.x,pos.z-end.z)<.004,'blocked path '+[pos.x,pos.z,end.x,end.z]);
    }
  }
}
walk(parnas.pos(48.12,25.4),parnas.pos(48.12,48.31));
walk(parnas.pos(66.9,-19.9),parnas.pos(66.9,26.4));
walk(parnas.pos(-22,75.8),parnas.pos(15,75.8));
walk(parnas.pos(27,64.13),parnas.pos(41.44,63.36));
walk(parnas.pos(41.44,63.36),parnas.pos(55,60));
walk(artium.pos(18.5,36.1),artium.pos(18.5,74.1));
for(const v of [42.625,49.5,55.375,61.1,67.75]) walk(artium.pos(17.98,v),artium.pos(26.1,v));
for(const [u,v,nx,nz,slot,face] of [
  [33.88,10.48,0,1,50.06/14,-1.342],[60.27,-16.53,1,0,51.3/14,-1.342],
  [-19.95,52.4,0,1,2.56,.092],[20.16,24.58,1,0,2.56,.092]
]) for(const sign of [-1,1]) {
  const at=d=>parnas.pos(u+nz*slot*sign+nx*d,v-nx*slot*sign+nz*d);
  walk(at(face+4),at(face+.4));
}
lm.dispose();
console.log('Samseong entrances',{steps,floor,maxDelta,light,dark,frames,peak});
