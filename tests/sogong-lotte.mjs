// Compare the actual three mesh batches to the two streamed buildings and
// to walkable landings. A single tall box over the full parcel must fail.
import assert from 'node:assert/strict';
import { readFileSync as read } from 'node:fs';
import sharp from 'sharp';
import { heightAt as terrainAt } from '../scripts/bake-props.mjs';
import { gzipSync } from 'node:zlib';
import { NodeIO } from '@gltf-transform/core';
import { KHRMeshQuantization } from '@gltf-transform/extensions';
import { Box3, BufferGeometry, Float32BufferAttribute, BufferAttribute, Matrix4, Mesh, Raycaster, Vector3 } from 'three';
import { pointInPoly } from '../src/streamer.js';
import { decodeChunk } from '../src/chunk-decode.js';

const id='sogong-lotte';
const json=p=>JSON.parse(read(p+'.json'));
const asset=json('contributions/assets/'+id), registry=json('public/data/landmarks-meta');
const [m,...duplicates]=registry.meta.filter(m=>m.id===id);
assert.ok(m?.walkableRoof && m.approxDims && m.approxFacade && !duplicates.length);
assert.equal(asset.name,json('public/i18n/en')[m.name]+' ('+m.name+')');
assert.deepEqual(asset.files,[m.glb]);
assert.deepEqual(asset.origin,[m.lon,m.lat]);
const {origin}=json('public/chunks/manifest');
const x=(m.lon-origin.lon)*origin.kx,z=(origin.lat-m.lat)*origin.kz;
assert.ok(Math.abs(x-267)<.01 && Math.abs(z-128)<.01 && !m.ry && !m.yOff);

const buildings=decodeChunk(read('public/chunks/c_0_0.bin')).buildings;
const hotel=buildings.find(b=>b.pts.length===134&&Math.abs(b.pts[0]-364.8)<.02);
const store=buildings.find(b=>b.pts.length===12&&Math.abs(b.pts[0]-357.1)<.02);
assert.equal(hotel.h,19);
assert.equal(store.h,56.5);
const bytes=read('public/'+m.glb);
const doc=await new NodeIO().registerExtensions([KHRMeshQuantization]).readBinary(bytes);
const root=doc.getRoot();
// A single source replaces flat, uniformly coloured emitters. Reject a
// separate night download, a full-size lightmap or a missing UV channel.
const textures=root.listTextures();
assert.equal(textures.length,1);
const [atlas]=textures;
assert.equal(atlas.getMimeType(),'image/png');
assert.ok(atlas.getImage().length<16*1024);
const {data:rgb,info}=await sharp(atlas.getImage()).removeAlpha().raw()
  .toBuffer({resolveWithObject:true});
assert.deepEqual([info.width,info.height,info.channels],[512,256,3]);
const luminous=root.listMaterials().filter(m=>m.getEmissiveFactor()[0]>0);
assert.equal(luminous.length,1);
const [panes]=luminous;
assert.equal(panes.getBaseColorTexture(),atlas);
assert.equal(panes.getEmissiveTexture(),atlas);
assert.equal(panes.getBaseColorTextureInfo().getTexCoord(),0);
assert.equal(panes.getEmissiveTextureInfo().getTexCoord(),1);
assert.equal(panes.getExtras().receiveShadow,true);

// Below the original 4.8 m skirt the only additions allowed are shallow
// window panels on non-shop edges of the northern building. Keep the real
// shop strip at 17..19, shop 49 and the tenant/sign openings at 34/35.
const datum=json('public/data/world-static').landmarkDemY[id];
const fronts=[];
for(let i=17;i<=65;i++){
  const [u,v,U,V]=hotel.pts.slice(2*i,2*i+4);
  const w=Math.hypot(U-u,V-v),dx=(U-u)/w,dz=(V-v)/w;
  const display=[20,22,24,33,35].includes(i) || i>=36 && i!==49;
  fronts.push({i,u,v,w,dx,dz,display});
}
function checkSkirt(x,y,z){
  const edge=fronts.find(({i,u,v,w,dx,dz,display})=>{
    if(!display)return false;
    const along=(x-u)*dx+(z-v)*dz, out=(x-u)*dz-(z-v)*dx;
    if(i===35 && along>5.87 && along<11.43)return false;
    return along>.039 && along<w-.039 && out>.03 && out<.095;
  });
  assert.ok(edge,'ground floor outside display envelope '+[x,y,z]);
  assert.ok(y+datum-terrainAt(x,z)>=1,'display sill at '+[x,y,z]);
}

