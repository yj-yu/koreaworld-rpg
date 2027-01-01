// Check the signed asset in the same GLTF loader, terrain and shop layout as the street.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { Raycaster, Vector3 } from 'three';
import { landmarkMeshes } from './helpers/landmark-meshes.mjs';
import { chunkKey, decodeChunk, decodeHLOD, decodeTerrainOverview, decodeTerrainTile, ROOF_PALETTE } from '../src/chunk-format.js';
import { sampleTri, pointInPoly } from '../src/streamer.js';
import { loadWorkerData } from '../src/worker-init-data.js';
import { planChunkSigns } from '../src/signs.js';

const file = p => readFileSync(new URL('../public/'+p,import.meta.url));
const json = p => JSON.parse(file(p));
const buf = p => Uint8Array.from(file('chunks/'+p)).buffer;
const manifest = json('chunks/manifest.json'), key=chunkKey(8,13), info=manifest.chunks[key];
const buffer=buf(info.file), demBuf=buf('height_4_6.bin');
const { buildings }=decodeChunk(buffer), {pts,h}=buildings[398];
const matches=json('data/landmarks-meta.json').meta.filter(m=>m.id==='urban-hive' || m.name==='어반하이브');
assert.equal(matches.length,1);
const [meta]=matches, O=manifest.origin;
const X=(meta.lon-O.lon)*O.kx, Z=(O.lat-meta.lat)*O.kz;
assert.equal(meta.h,69.2);
assert.equal(meta.h,h);
assert.ok(meta.inline && meta.far===false && !meta.exclusionRadius && !meta.coll.length);
assert.ok(pointInPoly(X,Z,pts));
const far=decodeHLOD(buf('hlod.bin')).filter(b=>Math.hypot(b.cx-X,b.cz-Z)<1);
assert.ok(far.length===1 && Math.abs(far[0].h-h)<.01,'keep one existing far block');
assert.ok(!json('data/tower-names.json').some(([x,z])=>pointInPoly(x,z,pts)));
const dem=decodeTerrainTile(demBuf,1);
const heightAt=(x,z)=>sampleTri(dem.heights,dem.n,dem.n,dem.x0,dem.z0,dem.cell,x,z,dem.cover);
const Y=json('data/world-static.json').landmarkDemY[meta.id];
assert.ok(Math.abs(heightAt(X,Z)-Y)<.01);
const meshes=await landmarkMeshes(meta), glb=file(meta.glb);
const tris=meshes.reduce((n,m)=>n+m.geometry.index.count/3,0);
assert.ok(meshes.length<=3 && tris<=13000 && glb.length<=420*1024);
// Compare to the actual six-sided collision, including the diagonal
// approach to each corner. The player's 35 cm radius must clear the skin.
const vertex=new Vector3();
let projection=0;
for(const {geometry,matrixWorld} of meshes){
  const pos=geometry.attributes.position;
  for(let i=0;i<pos.count;i++){
    vertex.fromBufferAttribute(pos,i).applyMatrix4(matrixWorld);
    const x=vertex.x+X,z=vertex.z+Z;
    if(pointInPoly(x,z,pts))continue;
    let d=Infinity;
    for(let k=0;k<pts.length;k+=2){
      const next=(k+2)%pts.length;
      const u=x-pts[k],v=z-pts[k+1],a=pts[next]-pts[k],b=pts[next+1]-pts[k+1];
      const t=Math.max(0,Math.min(1,(a*u+b*v)/(a*a+b*b)));
      d=Math.min(d,Math.hypot(u-a*t,v-b*t));
    }
    projection=Math.max(projection,d);
  }
}
assert.ok(projection<.32,'corner protrudes by '+projection+' m');
const find=s=>meshes.find(m=>m.material.name==='UrbanHive_'+s);
const stone=find('Concrete'), lining=find('Soffit_Glow'), glass=find('Glass_Glow');
assert.ok(stone.material.alphaTest>.4 && !stone.material.transparent);
assert.ok(stone.material.emissiveMap && stone.material.userData.receiveShadow);
assert.ok(glass.material.emissiveMap && lining.material.emissiveMap && meta.emissiveNight>0);
assert.ok(glass.material.roughness<stone.material.roughness);
const size=glb.readUInt32LE(12), gltf=JSON.parse(glb.subarray(20,20+size));
function png(ref) {
  const image=gltf.images[gltf.textures[ref.index].source], b=gltf.bufferViews[image.bufferView];
  const start=28+size+(b.byteOffset||0);
  return PNG.sync.read(glb.subarray(start,start+b.byteLength));
}
const mat=m=>gltf.materials.find(a=>a.name===m.material.name);
const mask=png(mat(stone).pbrMetallicRoughness.baseColorTexture);
const alpha=(x,y)=>mask.data[4*(x+y*mask.width)+3];
assert.equal(mask.width,256);
for(let i=0;i<4;i++)for(let j=0;j<4;j++){
  const x=i*64,y=j*64+32;
  assert.ok(alpha(x+(j%2?0:32),y)<30 && alpha(x+(j%2?32:0),y)>230,'staggered holes');
}
const light=png(mat(glass).emissiveTexture);
assert.ok(light.data.some((v,k)=>k%4===0 && v<10) && light.data.some((v,k)=>k%4===0 && v>220));

