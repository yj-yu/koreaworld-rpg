// One public building, tested against the live worker, GLB loader, height
// field and pedestrian collision, including the narrow west entrance path.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Box3, Raycaster, Scene, Vector3 } from 'three';
import { validateBytes } from 'gltf-validator';
import { PNG } from 'pngjs';
import { localLandmarkFiles } from './helpers/landmark-meshes.mjs';
import { verifyGlbBuffer } from '../scripts/lib/glb-watermark.mjs';
import { fit, id, plan, world, ground, X, Y, Z } from '../scripts/fit-korean-history-museum.mjs';
import { setLandmarkDemY, setSeoulHeroLandmarks } from '../src/districts.js';
import { decodeChunk, decodeTerrainOverview, ROOF_PALETTE } from '../src/chunk-format.js';
import { loadWorkerData } from '../src/worker-init-data.js';
import { ChunkCollider, pointInPoly } from '../src/streamer.js';
import { planChunkSigns } from '../src/signs.js';

const read=f=>readFileSync(new URL('../public/'+f,import.meta.url));
const json=f=>JSON.parse(read(f+'.json'));
const bytes=f=>Uint8Array.from(read('chunks/'+f+'.bin')).buffer;
assert.deepEqual(fit(),[]);
const catalog=json('data/landmarks-meta'), data=json('data/world-static');
const matches=catalog.meta.filter(m=>m.id===id||m.name==='대한민국역사박물관');
assert.equal(matches.length,1);
const [m]=matches;
assert.ok(m.inline && m.approxDims && m.approxFacade && !m.far);
assert.equal(json('i18n/en')[m.name],'National Museum of Korean Contemporary History');
assert.equal(data.landmarkDemY[id],Y);
assert.ok(!data.heroLandmarks.some(q=>q.id===id||q.name===m.name));
const buf=read(m.glb);
assert.ok(buf.length<200000 && verifyGlbBuffer(buf).passed);
const {issues}=await validateBytes(buf);
assert.equal(issues.numWarnings+issues.numErrors,0);
const end=20+buf.readUInt32LE(12), model=JSON.parse(buf.toString('utf8',20,end));
assert.ok(model.extensionsRequired.includes('EXT_meshopt_compression'));
const calls=model.meshes.flatMap(o=>o.primitives);
const triangles=calls.reduce((n,p)=>n+model.accessors[p.indices].count/3,0);
assert.ok(calls.length===2 && triangles<8000);
const lit=model.materials.find(v=>v.emissiveTexture);
assert.ok(lit.extras.receiveShadow && model.images.length===2);
const images=[lit.pbrMetallicRoughness.baseColorTexture,lit.emissiveTexture].map(t=>{
  const v=model.bufferViews[model.images[model.textures[t.index].source].bufferView];
  const start=end+8+v.byteOffset;
  const p=PNG.sync.read(buf.subarray(start,start+v.byteLength));
  assert.deepEqual([p.width,p.height],[1024,1024]);
  return (x,y)=>[...p.data.subarray(4*(1024*y+x),4*(1024*y+x)+3)];
});
for(const rgb of images) {
  assert.ok(rgb(735,66)[0]>220 && rgb(635,16)[0]<100,'moon and sky');
  assert.ok(rgb(435,121)[1]>rgb(435,121)[0],'cool ridge');
}
const [day,night]=images;
assert.ok(day(106,290)[0]>180 && night(106,290)[2]>night(106,290)[0]);
assert.ok(night(27,694)[0]>night(27,694)[2],'warm lobby');

const coll=new ChunkCollider();
const tile='-1_-2', key='-1,-2', c=decodeChunk(bytes('c_'+tile)), host=c.buildings[90];
const same=b=>host.pts.join()===b.pts.join();
const path=c.roads[60];
assert.deepEqual([path.c,path.w],[7,2.6]);
const old={fetch:globalThis.fetch,self:globalThis.self};
let built;
try {
  globalThis.fetch=async f=>new Response(read(f));
  const {tables,bldgColors,signFaces,treeClear}=await loadWorkerData(p=>p);
  globalThis.self={postMessage:r=>{built=r;},location:{href:new URL('../src/chunk-worker.js',import.meta.url).href}};
  await import('../src/chunk-worker.js');
  self.onmessage({data:{type:'init',tables,bldgColors,treeClear,
    overview:decodeTerrainOverview(bytes('terrain_overview')),roofPalette:ROOF_PALETTE}});
  self.onmessage({data:{type:'build',lod:'near',buffer:bytes('c_'+tile),
    demBuf:bytes('height_-1_-1'),extraDemBufs:[bytes('height_0_-1')]}});
  assert.equal(built.type,'built',built.message);
  const occupants=built.coll.filter(same);
  assert.equal(occupants.length,1);
  assert.ok(Math.abs(occupants[0].top-Y-plan.roof)<.001);
  coll.setChunk(key,built.coll,built.bounds);
  coll.setRoad(key,built.road,built.roadSegs);
  for(const maxSigns of [400,1200]) {
    const signs=planChunkSigns(json('chunks/s_'+tile),{blds:built.coll,shop:built.shop,pip:pointInPoly,
      heightAt:ground,maxSigns,signFaces:signFaces.get(key)});
    assert.ok(signs.length>0 && !signs.some(([f])=>same(f[11])),'review changed sign ownership');
  }
  const fixtures=json('chunks/bake_-1_-1').filter(([i,x,y,z])=>
    x>-20&&x< -15&&Math.abs(z+855.5)<.33&&Math.abs(y-37.3)<.17);
  assert.deepEqual(fixtures.map(([i])=>json('data/rooftop-props-meta').files[i]),['building-glass-canopy']);
} finally {
  Object.assign(globalThis,old);
}

