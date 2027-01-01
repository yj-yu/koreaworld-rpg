// Compare the dressed hotel against the actual chunk, including the worker
// doors and all signs, and not just against a second copy of the generator.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Raycaster, Scene, Vector3 } from 'three';
import { createHash } from 'node:crypto';
import { centerpointSite } from '../scripts/lib/centerpoint-site.mjs';
import { retailMesh } from '../scripts/lib/myeong-retail.mjs';
import { inspectGlb } from '../public/contribute/asset-checks.mjs';
import { landmarkMeshes, localLandmarkFiles } from './helpers/landmark-meshes.mjs';
import { decodeChunk, decodeTerrainOverview, decodeHLOD } from '../src/chunk-format.js';
import { ChunkCollider, pointInPoly } from '../src/streamer.js';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { planChunkSigns } from '../src/signs.js';
import { heightAt } from '../scripts/bake-props.mjs';
import '../scripts/lib/world-static.mjs';

const read=p=>readFileSync(new URL('../public/'+p,import.meta.url));
const bin=p=>Uint8Array.from(read('chunks/'+p+'.bin')).buffer;
const id='centerpoint-myeongdong',path='models/heroes/'+id+'.glb';
const {p,x,z,high,dem}=centerpointSite();
const {meta,farShapes}=JSON.parse(read('data/landmarks-meta.json'));
const candidates=meta.filter(m=>m.id===id||m.glb===path);
assert.equal(candidates.length,1);
const [hero]=candidates;
assert.ok(hero.inline && !hero.far && hero.approxDims && !farShapes[id]);
assert.ok(!JSON.parse(read('data/world-static.json')).heroLandmarks.some(m=>m.id===id));
const distant=decodeHLOD(bin('hlod')).filter(h=>Math.hypot(h.cx-x,h.cz-z)<.012);
assert.equal(distant.length,1);
assert.equal(distant[0].h,90);
const {buildings}=decodeChunk(bin('c_0_0'));
assert.equal(buildings[8].h,90);
const digest=b=>createHash('sha256').update(b).digest('hex');
for(const [i,hash] of [
  [10,'771b4c3922a345b58558f890633cfeb7603032ec4c71b78e4155d0743db4afe8'],
  [12,'b573b53df0fa74393b8b0be1316cee9b7982f86ed76b7b15bb4c38ed3174f872'],
])assert.equal(digest(JSON.stringify(buildings[i])),hash,'neighbour '+i);
const hash=digest(read('chunks/c_0_0.bin'));
assert.equal(JSON.parse(read('data/arch-map/index.json')).chunks['c_0_0.bin'].chunkSha256,hash);
assert.equal(read('data/arch-inst/0_0.bin').toString('hex',16,48),hash);
const world=JSON.parse(read('chunks/manifest.json'));
assert.equal(world.hlod.bytes,bin('hlod').byteLength);
assert.equal(world.hlod.blocks,decodeHLOD(bin('hlod')).length);
const rows=JSON.parse(read('chunks/s_0_0.json'));
assert.equal(world.chunks['0,0'].s,rows.length);
assert.equal(rows.filter(r=>r[4]==='Apple 명동').length,1);
assert.ok(rows.every(([u,v,,,n])=>n!=='KB국민은행'||u!==415.1||v!==198.7));
for(const unitsPerMetre of [0,-1,NaN,Infinity,350.2])
  assert.throws(()=>retailMesh(id,x,z,{unitsPerMetre}),/units per metre/);
const stats=inspectGlb(read(path)),meshes=await landmarkMeshes(hero);
assert.equal(stats.drawCalls,2);
assert.ok(stats.tris<=5500 && stats.bytes<110*1024);
assert.deepEqual(stats.textures.map(t=>[t.w,t.h]),[[512,256]]);
const restore=localLandmarkFiles();
const {createLandmarkManager}=await import('../src/landmarks/index.js');
const coll=new ChunkCollider();
const lm=createLandmarkManager({scene:new Scene(),coll});
restore();
const entry=lm.get(id);
assert.ok(Math.hypot(entry.x-x,entry.z-z,entry.y-dem)<.004);
assert.equal(entry.footprints.length,0);

