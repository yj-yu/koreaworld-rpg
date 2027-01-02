// --country reads the game's 68 near chunks, in one worker, without
// touching the installed sample pack or starting an editor.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync,readFileSync } from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import * as THREE from 'three';
import { createMeadow } from '../public/app-ext/meadow.js';
import { make } from '../public/props/hill-cover.js';
import { PORTS } from '../public/harbours/ports.js';
import * as street from '../src/street-props.js';
import { createPropBlocker } from '../src/props/streetlights.js';
import { encodeChunk } from '../src/chunk-format.js';
import { ChunkCollider,decodeSurfaceTile,sampleTri } from '../src/streamer.js';
import { encodeMesh } from '../tools/pc/ue-mesh.mjs';
import { groundcover,groundcoverGroups,groundcoverLimit } from '../tools/pc/world/groundcover.mjs';
import { clearRoadGrass } from '../tools/pc/world/grass-road.mjs';

const hill='nature/hill-grass',lawn='nature/lawn',models=new Map();
const almost=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,`${a} != ${b}`);
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const groups=await groundcoverGroups(async(id,tier,entry,category,bytes)=>{
  assert.equal(category,'map');
  assert.equal(tier,'base');
  assert.equal(entry.sha256,digest(bytes));
  assert.match(entry.license,/AGPL/);
  const doc=await new NodeIO().readBinary(bytes),root=doc.getRoot();
  assert.equal(root.listMeshes().length,1);
  const node=root.listNodes()[0],prim=node.getMesh().listPrimitives()[0];
  assert.equal(prim.getMaterial().getName(),'det');
  assert.equal(prim.getMaterial().getDoubleSided(),true);
  const mesh=encodeMesh(node,prim);
  assert.equal(mesh.toString('ascii',0,4),'KWM1');
  const n=mesh.readUInt32LE(4);
  assert.equal(n,id===hill?65:108);
  assert.equal(mesh.readUInt32LE(8),id===hill?117:108);
  const position=prim.getAttribute('POSITION').getArray(),color=prim.getAttribute('COLOR_0').getArray();
  models.set(id,{position,color});
  let flex=0,roots=0;
  for(let i=0;i<n;i++) {
    const row=16+i*56;
    const tag=mesh.readFloatLE(row+32),wind=mesh.readFloatLE(row+36),height=mesh.readFloatLE(row+8);
    assert.equal(tag,1);
    assert.ok(wind>=0 && wind<=1);
    if(height<0) { assert.equal(wind,0);roots++; }
    if(wind>0) flex++;
    assert.ok(Math.hypot(position[i*3],position[i*3+2])<(id===hill?1:.4));
    assert.ok(color[3*i+1]>0 && color[3*i+1]<1);
  }
  assert.equal(roots,id===hill?26:72);
  assert.equal(flex,n-roots);
  return entry.sha256;
});
assert.deepEqual(groups.map(g=>g.id),[hill,lawn]);
assert.ok(groups.every(g=>g.category==='prop' && g.variants.length===1));
assert.deepEqual(await groundcoverGroups((id,t,e,c,b)=>digest(b)),groups);

// Compare the entire lawn prototype to the real, fully lit summer mesh.
const scene=new THREE.Scene(),camera={position:{x:0,y:1,z:0}},weather={snowCover:0};
const meadow=createMeadow(THREE,camera,{scene,coll:{kindAt:()=>0},heightAt:()=>0,weather,
  coverAt:(x,z)=>x===.25&&z===.25?5:0});
meadow.update(true);
const blade=scene.children[0],attrs=blade.geometry.attributes;
assert.equal(blade.geometry.drawRange.count,108);
for(const [j,v] of models.get(lawn).position.entries()) {
  almost(v,attrs.position.array[j]-(j%3===1?0:.25));
  assert.equal(models.get(lawn).color[j],attrs.color.array[j]);
}
weather.snowCover=.081;
meadow.update(true);
assert.ok(!blade.visible);
weather.snowCover=0;camera.position.y=8.01;
meadow.update(true);
assert.ok(!blade.visible);
meadow.dispose();
assert.equal(scene.children.length,0);

