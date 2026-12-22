// Run the station props with the browser's own Three exports. Heights
// here are centimetres, including the steepest part of the outer kerb.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import * as T from '../src/three-ns.js';
import { ChunkCollider } from '../src/streamer.js';
import { createFrameWork } from '../src/frame-work.js';
import { seasonTint } from '../src/season.js';
import { createScenery } from '../public/app-ext/north-gardens.js';

const page=name=>JSON.parse(inflateRawSync(readFileSync(new URL('../public/north/'+name+'.bin',import.meta.url))));
const data=page('station-gardens'),seats=page('park-seats');
assert.deepEqual(data.rows.map(r=>r.length),[13,13,29]);
assert.equal(data.slices.length,48);
assert.equal(data.posts.length,2);
const [cx,cz,cy]=data.centre.map(v=>v/100);
const anchors=[...data.rows.flat(),...data.posts];
assert.equal(new Set(anchors.map(r=>r.slice(0,2).join())).size,anchors.length);
const scene=new T.Scene(),collider=new ChunkCollider(),savedDoc=globalThis.document,now=Date.now;
const prior=globalThis.__koopWork;
const contact=(x,y,z)=>!!collider.push({x,z},.35,y+.5);
try {
  let today=1,lines=0;
  Date.now=()=>today*86400000;
  const context=new Proxy({stroke:()=>lines++},{get:(o,k)=>o[k] || (()=>{})});
  globalThis.document={createElement:()=>({getContext:()=>context})};
  const frames=globalThis.__koopWork=createFrameWork({room:0,least:0,most:0,later:()=>{}});
  const cancelled=new AbortController();
  const aborted=createScenery({T,scene,collider,data,signal:cancelled.signal});
  assert.equal(frames.pending,1);
  frames.pump();
  assert.equal(frames.pending,1);
  cancelled.abort();
  frames.pump();
  assert.equal(await aborted,undefined);
  assert.equal(collider.extra.length,0);
  assert.equal(scene.children.length,0);
  const built=createScenery({T,scene,collider,data});
  while(frames.pending)frames.pump();
  const garden=await built;
  const {floor}=garden.surface;
  assert.equal(scene.children.length,1);
  // The hedge, both turns of the curved board and the yield post.
  assert.equal(collider.extra.length,anchors.length+4);
  for(const [x,z,h] of anchors){
    assert.ok(contact(cx+x/100, h/100, cz+z/100));
    assert.ok(!contact(cx+x/100+.76, h/100, cz+z/100));
  }
  // Sample both the rise from the seat and the way onto the open walk.
  let benches=0;
  for(const [u,v,h,a,k] of seats){
    const x=u/100,z=v/100,t=a*Math.PI/18000;
    if(k || Math.hypot(x-cx,z-cz)>138)continue;
    benches++;
    for(const d of [0,.35,.72,1.02,1.32]){
      assert.ok(!contact(x-Math.sin(t)*d,h/100,z+Math.cos(t)*d));
    }
  }
  assert.equal(benches,52);
  // Both shoulders of the original loop now follow the outer paving.
  // north-map checks road clearance. Here even the walkable verge is off limits.
  const site=page('atlas').sites.find(p=>p.key==='station');
  const walks=JSON.parse(readFileSync(new URL('../scripts/north/promenades.json',import.meta.url)));
  assert.deepEqual(site.walks,walks.station);
  const {origin:o}=JSON.parse(readFileSync(new URL('../public/chunks/manifest.json',import.meta.url)));
  const t=site.angle*Math.PI/180,c=Math.cos(t),s=Math.sin(t);
  const px=(site.lon-o.lon)*o.kx,pz=(o.lat-site.lat)*o.kz;
  for(const q of site.walks)for(let i=2;i<q.length;i+=2){
    const dx=q[i]-q[i-2],dz=q[i+1]-q[i-1],d=Math.hypot(dx,dz),n=Math.ceil(d/.15);
    for(let j=0;j<=n;j++)for(const off of [-.62,0,.62]){
      const a=q[i-2]+dx*j/n-dz*off/d,b=q[i-1]+dz*j/n+dx*off/d;
      assert.equal(floor(px+c*a-s*b,pz+s*a+c*b),undefined);
    }
  }
  for(const [j,ray] of data.slices.entries()){
    const t=j*Math.PI/24,r=ray[0]/100;
    assert.ok(r>8 && r<13 && ray.every(Number.isInteger));
    const walk=d=>floor(cx+d*Math.cos(t),cz+d*Math.sin(t));
    assert.equal(walk(r+.04),undefined);
    assert.ok(Math.abs(walk(r)-(ray[4]/100+.112))<.0001);
    assert.ok(Math.abs(walk(r*.983)-(ray[4]/100*.932+ray[3]/100*.068+.134))<.0001);
    assert.ok(Math.abs(walk(r*.75)-(ray[3]/100+.097))<.0001);
    const hit=d=>contact(cx+d*r*Math.cos(t),cy,cz+d*r*Math.sin(t));
    assert.equal(hit(.9),j>=44); // the sign and both curved sections
    assert.ok(!hit(.807) && !hit(.993)); // both sides remain passable
    assert.ok(contact(cx+.631*r*Math.cos(t),cy,cz+.631*r*Math.sin(t)));
  }
  const mesh=scene.children[0],[shade]=mesh.children,map=mesh.material.map;
  assert.ok(mesh.position.distanceTo(new T.Vector3(cx,0,cz))<.001);
  const clock=(k,h)=>{
    const draw=garden.watch(()=>({k,a:1}),seasonTint,h);
    while(frames.pending)frames.pump();
    return draw;
  };
  await clock('summer',12);
  assert.ok(lines>0 && mesh.visible);
  assert.equal(mesh.children.length,1);
  const glow=shade.geometry,dayCount=glow.drawRange.count;
  assert.ok(dayCount>0 && dayCount<glow.index.count);
  const color=mesh.geometry.attributes.color,summer=color.array.slice(),v=map.version;
  await clock('summer',22);
  assert.equal(map.version,v);
  assert.equal(glow.drawRange.count,glow.index.count);
  assert.equal(shade.material.map,map);
  assert.equal(shade.material.depthWrite,false);
  // Two times two lenses, eight chevrons, and the yield sign share one draw.
  assert.equal((glow.index.count-dayCount)/3,8+16+13);
  const light=glow.attributes.color;
  let red=0,lenses=0;
  for(let j=0;j<light.count;j++){
    if(light.getX(j)>light.getY(j)*3 && light.getX(j)>.05)red++;
    if(light.getX(j)===1)lenses++;
  }
  assert.ok(red>=6);
  assert.equal(lenses,16);
  today++;await clock('autumn',13);
  assert.notDeepEqual(color.array,summer);
  assert.equal(glow.drawRange.count,dayCount);
  const before=lines,shadeInLeaf=light.getW(0),bulbAlpha=light.getW(light.count-1);
  today++;await clock('bare',13);
  assert.ok(lines>before && light.getW(0)<shadeInLeaf);
  assert.equal(light.getW(light.count-1),bulbAlpha);
  today++;await clock('summer',13);
  assert.deepEqual(color.array,summer);
  let memory=Math.ceil(map.image.width*map.image.height*4*4/3),triangles=0;
  for(const {geometry:g} of [mesh,shade]){
    triangles+=g.index.count/3;
    const N=g.attributes.position.count;
    assert.ok(g.index.array.every(i=>i<N));
    for(const a of [...Object.values(g.attributes),g.index]){
      assert.ok(a.array.every(Number.isFinite));
      memory+=a.array.byteLength;
    }
    for(const attr of Object.values(g.attributes))assert.equal(attr.count,N);
  }
  assert.ok(memory<2000000 && triangles<20000);
  let freed=0;
  for(const part of [mesh.geometry,mesh.material,map,shade.geometry,shade.material])part.addEventListener('dispose',()=>freed++);
  garden.dispose();garden.dispose();
  assert.equal(scene.children.length,0);
  assert.equal(collider.extra.length,0);
  assert.equal(freed,5);
  console.log('Station gardens',benches,'bench approaches,',triangles,'triangles,',memory,'bytes');
} finally {
  globalThis.__koopWork=prior;
  Date.now=now;
  if(savedDoc===undefined)delete globalThis.document;
  else globalThis.document=savedDoc;
}