const objects=[], skirt=[];
let faces=0;
for(const node of root.listNodes()) for(const primitive of node.getMesh().listPrimitives()){
  const g=new BufferGeometry();
  g.setAttribute('position',new Float32BufferAttribute(primitive.getAttribute('POSITION').getArray(),3));
  g.setIndex(new BufferAttribute(primitive.getIndices().getArray(),1));
  const tint=primitive.getAttribute('COLOR_0');
  if(tint) g.setAttribute('color',new BufferAttribute(tint.getArray(),3,tint.getNormalized()));
  if(primitive.getMaterial()===panes){
    for(const i of [0,1]){
      const src=primitive.getAttribute('TEXCOORD_'+i);
      assert.ok(src.getNormalized() && src.getArray() instanceof Uint16Array);
      const uv=new BufferAttribute(src.getArray(),2,true);
      assert.equal(uv.count,g.attributes.position.count);
      g.setAttribute(i?'uv1':'uv',uv);
    }
    const {uv,uv1}=g.attributes;
    for(let i=0;i<uv.count;i++){
      assert.ok(uv.getX(i)>0 && uv.getX(i)<.5 && uv1.getX(i)<1);
      assert.ok(Math.abs(uv1.getX(i)-uv.getX(i)-.5)<.00002);
      assert.equal(uv1.getY(i),uv.getY(i));
    }
  }

  g.applyMatrix4(new Matrix4().fromArray(node.getWorldMatrix()));
  g.translate(x,0,z);
  const mesh=new Mesh(g);
  objects.push(mesh);
  const bounds=new Box3().setFromObject(mesh);
  assert.ok(bounds.max.y<=m.h+.01);
  if(bounds.min.y<4.79){
    const p=g.attributes.position;
    for(let i=0;i<p.count;i++) if(p.getY(i)<4.79) checkSkirt(p.getX(i),p.getY(i),p.getZ(i));
    // A sill spanning the crest of the ramp can dip below a metre even
    // with high enough end points, so sample its edge between jambs too.
    const indices=g.index.array;
    for(let i=0;i<indices.length;i++){
      const a=indices[i], b=indices[i%3===2 ? i-2 : i+1];
      if(p.getY(a)>2.7 || p.getY(b)>2.7 || Math.hypot(p.getX(a)-p.getX(b),p.getZ(a)-p.getZ(b))<.5) continue;
      for(let t=1;t<16;t++){
        const lerp=axis=>p[axis](a)+(p[axis](b)-p[axis](a))*t/16;
        checkSkirt(lerp('getX'),lerp('getY'),lerp('getZ'));
      }
    }
  }
  const a=g.attributes.position;
  for(let j=0;j<a.count;j++) if(Math.abs(a.getY(j)-4.8)<.01) skirt.push([a.getX(j),a.getZ(j)]);
  faces+=g.index.count/3;
}
for(const b of [hotel,store]) for(let j=0;j<b.pts.length;j+=2)
  assert.ok(skirt.some(([u,v])=>Math.hypot(u-b.pts[j],v-b.pts[j+1])<.69), 'missing skin at '+j/2);
const down=(u,v)=>new Raycaster(new Vector3(u,170,v),new Vector3(0,-1,0)).intersectObjects(objects)[0]?.point.y;
const contains=(b,u,v)=>b.pts?pointInPoly(u-x,v-z,b.pts.flat()):
  b[0]<u-x&&u-x<b[1]&&b[2]<v-z&&v-z<b[3];
