// The shipped JSON is part of the renderer. Exercise it with the actual
// bridge profiles, including the low graphics path and the legacy fallback.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Scene, Vector3, AdditiveBlending } from 'three';
import { buildHanRiverSystem, fountainOn, setHanRiverData, setHanWaterShader } from '../src/hanriver.js';
import { decodeTerrainTile } from '../src/chunk-format.js';
import { sampleTri } from '../src/streamer.js';
import { hanWater, range, island } from '../scripts/patches/han-water.mjs';

const json = f => JSON.parse(readFileSync(new URL('../public/' + f, import.meta.url)));
const {origin} = json('chunks/manifest.json');
const {hanWater:shader} = json('data/streamer-shaders.json');
for(const [key,fresh] of Object.entries(hanWater())) assert.equal(JSON.stringify(shader[key]),JSON.stringify(fresh));
const raw=json('data/han-river.json');
setHanRiverData(raw);
setHanWaterShader(shader);
const scene=new Scene(), han=buildHanRiverSystem(scene,origin);
const water=han.group.getObjectByName('han-water');
const {material,geometry}=water, {uniforms:u}=material;
const {lightMesh:light, fountainMesh:fountain,litBridgeCount:n}=han;
assert.equal(n,material.defines.NB);
assert.equal(n,24);
assert.equal(u.uA.value.length,n*4);
assert.equal(u.uB.value.length,n*4);
assert.equal(u.uP.value.length,n*3);
assert.match(material.fragmentShader,/\.16\*uWave/);
assert.equal((material.fragmentShader.match(/skyline\(col,/g)||[]).length,7);
assert.equal(light.material.uniforms.uF,u.uF);
assert.ok(light.material.forceSinglePass && !light.material.depthWrite);
assert.equal(light.material.blending,AdditiveBlending);
const {axis,uv,position}=light.geometry.attributes;
const triangles=light.geometry.index.count/3;
assert.ok(triangles<10000 && triangles===position.count/2);
assert.equal(axis.count,position.count);
assert.equal(uv.count,position.count);
const vec=(a,i)=>new Vector3().fromBufferAttribute(a,i);
for(let i=0;i<position.count;i+=4) {
  const p=vec(position,i), q=vec(position,i+1), d=q.clone().sub(p);
  assert.ok(d.length()>.003, 'zero length light '+i);
  assert.ok(vec(position,i+2).equals(q) && vec(position,i+3).equals(p));
  for(let j=i;j<i+4;j++) {
    assert.ok(d.distanceTo(vec(axis,j))<.003,'ribbon tangent '+j);
    assert.ok(Math.sign(uv.getX(j))===(j-i<2?-1:1) && Math.abs(uv.getX(j))<=1.61);
  }
}
for(const low of [false,true]) {
  for(const [tod,k] of [['night',1],['sunset',.55],['noon',0]]) {
    han.update(43.25,null,tod,low);
    assert.equal(light.visible,k>0);
    // 분수는 가동 철(3월 15일 ~ 10월 31일)에만 켜진다. 게임 시각이 없는 여기서는 철 안이면 예전처럼 해 질 녘과 밤 (tests/banpo-fountain-season.mjs)
    assert.equal(fountain.visible,fountainOn(Date.now(),undefined,false)<0 && k>0 && !low);
    assert.equal(u.uF.value.z,k);
    assert.equal(u.uF.value.x,43.25);
  }
}

// The three-candidate fragment loop must cover every span that could
// contribute to a reflection. vIndex is linear over each water triangle.
// Clip each triangle by the supporting planes of a capsule surrounding
// the bridge. The values at the clipped vertices bound the whole subset.
const spans=Array.from({length:n},(_,i)=>{
  const [x,z,ux,uz]=u.uA.value.slice(i*4,i*4+4);
  const [a,b,w,h]=u.uB.value.slice(i*4,i*4+4);
  assert.ok(Math.abs(Math.hypot(ux,uz)-1)<1e-5 && b>a && w && Math.abs(h)>1);
  return {x,z,ux,uz,a,b,w,h,mid:x+ux*(a+b)*.5};
});
assert.equal(spans.filter(r=>r.h<0).length,1);
assert.equal(spans.filter(r=>r.w<0).length,1);
// Isolated pin lights used to disappear at an oblique angle, even in
// clear view. The brightest two crossings can reach nearly a kilometre
// without exceeding the three-bridge neighbourhood.
assert.ok(range.standard>=580 && range.bright>=950);
for (const p of spans.filter(s=>s.w<0 || s.h<0)) {
  const ramp=p.w<0?'당산철교':'반포대교';
  assert.equal(raw.bridges[raw.packed.findIndex(e=>Math.abs(e[2]-p.x)<.01)][0],ramp);
}
const deck=spans.find(s=>Math.abs(s.x-raw.packed[raw.bridges.findIndex(b=>b[0]==='한강대교')][2])<.01);
assert.ok(deck && shader.f.includes('abs(o.x-('+deck.x.toFixed(2)+'))'));
const dem=new Map();
function terrain(s,u) {
  const x=deck.x+s*deck.ux-u*deck.uz, z=deck.z+s*deck.uz+u*deck.ux;
  const name='height_'+Math.floor(x/1000)+'_'+Math.floor(z/1000)+'.bin';
  if(!dem.has(name))dem.set(name,decodeTerrainTile(readFileSync(new URL('../public/chunks/'+name,import.meta.url))));
  const t=dem.get(name);
  return sampleTri(t.heights,t.n,t.n,t.x0,t.z0,t.cell,x,z,t.cover);
}
// Sample the clear channels as well as the sheltered part of the western
// shore. The soft transition is an estimate, not a measured shore line.
for(const u of [-210,-140,-70,0,70,140,210]) {
  const centre=island.centre+island.skew*u;
  const r=island.a*Math.sqrt(1-((u-island.lateral)/island.b)**2);
  for (const shift of [-.5,0,.5]) assert.ok(terrain(centre+shift*r,u)>5);
  for (const shift of [-1.8,1.8]) assert.ok(terrain(centre+shift*r,u)<4);
}
const pts=geometry.attributes.position;
function vertex(i) {
  const x=pts.getX(i), z=pts.getZ(i);
  let idx=0;
  for(let j=1;j<n;j++) if(Math.abs(x-spans[j].mid)<Math.abs(x-spans[idx].mid))idx=j;
  return [x,z,idx];
}
function clip(points,dist) {
  const out=[];
  for(let i=0;i<points.length;i++) {
    const a=points[i], b=points[(i+1)%points.length], da=dist(a), db=dist(b);
    if(da>=0)out.push(a);
    if((da>=0)!==(db>=0))out.push(a.map((k,j)=>k+(b[j]-k)*da/(da-db)));
  }
  return out;
}
const v=Array.from({length:pts.count},(_,i)=>vertex(i)), index=geometry.index.array;
let regions=0, worst=0;
for(let k=0;k<n;k++) {
  const {x,z,ux,uz,a,b,w,h:height}=spans[k];
  const reach=w<0 || height<0 ? range.bright : range.standard;
  const planes=Array.from({length:16},(_,j)=>{
    const angle=j*Math.PI/8, dx=Math.cos(angle), dz=Math.sin(angle);
    const dot=ux*dx+uz*dz;
    const h=Math.max((a-16)*dot,(b+16)*dot)+Math.abs(w)+reach;
    return ([px,pz])=>h-(px-x)*dx-(pz-z)*dz;
  });
  let hits=0;
  for(let j=0;j<index.length;j+=3) {
    let poly=[v[index[j]],v[index[j+1]],v[index[j+2]]];
    for(const plane of planes) {
      poly=clip(poly,plane);
      if(!poly.length)break;
    }
    if(!poly.length)continue;
    hits++;
    for(const [px,pz,value] of poly) {
      const i=Math.min(Math.max(0,Math.round(value)-1),n-3);
      worst=Math.max(worst,Math.abs(k-value));
      assert.ok(k>=i && k<i+3, 'reflection dropped '+[k,px,pz,value]);
    }
  }
  assert.ok(hits);
  regions+=hits;
}
han.dispose();
assert.equal(scene.children.length,0);
setHanWaterShader({ff:shader.ff});
const fallback=buildHanRiverSystem(scene,origin);
fallback.update(5,null,'night',true);
assert.equal(fallback.lightMesh.visible,false);
fallback.update(5,null,'night',false);
assert.ok(fallback.lightMesh.visible && fallback.lightMesh.material.isMeshBasicMaterial);
assert.ok(triangles*3 < fallback.lightMesh.geometry.index.count/3);
fallback.dispose();
console.log('Han deck lighting and reflection coverage',{n,triangles,regions,worst});
