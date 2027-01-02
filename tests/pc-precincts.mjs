// Portable source comparisons. --country also runs the actual terrain
// sampler and original near workers on every registered precinct tile.
import assert from 'node:assert/strict';
import { BoxGeometry, Euler, Vector3 } from 'three';
import { ChunkCollider, decodeSurfaceTile, sampleTri } from '../src/streamer.js';
import * as street from '../src/street-props.js';
import { SITES } from '../public/props/gyeongju-sites.js';
import { PAVILIONS, TUMULI } from '../public/props/heritage-data.js';
import { make as heritage } from '../public/props/heritage-sites.js';
import { ROYAL_TOMBS } from '../public/props/royal-tombs-data.js';
import { make as royal } from '../public/props/royal-tombs.js';
import { hasPrecincts, precincts } from '../tools/pc/world/precincts.mjs';

const utc=Date.UTC(2026,3,1),heightAt=(x,z)=>54+Math.sin(x/400)+Math.cos(z/300);
const tile=([x,z])=>({tx:Math.floor(x/1000),tz:Math.floor(z/1000)});
const view=point=>({...tile(point),utc,heightAt,coll:new ChunkCollider(),roads:[]});
const source=point=>({tx:Math.floor(point[0]/500),tz:Math.floor(point[1]/500),H:heightAt,bAt:()=>[],rd:()=>false});
const empty={tx:0,tz:0,heightAt:()=>assert.fail('Unexpected terrain probe')};
assert.equal(hasPrecincts(0,0),false);
assert.deepEqual(precincts(empty),[]);

function validate({key,part:p}) {
  const n=p.pos.length/3;
  assert.match(key,/^[a-z0-9-]+$/);
  assert.ok(n>0 && p.idx.length%3===0);
  for (const [kind,channels] of Object.entries({pos:3,norm:3,col:3,uv:2,finish:2})) {
    assert.ok(p[kind] instanceof Float32Array && p[kind].length===n*channels,key+' '+kind);
    assert.ok(p[kind].every(Number.isFinite),key+' '+kind);
  }
  assert.ok(p.idx instanceof Uint32Array && p.idx.every(i=>i<n));
  assert.equal(new Set(p.idx).size,n);
  for (let i=0;i<n;i++) {
    assert.ok(Math.abs(Math.hypot(p.norm[i*3],p.norm[i*3+1],p.norm[i*3+2])-1)<1e-5,key+' normal');
    const k=p.finish[i*2];
    assert.ok(Number.isInteger(k) && k>=0 && k<=6 && p.finish[i*2+1]>=0);
  }
}

// Compare every GS vertex and finish channel to its original unrounded
// coordinates, including the mound wall extending beyond its owner's edge.
for (const site of SITES) {
  const options=view(site.o),{tx,tz}=options;
  assert.ok(hasPrecincts(tx,tz));
  const pick=o=>precincts(o).find(item=>item.key==='gyeongju-'+site.id);
  const record=pick(options),p=record.part;
  validate(record);
  let i=0;
  for (const b of site.build(heightAt,new Date(utc)).list) {
    const a=b.arrays();
    for (let j=0;j<b.count;j++,i++) {
      assert.equal(p.idx[i],i);
      for (let k=0;k<3;k++) {
        const offset=k===0?site.o[0]-tx*1000:k===2?site.o[1]-tz*1000:0;
        assert.equal(p.pos[3*i+k],Math.fround(a.position[0][3*j+k]+offset));
        assert.equal(p.norm[3*i+k],Math.fround(a.normal[0][3*j+k]));
        assert.equal(p.col[3*i+k],Math.fround(a.color[0][3*j+k]));
      }
      assert.equal(p.uv[2*i],Math.fround(a.uv[0][2*j]));
      assert.equal(p.uv[2*i+1],Math.fround(a.uv[0][2*j+1]));
      assert.equal(p.finish[2*i],a.kd[0][j]);
      assert.equal(p.finish[2*i+1],Math.fround(a.nl[0][j]));
    }
  }
  assert.equal(p.idx.length,i);
  if (site.id==='daereungwon') {
    assert.ok(p.pos.some((v,i)=>i%3===2 && v>1000));
    assert.notEqual(pick({...options,utc:Date.UTC(2026,0,5)}).part.idx.length,p.idx.length);
    const gap=new Error('Adjacent DEM missing');
    assert.throws(()=>pick({...options,heightAt(x,z) {
      if (z>=(tz+1)*1000) throw gap;
      return heightAt(x,z);
    }}),e=>e===gap);
    assert.deepEqual(pick(options),record);
    assert.ok(!precincts({...options,tz:tz+1}).some(r=>r.key===record.key));
  }
}

