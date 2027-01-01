// Regression at the actual Myeongdong parcel. Decode the post-watermark
// mesh, the city worker and the collision data used by the landmark loader.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Raycaster, Scene, Vector3 } from 'three';
import sharp from 'sharp';
import { ChunkCollider, pointInPoly, sampleTri } from '../src/streamer.js';
import { decodeHLOD, decodeTerrainOverview, decodeTerrainTile } from '../src/chunk-format.js';
import { planChunkSigns } from '../src/signs.js';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { inspectGlb } from '../public/contribute/asset-checks.mjs';
import { heightAt } from '../scripts/bake-props.mjs';
import { squareSite } from '../scripts/gen-noon-square.mjs';
import { landmarkMeshes, localLandmarkFiles } from './helpers/landmark-meshes.mjs';
import '../scripts/lib/world-static.mjs';

const read=file=>readFileSync(new URL('../public/'+file,import.meta.url));
const bin=file=>Uint8Array.from(read('chunks/'+file+'.bin')).buffer;
const {x,z,p,dem,high,low}=squareSite();
const id='myeongdong-noon-square', path='models/heroes/'+id+'.glb';
const data=JSON.parse(read('data/landmarks-meta.json'));
const entries=data.meta.filter(m=>m.id===id || m.name==='눈스퀘어' || m.glb===path);
assert.equal(entries.length,1);
const [hero]=entries;
assert.ok(hero.inline && hero.walkableRoof && hero.approxDims && hero.far);
const world=JSON.parse(read('data/world-static.json'));
assert.ok(!world.heroLandmarks.some(m=>m.id===id));
assert.ok(Math.abs(world.landmarkDemY[id]-dem)<.001);
const proxy=decodeHLOD(bin('hlod')).filter(o=>Math.hypot(o.cx-x,o.cz-z)<.01);
assert.equal(proxy.length,1);
assert.ok(Math.abs(proxy[0].h-29.6)<.01);
assert.ok(data.farShapes[id].some(b=>b[0]==='b' && Math.abs(b[2]+b[5]-high)<.01 && b[4]>61));
// Standalone HLOD is built against the overview before a 10 m tile arrives.
// Test both elevation sources. A west-side infill is beyond the HLOD edge.
const overview=decodeTerrainOverview(bin('terrain_overview'));
const coarse=(u,v)=>sampleTri(overview.heights,overview.nx,overview.nz,overview.x0,overview.z0,
  overview.cell,u,v,overview.cover);
const [lod]=proxy;
const tiers=data.farShapes[id];
const infill=tiers.find(b=>x+b[1]<lod.cx-lod.w/2);
assert.ok(infill && x+infill[1]+infill[4]/2>lod.cx-lod.w/2);
for(const ground of [coarse,heightAt]){
  const support=ground(lod.cx,lod.cz)+lod.h;
  for(const b of tiers)if(b!==infill){
    assert.ok(dem+b[2]<support-.1 && b[2]<low-.1,'floating upper tier');
  }
  for(const i of [-1,0,1])for(const j of [-1,0,1]){
    const u=x+infill[1]+i*infill[4]/2,v=z+infill[3]+j*infill[6]/2;
    assert.ok(dem+infill[2]<ground(u,v)-.1,'floating west wing');
  }
}
const restore=localLandmarkFiles();
const {createLandmarkManager}=await import('../src/landmarks/index.js');
const coll=new ChunkCollider();
const lm=createLandmarkManager({scene:new Scene(),coll});
restore();
const entry=lm.get(id);
assert.ok(Math.hypot(entry.x-x,entry.z-z,entry.y-dem)<.003);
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
send({type:'init',overview,
  tables:WORKER_TABLES,grid:JSON.parse(read('chunks/manifest.json')).grid});
const near=send({type:'build',lod:'near',buffer:bin('c_0_0'),demBuf:bin('height_0_0'),
  extraDemBufs:['height_-1_0','height_0_-1','height_-1_-1'].map(bin)});
coll.setChunk('0,0',near.coll);
// The worker packs parapet segments into a list of independent quads.
// Its concatenated vertices are not an additional building polygon.
const mass=near.coll.filter(b=>!b.in&&b.pts&&pointInPoly(x,z,b.pts));
assert.equal(mass.length,1);
const [body]=mass;
assert.ok(Math.abs(body.top-dem-low)<.005);
assert.deepEqual(Array.from(body.pts),p.flat());
for(const v of entry.footprints){
  if(v===entry.footprints[0])continue;
  assert.ok(pointInPoly((v.x0+v.x1)/2,(v.z0+v.z1)/2,body.pts));
}
// A pedestrian one step outside the parcel must never collide with the hero.
for(const [a,b] of [[389.45,327],[389.57,338],[389.66,353],[398,323.9],[420,323.91],[429.4,359.5]])
  for(const f of entry.footprints)assert.ok(a<f.x0||a>f.x1||b<f.z0||b>f.z1||!pointInPoly(a,b,f.pts));

