// Feed the same villa into the game and the offline PC renderer. No GL
// context, scene service, map pack or Blender installation is needed.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import * as THREE from '../src/three-ns.js';
import { ChunkCollider } from '../src/streamer.js';
import { createWallUnits,placeUnits } from '../src/wall-units.js';
import { barsAsset,hoseAsset,pipesAsset,unitAsset,unitWriter,supportIndex,wallFixtures } from '../tools/pc/world/wall-units.mjs';
import { buildingFixtures,cabinetDetail } from '../tools/pc/world/wall-unit-art.mjs';
import { inspect } from '../tools/pc/catalog.mjs';

const {values:{atlas}}=parseArgs({options:{atlas:{type:'string'}}});
const near=(a,b,tol=1e-5)=>assert(Math.abs(a-b)<tol,a+' != '+b);
const kinds=[unitAsset,barsAsset,pipesAsset,hoseAsset];
const villa={k:2,pts:[40,40,60,40,60,52,40,52],x0:40,x1:60,z0:40,z1:52,top:14};
const items=placeUnits({coll:[villa],rd:()=>false,bAt:()=>[villa],H:()=>0,ter:()=>true});
const coll=new ChunkCollider();
coll.setChunk('0,0',[villa]);
const scene=new THREE.Scene();
const layer=createWallUnits({scene,coll,isLowSpec:()=>false,heightAt:()=>0,
  streamer:{root:{children:[]},mats:{},committedCount:1,signRev:0,hasTerrainAt:()=>true,*roadWaysAround() {}}});
const convert=(src,signs=[],entries=[],tx=0,tz=0)=>{
  const w=unitWriter(tx,tz,signs,entries),out=[];
  try { for(const it of src) w.write(it,out); }
  finally {w.dispose();}
  return out;
};
try {
  for(let f=0;f<500&&(f<5||layer.busy||!layer.mesh.count);f++) {
    layer.update(1/60,{x:50,y:0,z:50});
    await new Promise(r=>setImmediate(r));
  }
  assert.equal(layer.mesh.count,items.length);
  const draw=convert(layer.items);
  const main=draw.filter(row=>row.asset===unitAsset||row.asset===barsAsset);
  assert.equal(main.length,items.length);
  assert(kinds.every(id=>draw.some(row=>row.asset===id)));
  const m=new THREE.Matrix4(),tint=new THREE.Color();
  for(const [i,row] of main.entries()) {
    layer.mesh.getMatrixAt(i,m);
    layer.mesh.getColorAt(i,tint);
    const v=m.elements,mirrored=m.determinant()<0;
    assert.equal(row.asset,mirrored?barsAsset:unitAsset);
    assert.deepEqual(row.location,[-v[14]*100,v[12]*100,v[13]*100]);
    near(row.scale[0],Math.hypot(v[8],v[10]));
    near(row.scale[1],Math.hypot(v[0],v[2]));
    near(row.scale[2],v[5]);
    near(Math.cos(row.yaw*Math.PI/180)*row.scale[1],v[0]);
    near(Math.sin(row.yaw*Math.PI/180)*row.scale[1],v[2]);
    assert.deepEqual(row.fixtureTint,mirrored?undefined:tint.toArray().map(c=>Math.round(255*c)));
  }
  for(const id of [pipesAsset,hoseAsset]) {
    const rows=draw.filter(row=>row.asset===id),mesh=scene.children.find(m=>m.name===id.split('/')[1]);
    assert.equal(rows.length,mesh.count);
    for(const [i,row] of rows.entries()) {
      mesh.getMatrixAt(i,m);
      mesh.getColorAt(i,tint);
      const v=m.elements;
      assert.deepEqual(row.location,[-v[14]*100,v[12]*100,v[13]*100]);
      near(row.scale[1],Math.hypot(v[0],v[2]));
      assert.deepEqual(row.fixtureTint,tint.toArray().map(c=>Math.round(255*c)));
    }
  }
} finally {layer.dispose();}

// A clipped wall keeps just its surviving side. Opposite, sloping,
// removed, degenerate and overly distant faces are not valid mounts.
const south={pos:[40,0,52,60,0,52,60,14,52,40,14,52],idx:[0,1,2,0,2,3],
  norm:[0,0,1,0,0,1,0,0,1,0,0,1]};
const check=supportIndex(south);
assert(check(50,7,52,0,1)&&check(42,12,52.04,0,1));
for(const p of [[40,7,52,0,-1],[50,18,52,0,1],[50,8,52.1,0,1],[39,2,52,0,1]])
  assert(!check(...p));
for(const idx of [[],[0,1,1]])assert(!supportIndex({...south,idx})(50,0,52,0,1));
assert(!supportIndex({...south,norm:south.norm.map((v,i)=>i%3===1?.1:v)})(50,7,52,0,1));
const ctx={tx:0,tz:0,coll,roads:[],signs:[],heightAt:()=>0};
assert.deepEqual(wallFixtures(ctx,new Map(),[]),[]);
const walls=new Map([['0,0',south]]),stats={candidates:0};
const keep=wallFixtures(ctx,walls,[],stats);
assert.deepEqual(keep,convert(items.filter(it=>it.z===52)));
assert.equal(stats.candidates,items.length);
assert.deepEqual(wallFixtures({...ctx,tx:1},walls,[]),[]);
assert.deepEqual(coll.byChunk.get('0,0'),[villa]);