const heightAt=(u,v)=>Math.max(...m.coll.filter(b=>contains(b,u,v)).map(b=>b.h??b[4]));
for(const [u,v,h] of [[196,137,132.3],[217,134,138],[309,120,130],[287,119,135],[352,146,56.5]]){
  assert.ok(Math.abs(down(u,v)-h)<.01,'missing landing at '+[u,v]);
  assert.equal(heightAt(u,v),h,'roof collision mismatch at '+[u,v]);
  assert.ok(pointInPoly(u,v,hotel.pts),'landing extends outside the chunk');
}
for(const [u,v] of [[183,99],[248,117],[332,190],[376,130]]){
  assert.equal(heightAt(u,v),-Infinity,'no overhead collider at '+[u,v]);
  assert.equal(down(u,v),undefined,'keep low wing, southern chunk roof and street open');
}
// On the shorter retail roof, the tops of the four housings are also
// walkable. A grille can rise above the contact plane by less than the
// lift's 5 cm arrival clearance. Keep both exits and the path between
// the east housings on the original slab.
const service=m.coll.filter(b=>b.low===56.5);
assert.equal(service.length,4);
for(const [u,v,h,count,pitch] of [
  [313.21,148.41,57.325,1,0],[312.03,152.67,57.325,1,0],[310.84,156.93,57.325,1,0],
  [358.25,123.31,57.55,6,4.2125],[364.125,139.91,57.55,2,4.42],
  [364.125,122.75,57.175,4,3.75]
]){
  for(let i=0;i<count;i++){
    const z=v+i*pitch, y=down(u,z);
    assert.equal(service.filter(b=>contains(b,u,z)).length,1);
    assert.equal(heightAt(u,z),h,'equipment landing at '+[u,z]);
    assert.ok(y>=h-.01 && y<h+.05,'equipment surface at '+[u,z]);
    if(h!==57.175) assert.ok(y>h+.02,'missing fan at '+[u,z]);
  }
}
for(const [u,v] of [[313,144.5],[364,120],[363,137],[352.75,138],[361.2,145]]){
  assert.equal(heightAt(u,v),56.5,'blocked service walk at '+[u,v]);
  assert.ok(Math.abs(down(u,v)-56.5)<.01);
}
// Cast from the street side through the ribs. Read the image through the
// actual interpolated UVs, so a backwards face or solid foreground panel
// cannot pass just because a bright tile happens to exist in the atlas.
const north=new Vector3(0,0,1);
const sight=(x,y,z)=>new Raycaster(new Vector3(x,y,z-4),north,0,8).intersectObjects(objects)[0];
function light(p) {
  if(!p) return 0;
  const i=(Math.floor(p.y*info.height)*info.width+Math.floor(p.x*info.width))*3;
  return (2*rgb[i]+3*rgb[i+1]+rgb[i+2])/6;
}
const average=s=>s.reduce((a,b)=>a+b,0)/s.length;
const hotelDay=[], hotelNight=[];
for(const [lo,z,w,top,bays,stories] of [[190,125,71,132.3,19,27],[261,109,67,130,14,26]]){
  const span=(w-5)/bays, pitch=(top-38)/stories;
  const windows=[];
  for(let j=0;j<bays;j++) for(let k=0;k<stories;k++){
    // Check every room, alternating the two sides of each window.
    const u=(k+j)%2 ? .74 : .29;
    const hit=sight(lo+2.5+(j+u)*span,20+(k+.58)*pitch,z);
    assert.ok(hit?.uv && hit.uv1, 'blocked guest room '+[lo,j,k,u]);
    hotelDay.push(light(hit.uv));
    hotelNight.push(light(hit.uv1));
    windows.push(light(hit.uv1));
  }
  // Guests occupy only some rooms. Distinguish them from both a blackout
  // and a uniform tower of unshaded lights.
  const n=windows.filter(v=>v>60).length;
  assert.ok(n/windows.length>.08 && n/windows.length<.39,'room count '+n);
  const r=lo+2.5+span*5;
  const fin=sight(r,70,z);
  const room=sight(r+.42*span,70,z);
  const upper=sight(lo+2.5+span*.61,top-12,z);
  assert.ok(room.distance-fin.distance>.47);
  assert.ok(upper.uv1 && upper.distance-room.distance>.72);
}
const foyer=[];
for(let x=330;x<370;x+=.73){
  const hit=sight(x,8.4,116);
  if(hit?.uv1) foyer.push(light(hit.uv1));
}
console.log('window samples',average(hotelDay),average(hotelNight),average(foyer),foyer.length);
assert.ok(foyer.length>38 && average(foyer)>average(hotelNight)*1.8);
assert.ok(average(hotelDay)>average(hotelNight)*1.45);

// On the store and hotel side streets the shop planner uses the original
// footprints. Keep the inward-facing edges of six blades and the southern
// fascia clear of projecting stonework, especially just above the shops.
for(const [x,z,nx,nz,lo,hi,offset] of [
  [223.13,150.69,-1,.07,4.82,6.84,.11],[242.3,151.72,-.01,1,4.61,5.75,.11],
  [308.57,166.05,.27,-.96,4.84,6.86,.11],[297.77,195.12,-.97,-.24,4.85,8.19,.11],
  [331.05,172.4,.27,-.96,4.7,6.72,.11],[347.13,175.38,-.27,.96,4.71,6.73,.11],
  [329.89,220.72,-.27,.96,4.1,4.82,.024],
]){
  const dir=new Vector3(nx,0,nz).normalize();
  for(const y of [lo,(lo+hi)*.5,hi]){
    const p=new Vector3(x,y,z).addScaledVector(dir,1);
    assert.equal(new Raycaster(p,dir.clone().negate(),0,1-offset).intersectObjects(objects).length,0,'blocked shop at '+[x,y,z]);
  }
}