const url=new URL('../src/chunk-worker.js',import.meta.url);
let result;
globalThis.self={postMessage:m=>{result=m;},location:{href:url.href}};
await import(url.href);
function send(data){
  self.onmessage({data});
  assert.notEqual(result.type,'error',result.message);
  return result;
}
send({type:'init',overview:decodeTerrainOverview(bin('terrain_overview')),
  tables:WORKER_TABLES,grid:JSON.parse(read('chunks/manifest.json')).grid});
const baked=send({type:'build',lod:'near',buffer:bin('c_0_0'),demBuf:bin('height_0_0'),
  extraDemBufs:['height_-1_0','height_0_-1','height_-1_-1'].map(bin)});
coll.setChunk('0,0',baked.coll);
const mass=baked.coll.filter(b=>!b.in&&b.pts&&pointInPoly(x,z,b.pts));
assert.equal(mass.length,1);
const [body]=mass;
assert.deepEqual(Array.from(body.pts),p.flat());
assert.ok(Math.abs(body.top-high-dem)<.003);
const local=(u,y,v)=>new Vector3(u-x,y,v-z);
const ray=(o,d)=>new Raycaster(o,d).intersectObjects(meshes,false)[0];
for(const [u,v] of [[417,217],[431,206],[446,196]]){
  assert.equal(coll.roofAt(u,v,Infinity),body.top);
  assert.ok(!ray(local(u,high+1,v),new Vector3(0,-1,0)));
}
const neighbours=baked.coll.filter(b=>b.pts&&!b.in&&b!==body&&b.x0<454&&b.x1>407&&b.z0<230&&b.z1>183);
const lanes=[];
for(const {pts,w} of decodeChunk(bin('c_0_0')).roads){
  for(let j=2;j<pts.length;j+=2){
    const u=pts[j-2],v=pts[j-1],a=pts[j],b=pts[j+1],dx=a-u,dz=b-v;
    if(Math.max(a,u)+w<390||Math.min(a,u)-w>479||Math.min(b,v)-w>274||Math.max(b,v)+w<231)continue;
    const length2=dx*dx+dz*dz;
    if(length2>.0001)lanes.push([u,v,dx,dz,length2,w*.5]);
  }
}
assert.ok(lanes.length>1);
const q=new Vector3();
let clearance=Infinity,road=Infinity;
for(const m of meshes){
  const pos=m.geometry.getAttribute('position');
  for(let i=0;i<pos.count;i++){
    q.fromBufferAttribute(pos,i).applyMatrix4(m.matrixWorld);
    const u=q.x+x,v=q.z+z;
    assert.ok(Math.hypot(q.x,q.z)<hero.r && q.y<=high+.005);
    const agl=q.y+dem-heightAt(u,v);
    if(agl<3){
      assert.ok(agl>-.12 && [p[2],p[4]].some(([a,b])=>Math.hypot(u-a,v-b)<.46),
        'only the two shallow outside jambs reach the ground');
    }else clearance=Math.min(clearance,agl);
    for(const [a,b,dx,dz,length2,r] of lanes){
      const t=Math.min(1,Math.max(0,((u-a)*dx+(v-b)*dz)/length2));
      road=Math.min(road,Math.hypot(u-a-t*dx,v-b-t*dz)-r);
    }
    for(const b of neighbours)assert.ok(q.y+dem>b.top||!pointInPoly(u,v,b.pts));
  }
}
assert.ok(clearance>4,'minimum street headroom '+clearance);
assert.ok(road>.4,'over the road edge '+road);