const coll=new ChunkCollider();
const opts={tx:0,tz:0,manifest:{},coll,roads:[],blocked:()=>false,heightAt:()=>0,coverAt:()=>2};
const base=groundcover(opts);
assert.equal(base.length,groundcoverLimit);
assert.equal(new Set(base.map(p=>p.location.join(','))).size,base.length);
assert.ok(base.some(p=>p.asset===hill) && base.some(p=>p.asset===lawn));
const keys=new Map(),source=make(street);
const keyOf=(x,z)=>x.toFixed(6)+','+z.toFixed(6);
for(let i=0;i<2;i++) for(let j=0;j<2;j++)
  for(const p of source.place({tx:i,tz:j,H:opts.heightAt,cover:opts.coverAt}))
    if(p.t===2) keys.set(keyOf(p.x,p.z),p);
const quadrants=new Set();
for(const {asset,location:[n,e,h],scale,yaw} of base) {
  const x=e/100,z=-n/100;
  assert.ok(x>0 && x<1000 && z>0 && z<1000 && h===0);
  quadrants.add(Math.floor(x/500)+2*Math.floor(z/500));
  if(asset===lawn) {
    almost(x%.5,.25);almost(z%.5,.25);
    assert.deepEqual(scale,[1,1,1]);
  } else {
    const p=keys.get(keyOf(x,z));
    assert.ok(p);
    assert.deepEqual(scale,[p.s[2],p.s[0],p.s[1]]);
    almost(yaw,-p.yaw*180/Math.PI);
  }
}
assert.equal(quadrants.size,4);
for(const code of [0,3,4,6]) assert.deepEqual(groundcover({...opts,coverAt:()=>code}),[]);
for(const code of [1,12]) {
  const rows=groundcover({...opts,coverAt:()=>code});
  assert.ok(rows.length && rows.every(p=>p.asset===hill));
}
const seoul={chunks:{'0,0':1,'1,0':1,'0,1':1,'1,1':1}};
assert.deepEqual(groundcover({...opts,coverAt:()=>1,manifest:seoul,heightAt:()=>60}),[]);
assert.deepEqual(groundcover({...opts,coverAt:()=>5,heightAt:x=>x*.65}),[]);
const [xq,zq]=Object.values(PORTS)[0].at;
const port=groundcover({...opts,tx:Math.floor(xq/1000),tz:Math.floor(zq/1000),coverAt:()=>5});
assert.ok(port.length && port.every(({location:[n,e]})=>
  Math.hypot(e/100+Math.floor(xq/1000)*1000-xq,-n/100+Math.floor(zq/1000)*1000-zq)>34));
assert.deepEqual(groundcover(opts),base);
console.log('[PASS] Source tuft transforms, lawn blades, wind, budget, mixed cover, slopes, port and revisit');

// A stop, a pedestrian way, a building and a piece of actual raised
// pavement with no centreline. A road-only exclusion misses the last one.
const fixture=new ChunkCollider();
const roads=[{c:7,w:4,pts:[[20,150],[480,150]]}];
const paving={pos:new Float32Array([20,0,245,20,0,255,480,0,245,480,0,255]),
  norm:new Float32Array([0,1,0,0,1,0,0,1,0,0,1,0]),uv:new Float32Array(8),
  idx:new Uint32Array([0,2,1,1,2,3]),detail:new Float32Array([1,1,1,1])};
const buildings=[{x0:40,z0:300,x1:440,z1:375,pts:[40,300,440,300,440,375,40,375],top:10}];
fixture.setChunk('0,0',buildings);
fixture.setRoad('0,0',paving,roads);
const avoid=[{x:122,z:87,r:5.5}];
const before=structuredClone({roads,buildings,avoid});
const area={...opts,coll:fixture,roads,avoid,coverAt:(x,z)=>x<500&&z<500?2:3,
  blocked:(x,z,r)=>fixture.hits({x,z},r)};
const filtered=groundcover(area);
assert.ok(filtered.length>100);
for(const {asset,location:[n,e],scale} of filtered) {
  const x=e/100,z=-n/100,r=asset===hill?scale[0]:.4;
  assert.ok(x<500 && z<500 && !fixture.kindAt(x,z));
  assert.ok(Math.hypot(x-122,z-87)>=5.5+r);
  assert.ok(street.segD(x,z,20,150,480,150)>=2+r);
  assert.ok(x<20 || x>480 || z<=245-r || z>=255+r);
  assert.ok(x<40 || x>440 || z<=300-r || z>=375+r);
}
assert.deepEqual({roads,buildings,avoid},before);
assert.deepEqual(groundcover({...area,blocked:()=>true}),[]);
assert.deepEqual(groundcover(area),filtered);
console.log('[PASS] Stop circles, footpath, raised paving, water, occupied plots and untouched inputs');

