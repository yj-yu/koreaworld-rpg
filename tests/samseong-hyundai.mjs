// The Trade Center store remains a single occupied map building. Exercise
// the same near loader, original rooftop and narrow sign returns as the game.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { Box3, DoubleSide, Raycaster, Scene, Vector3 } from 'three';
import { decodeChunk, decodeHLOD, decodeTerrainOverview, decodeTerrainTile } from '../src/chunk-format.js';
import { minAreaRect } from '../src/footprint-metrics.js';
import { planChunkSigns } from '../src/signs.js';
import { ChunkCollider, pointInPoly, sampleTri } from '../src/streamer.js';
import { WORLD_STATIC } from '../scripts/lib/world-static.mjs';
import { localLandmarkFiles } from './helpers/landmark-meshes.mjs';
import { createRealChunkReader } from './helpers/real-chunks.mjs';

const id='samseong-hyundai', name='현대백화점 무역센터점';
const bytes=p=>readFileSync('public/'+p);
const json=p=>JSON.parse(bytes(p+'.json'));
const file=p=>Uint8Array.from(bytes('chunks/'+p+'.bin')).buffer;
const raw=file('c_14_12'), {buildings,roads}=decodeChunk(raw), store=buildings[50];
const {cx:x,cz:z}=minAreaRect(store.pts);
const distance=(a,b)=>Math.hypot(a-x,b-z);
assert.ok(store.pts.length===78 && Math.abs(store.h-63.2)<.001 && distance(7215.624,6422.497)<.005);
const proxies=decodeHLOD(file('hlod')).filter(b=>distance(b.cx,b.cz)<18);
assert.ok(proxies.length===1 && Math.abs(proxies[0].h-store.h)<.01);
const inst=bytes('data/arch-inst/14_12.bin');
assert.equal(inst.toString('hex',16,48),createHash('sha256').update(new Uint8Array(raw)).digest('hex'));
for(let j=0;j<inst.readUInt16LE(12);j++) assert.notEqual(inst.readUInt16LE(48+j*28+26),50);
const doc=json('data/landmarks-meta');
const matches=doc.meta.filter(m=>m.id===id || m.name===name || m.glb==='models/heroes/'+id+'.glb');
assert.equal(matches.length,1);
const [site]=matches;
assert.ok(site.inline && !site.far && !site.coll.length && !doc.farShapes[id]);
assert.ok(Math.abs(site.h-store.h)<.01 && site.approxDims && site.approxFacade);
assert.ok(!WORLD_STATIC.heroLandmarks.some(m=>m.id===id||m.name===name));
assert.ok(!json('data/tower-names').some(([u,v])=>distance(u,v)<47));
assert.ok(json('i18n/en')[name]);

const overview=decodeTerrainOverview(file('terrain_overview'));
const read=await createRealChunkReader({init:{overview},variant:'samseong-hyundai'});
const tile=file('height_7_6'), t=decodeTerrainTile(tile);
const ground=(a,b)=>sampleTri(t.heights,t.n,t.n,t.x0,t.z0,t.cell,a,b,t.cover);
const chunk=read(14,12,{demBuf:tile,extraDemBufs:['height_6_6','height_7_5','height_6_5'].map(file)});
const coll=new ChunkCollider();
coll.setChunk('14,12',chunk.coll);
const signs=planChunkSigns(json('chunks/s_14_12'),
  {blds:chunk.coll,heightAt:ground,pip:pointInPoly,maxSigns:1200})
  .filter(([f])=>pointInPoly(x,z,f[11].pts));
