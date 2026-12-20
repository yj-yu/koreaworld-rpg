// The DMZ exhibit follows the game's terrain, never real post locations.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { ChunkCollider } from '../src/streamer.js';
import { nearDMZ } from '../src/dmz-range.js';
import { guides } from '../public/dmz/guides.js';
import { nearby } from '../public/dmz/traces.js';
import { createBorder } from '../public/dmz/border.js';

for (const [x,z] of [[0,0],[-108000,-166000],[24400,85000],[0,-323000]]) {
  assert.equal(nearDMZ(x,z),false,'No border assets at distant locations');
}
assert.equal(guides.length,3);
for (const [kind,path] of guides.entries()) {
  let length=0;
  for(let i=2;i<path.length;i+=2) {
    const x=path[i]*10,z=path[i+1]*10, dx=path[i-2]*10-x,dz=path[i-1]*10-z;
    const n=Math.ceil(Math.hypot(dx,dz)/230);
    length+=Math.hypot(dx,dz);
    for(let j=0;j<=n;j++) for(const [a,b] of [[0,0],[-370,0],[370,0],[0,370],[0,-370]]) {
      assert(nearDMZ(x+a+dx*j/n,z+b+dz*j/n),'Visible panels always inside lazy-load bounds');
    }
    if (!kind) continue;
    const d=nearby(x,z,2).distance*(kind===2?-1:1);
    assert(d>1875 && d<2125,'Approximate 2 km buffer at guide vertices: '+d);
  }
  if (!kind) assert(length>240000 && length<250000);
}

const south={x:23954,z:-82470},north={x:24849,z:-86371},center={x:24384,z:-84432};
const passive={x:0,z:0}, scene=new THREE.Scene(), collider=new ChunkCollider();
const terrain={}, owner={}, loaded=new Map();
const env={
  THREE, scene, collider, loaded, heightAt:()=>12, coverAt:()=>1,
  terrain:()=>terrain, texture:()=>new THREE.Texture()
};
const border=createBorder(env);
const settle=(pos,kp=null,low=false,season='bare')=>{
  for(let i=0;i<14;i++) border.update(pos,kp,season,low);
};
const triangles=()=>scene.children.reduce((n,m)=>n+m.geometry.index.count/3,0);
const group=name=>scene.children.filter(m=>m.name===name);
const walls=()=>collider.extra.filter(b=>!b.test);
const sentinel={test:true,x0:-10,z0:-10,x1:-9,z1:-9,top:2};
collider.addExtra([sentinel]);
settle(passive);
assert.equal(triangles(),0);
settle(north);
assert.equal(group('DMZ north fence').length,0);
assert.equal(walls().length,0);
settle(north,owner);
assert(group('DMZ north fence').length && walls().length);
settle(center,owner);
assert(group('DMZ boundary markers').length);
assert.equal(walls().length,0);
settle(south);
assert(group('DMZ south fence').length);
const full=triangles(),count=walls().length;
assert(full>1000 && count>24);
for (const m of scene.children) {
  const g=m.geometry;
  assert(g.boundingSphere.radius<125);
  for(const k of ['normal','position','uv','color']) assert(g.attributes[k].array.every(Number.isFinite));
  assert(g.index.array.every(i=>i<g.attributes.position.count));
}
const b=walls()[0];
const x=(b.x0+b.x1)/2,z=(b.z0+b.z1)/2;
assert(collider.push({x,z},.23,12),'The nearest visible panel stops walking');
assert(!collider.push({x,z},.23,20));
const meshes=scene.children.slice(),boxes=walls();
settle(south);
assert(scene.children.every((m,i)=>m===meshes[i]));
assert(walls().every((b,i)=>b===boxes[i]));
let freed=0;
const mat=meshes[0].material;
for(const obj of [...meshes.map(m=>m.geometry),mat,mat.map]) obj.addEventListener('dispose',()=>freed++);
settle(south,null,true);
assert(triangles()>0 && triangles()<full && walls().length<count);
assert.equal(freed,meshes.length+2);