const raw=read(path),stats=inspectGlb(raw),meshes=await landmarkMeshes(hero);
assert.ok(stats.drawCalls===2 && stats.tris<15500 && stats.bytes<=192*1024);
assert.deepEqual(stats.textures.map(t=>[t.w,t.h]),[[512,512]]);
assert.equal(meshes.length,2);
const origin=(u,h,v)=>new Vector3(u-x,h,v-z);
const ray=(o,d)=>new Raycaster(o,d).intersectObjects(meshes,false)[0];
// Both a low garden path and the original high roof remain landable.
for(const [u,v,h] of [[398.1,338,low],[401,338,low],[407.2,341.2,low],[440,341,high],[453,347,high],
  [406.1,354,low+3.385],[407.96,341,high],[409.8,341,high+1.12],
  [418,329.33,high+2.13],[413,329.33,high+2.13],[414,345.23,high+2.13],[444,348.53,high+2.13]]){
  const y=coll.roofAt(u,v,Infinity);
  assert.ok(Math.abs(y-dem-h)<.01,'support at '+[u,v]+' got '+(y-dem));
  const roof=ray(origin(u,high+10,v),new Vector3(0,-1,0));
  assert.ok(roof && Math.abs(roof.point.y-h)<.06,'roof at '+[u,v]);
}

const signs=planChunkSigns(JSON.parse(read('chunks/s_0_0.json')),
  {blds:near.coll,shop:near.shop,pip:pointInPoly,heightAt,maxSigns:1200})
  .filter(([f,t])=>pointInPoly(f[0]+t*f[8]-f[6]*.5,f[1]+t*f[9]-f[7]*.5,body.pts));
assert.ok(signs.length>=6 && signs.some(row=>row[8]==='CGV 명동'));
for(const [f,t,w,,lo,hi] of signs){
  const dir=new Vector3(-f[6],0,-f[7]);
  for(const a of [t-w,t,t+w])for(const h of [lo,hi]){
    const o=origin(f[0]+f[8]*a+f[6]*2,h-dem,f[1]+f[9]*a+f[7]*2);
    const hit=ray(o,dir);
    assert.ok(!hit || hit.distance>2.03,'shop sign obstructed');
  }
}
const neighbours=near.coll.filter(b=>b!==body && !b.in && b.pts && b.x1>=387 && b.x0<=481 && b.z1>=321 && b.z0<=363);
const pos=new Vector3();
let clearance=Infinity;
const local=decodeTerrainTile(bin('height_0_0'));
const ground=(u,v)=>sampleTri(local.heights,local.n,local.n,local.x0,local.z0,local.cell,u,v,local.cover);
const paving=[];
let area=0;
for(const m of meshes){
  const attr=m.geometry.getAttribute('position');
  const uv=m.geometry.getAttribute('uv'),idx=m.geometry.index;
  const floor=i=>uv && uv.getX(i)*512>193 && uv.getY(i)*512>481;
  assert.ok(!m.material.transparent);
  for(let i=0;i<attr.count;i++){
    pos.fromBufferAttribute(attr,i).applyMatrix4(m.matrixWorld);
    assert.ok(Math.hypot(pos.x,pos.z)<hero.r);
    if(floor(i)){
      const u=pos.x+x,v=pos.z+z;
      assert.ok(u>375.54 && u<433.9 && v>320.27 && v<359.81);
      assert.ok(Math.abs(uv.getX(i)*512-224)<6.01 && Math.abs(uv.getY(i)*512-496)<3.01,
        'paving needs its own mip guard');
      assert.ok(!pointInPoly(u,v,body.pts));
      assert.ok(Math.abs(pos.y+dem-ground(u,v)-.045)<.002,'paving contact');
    }else if(pos.y<low-.25)clearance=Math.min(clearance,pos.y+dem-heightAt(pos.x+x,pos.z+z));
    for(const b of neighbours)if(pos.y+dem<b.top){
      assert.ok(!pointInPoly(pos.x+x,pos.z+z,b.pts),'adjacent mass');
    }
  }
  for(let j=0;j<idx.count;j+=3){
    const tri=[0,1,2].map(k=>idx.getX(j+k));
    if(!tri.some(floor))continue;
    assert.ok(tri.every(floor));
    const pts=tri.map(i=>new Vector3().fromBufferAttribute(attr,i).applyMatrix4(m.matrixWorld)
      .add(new Vector3(x,dem,z)));
    const c=pts.reduce((p,q)=>p.add(q),new Vector3()).divideScalar(3);
    assert.ok(Math.abs(c.y-ground(c.x,c.z)-.045)<.002,'triangle left the DEM');
    const [a,b,d]=pts;
    const projection=(b.z-a.z)*(d.x-a.x)-(d.z-a.z)*(b.x-a.x);
    assert.ok(projection>0);
    area+=projection*.5;
    paving.push(pts);
  }
}

