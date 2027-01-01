// A bridge must remain open below, even before the detailed GLB arrives.
// Probe the compressed geometry, both LODs and the same ground collision
// lists used by a person and a vehicle on Namdaemun-ro 7-gil.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Box3,Raycaster,Scene,Vector3} from 'three';
import {inspectGlb} from '../public/contribute/asset-checks.mjs';
import {decodeTerrainOverview} from '../src/chunk-format.js';
import {ChunkCollider} from '../src/streamer.js';
import {heightAt} from '../scripts/bake-props.mjs';
import {WORLD_STATIC} from '../scripts/lib/world-static.mjs';
import {createRealChunkReader} from './helpers/real-chunks.mjs';
import {localLandmarkFiles} from './helpers/landmark-meshes.mjs';

const id='namdaemun-skybridge',read=f=>readFileSync(new URL('../public/'+f,import.meta.url));
const json=p=>JSON.parse(read(p+'.json'));
const bin=p=>Uint8Array.from(read('chunks/'+p+'.bin')).buffer;
const doc=json('data/landmarks-meta');
const meta=doc.meta.filter(m=>m.id===id || m.glb==='models/heroes/'+id+'.glb');
assert.equal(meta.length,1);
const [bridge]=meta;
assert.equal(json('i18n/en')[bridge.name],'Avenuel to Young Plaza Skybridge');
assert.ok(bridge.inline && bridge.far && bridge.approxDims && bridge.approxFacade);
assert.ok(!WORLD_STATIC.heroLandmarks.some(b=>b.id===id));
const stat=inspectGlb(read(bridge.glb));
assert.equal(stat.drawCalls,2);
assert.ok(stat.tris<=3850 && stat.bytes<=89000);
assert.deepEqual(stat.textures.map(t=>[t.w,t.h]),[[256,128]]);
const load=await createRealChunkReader({init:{overview:decodeTerrainOverview(bin('terrain_overview'))}});
const baked=load(0,0,{demBuf:bin('height_0_0'),extraDemBufs:['height_-1_0','height_0_-1','height_-1_-1'].map(bin)});
const coll=new ChunkCollider();
coll.setChunk('0,0',baked.coll);

const restore=localLandmarkFiles(), local=globalThis.fetch;
globalThis.fetch=async f=>(f.url??f)==='data/landmarks-meta.json' ? Response.json({...doc,meta}) : local(f);
let lm;
try{
  const {createLandmarkManager}=await import('../src/landmarks/index.js');
  lm=createLandmarkManager({scene:new Scene(),heightAt,coll,nearScale:()=>.6});
  const e=lm.get(id), {x,z,nearGroup,farMesh}=e;
  assert.ok(Math.hypot(x-322.834,z-295.034)<.01 && Math.abs(heightAt(x,z)-e.demY)<.005);
  assert.equal(e.footprints.length,0);
  const pos=d=>({x:x+d,z});
  const ray=new Raycaster();
  const cast=(g,x,y,z,dy)=>{
    ray.set(new Vector3(x,y,z),new Vector3(0,dy,0));
    return ray.intersectObject(g)[0]?.point.y;
  };
  const far=bridge.near*.6+5;
  function check(g){
    const bounds=new Box3().setFromObject(g,true);
    assert.ok(Math.abs(bounds.min.y-72.90)<.03 && Math.abs(bounds.max.y-76.55)<.03);
    // Seats are measured against the two different wall azimuths. At both
    // ends, the outer strips of the roof must reach the actual corners.
    for(const [u,v] of [[321.28,279.49],[326.38,280.97],[319.16,308.99],[324.52,310.70]]){
      const y=cast(g,u,82,v,-1);
      assert.ok(y>76.42 && y<76.59,'unsupported corner '+[u,v,y]);
    }
    let n=0;
    for(const offset of [-4.5,-1.8,1.8,4.5]){
      const l=Math.hypot(13.6,3.8),dx=13.6/l,dz=3.8/l,r=Math.abs(offset)>3 ? .35 : 1.3;
      for(let i=-30;i<=30;i++){
        const x=322.7+i*.25*dx-offset*dz,z=303.3+i*.25*dz+offset*dx,ground=heightAt(x,z);
        assert.ok(!coll.push({x,z},r,ground+.5),'blocked '+[x,z]);
        assert.equal(lm.platformAt(x,z,ground,2.8),-Infinity);
        assert.equal(lm.platformAt(x,z,Infinity,2.8,true),-Infinity);
        n++;
      }
    }
    assert.equal(n,244);
    // The roof accepts landings. Check real geometry in both directions
    // so a hidden mass, missing soffit or backwards roof cannot pass.
    for(let i=1;i<29;i++){
      const t=i/29;
      for(const side of [-1.6,.3,1.6]){
        const u=323.833-1.998*t+side,v=280.222+29.624*t+.30*side;
        const up=cast(g,u,50,v,1),down=cast(g,u,82,v,-1);
        assert.ok(up>72.88 && up<73.0,'soffit '+[u,v,up]);
        assert.ok(Math.abs(down-lm.platformAt(u,v))<.08,'landing '+[u,v,down]);
      }
    }
  }
  lm.update(pos(far+bridge.pre));
  assert.ok(farMesh.visible && !nearGroup.visible);
  check(farMesh);
  lm.update(pos(0));
  assert.ok(farMesh.visible && !nearGroup.visible);
  await lm.ensureNear(pos(0));
  lm.update(pos(0));
  assert.ok(!farMesh.visible && nearGroup.visible);
  check(nearGroup);
  const panes=nearGroup.children.filter(m=>m.material?.transparent);
  assert.equal(panes.length,1);
  const {material:m}=panes[0];
  assert.ok(m.opacity>.35 && m.opacity<.55 && !m.depthWrite);
  assert.ok(m.map && m.emissiveMap && m.map.channel===0 && m.emissiveMap.channel===1);
  // Crossing the centre strip sees one sheet, even from the reverse angle.
  for(const s of [-1,1]){
    const a=new Vector3(x+6*s,74.7,z+1.35+1.8*s);
    ray.set(a,new Vector3(-s,0,-.30*s).normalize());
    const hits=ray.intersectObject(nearGroup);
    assert.equal(hits.length,1,'overdraw or opaque backing');
    assert.equal(hits[0].object,panes[0]);
  }
  for(const [id,k] of [['noon',0],['sunset',.55],['night',1]]){
    lm.setTod({id});
    assert.ok(Math.abs(m.emissiveIntensity-bridge.emissiveNight*k)<1e-5);
  }
  lm.setCutaway(true);lm.setCutaway(false);
  assert.equal(m.opacity,.44);
  lm.update(pos(far));
  assert.ok(farMesh.visible && !nearGroup.visible);
  console.log(id,stat.tris,'triangles,',stat.bytes,'bytes, near and far clear at 244 points');
}finally{
  lm?.dispose(); restore();
}
