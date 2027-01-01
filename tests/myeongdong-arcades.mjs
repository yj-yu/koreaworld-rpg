// Myeongdong 8-gil. Check the signed cladding against the two real chunks,
// the sloping pavement, active storefronts and both shop-sign budgets.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Raycaster, Vector3 } from 'three';
import { chunkKey, decodeChunk, decodeTerrainTile, decodeTerrainOverview, ROOF_PALETTE } from '../src/chunk-format.js';
import { sampleTri, pointInPoly } from '../src/streamer.js';
import { placeUnits } from '../src/wall-units.js';
import { roadIndex, run } from '../src/street-props.js';
import { planChunkSigns } from '../src/signs.js';
import { loadWorkerData } from '../src/worker-init-data.js';
import { landmarkMeshes } from './helpers/landmark-meshes.mjs';

const file=p=>readFileSync(new URL('../public/'+p,import.meta.url));
const json=p=>JSON.parse(file(p));
const buf=p=>Uint8Array.from(file(p)).buffer;
const {max,min,abs,hypot}=Math;
const manifest=json('chunks/manifest.json'), O=manifest.origin;
const matches=json('data/landmarks-meta.json').meta.filter(m=>m.id==='myeongdong-arcades');
assert.equal(matches.length,1);
const [meta]=matches, X=(meta.lon-O.lon)*O.kx, Z=(O.lat-meta.lat)*O.kz;
const Y=json('data/world-static.json').landmarkDemY[meta.id];
assert.ok(meta.inline && meta.far===false && !meta.exclusionRadius && !meta.coll.length && !meta.plat);
const demBuf=buf('chunks/height_0_0.bin'), dem=decodeTerrainTile(demBuf);
const heightAt=(x,z)=>sampleTri(dem.heights,dem.n,dem.n,dem.x0,dem.z0,dem.cell,x,z,dem.cover);
assert.ok(abs(Y-heightAt(X,Z))<.01);
const meshes=await landmarkMeshes(meta), glb=file(meta.glb);
const tris=meshes.reduce((n,m)=>n+m.geometry.index.count/3,0);
const gltf=JSON.parse(glb.subarray(20,20+glb.readUInt32LE(12)));
assert.ok(tris<=7000 && meshes.length===3 && glb.length<240*1024);
assert.equal(gltf.images.length,1);
const lit=meshes.filter(o=>o.material.emissiveMap);
assert.equal(lit.length,2);
assert.equal(lit.filter(o=>o.material.userData.receiveShadow).length,1);
assert.equal(meshes.filter(o=>o.material.userData.receiveShadow).length,2);
assert.ok(meta.near*.6>meta.r+40 && meta.emissiveNight>0 && meta.emissiveNight<=2);