assert.ok(clearance>3.9,'missing headroom '+clearance);
assert.ok(paving.length>0 && paving.length<=150);
assert.ok(area>535 && area<545,'forecourt area '+area);
// Reject overlap with the asphalt, crossings or tactile strip. The C6
// pedestrian ribbon itself can overlap our edge, and must stay above it.
const {pos:road,idx,uv:street,detail}=near.road;
function overlaps(a,b){
  for(const tri of [a,b])for(let i=0;i<3;i++){
    const p=tri[i],q=tri[(i+1)%3];
    const project=o=>(q.x-p.x)*o.z-(q.z-p.z)*o.x;
    const u=a.map(project),v=b.map(project);
    if(Math.max(...u)<Math.min(...v) || Math.max(...v)<Math.min(...u))return false;
  }
  return true;
}
for(let i=0;i<idx.length;i+=3){
  const a=idx[i],b=idx[i+1],c=idx[i+2];
  if(detail[a]<1 || (detail[a]===1 && [a,b,c].every(k=>street[k*2]>=2)))continue;
  const tri=[a,b,c].map(k=>new Vector3().fromArray(road,k*3));
  if(tri.every(p=>p.x<375)||tri.every(p=>p.z<320)||tri.every(p=>p.x>434)||tri.every(p=>p.z>360))continue;
  for(const t of paving)assert.ok(!overlaps(tri,t),'road markings covered');
}
for(const [u,v] of [[379,326],[381,331],[387,349],[389,356],[396,323],[425,323]]){
  const hit=ray(origin(u,ground(u,v)-dem+2,v),new Vector3(0,-1,0));
  assert.ok(hit && Math.abs(hit.distance-1.955)<.002);
}

// Ray-sample the real day and emission UVs. A cold cornice, warm blades,
// the lit corner installation and a deep dark upper bay must stay separate.
const glass=meshes.find(m=>m.material.emissiveMap);
assert.equal(glass.material.map.source,glass.material.emissiveMap.source);
assert.equal(glass.material.emissiveMap.channel,1);
const end=20+raw.readUInt32LE(12);
const json=JSON.parse(raw.subarray(20,end).toString());
const view=json.bufferViews[json.images[0].bufferView];
const start=end+8+(view.byteOffset||0);
const pixels=await sharp(raw.subarray(start,start+view.byteLength)).removeAlpha().raw().toBuffer();
// Sample the actual compressed emission texels including the 32px mip cell.
for(let j=480;j<512;j++)for(let i=448;i<512;i++){
  const k=3*(j*512+i);
  assert.ok(pixels[k]>=25 && pixels[k]<67 && pixels[k+1]>=23 && pixels[k+1]<67 &&
    pixels[k+2]>=29 && pixels[k+2]<78,'pavement brightness');
}
function sample(h,v){
  const hit=ray(origin(387,h,v),new Vector3(1,0,0));
  assert.ok(hit && hit.object===glass && hit.uv.x<.5 && Math.abs(hit.uv1.x-hit.uv.x-.5)<.001);
  const i=3*(Math.floor(hit.uv1.y*512)*512+Math.floor(hit.uv1.x*512));
  return Array.from(pixels.subarray(i,i+3));
}
const cold=sample(low+.608,327.5),gold=sample(5.7,332.14),red=sample(8.72,325.39),dark=sample(23.1,326.8);
assert.ok(cold[2]>205 && cold[0]<110);
assert.ok(gold[0]>135 && gold[0]>gold[2]+26);
assert.ok(red[0]>148 && red[0]>red[1]*1.85);
assert.ok(dark[0]+dark[1]+dark[2]<212);
console.log('NOON SQUARE',signs.length,'shop signs clear',clearance,'headroom, roofs',low+dem,high+dem,
  'forecourt',area.toFixed(1),'m²',paving.length,'triangles','cold / gold / red / dark',
  cold,gold,red,dark,'draws/tris/bytes',stats.drawCalls,stats.tris,stats.bytes);