// Original stair and sign decisions also suppress attached tubes.
const sample={x:5,z:3,y:4,yaw:1,hose:true,off:1.1};
const sampleRows=convert([sample]);
assert.deepEqual(sampleRows.map(r=>r.asset),[unitAsset,pipesAsset]);
assert.deepEqual(sampleRows[0].fixtureTint,[304,271,204]);
const stair={asset:'models/villa-stair-entry',location:[-300,500,0]};
assert.deepEqual(convert([sample],[],[stair]),[]);
assert.deepEqual(convert([{...sample,x:-995,z:2003}],[],[stair],-1,2),[]);
const face=[4,3,0,0,0,0,0,1,1,0];
for(const level of [1,5]) {
  const sign=[face,1,.8,0,3.5,4.8,level];
  assert.deepEqual(convert([sample],[sign]),[]);
  assert.deepEqual(convert([sample],[sign.slice(0,4).concat(10,11,level)]),sampleRows);
}
assert.deepEqual(convert([sample]),sampleRows);

// Use the high-detail cabinet only within the original mounting envelope.
const base=readFileSync(new URL('../public/models/wall-ac-unit.glb',import.meta.url));
const hi=await cabinetDetail(base),lo=await cabinetDetail(base,new URL('./absent-unit.glb',import.meta.url));
const [a,b,c]=await Promise.all([base,lo.glb,hi.glb].map(bytes=>inspect(bytes,unitAsset)));
assert(c.triangles>b.triangles&&b.triangles>=a.triangles);
for(const mesh of [b,c]) mesh.bounds.forEach((x,i)=>near(x,a.bounds[i],.002));
await assert.rejects(cabinetDetail(base,new URL('../public/models/villa-stair-entry.glb',import.meta.url)),/brackets/);
const triangles=new Map([[unitAsset,c.triangles],[barsAsset,66],[pipesAsset,300],[hoseAsset,84]]);
const parts=await buildingFixtures(async(id,variant,entry,type,bytes)=>{
  assert.equal(variant,'base');
  assert.equal(type,'prop');
  assert.match(entry.sha256,/^[0-9a-f]{64}$/);
  const mesh=await inspect(bytes,id);
  assert.equal(mesh.triangles,triangles.get(id));
  assert(mesh.bounds[2]>=0,'No reflected geometry inside the wall');
  return {parts:[{}]};
});
assert.deepEqual(parts.map(g=>g.id),kinds.slice(1));
for(const g of parts) assert.equal(!!g.variants[0].parts[0].fixtureTint,g.id!==barsAsset);

if(atlas) {
  const json=(...names)=>JSON.parse(readFileSync(join(atlas,...names)));
  const {groups}=json('World.json');
  for(const id of kinds) {
    const g=groups.find(g=>g.id===id);
    assert.equal(g.category,'prop');
    const p=g.variants[0].parts;
    assert.equal(p.reduce((sum,part)=>sum+part.indices/3,0),triangles.get(id));
  }
  for(const g of groups) for(const v of g.variants) for(const p of v.parts)
    assert.equal(!!p.fixtureTint,kinds.includes(g.id)&&g.id!==barsAsset,g.id);
  const counts=Object.fromEntries(kinds.map(k=>[k,0])),colors=new Set();
  const {places}=json('Visits','Index.json');
  assert.equal(places.length,17);
  for(const place of places) {
    const {layout}=json('Visits','Regions',place.tile.join('_')+'.json');
    let anchor;
    for(const row of layout.instances) {
      const {asset,fixtureTint:t,location:l,scale:s,yaw}=row;
      if(!kinds.includes(asset)) {assert.equal(t,undefined); continue;}
      counts[asset]++;
      assert([yaw,...l,...s].every(Number.isFinite)&&s.length===3&&s.every(x=>x>0));
      if(asset===barsAsset) { assert.equal(t,undefined); anchor=undefined; continue; }
      assert(t.length===3&&t.every(c=>Number.isInteger(c)&&c>=0&&c<=384));
      if(asset===unitAsset) { anchor=row; colors.add(t.join(',')); }
      else {
        assert.deepEqual(l,anchor.location,'Cable detached from cabinet');
        near(Math.cos(yaw*Math.PI/180),Math.cos(anchor.yaw*Math.PI/180));
        near(Math.sin(yaw*Math.PI/180),Math.sin(anchor.yaw*Math.PI/180));
      }
    }
  }
  assert(Object.values(counts).every(n=>n>0)&&colors.size>10);
  console.log({counts,cabinetColors:colors.size});
}
console.log('[PASS] Wall placement, original game transforms, signs, stairs, bars and cables',
  {game:items.length,clipped:keep.length,triangles:[a.triangles,b.triangles,c.triangles]});
