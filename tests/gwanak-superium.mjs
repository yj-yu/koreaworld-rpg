// Keep both collision rings and every shop while fitting the footway.
import { createWalking } from '../src/walking.js';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { BufferGeometry,BufferAttribute,Mesh,MeshBasicMaterial,DoubleSide,Group,Scene,Raycaster,Vector3 } from 'three';
import { inspectGlb } from '../public/contribute/asset-checks.mjs';
import { verifyGlbBuffer } from '../scripts/lib/glb-watermark.mjs';
import { heightAt } from '../scripts/bake-props.mjs';
import { decodeChunk,decodeHLOD,decodeTerrainOverview,ROOF_PALETTE } from '../src/chunk-format.js';
import { ChunkCollider,pointInPoly } from '../src/streamer.js';
import { loadWorkerData } from '../src/worker-init-data.js';
import { planChunkSigns,setSignBrands } from '../src/signs.js';
import { fitLots } from '../src/station-spans.js';
import { roofStop } from '../public/interact/city-interact.js';
import { clearDoors } from './helpers/clear-doors.mjs';
import { checkShopSigns } from './helpers/fitted-towers.mjs';
import { localLandmarkFiles } from './helpers/landmark-meshes.mjs';

const sites=new Map([
  ['gwanak-superium-2',{index:16,center:[-2203.154,9578.573],
    landing:[3,-6,56.9],floors:15,porch:[-2222.102,9565.025],
    address:[-2203,9579],inward:[.994238,.107193]}],
  ['gwanak-superium-1',{index:17,center:[-2215.447,9628.382],
    landing:[-5,12,72],floors:19,porch:[-2230.96,9622.69],
    address:[-2215,9628],inward:[.992901,.118943]}],
]);
const read=f=>readFileSync('public/'+f);
const raw=f=>Uint8Array.from(read('chunks/'+f+'.bin')).buffer;
const json=f=>JSON.parse(read(f+'.json'));
const map=json('chunks/manifest'),catalog=json('data/landmarks-meta');
const {brands}=json('data/sign-brands');
const meta=catalog.meta.filter(m=>sites.has(m.id));
const key='-5,19',buffer=raw('c_-5_19'),{buildings,roads}=decodeChunk(buffer);
const skyline=decodeHLOD(raw('hlod')),parts=map.roofParts[key],baseline={...parts};
const close=(a,b,t=.005)=>assert.ok(Math.abs(a-b)<t,a+' vs '+b);
assert.equal(meta.length,sites.size);
const mounts={...map.signMountCm[key]};
let total=0;
for(const m of meta){
  const site=sites.get(m.id);
  const {center:[x,z],index,landing:[,,h],address,porch}=site;
  const spec=parts[index],b=buildings[index];
  assert.ok(m.inline&&m.approxDims&&m.approxFacade&&m.walkableRoof);
  close(b.h,h);close(m.h,h);
  assert.equal(b.hEst,0);
  assert.equal(b.k,1);
  const sky=skyline.filter(s=>Math.hypot(s.cx-x,s.cz-z)<.01);
  assert.equal(sky.length,1);
  close(sky[0].h,9.3);
  const work=buildings.slice();
  assert.equal(fitLots(work,parts)[index].replaced,0xff1);
  assert.deepEqual(work[index],{...b,h:9.3,hEst:1});
  for(const change of [{height:spec.height+1},{corners:spec.corners+1},{deck:h}]){
    assert.ok(!fitLots(buildings.slice(),{[index]:{...spec,...change}})[index]);
  }
  const pins=map.namedBuildings.filter(r=>r[3]===m.name);
  assert.equal(pins.length,1);
  site.pin=pins[0];
  assert.deepEqual(site.pin,[...address,Math.round(h),m.name,...porch]);
  assert.deepEqual(spec.porch,[...porch,2.85]);
  assert.ok(pointInPoly(...address,b.pts)&&!pointInPoly(...porch,b.pts));
  const bytes=read(m.glb),stats=inspectGlb(bytes);
  assert.ok(verifyGlbBuffer(bytes).passed);
  assert.equal(stats.drawCalls,1);
  assert.deepEqual(stats.textures.map(t=>[t.w,t.h]),[[512,256]]);
  assert.ok(bytes.length<450*1024&&gzipSync(bytes).length<196*1024);
  total+=stats.tris;
  delete baseline[index];
  for(let j=0;j<b.pts.length;j+=2)delete mounts[Math.round(b.pts[j]*10)+','+Math.round(b.pts[j+1]*10)];
}
assert.ok(total<19800);