// Streaming a road after arrival clears even a previously cached panel.
settle(south);
const key=Math.floor(x/500)+','+Math.floor(z/500);
loaded.set(key,{rs:[{w:8,pts:[[x-25,z],[x+25,z]]}]});
settle(south);
assert(!collider.push({x,z},.23,12));
assert(walls().length<count);
loaded.clear();
settle(south);
assert.equal(walls().length,count);
collider.byChunk.set(key,[{x0:x-1,x1:x+1,z0:z-1,z1:z+1,top:18}]);
settle(south);
assert(!collider.push({x,z},.23,12));
collider.byChunk.clear();
for (const [coverAt,terrainAt,kp] of [
  [()=>3,()=>terrain,null],[()=>1,()=>null,null],[()=>1,()=>terrain,{blocked:()=>true}]
]) {
  border.dispose();
  env.coverAt=coverAt;
  env.terrain=terrainAt;
  settle(south,kp);
  assert.equal(group('DMZ south fence').length,0);
  assert.equal(walls().length,0);
}
env.coverAt=()=>1;
env.terrain=()=>terrain;
settle(south,null,false,'autumn');
assert(walls().length);
settle(passive);
border.dispose();
assert.equal(scene.children.length,0);
assert.deepEqual(collider.extra,[sentinel]);
console.log('[PASS] DMZ guides, regional loading, graded fences, road and water gaps, LOD and collision cleanup');

// Exercise both shader paths against the installed Three chunks. The
// cutout sheet reserves one row for the tops of all three kinds of grass.
const {fieldWind,postWind}=await import('../public/dmz/wind.js');
const {reeds,sedge,brush,plain,boundary,warning,mesh,loops}=await import('../public/dmz/paint.js');
for(const [,v] of [brush,sedge]) assert.equal(v,reeds[1]);
for(const [,v,,h] of [plain,boundary,warning,mesh,loops]) {
  assert.notEqual(v,reeds[1]);assert.notEqual(v+h,reeds[1]);
}
function program(material,lib='lambert') {
  const shader={uniforms:{}, vertexShader:THREE.ShaderLib[lib].vertexShader};
  material.onBeforeCompile(shader);
  assert.ok(shader.vertexShader.includes('transformed += kpBend(position,'));
  return shader;
}
const oldMedia=globalThis.matchMedia, media={matches:false};
globalThis.matchMedia=()=>media;
const matDry=new THREE.MeshLambertMaterial({emissiveIntensity:.43});
const field=fieldWind(matDry.clone());
const cutout=program(field);
field.onBeforeRender();
const {value:wind}=cutout.uniforms.kpWind;
assert.ok(wind[0]>=0 && wind[0]<20*Math.PI && wind[1]>0);
assert.ok(!cutout.vertexShader.includes('gl_VertexID'));
const house=new THREE.Mesh(new THREE.BufferGeometry(),matDry);
postWind(house,51732,87504);
assert.notEqual(house.material,matDry);
const post=program(house.material);
assert.equal(post.uniforms.kpFirstGrass.value,51732);
assert.equal(post.uniforms.kpEndGrass.value,87504);
assert.ok(post.vertexShader.includes('gl_VertexID >= kpFirstGrass && gl_VertexID < kpEndGrass'));
const depth=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking});
const before=()=>house.onBeforeShadow(null,house,null,null,house.geometry,depth);
before();
const copy=house.customDepthMaterial;
assert.notEqual(copy,depth);
assert.equal(copy.depthPacking,depth.depthPacking);
const silhouette=program(copy,'depth');
assert.equal(silhouette.uniforms.kpWind.value,post.uniforms.kpWind.value);
assert.equal(silhouette.uniforms.kpEndGrass.value,post.uniforms.kpEndGrass.value);
// Cold or distant scenes without a leaf segment keep all their reed tips.
const plainPost=fieldWind(matDry.clone(),321);
assert.equal(program(plainPost).uniforms.kpEndGrass.value,0x7fffffff);
plainPost.dispose();
media.matches=true;
matDry.emissiveIntensity=.27;
before();field.onBeforeRender();
assert.equal(house.customDepthMaterial,copy);
assert.equal(house.material.emissiveIntensity,.27);
assert.equal(post.uniforms.kpWind.value[1],0);
assert.equal(wind[1],0);
for (const res of [matDry,field,house.material,house.geometry,depth,copy]) res.dispose();
if(oldMedia)globalThis.matchMedia=oldMedia;
else delete globalThis.matchMedia;
console.log('[PASS] DMZ cutout tips, post and flag shader, reduced motion and linked shadow phase');