const chunks=[0,1].map(tz=>{
  const key=chunkKey(1,tz),info=manifest.chunks[key],buffer=buf('chunks/'+info.file);
  return {key,info,buffer,...decodeChunk(buffer)};
});
const walls=[];
for(const [tz,{buildings}] of chunks.entries())for(const [id,{pts,k}] of buildings.entries()){
  if(k!==3)continue;
  for(let i=0;i<pts.length;i+=2) {
    const j=(i+2)%pts.length,x=pts[i],z=pts[i+1],dx=pts[j]-x,dz=pts[j+1]-z;
    if(max(x,x+dx)<570||min(x,x+dx)>621||max(z,z+dz)<332||min(z,z+dz)>587)continue;
    const len2=dx*dx+dz*dz;
    if(len2)walls.push({x,z,dx,dz,len2,tz,id});
  }
}
function nearest(x,z) {
  let wall,d2=Infinity;
  for(const w of walls){
    const u=x-w.x,v=z-w.z,t=min(1,max(0,(w.dx*u+w.dz*v)/w.len2));
    const a=u-t*w.dx,b=v-t*w.dz,d=a*a+b*b;
    if(d<d2){d2=d;wall=w;}
  }
  return {wall,d:Math.sqrt(d2)};
}
const target=new Set();
let depth=0,low=0,head=Infinity,leaf=0,grille=0;
function check(x,y,z) {
  const {wall,d}=nearest(x,z),above=y-heightAt(x,z);
  depth=max(depth,d);
  if(above<2.55)low=max(low,d);
  if(d>.16)head=min(head,above);
  return wall;
}
for(const {geometry:g,matrixWorld:m} of meshes){
  const {position:p,uv}=g.attributes;
  const points=Array.from({length:p.count},(_,i)=>{
    const v=new Vector3().fromBufferAttribute(p,i).applyMatrix4(m);
    assert.ok(hypot(v.x,v.z)<meta.r);
    v.x+=X; v.z+=Z; v.y+=Y;
    const w=check(v.x,v.y,v.z);
    w.height=max(w.height??-Infinity,v.y);
    if(uv && uv.getY(i)>.53 && uv.getX(i)<.47) {
      assert.ok(w.tz===1 && w.id===70 && v.x>603 && v.z<577.6,'ivy outside the Nature Republic overlap');
      leaf++;
    }
    if(uv && uv.getY(i)>.84 && uv.getX(i)>.73) {
      assert.ok(!w.tz && w.id===195,'etched panel outside M-PLAZA');
      grille++;
    }
    return v;
  });
  // Include the middles of long canopy spans crossing DEM cell boundaries.
  for(let i=0;i<g.index.count;i+=3){
    const [a,b,c]=[0,1,2].map(k=>points[g.index.getX(i+k)]);
    check((a.x+b.x+c.x)/3,(a.y+b.y+c.y)/3,(a.z+b.z+c.z)/3);
    for(const [u,v] of [[a,b],[b,c],[c,a]]){
      const length=hypot(u.x-v.x,u.z-v.z),n=Math.ceil(length/.5);
      // Only attribute long, parallel trim edges to a storefront. A few
      // end vertices are nearest to the neighbour at a shared corner.
      if(length>1.1){
        const {wall:w}=nearest((u.x+v.x)*.5,(u.z+v.z)*.5);
        if(abs((u.x-v.x)*w.dx+(u.z-v.z)*w.dz)>.999*Math.sqrt(w.len2)*length)target.add(w);
      }
      for(let j=1;j<n;j++)check(...u.clone().lerp(v,j/n).toArray());
    }
  }
}
assert.ok(leaf>500 && grille>=16);
assert.ok(depth<.60 && low<.15 && head>2.55,'wall depth '+depth+' low '+low+' headroom '+head);
const ray=new Raycaster();
const clear=(x,z,nx,nz,y,d,label)=>{
  ray.set(new Vector3(x-X+.85*nx,y-Y,z-Z+.85*nz),new Vector3(-nx,0,-nz));
  ray.far=.85-d;
  const hit=ray.intersectObjects(meshes,false)[0];
  assert.ok(!hit,label+' obscured by '+hit?.object.name+' at '+x+','+z);
};
const priorFetch=globalThis.fetch, priorSelf=globalThis.self;
const counts={400:0,1200:0};
let built,shops=0,blades=0,doors=0,eave=Infinity;
try{
  globalThis.fetch=async p=>p.endsWith('.json')?Response.json(json(p)):new Response(null,{status:404});
  const worker=await loadWorkerData(p=>p);
  globalThis.self={postMessage(m){built=m;}};
  await import('../src/chunk-worker.js');
  self.onmessage({data:{type:'init',grid:manifest.grid,overview:decodeTerrainOverview(buf(manifest.terrain.overview)),
    tables:worker.tables,roofPalette:ROOF_PALETTE,bldgColors:worker.bldgColors}});
  for(const [tz,{key,info,buffer,buildings}] of chunks.entries()){
    self.onmessage({data:{type:'build',lod:'near',buffer,demBuf}});
    assert.equal(built.type,'built');
    for(const wall of target){
      if(wall.tz!==tz)continue;
      const {pts}=buildings[wall.id];
      const host=built.coll.find(b=>b.k===3&&b.pts.length===pts.length&&b.pts.every((v,i)=>v===pts[i]));
      assert.ok(host,'missing original shop wall');
      const roof=host.top-(host.ridge?.[4]||0);
      eave=min(eave,roof-wall.height);
    }
    if(tz===1){
      // Outdoor units of shop buildings stand on the roof: none may hang on the wall behind the planting.
      const host=built.coll.find(b=>b.k===3&&pointInPoly(606,562,b.pts));
      assert.ok(host);
      const units=placeUnits({coll:[host],rd:run(roadIndex(built.roadSegs,9,undefined,.3)),
        bAt:()=>built.coll,H:heightAt,ter:()=>true});
      assert.equal(units.length,0);
    }
    const {pos,norm}=built.shop;
    for(let k=0;k<pos.length;k+=12){
      const x=(pos[k]+pos[k+3])*.5,z=(pos[k+2]+pos[k+5])*.5;
      const {wall,d}=nearest(x,z);
      if(d>.20||!target.has(wall))continue;
      shops++;
      for(const t of [.25,.5,.75])clear(pos[k]+t*(pos[k+3]-pos[k]),pos[k+2]+t*(pos[k+5]-pos[k+2]),
        norm[k],norm[k+2],pos[k+1]+1.6,.018,'existing shop');
    }
    const rows=json('chunks/'+info.sFile);
    for(const maxSigns of [400,1200]){
      const ctx={shop:built.shop,blds:built.coll,heightAt,pip:pointInPoly,maxSigns,signFaces:worker.signFaces.get(key)};
      for(const [f,t,hw,,lo,hi,floor,,name] of planChunkSigns(rows,ctx)){
        const x=f[0]+f[8]*t,z=f[1]+f[9]*t,{wall,d}=nearest(x,z);
        if(d>.20||!target.has(wall))continue;
        counts[maxSigns]++;
        if(floor===5)blades++;
        // Three separate door handles below the three real game signs at
        // the shared shop coordinate (586,439.8), even on the sloping end.
        if(maxSigns===1200 && !wall.tz && wall.id===255 && f[7]>.9 && floor===1){
          for(const side of [-.112,.112]){
            ray.set(new Vector3(x-X+f[8]*side+.85*f[6],lo-Y-2.2,z-Z+f[9]*side+.85*f[7]),
              new Vector3(-f[6],0,-f[7]));
            ray.far=.85-.12;
            assert.ok(ray.intersectObjects(meshes,false).length,name+' entrance misaligned');
          }
          doors++;
        }
        // Vertical blades begin 12 cm out from the wall, not at their centre.
        for(const k of [-.98,0,.98])for(const v of [.015,.5,.985]){
          const u=k*(floor===5?.04:hw);
          clear(x+f[8]*u,z+f[9]*u,f[6],f[7],lo+v*(hi-lo),floor===5?.116:floor===1?.085:.018,name);
        }
      }
    }
  }
} finally{
  globalThis.fetch=priorFetch;
  if(priorSelf===undefined)delete globalThis.self;else globalThis.self=priorSelf;
}
console.log('Myeongdong storefronts',tris,glb.length,{low,depth,head,shops,counts,blades,doors,eave,walls:target.size});
assert.equal(target.size,36);
assert.equal(doors,3);
assert.ok(eave>.20);
assert.ok(shops>=33 && counts[400]>=33 && counts[1200]>=40 && blades>=16);