const {tables,bldgColors,signFaces}=await loadWorkerData(p=>p);
let result;
const savedSelf=globalThis.self;
globalThis.self={postMessage(m){result=m;}};
await import('../src/chunk-worker.js');
await self.onmessage({data:{type:'init',tables,bldgColors,roofPalette:ROOF_PALETTE,
  overview:decodeTerrainOverview(raw('terrain_overview'))}});
async function build(roofParts){
  await self.onmessage({data:{type:'build',lod:'near',key,buffer,demBuf:raw('height_-3_9'),roofParts}});
  assert.equal(result.type,'built',result.message);
  return result;
}
const original=await build(baseline),tile=await build(parts);
if(savedSelf===undefined)delete globalThis.self;
else globalThis.self=savedSelf;
assert.deepEqual(tile.roadSegs,original.roadSegs);
assert.deepEqual(tile.road.pos,original.road.pos);
const doors=[],pins=[];
for(const site of sites.values()){
  const {index,pin,porch:[X,Z]}=site;
  const host=tile.coll.filter(b=>b.fittedRoof&&b.porch?.[0]===X&&b.porch[1]===Z);
  assert.equal(host.length,1);
  site.door=host[0];
  site.old=original.coll.find(b=>b.pts[0]===site.door.pts[0]&&b.pts[1]===site.door.pts[1]);
  assert.deepEqual(Array.from(site.old.pts),Array.from(site.door.pts));
  assert.deepEqual(Array.from(site.door.pts),Array.from(buildings[index].pts));
  assert.deepEqual(site.old.tops,site.door.tops);
  assert.ok(site.door.glassLobby);
  doors.push(site.door);
  pins.push(pin);
}
clearDoors(key,tile,doors,pins,true);