// Trace the upper returns on both slabs. A second silver face in the
// same plane can flicker even when both faces are opaque.
const trace=(p,n,d=8)=>new Raycaster(p,n,0,d).intersectObjects(objects);
for(const [left,right,front,back,top] of [[190,261,125,146,132.3],[261,328,109,131,130]]){
  for(const u of [left+2.28,right-2.28]) for(const [v,s] of [[front,1],[back,-1]]){
    const hits=trace(new Vector3(u,top-9.86,v-3*s),new Vector3(0,0,s));
    assert.ok(hits[0] && hits[0].distance<2.55,'missing upper end post');
    assert.equal(hits.filter(p=>p.distance-hits[0].distance<.005).length,1,'duplicate lounge corner');
  }
}
const roofTint=(u,v)=>{
  const hit=trace(new Vector3(u,142,v),new Vector3(0,-1,0),15)[0];
  const attr=hit.object.geometry.attributes.color;
  return new Vector3().fromBufferAttribute(attr,hit.face.a);
};
for(const [u,v,h] of [[220,136,138],[290,120,135]]){
  const cross=roofTint(u,v),field=roofTint(u+2.22,v);
  assert.ok(cross.x>.64 && field.y>field.x && field.x<.25,'missing inset pad markings');
  for(const offset of [0,2.22]) assert.ok(Math.abs(down(u+offset,v)-h)<.01);
}
// Check each grille and the clear arrival strip to its north.
for(const [u,v,h,n] of [[236.91,128.625,132.3,4],[303.91,116.875,130,2]]){
  for(let j=0;j<n;j++) assert.ok(Math.abs(down(u+j*4.42,v)-h-.14)<.012,'missing plant grille');
}
for(let u=262;u<327;u+=.75) assert.ok(Math.abs(down(u,111.75)-130)<.01,'blocked approach at '+u);
const sky=trace(new Vector3(334,60,159),new Vector3(0,-1,0))[0];
assert.ok(sky?.object===objects[1] && Math.abs(sky.point.y-56.5)<.01,'flush skylight');
const facade=(b,i,d,u,y)=>{
  const [x,z]=b.pts.slice(2*i,2*i+2),k=(2*i+2)%b.pts.length;
  const dx=b.pts[k]-x,dz=b.pts[k+1]-z,w=Math.hypot(dx,dz);
  const n=new Vector3(dz/w,0,-dx/w);
  return {p:new Vector3(x+dx*u/w,y,z+dz*u/w).addScaledVector(n,d),n};
};
for(const [b,i,d,u,h] of [[hotel,18,.20,6.5,19],[store,0,.29,10.4,56.09]]){
  const {p}=facade(b,i,d,u,h+1);
  const cap=trace(p,new Vector3(0,-1,0),1.1)[0];
  assert.ok(cap && Math.abs(cap.point.y-h)<.01,'open cladding rim');
}
const lampTrim=offset=>{
  const {p}=facade(hotel,18,.96,3.7+offset,4.93);
  return trace(p,new Vector3(0,1,0),.35)[0].point.y;
};
assert.ok(lampTrim(.166)-lampTrim(.109)>.018,'lamp trim does not return to the soffit');
for(const [i,start] of [[20,0],[35,11.4]]){
  const {w}=fronts.find(f=>f.i===i);
  const centre=(start+w)*.5;
  const at=(t,y)=>{
    const {p,n}=facade(hotel,i,1,t,y);
    return trace(p,n.negate(),.985)[0];
  };
  // Open glazing above the central stile, solid returns at either side.
  assert.ok(at(centre,4)?.uv1 && at(centre,2.37)?.distance<.94,'display head');
  for(const u of [-.88,.88]) assert.ok(at(centre+u,3.95)?.distance<.94,'missing display jamb');
}

// Probe from the street at pedestrian eye height. Sign and shop spans
// must remain clear while the shallow display windows admit both UVs.
for(const {i,u,v,w,dx,dz,display} of fronts){
  const normal=new Vector3(dz,0,-dx);
  const samples=i===35 ? [3.2,6.8,8.55,10.35,23.6,39.1] : [.284*w];
  for(const t of samples){
    const open=!display || i===35 && t>5.9 && t<11.4;
    const a=u+t*dx,b=v+t*dz;
    for(const h of (open?[1.7,2.9,4.1]:[2.1])){
      const position=new Vector3(a,terrainAt(a,b)-datum+h,b).addScaledVector(normal,1);
      const hit=new Raycaster(position,normal.clone().negate(),0,.985).intersectObjects(objects)[0];
      if(open){
        if(position.y<4.79)assert.ok(!hit,'covered ground shop '+[i,t,h]);
      } else assert.ok(hit?.uv1,'missing display '+[i,t,h]);
    }
  }
}

assert.ok(faces<13500 && objects.length===3 && bytes.length<510*1024 && gzipSync(bytes).length<145*1024);
console.log('Sogong-dong',faces,'triangles,',objects.length,'draws,',bytes.length,'bytes, gzip',gzipSync(bytes).length);