// Check the whole western bend at two distances from the actual shop
// walls. An axis-aligned line cuts into the southern return of this parcel.
for(let i=0;i<=86;i++){
  const v=182+.5*i;
  const k=v>p[3][1]?2:3;
  const [a,b]=p[k],[c,d]=p[k+1];
  for(const offset of [1,2]){
    const u=a+(v-b)*(c-a)/(d-b)-offset,at={x:u,z:v};
    assert.ok(!coll.hits(at,.28),'blocked footway '+u+','+v);
    const hit=ray(local(u,heightAt(u,v)-dem+1.5,v),new Vector3(1,0,0));
    assert.ok(!hit || hit.distance>.28);
  }
}
let signs;
for(const maxSigns of [400,1200]){
  signs=planChunkSigns(rows,
    {blds:baked.coll,shop:baked.shop,pip:pointInPoly,heightAt,maxSigns})
    .filter(([f,t])=>pointInPoly(f[0]+t*f[8]-f[6]*.5,f[1]+t*f[9]-f[7]*.5,body.pts));
  assert.ok(signs.length>=(maxSigns===400?6:7));
  const store=signs.filter(r=>r[8]==='Apple 명동');
  assert.equal(store.length,1);
  const [[face,t]]=store;
  assert.ok(face[6]<-.9 && Math.hypot(face[0]+t*face[8]-412.8,face[1]+t*face[9]-204.3)<1);
  assert.ok(signs.some(r=>r[8]==='KB금융그룹' && r[6]===1));
  assert.equal(signs.filter(row=>row[8]==='스탠포드호텔 명동').length,1);
  assert.ok(signs.every(row=>row[6]!==6),'duplicate generated rooftop sign');
  for(const [f,t,w,,lo,hi,floor,,name] of signs){
    const dir=new Vector3(-f[6],0,-f[7]);
    if(floor===5){
      // bakeVertical runs from 12 to 74 cm out, 7 cm thick. Check the
      // mounting slot along the normal and the letters along the pavement.
      for(const h of [lo,(lo+hi)/2,hi])for(const s of [-1,1]){
        function at(dt,d){return local(f[0]+f[8]*(t+dt)+f[6]*d,h-dem,f[1]+f[9]*(t+dt)+f[7]*d);}
        const depth=ray(at(s*.04,2),dir);
        assert.ok(!depth || depth.distance>1.88,'blade buried');
        for(const d of [.17,.43,.69]){
          const hit=ray(at(s,d),new Vector3(-s*f[8],0,-s*f[9]));
          assert.ok(!hit || hit.distance>1,'blade lettering occluded');
        }
      }
      continue;
    }
    for(const a of [t-w,t,t+w])for(const h of [lo,(lo+hi)/2,hi]){
      const o=local(f[0]+f[8]*a+f[6]*2,h-dem,f[1]+f[9]*a+f[7]*2);
      const hit=ray(o,dir);
      assert.ok(!hit || hit.distance>2.03,'sign blocked '+name);
    }
  }
}
const glow=meshes.find(m=>m.material.emissiveMap);
assert.equal(glow.material.map.source,glow.material.emissiveMap.source);
assert.equal(glow.material.emissiveMap.channel,1);
let shopFaces=0;
for(const [i,[ax,az]] of p.entries()){
  const [bx,bz]=p[(i+1)%p.length],w=Math.hypot(bx-ax,bz-az);
  const dx=(bx-ax)/w,dz=(bz-az)/w;
  function probe(t,y){
    return ray(local(ax+(bx-ax)*t+dz*2,y,az+(bz-az)*t-dx*2),new Vector3(-dz,0,dx));
  }
  const P=baked.shop.pos;
  for(let j=0;j<P.length;j+=12){
    if(Math.hypot(P[j]-ax,P[j+2]-az)>.04||Math.hypot(P[j+3]-bx,P[j+5]-bz)>.04)continue;
    shopFaces++;
    for(const t of [.1,.5,.9])for(const h of [P[j+1]+1.5,P[j+7]-.02]){
      const a=probe(t,h-dem);
      assert.ok(!a||a.distance>2.03,'shop clipped on wall '+i);
    }
  }
  for(const y of [9,29,47,68,83]){
    const hit=probe(.29,y);
    assert.ok(hit && hit.distance<1.98,'missing bay '+i+' at '+y);
  }
  const crown=t=>probe(t,high-1.6);
  const probes=[.28,.38,.5,.65,.76,.91].map(crown).filter(o=>o?.object===glow);
  assert.ok(probes.length>=4,'missing rooftop screen on face '+i);
  if(i===3)assert.ok(probes.every((m,j)=>m.uv.x<.31 && (!j || m.uv.x<probes[j-1].uv.x)),
    'street-facing hotel type mirrored');
  else assert.ok(probes.every(m=>m.uv.x>.31),'unexpected lettering on another face');
}
assert.equal(shopFaces,5);
console.log('Centerpoint Myeongdong',signs.length,'signs',shopFaces,'shops',clearance.toFixed(2),
  'm overhead, road',road.toFixed(2),'m,',stats.drawCalls,'draws',stats.tris,'triangles',stats.bytes,'bytes');