// The south owner can place its deck well inside the adjacent tile.
// Preserve a tuft in either vertical gap and across the diagonal edge.
{
  const tx=-1,tz=2,x=-412,z=2940;
  const position=(asset,y,u=0,v=0)=>({asset,location:[-(z+v-2000)*100,(x+u+1000)*100,y*100],
    yaw:-312,scale:[1,1,1]});
  const above=position(hill,12),below=position(hill,6),diagonal=position(hill,2,5,5);
  const other=position('models/tree-ginkgo',2),deck=position(hill,2),tiny=position(lawn,2);
  const original=[above,deck,other,below,tiny,diagonal],expected=[above,other,below,diagonal];
  const road={pos:Float32Array.of(x-8,2.02,z-8,x-8,2.02,z+12,x+12,2.02,z-8),idx:Uint32Array.of(0,1,2)};
  const page={tx:-1,tz:6,road,lod:'near'};
  const before=structuredClone({original,page});
  const cover=original.slice();
  await clearRoadGrass({tx,tz,cover,owners:[page]});
  assert.deepEqual(cover,expected);
  assert.ok(cover.every((p,i)=>p===expected[i]));
  const raw=encodeChunk(-1,6,[],[{pts:[x,z-5,x,3010],w:18,c:2}]);
  const far=encodeChunk(-2,6,[],[{pts:[-865,3050,-720,3110],w:18,c:2}]);
  let calls=0;
  const live={tx,tz,neighbours:[far,raw,raw],map:{cell:(...args)=>{
    assert.deepEqual(args,[-1,6,'near']);calls++;return {};
  }},send:()=>page};
  for(const owners of [[],[page]]) {
    const items=original.slice();
    await clearRoadGrass({...live,cover:items,owners});
    assert.deepEqual(items,expected);
    assert.equal(calls,1);
  }
  await clearRoadGrass({...live,owners:[],cover:[]});
  assert.equal(calls,1);
  // The short lawn reaches 80 mm. A projected surface at 95 mm only
  // intersects after the source's 25 mm lowering. Test both render paths.
  const marked={...road,pos:road.pos.map((v,i)=>i%3===1?2.095:v),uv:new Float32Array(6),
    detail:new Float32Array(3).fill(1440),col:Float32Array.of(-64,0,0,-64,0,0,-64,0,0)};
  const local={idx:road.idx,pos:marked.pos.map((v,i)=>v-[tx*1000,.025,tz*1000][i%3])};
  for(const [surface,predicted] of [[{road:{idx:road.idx,pos:marked.pos}},[tiny]],
      [{road:marked},[]],[{road:local,local:true},[]]]) {
    const items=[tiny];
    await clearRoadGrass({tx,tz,cover:items,owners:[{...page,...surface}]});
    assert.deepEqual(items,predicted);
  }
  almost(marked.pos[1],2.095);
  assert.deepEqual({original,page},before);
  console.log('[PASS] Adjacent road owner, exact blade hits, underpass, diagonal, unrelated owner and revisit');
}

