// node tests/daegu-airport-front.mjs
// The TAE landmark, its runtime wings and its walk-in check-in share one
// actual runway frame. Keep the middle hall clear of the curb and crossing.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {NodeIO} from '@gltf-transform/core';
import {KHRMeshQuantization} from '@gltf-transform/extensions';
import {Ray,Triangle,Vector2,Vector3} from 'three';
import {PNG} from 'pngjs';
import {airports,local,pavementLevel,point} from '../public/airports/layout.js';
import {sha256Hex,verifyGlbBuffer} from '../scripts/lib/glb-watermark.mjs';

const json=path=>JSON.parse(readFileSync(path,'utf8'));
const airport=airports.find(a=>a.code==='TAE'), [terminal]=airport.terminals;
const {x,z,id,door,core,entry}=terminal;
assert.equal(id,'airport-daegu-terminal');
assert.equal(core,44);
assert.ok(door>core+4);
assert.deepEqual(entry,point(terminal,door,41));
const meta=json('public/data/landmarks-meta.json').meta.filter(m=>m.id===id);
assert.equal(meta.length,1);
assert.equal(meta[0].ry,0);
const relative=(a,b)=>local(terminal,x+a,z+b);
const [{pts}]=meta[0].coll;
for(const [i,[a,b]] of pts.entries()) {
  const [u,v]=relative(a,b);
  assert.ok(Math.abs(u-([-1,1,1,-1][i])*core)<.06&&Math.abs(v-(i<2?-29:21))<.06);
}
const {glb}=meta[0], raw=readFileSync('public/'+glb);
const reg=json('data/asset-watermark-registry.json').assets.find(e=>e.path===glb);
const doc=await new NodeIO().registerExtensions([KHRMeshQuantization]).readBinary(raw);
const root=doc.getRoot(), [node]=root.listNodes(), [mesh]=root.listMeshes();
assert.equal(root.listNodes().length,1,'glass, lights and roof share one draw');
assert.equal(mesh.listPrimitives().length,1);
const [p]=mesh.listPrimitives(), material=p.getMaterial(), I=p.getIndices().getArray();
const P=p.getAttribute('POSITION'), UV=p.getAttribute('TEXCOORD_0'), unit=node.getScale()[0];
const {standardCount,detailWithin}=node.getExtras();
assert.ok(detailWithin>190&&standardCount%3===0&&standardCount<I.length);
assert.ok(standardCount/3<4300&&I.length/3<10500&&raw.length<500000);
assert.equal(reg.bytes,raw.length);
assert.equal(reg.sha256,sha256Hex(raw));
assert.equal(reg.tris,I.length/3);
assert.ok(verifyGlbBuffer(raw,{blind:true}).passed);
const light=PNG.sync.read(Buffer.from(material.getEmissiveTexture().getImage()));
const surface=PNG.sync.read(Buffer.from(material.getMetallicRoughnessTexture().getImage()));
assert.ok(surface.width*surface.height<=512&&light.width*light.height<=32768);
assert.equal(UV.getCount(),P.getCount());
const coords=Array.from({length:P.getCount()},(_,i)=>{
  const [a,h,b]=P.getElement(i,[]).map(v=>v*unit);
  const [u,v]=relative(a,b);
  return new Vector3(u,h,v);
});
// Read light where the player actually sees it. Ambient corner texels of
// a broad slab do not tell us if a doorway casts light onto the pavement.
function sample(origin,dir,count) {
  const ray=new Ray(new Vector3(...origin),new Vector3(...dir));
  const hit=new Vector3(), abc=new Vector3(), texel=new Vector2();
  let d=Infinity;
  for(let i=0;i<count;i+=3) {
    const a=coords[I[i]],b=coords[I[i+1]],c=coords[I[i+2]];
    if(!ray.intersectTriangle(a,b,c,false,hit))continue;
    const dist=hit.distanceTo(ray.origin);
    if(dist>=d)continue;
    d=dist;
    Triangle.getBarycoord(hit,a,b,c,abc);
    texel.set(0,0);
    for(let k=0;k<3;k++) {
      const [u,v]=UV.getElement(I[i+k],[]);
      texel.addScaledVector(new Vector2(u,v),abc.getComponent(k));
    }
  }
  assert.ok(d<1,'missing surface at '+origin);
  const a=Math.floor(texel.x*light.width), b=Math.floor(texel.y*light.height);
  return light.data.subarray((a+b*light.width)*4,(a+b*light.width)*4+3);
}

for(const count of [standardCount,I.length]) {
  const points=new Set(I.subarray(0,count));
  let intersections=0,min=Infinity;
  for(const i of points) {
    const {x:u,y:h,z:v}=coords[i];
    assert.ok(Math.abs(u)<core+.7&&v<30.27,'reaches the boarding wing or road');
    if(v>21.33&&h>.17)min=Math.min(min,h);
  }
  assert.ok(min>3.85&&min<4.5,'overhead clearance '+min);
  // A header or a low diagonal could span the walk without having a
  // vertex at its centre. Intersect the actual low and high triangles.
  const hit=new Vector3();
  const ray=new Ray(new Vector3(),new Vector3(0,1,0));
  function first(u,v) {
    ray.origin.set(u,.18,v);
    let dist=Infinity;
    for(let i=0;i<count;i+=3) {
      const a=coords[I[i]],b=coords[I[i+1]],c=coords[I[i+2]];
      if(Math.max(a.z,b.z,c.z)<v||Math.min(a.z,b.z,c.z)>v||
         Math.max(a.x,b.x,c.x)<u||Math.min(a.x,b.x,c.x)>u)continue;
      if(ray.intersectTriangle(a,b,c,false,hit))dist=Math.min(dist,hit.y);
    }
    return dist;
  }
  for(const g of [-27,0,27]) {
    const walk=v=>sample([g+.37,.19,v],[0,-1,0],count);
    const [near]=walk(23.34), [far]=walk(29.41);
    assert.ok(near>far+50,'kerb spill '+[g,near,far]);
    for(const side of [-1,1]) {
      for(const offset of [-.58,.58]) {
        const u=g+side*2.5+offset;
        const [r,green,b]=sample([u,1.986,22],[0,0,-1],count);
        assert.ok(r>125&&green>120&&r>b+20,'unlit sliding leaf '+[g,u,r,green,b]);
      }
    }
    for(const k of [-3.9,-1.1,1.1,3.9]) {
      for(const v of [21.5,23.6,25.4,27.72]){
        const height=first(g+k,v);
        assert.ok(height>3.85&&height<6.5,'covered walk '+[g,k,v,height]);
        if(g===0)assert.ok(height>5,'centre canopy must rise');
      }
    }
  }
  for(let i=0;i<=88;i++) {
    const u=i-44;
    const inside=first(u,25.08), outside=first(u,30.48);
    if(i>0&&i<88)assert.ok(inside>3.85&&inside<6.5,'gap across sidewalk '+u);
    assert.equal(outside,Infinity);
    for(const v of [21.55,24.1,27.11,29.61]) {
      assert.equal(pavementLevel(...point(terminal,u,v)),airport.y);
      if(first(u,v)<=2.6)intersections++;
    }
  }
  assert.equal(intersections,0);
  for(let v=20;v<=41;v+=.5) {
    assert.equal(pavementLevel(...point(terminal,door,v)),airport.y);
    assert.equal(first(door,v),Infinity);
  }
  console.log('TAE',count/3,'triangles, minimum overhead',min.toFixed(3),'m, check-in clear');
}