// The original pavilion is on water. Match every vertex of the sloping
// bridge, rail and lamp assemblies instead of flattening them onto land.
for (const [id,ring] of PAVILIONS) {
  const options=view(ring),items=heritage(street).pavilion(source(ring));
  const entry=precincts({...options,coverAt:()=>3}).find(r=>r.key===id);
  validate(entry);
  const {part:p}=entry,box=new BoxGeometry(),a=box.attributes.position;
  assert.ok(items.some(it=>it.p) && items.some(it=>it.lh));
  assert.equal(p.idx.length,items.length*box.index.count);
  let j=0;
  for (const it of items) {
    const rotation=new Euler(0,it.yaw,it.p||0,'YXZ'),scale=new Vector3(...it.s);
    for (const i of box.index.array) {
      const v=new Vector3().fromBufferAttribute(a,i).multiply(scale).applyEuler(rotation);
      const k=p.idx[j++];
      assert.equal(p.pos[k*3],Math.fround(it.x-options.tx*1000+v.x));
      assert.equal(p.pos[k*3+1],Math.fround(it.y+v.y));
      assert.equal(p.pos[k*3+2],Math.fround(it.z-options.tz*1000+v.z));
      assert.equal(p.finish[k*2+1],it.lh||0);
    }
  }
  box.dispose();
}

for (const [id,mound] of ROYAL_TOMBS) {
  const options=view(mound),record=precincts(options).find(r=>r.key===id);
  validate(record);
  let triangles=0;
  for (let tx=options.tx*2;tx<options.tx*2+2;tx++) for (let tz=options.tz*2;tz<options.tz*2+2;tz++) {
    const {boxes,domes}=royal(street).tomb({...source(mound),tx,tz});
    triangles+=boxes.length*12+domes.length*300;
  }
  assert.equal(record.part.idx.length,3*triangles);
}
const [x,z]=TUMULI[0],o=view([x,z]);
const moundCount=options=>precincts(options).find(r=>r.key==='tumuli')?.part.idx.length??0;
const before=moundCount(o);
assert.ok(moundCount({...o,roads:[{c:2,w:4,pts:[[x-2,z],[x+2,z]]}]})<before);
const wall={x0:x-2,z0:z-2,x1:x+2,z1:z+2,pts:[x-2,z-2,x+2,z-2,x+2,z+2,x-2,z+2]};
const byChunk=new Map([['wall',[wall]]]),copy=structuredClone(byChunk);
assert.ok(moundCount({...o,coll:{byChunk}})<before);
assert.deepEqual(byChunk,copy);
assert.equal(moundCount(o),before);
console.log('[PASS] Site ownership, source triangles and masks, seasonal tree, retry, road and building exclusions');

if (process.argv.includes('--country')) {
  const {manifest,openMap}=await import('../tools/pc/world/terrain.mjs');
  const {localWorker}=await import('../tools/pc/world/local-worker.mjs');
  const map=await openMap(),send=await localWorker(manifest);
  const costs=[],keys=new Set();
  let faces=0,retries=0;
  try {
    for (let tx=-120;tx<=320;tx++) for (let tz=-100;tz<=520;tz++) {
      if (!hasPrecincts(tx,tz)) continue;
      await map.prepare(tx,tz);
      const coll=new ChunkCollider(),roads=[],terrain=new Map();
      for (let i=2*tx;i<2*tx+2;i++) for (let j=2*tz;j<2*tz+2;j++) {
        const c=await send({id:1,...await map.cell(i,j,'near')},'built');
        coll.setChunk(c.key,c.coll,c.bounds);
        coll.setRoad(c.key,c.road,c.roadSegs);
        roads.push(...(c.roadSegs||[]));
      }
      // Force real edge requests to interrupt generation. Repeating it with
      // complete inputs must return the same rows, down to the last byte.
      const missing=Symbol('missing');
      let required;
      const H=(x,z)=>{
        const i=Math.floor(x/1000),j=Math.floor(z/1000);
        const grid=terrain.get(i+','+j);
        if (!grid) {required=[i,j];throw missing;}
        const {heights,n,x0,z0,cell,cover}=grid;
        return sampleTri(heights,n,n,x0,z0,cell,x,z,cover);
      };
      const args={tx,tz,coll,roads,utc,heightAt:H};
      let result,ms=0;
      required=[tx,tz];
      do {
        const [i,j]=required;
        assert.ok(!terrain.has(i+','+j));
        terrain.set(i+','+j,decodeSurfaceTile(await map.ground(i,j)));
        const start=performance.now();
        try {result=precincts(args);}
        catch (error) {
          if (error!==missing) throw error;
          retries++;
        }
        ms+=performance.now()-start;
      } while (!result);
      costs.push(ms);
      if (terrain.size>1) assert.deepEqual(precincts(args),result);
      for (const record of result) {
        validate(record);
        keys.add(record.key);
        faces+=record.part.idx.length/3;
      }
      console.log(tx,tz,result.map(({key,part})=>key+' '+part.idx.length/3).join(', '),Math.round(ms)+'ms');
    }
  } finally {map.restore();}
  assert.ok(retries>0 && costs.length>=20 && keys.size>=13 && faces>100000);
  console.log('[PASS] Registered precincts with source near workers',
    {tiles:costs.length,features:keys.size,faces,retries,medianMs:Math.round(costs.sort((a,b)=>a-b)[costs.length>>1]),
      maxMs:Math.round(costs.at(-1))});
}