// West elevation. The two pierced walls and glass are distinct hit depths.
// CPU rays ignore texture alpha, which is tested separately above.
const nw=new Vector3(pts[4]-X,0,pts[5]-Z), sw=new Vector3(pts[2]-X,0,pts[3]-Z);
const along=sw.clone().sub(nw).normalize(), out=new Vector3(-along.z,0,along.x);
const at=(s,y,d)=>nw.clone().lerp(sw,s/16).setY(y).addScaledVector(out,d);
const ray=(point,dir,far,parts=meshes)=>new Raycaster(point,dir,0,far).intersectObjects(parts,false);
const y=70.55-44.5*1.328;
const layers=ray(at(10.5,y,.8),out.clone().negate(),.81);
const [left,right]=[along.clone().negate(),along].map(dir=>ray(at(10.5,y,.16),dir,.65,[lining])[0]?.distance);
assert.ok(layers[0].object===stone && layers[1].object===stone && layers[2].object===glass);
assert.ok(layers[1].distance-layers[0].distance>.096 && layers[2].distance-layers[1].distance>.069);
assert.ok(left+right>.99 && left+right<1.07,'physical reveal behind the rim');
assert.equal(ray(at(1.4,.35,.8),out.clone().negate(),.64,[stone]).length,0,'open triangular street bay');

// The pedestrian side of the low lobby slopes down to the west. No
// gap may show between the last row of portals and the falling pavement.
for(let i=1;i<32;i++) {
  const p=at(i/2,0,.65);
  p.y=heightAt(X+p.x,Z+p.z)-Y+.025;
  assert.ok(ray(p,out.clone().negate(),.65).length,'west contact sample '+i);
}

// Use real placements, including windows sitting just 2 cm off the original wall.
const priorFetch=globalThis.fetch, priorSelf=globalThis.self;
let built,worker;
try {
  globalThis.fetch=async p=>p.endsWith('.json')?Response.json(json(p)):new Response(null,{status:404});
  worker=await loadWorkerData(p=>p);
  globalThis.self={postMessage(m){built=m;}};
  await import('../src/chunk-worker.js');
  self.onmessage({data:{type:'init',grid:manifest.grid,overview:decodeTerrainOverview(Uint8Array.from(file(manifest.terrain.overview)).buffer),tables:worker.tables,roofPalette:ROOF_PALETTE,bldgColors:worker.bldgColors}});
  self.onmessage({data:{type:'build',lod:'near',buffer,demBuf}});
} finally {
  globalThis.fetch=priorFetch;
  if(priorSelf===undefined)delete globalThis.self;else globalThis.self=priorSelf;
}
const shopRows=json('chunks/'+info.sFile);
for(const maxSigns of [400,1200]) {
  const ctx={shop:built.shop,blds:built.coll,heightAt,pip:pointInPoly,maxSigns,signFaces:worker.signFaces.get(key)};
  let checked=0;
  for(const [f,t,hw,,lo,hi,floor,,name] of planChunkSigns(shopRows,ctx)) {
    const cx=f[0]+f[8]*t, cz=f[1]+f[9]*t;
    if(!pointInPoly(cx-f[6]*.18,cz-f[7]*.18,pts)) continue;
    checked++;
    const n=new Vector3(f[6],0,f[7]), inward=n.clone().negate();
    for(const edge of [-.97,0,.97])for(const frac of [.05,.5,.95]){
      const s=edge*(floor===5 ? .035 : hw);
      const p=new Vector3(cx+f[8]*s-X,lo+(hi-lo)*frac-Y,cz+f[9]*s-Z);
      const hits=ray(p.addScaledVector(n,.6),inward,floor===5 ? .48 : .58);
      assert.equal(hits.length,0,name+' blocked by '+hits[0]?.object.name+' at '+s+' / '+frac);
    }
  }
  assert.ok(checked>=(maxSigns===400?3:13),'shop coverage for '+maxSigns+' signs');
}
console.log('Urban Hive',tris,'triangles',meshes.length,'draws',glb.length,'bytes');