const restore=localLandmarkFiles();
let lm;
try {
  const fetchFile=globalThis.fetch;
  globalThis.fetch=async u=>u==='data/landmarks-meta.json'
    ? Response.json({...doc,meta:matches}) : fetchFile(u);
  const {createLandmarkManager}=await import('../src/landmarks/index.js');
  lm=createLandmarkManager({scene:new Scene(),coll,heightAt:ground,nearScale:()=>.6});
  const e=lm.get(id);
  assert.ok(distance(e.x,e.z)<.005 && Math.abs(e.demY-ground(x,z))<.005);
  assert.ok(!e.farMesh && !e.footprints.length);
  const pos=d=>({x:x+d,z});
  const visible=(d,state)=>{lm.update(pos(d));assert.equal(e.nearGroup.visible,state);};
  visible(site.near*.6+site.pre+10,false);
  visible(0,false);
  await lm.ensureNear(pos(0));
  visible(0,true);
  visible(site.near*.6+1,false);
  visible(371,true); // Yeongdong-daero view past the hotel on low spec
  visible(0,true);
  const meshes=e.nearGroup.children.filter(m=>m.isMesh);
  const tris=meshes.reduce((n,m)=>n+m.geometry.index.count/3,0);
  const glb=bytes(site.glb);
  assert.ok(tris>5000 && tris<18000 && meshes.length<=3 && glb.length<580*1024);
  const header=JSON.parse(glb.subarray(20,20+glb.readUInt32LE(12)));
  assert.equal(header.images.length,2);
  for(const image of header.images) {
    assert.equal(image.mimeType,'image/png');
    const start=28+glb.readUInt32LE(12)+(header.bufferViews[image.bufferView].byteOffset||0);
    assert.deepEqual([glb.readUInt32BE(start+16),glb.readUInt32BE(start+20)],[512,512]);
  }
  const glow=meshes.filter(m=>m.material.emissiveMap);
  assert.equal(glow.length,1);
  for(const [tod,gain] of [['noon',0],['sunset',.55],['night',1]]) {
    lm.setTod({id:tod});
    assert.ok(Math.abs(glow[0].material.emissiveIntensity-site.emissiveNight*gain)<1e-5);
  }
  const bounds=new Box3().setFromObject(e.nearGroup,true);
  assert.ok(bounds.min.y<e.y-.9 && Math.abs(bounds.max.y-e.y-62.98)<.03);
  const c=.913119319846263,s=-.4076924180353345;
  const at=(u,h,v)=>new Vector3(x+u*c-v*s,e.y+h,z+u*s+v*c);
  const hit=(p,q)=>{
    const d=q.clone().sub(p);
    return new Raycaster(p,d.clone().normalize(),0,d.length()).intersectObjects(meshes,false)[0];
  };
  // The large screen folds around the SE corner. All three visible faces
  // should pick up their own patches of the illuminated gallery atlas.
  const led=(p,q,d)=>{
    const h=hit(p,q);
    assert.ok(h?.object===glow[0] && Math.abs(h.distance-d)<.035);
    return h;
  };
  const a=led(at(23,40,40),at(23,40,30),7.03);
  const b=led(at(40,40,16),at(27,40,16),5.96);
  const inset=led(at(-12,30,40),at(-12,30,29),8.167);
  assert.ok(a.uv.distanceTo(b.uv)>.2 && a.uv.distanceTo(inset.uv)>.3);
  assert.ok(Math.abs(a.normal.dot(b.normal))>.99,
    'the two illuminated faces share their daylight response');
  for(const m of meshes)m.material.side=DoubleSide;
  assert.equal(signs.filter(t=>t[6]===1).length,6);
  assert.equal(signs.filter(t=>t[6]===5).length,2);
  for(const [f,t,w,,lo,hi,floor,,label] of signs) {
    const blade=floor===5;
    for(const d of [-.7,0,.7]) {
      const u=f[0]+f[8]*t,v=f[1]+f[9]*t;
      // One first-floor panel and its blade face a concave reveal.
      const eye=label==='애월감성' ? at(-16.86,1.4,32) :
        new Vector3(u+f[6]*6+f[8]*3,ground(u,v)+1.68,v+f[7]*6+f[9]*3);
      const along=blade ? (label==='애월감성'?-.039:.039) : d*w;
      const depth=blade ? .43+d*.3 : .143;
      const target=new Vector3(u+f[6]*depth+f[8]*along,(lo+hi)*.5,v+f[7]*depth+f[9]*along);
      assert.ok(!hit(eye,target),'tenant sign covered '+label+' '+floor);
    }
  }
  for(const u of [-18,-3,14])for(const v of [-18,-2,19]) {
    const p=at(u,0,v);
    assert.ok(Math.abs(coll.roofAt(p.x,p.z,Infinity)-93.43)<.04);
  }
  assert.ok(Math.abs(roads[9].w-5.2)<.01);
  for(const [u,v] of [[-34,12],[34,12],[-52.4,7],[37.68,35.99],[86,37],
    ...Array.from({length:65},(_,i)=>[i-32,31.86])]) {
    const p=at(u,0,v);
    p.y=ground(p.x,p.z);
    const original=p.clone();
    coll.push(p,.4,p.y+.5);
    assert.ok(p.distanceTo(original)<.001 && !hit(p,p.clone().add(new Vector3(0,3,0))),
      'keep the walk and drop-off clear '+[u,v]);
  }
  console.log(id,meshes.length,'draws',tris,'triangles',glb.length,'bytes',signs.length,'signs');
} finally {
  lm?.dispose();
  restore();
}