if(process.argv.includes('--country')) {
  const {manifest,openMap}=await import('../tools/pc/world/terrain.mjs');
  const {localWorker}=await import('../tools/pc/world/local-worker.mjs');
  const {places}=await import('../tools/pc/world/visits.mjs');
  const map=await openMap(),send=await localWorker(manifest);
  const costs=[];
  let active=0,allHills=0,allLawns=0,checked=0;
  try {
    for(const {key,site:{tile:[tx,tz]}} of places) {
      await map.prepare(tx,tz);
      const ground=decodeSurfaceTile(await map.ground(tx,tz));
      const {heights,n,x0,z0,cell,cover}=ground,ox=tx*1000,oz=tz*1000;
      const inside=(x,z)=>x>=ox && x<ox+1000 && z>=oz && z<oz+1000;
      const heightAt=(x,z)=>sampleTri(heights,n,n,x0,z0,cell,x,z,cover);
      const coverAt=(x,z)=>inside(x,z)?cover[Math.round((z-z0)/cell)*n+Math.round((x-x0)/cell)]:3;
      const coll=new ChunkCollider(),roads=[],avoid=[],owners=[],neighbours=new Set();
      const blocked=createPropBlocker({manifest,streamer:{hasTerrainAt:inside,korea:map.korea},coll});
      for(let i=2*tx;i<2*tx+2;i++) for(let j=2*tz;j<2*tz+2;j++) {
        const job={id:1,...await map.cell(i,j,'near')};
        for(const raw of job.nbBufs??[]) neighbours.add(raw);
        const chunk=await send(job,'built');
        owners.push({tx:i,tz:j,lod:chunk.lod,road:chunk.road});
        coll.setChunk(chunk.key,chunk.coll,chunk.bounds);
        coll.setRoad(chunk.key,chunk.road,chunk.roadSegs);
        roads.push(...(chunk.roadSegs||[]));
      }
      for(let i=Math.floor((ox-12)/16000);i<=Math.floor((ox+1012)/16000);i++)
        for(let j=Math.floor((oz-12)/16000);j<=Math.floor((oz+1012)/16000);j++) {
          const path=new URL('../public/korea/bs_'+i+'_'+j+'.json',import.meta.url);
          if(!existsSync(path)) continue;
          for(const [u,v] of JSON.parse(readFileSync(path))) {
            const x=u/10,z=v/10;
            if(x>=ox-12 && x<=ox+1012 && z>=oz-12 && z<=oz+1012) avoid.push({x,z,r:5.5});
          }
        }
      const args={manifest,tx,tz,coll,roads,blocked,coverAt,heightAt,avoid};
      const start=performance.now(),rows=groundcover(args),ms=performance.now()-start;
      const clipped=rows.slice(),begin=performance.now();
      await clearRoadGrass({tx,tz,cover:clipped,owners,neighbours,map,send});
      const roadsMs=Math.round(performance.now()-begin);
      const survivors=new Set(clipped);
      assert.deepEqual(rows.filter(it=>survivors.has(it)),clipped);
      costs.push(ms);
      assert.ok(rows.length<=groundcoverLimit);
      const hills=rows.filter(p=>p.asset===hill).length;
      allHills+=hills;allLawns+=rows.length-hills;
      if(rows.length) active++;
      for(const {asset,location:[n,e,h],scale:[sz,sx,sy],yaw} of rows) {
        const x=ox+e/100,z=oz-n/100,y=h/100,r=asset===hill?sx:.4;
        const land=coverAt(x,z);
        assert.ok((asset===hill?[1,2,6,12]:[2,5]).includes(land));
        assert.ok(inside(x,z) && !coll.kindAt(x,z) && !blocked(x,z,r));
        assert.ok(Math.abs(y-heightAt(x,z))<.035);
        for(const a of avoid) assert.ok(Math.hypot(a.x-x,a.z-z)>=r+a.r);
        const a=-yaw*Math.PI/180,c=Math.cos(a),s=Math.sin(a),p=models.get(asset).position;
        let visible=false;
        for(let i=0;i<p.length;i+=3) {
          const X=x+c*p[i]*sx+s*p[i+2]*sz,Z=z-s*p[i]*sx+c*p[i+2]*sz;
          assert.ok(!coll.kindAt(X,Z) && coverAt(X,Z)!==3,key+' blade at '+X+','+Z);
          const lift=y+p[i+1]*sy-heightAt(X,Z);
          if(p[i+1]<0) assert.ok(lift<=.00001,key+' root above ground by '+lift+' m');
          else if(lift>.005) visible=true;
          checked++;
        }
        assert.ok(visible,key+' fully buried grass');
      }
      console.log(key,{hills,lawns:rows.length-hills,ms:Math.round(ms),removed:rows.length-clipped.length,roadsMs});
    }
  } finally {map.restore();}
  assert.equal(costs.length,17);
  assert.ok(active>5 && allHills>0 && allLawns>0);
  console.log('[PASS] 17 centres, real blades on the original mesh and stops',
    {active,allHills,allLawns,checked,medianMs:Math.round(costs.sort((a,b)=>a-b)[8]),maxMs:Math.round(costs.at(-1))});
}