const coll=new ChunkCollider(),old=new ChunkCollider();
coll.setChunk(key,tile.coll);
old.setChunk(key,original.coll);
const restore=localLandmarkFiles(),local=globalThis.fetch;
globalThis.fetch=async f=>(f.url??f)==='data/landmarks-meta.json'?Response.json({...catalog,meta}):local(f);
let lm,quality=1;
try{
  const {createLandmarkManager}=await import('../src/landmarks/index.js');
  lm=createLandmarkManager({scene:new Scene(),coll,origin:map.origin,heightAt,
    hasTerrainAt:()=>true,nearScale:()=>quality,mergeParts:()=>true});
  for(const [id,site] of sites){
    const e=lm.get(id),{index,landing:[u,v,h],porch:[X,Z],floors,inward:[a,b]}=site;
    await lm.ensureNear(e);
    lm.update(e);
    e.nearGroup.updateMatrixWorld(true);
    const meshes=site.meshes=[];
    e.nearGroup.traverse(o=>{if(o.isMesh)meshes.push(o);});
    assert.equal(meshes.length,1);
    const [{geometry,material,userData}]=meshes;
    // A shared corner post must have only one front face. Compare
    // encoded positions so even separately indexed copies are caught.
    const positions=geometry.attributes.position,keys=[],seen=new Set();
    for(let i=0;i<positions.count;i++)keys.push([positions.getX(i),positions.getY(i),positions.getZ(i)].join());
    for(let j=0;j<geometry.index.count;j+=3){
      const tri=[0,1,2].map(i=>keys[geometry.index.getX(j+i)]).sort().join('|');
      assert.ok(!seen.has(tri),id+' duplicate triangle '+tri);
      seen.add(tri);
    }
    assert.ok(material.emissiveMap&&geometry.attributes.uv1);
    lm.setTod({id:'noon'});
    const day=material.emissiveIntensity;
    lm.setTod({id:'night'});
    assert.ok(material.emissiveIntensity>day);
    lm.setTod({id:'noon'});
    close(material.emissiveIntensity,day);
    const point=(x,z,y)=>new Vector3(e.x+x,e.y+y,e.z+z);
    const dir=new Vector3(a,0,b),down=new Vector3(0,-1,0),side=new Vector3(-b,0,a);
    const ray=(p,d)=>{
      const hit=new Raycaster(p,d).intersectObjects(meshes)[0];
      assert.ok(hit,id+' at '+p.toArray());
      return hit.point;
    };
    function roof(x,z,y){
      const p=point(x,z,y);
      close(ray(point(x,z,h+7),down).y,p.y,.08);
      close(coll.roofAt(p.x,p.z,Infinity),p.y);
      assert.ok(!coll.push(p,.26,p.y+.11));
      assert.ok(coll.push(p,.26,p.y-.11));
    }
    const base=userData.standardCount,full=geometry.index.count;
    assert.ok(base>0&&base<full);
    for(const [scale,d,n] of [[1,2,full],[1,280,base],[1,1300,0],[.6,2,base],[1,2,full]]){
      quality=scale;
      lm.update({x:e.x+d,z:e.z});
      assert.equal(e.nearGroup.visible,!!n);
      assert.equal(e.farMesh.visible,!n);
      const stop=roofStop(coll,X,Z,heightAt(X,Z)+1.59);
      assert.equal(stop?.n,floors,id+' lift');
      close(stop.x,e.x+u);close(stop.z,e.z+v);close(stop.top,e.y+h);
      if(!n)continue;
      assert.equal(Math.min(full,geometry.drawRange.count),n);
      for(const l of [-4,0,4])for(const t of [-4,0,4])roof(u+l,v+t,h);
      if(index===16){
        roof(-15,-8,16.84);
        roof(4,-14,59.66);
      }else{
        roof(-13.4,4,17.13);
        roof(-1,-12,74.98);
      }
    }
    const entrance=new Vector3(X,heightAt(X,Z)+1.55,Z);
    for(let j=-3;j<=3;j++){
      const p=entrance.clone().addScaledVector(side,j*.5);
      const canopy=entrance.y+4.27-1.55;
      close(ray(p.clone().setY(canopy+.6),down).y,canopy,.08);
      close(roofStop(coll,p.x,p.z,p.y).top,e.y+h);
      for(let q=-12;q<=3;q++){
        const step=p.clone().addScaledVector(dir,q/4);
        assert.ok(!coll.push(step,.35,heightAt(step.x,step.z)+.6),id+' approach');
      }
      const glass=ray(p,dir);
      close(p.distanceTo(glass),1.58,.105);
      const actor=glass.clone().addScaledVector(dir,-.035);
      assert.ok(coll.push(actor,.35,actor.y));
    }
    console.log(id,{standard:base/3,near:full/3});
  }
  const shops=json('chunks/s_-5_19');
  const plan=(t,signMountCm)=>planChunkSigns(shops,{blds:t.coll,shop:t.shop,
    pip:pointInPoly,heightAt,signFaces:signFaces.get(key),signMountCm});
  for(const style of [{},brands]){
    setSignBrands(style);
    const before=plan(original,mounts),after=plan(tile,map.signMountCm[key]);
    for(const [id,site] of sites){
      const names=slots=>slots.map(s=>s[8]).sort();
      const slots=after.filter(([f])=>f[11]===site.door);
      assert.deepEqual(names(slots),names(before.filter(([f])=>f[11]===site.old)));
      assert.ok(slots.length>10&&slots.some(s=>s[6]===2));
      checkShopSigns(id,site.meshes,slots);
    }
  }

  // Compare with and without the high-rise models. Sample the centre and
  // both edges of every nearby street. Preserve every previously walkable
  // point, even on the narrow lane whose kerb is 25 cm from lot 16.
  let count=0;
  for(const {pts,w} of roads)for(let i=2;i<pts.length;i+=2){
    const x=pts[i-2],z=pts[i-1],dx=pts[i]-x,dz=pts[i+1]-z,L=Math.hypot(dx,dz);
    if(!L||Math.min(x,x+dx)>-2180||Math.max(x,x+dx)<-2250||Math.min(z,z+dz)>9670||Math.max(z,z+dz)<9545)continue;
    const n=Math.ceil(L*10);
    for(let t=0;t<=n;t++)for(const f of [0,-w/2,w/2]){
      const a=x+dx*t/n+dz*f/L,b=z+dz*t/n-dx*f/L,y=heightAt(a,b)+1.5;
      const blocked=c=>!!c.push(new Vector3(a,y,b),.35,y);
      assert.equal(blocked(coll),blocked(old),'walkability '+a+', '+b);
      count++;
    }
  }
  assert.ok(count>1000);
  console.log({total,streetSamples:count});

  // Continuous from the centre of Gwanak-ro's east carriageway to 224-gil.
  // Verify the two joins in both directions, both kerbs and the full stair.
  const ribbon=[61,62,64].map(index=>{
    const {pts,c,w}=roads[index];
    assert.equal(c,7);
    assert.equal(w,2.6);
    return Array.from({length:pts.length/2},(_,j)=>[pts[2*j],pts[2*j+1]]).reverse();
  });
  const [west,middle,east]=ribbon;
  assert.deepEqual(west.at(-1),middle[0]);
  assert.deepEqual(east[0],middle.at(-1));
  const route=west.slice(1).concat(middle.slice(1),east.slice(1));
  const endpoints=[route[0],route.at(-1)].map(p=>p.map(v=>Math.round(10*v)));
  assert.deepEqual(endpoints,[[-22392,95966],[-21914,96021]]);
  // Keep half the road width and a further margin off each footprint.
  // At a kerb the centre of a person is 35 cm inside the paving.
  const clip=(x,z,c)=>c.push(new Vector3(x,0,z),.35,heightAt(x,z)+.5);
  let free=0;
  for (let i=1;i<route.length;i++){
    const [a,b]=route[i-1],dx=route[i][0]-a,dz=route[i][1]-b,L=Math.hypot(dx,dz);
    const n=Math.ceil(20*L);
    for(let j=0;j<=n;j++)for(const offset of [-.95,0,.95]){
      const x=a+dx*j/n+dz*offset/L,z=b+dz*j/n-dx*offset/L;
      assert.ok(!clip(x,z,coll),'walking clearance at '+[x,z]);
      free++;
    }
  }
  const entry=lm.get('gwanak-superium-2');
  assert.equal(entry.plat.length,7);
  const stairMeshes=sites.get(entry.id).meshes;
  const down=new Vector3(0,-1,0);
  for(const surface of entry.plat){
    const [a,b,c,d]=surface.pts;
    for(const across of [.08,.5,.92]){
      const center=i=>(a[i]+d[i])*(1-across)/2+(b[i]+c[i])*across/2;
      const x=entry.x+center(0),z=entry.z+center(1),y=entry.y+surface.h;
      const hit=new Raycaster(new Vector3(x,y+.387,z),down,.01,.8).intersectObjects(stairMeshes)[0];
      assert.ok(hit&&Math.abs(hit.point.y-y)<.022,'match tread and walking platform');
      assert.ok(Math.abs(lm.platformAt(x,z,y,.35)-y)<.003);
      assert.ok(y-heightAt(x,z)>.075&&y-heightAt(x,z)<.263,'step out of terrain');
    }
  }
  // Mesh paths can rise above the DEM at bends. Check the actual triangle
  // planes under the nosing, centre and far edge of every step.
  const paving=new BufferGeometry();
  paving.setAttribute('position',new BufferAttribute(tile.road.pos,3));
  paving.setIndex(new BufferAttribute(tile.road.idx,1));
  const pavement=new Mesh(paving,new MeshBasicMaterial({side:DoubleSide}));
  for(const surface of entry.plat){
    const [a,b,c,d]=surface.pts;
    let gap=Infinity,maxGap=-Infinity;
    for(const f of [.01,.17,.5,.84,.99])for(const t of [.01,.2,.5,.8,.99]){
      const at=i=>(a[i]*(1-f)+b[i]*f)*(1-t)+(d[i]*(1-f)+c[i]*f)*t;
      const x=entry.x+at(0),z=entry.z+at(1),y=entry.y+surface.h;
      const origin=new Vector3(x,y+.35,z);
      const hit=new Raycaster(origin,down,.01,1).intersectObject(pavement)[0];
      const base=hit?.point.y??heightAt(x,z);
      gap=Math.min(gap,y-base);
      maxGap=Math.max(maxGap,y-base);
    }
    assert.ok(gap>.02&&maxGap<.17,'visible tread above the sloped path');
  }
  pavement.material.dispose();
  paving.dispose();
  let maxStep=0,distance=0;
  const noop=()=>{};
  const surface=(x,z,y,step)=>Math.max(heightAt(x,z),lm.platformAt(x,z,y,step),coll.surfaceAt(x,z,y,step));
  for(const [hz,run] of [[60,false],[20,true]]){
    const [x,z]=route[0],pos=new Vector3(x,heightAt(x,z),z);
    const st={pos,onGround:true,vy:0,yaw:0,walkPhase:0};
    const person=new Group();
    for(const name of ['la','ra','ll','rl'])person.userData[name]=new Group();
    const keys=new Set(['KeyW']);
    if(run)keys.add('ShiftLeft');
    const {updateWalk}=createWalking([coll,st,{},{},keys,new Vector3()],
      [heightAt,surface,noop,()=>person,noop,noop,noop],{t:[],lsK:[]});
    for(const [a,b] of route.slice(1).concat(route.slice(0,-1).reverse())){
      const left=()=>Math.hypot(a-pos.x,b-pos.z);
      let n=0;
      while(left()>.0001) {
        const {x,y,z}=pos;
        st.camYaw=Math.atan2(x-a,z-b);
        updateWalk(Math.min(1/hz,left()/(run?5:1.4)));
        distance+=Math.hypot(x-pos.x,z-pos.z);
        maxStep=Math.max(maxStep,Math.abs(pos.y-y));
        assert.ok(++n<hz*12 && st.onGround && Math.abs(pos.y-y)<.18,
          'cross the station footway without jumping '+[a,b,pos.x,pos.y,pos.z,n,maxStep]);
      }
    }
  }
  console.log({free,distance,maxStep});

}finally{
  setSignBrands({});
  lm?.dispose();
  restore();
}