setLandmarkDemY(data.landmarkDemY);
setSeoulHeroLandmarks(data.heroLandmarks);
const restore=localLandmarkFiles();
const serve=globalThis.fetch;
globalThis.fetch=async r=>(r.url??r)==='data/landmarks-meta.json'?Response.json({...catalog,meta:matches}):serve(r);
try {
  const { createLandmarkManager }=await import('../src/landmarks/index.js');
  for (const scale of [1,.6]) {
    const lm=createLandmarkManager({scene:new Scene(),heightAt:ground,coll,nearScale:()=>scale});
    const e=lm.get(id), face={x:-104,z:-825};
    assert.ok(Math.hypot(e.x-X,e.z-Z)<.001 && !e.farMesh);
    await lm.ensureNear(face);
    lm.update(face);
    const group=e.nearGroup;
    assert.ok(group.visible && group.children.length===2);
    group.updateMatrixWorld(true);
    const bounds=new Box3().setFromObject(group,true);
    assert.ok(Math.abs(bounds.max.y-Y-m.h)<.01);
    const glass=group.children.find(o=>o.material.emissiveMap);
    assert.ok(glass.castShadow && glass.receiveShadow && !glass.material.transparent);
    for(const [time,factor] of [['night',1],['sunset',.55],['noon',0]]) {
      lm.setTod({id:time});
      assert.ok(Math.abs(glass.material.emissiveIntensity-factor*m.emissiveNight)<.001);
    }
    const ray=new Raycaster();
    const probe=([x,z],y,[tx,tz],h)=>{
      ray.set(new Vector3(x,Y+y,z),new Vector3(tx-x,h-y,tz-z).normalize());
      ray.far=Math.hypot(tx-x,h-y,tz-z);
      return ray.intersectObjects(group.children,false)[0];
    };
    // Faces at 90 degrees must share the luminous layer and a rounded corner.
    const front=(u,h)=>probe(world(u,4),h,world(u,-.01),h);
    for(let i=1;i<=52;i++) {
      const hit=front(i,21.35);
      assert.ok(hit?.object===glass && Math.abs(hit.distance-3.177)<.008);
    }
    for(let d=-14;d<0;d+=2) {
      const hit=probe(world(-4,d),21.35,world(.01,d),21.35);
      assert.ok(hit?.object===glass && Math.abs(hit.distance-3.177)<.008);
    }
    const bend=probe(world(-2,2),21.35,world(1,-1),21.35);
    assert.ok(bend?.object===glass && bend.distance>2.25 && bend.distance<2.36);
    assert.ok(front(41.1,4.4).distance<1.15 && front(41.1,2.06).distance>3.77);
    // Walk the centre and edges of the original 2.6 m footway right up
    // to the sliding doors. Do not turn the canopy into a solid obstruction.
    const [x0,z0,x1,z1]=path.pts;
    for(const offset of [-1.2,0,1.2]) for(let i=0;i<=68;i++) {
      const x=x0+(x1-x0)*i/68,z=z0+(z1-z0)*i/68+offset,y=ground(x,z);
      assert.equal(lm.platformAt(x,z,y,.6),-Infinity);
      assert.ok(!coll.push({x,z},.4,y+1));
    }
    // Compare each tread's simulated foot height to the decoded, marked GLB.
    for(const u of [3.8,9.6]){
      let prev=ground(...world(u,2.1));
      const s=plan.steps;
      for(let i=0;i<s.count;i++) {
        const p=world(u,s.back+s.tread*(s.count-i-.5));
        const y=lm.platformAt(...p,prev,.38);
        assert.ok(y>prev && y-prev<.36 && Math.abs(probe(p,2,p,-1).point.y-y)<.005);
        assert.ok(!coll.push({x:p[0],z:p[1]},.4,y+1));
        prev=y;
      }
    }
    for(const [u,d,h] of [[6.8,1,2],[41.4,2.91,4.5],[41,-10,34]]) {
      const [x,z]=world(u,d);
      assert.ok(coll.push({x,z},.4,Y+h)?.b._landmark);
    }
    lm.update({x:X+scale*m.near+1,z:Z});
    assert.ok(!group.visible);
    lm.dispose();
  }
} finally {
  restore();
}
console.log('Korean history museum',buf.length,'bytes',triangles,'triangles, two draws, two LOD scales');
