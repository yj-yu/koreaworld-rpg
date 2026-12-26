// Exercise the packed footprints and the actual near worker with terrain.
// A north storefront is a visual detail, never a business in the KR economy.
import assert from 'node:assert/strict';
import { counters } from '../../public/app-ext/north-shops.js';
import { decodeChunk, encodeChunk, ROOF_PALETTE } from '../../src/chunk-format.js';
import { WORKER_TABLES } from '../../src/worker-tables.js';

const homes=new URL('../../public/app-ext/north-homes.js',import.meta.url).href;
const shops=new URL('../../public/app-ext/north-fronts.js',import.meta.url).href;
const pohang=new URL('../../public/app-ext/north-pohang.js',import.meta.url).href;
const seafront=new Set(['497,-937','497,-936','498,-936']);
export function facade(atlas,tx,tz) {
  if(atlas.fronts.some(([x,z])=>x===tx && z===tz))return shops;
  return seafront.has(tx+','+tz)?pohang:homes;
}

// Keep the separate seafront finish on its three actual cells. Compare
// both LODs and the ordinary worker on the same terrain and coordinates.
async function verifyPohang(w,build) {
  const found=[];
  let cost=0;
  for(const key of seafront){
    const [tx,tz]=key.split(',').map(Number);
    assert.equal(w.north.walls(tx,tz),pohang);
    const {buildings}=decodeChunk((await w.buildChunk(tx,tz)).raw);
    const demBuf=await w.buildTerrain(tx>>1,tz>>1);
    const target=buildings.filter(b=>b.k===1 && b.h>=28 && b.h<=41);
    const buffer=encodeChunk(tx,tz,target,[]);
    const near=await build(buffer,demBuf,pohang,'near');
    const mid=await build(buffer,demBuf,pohang,'mid');
    const plain=await build(buffer,demBuf,homes,'near');
    assert.deepEqual(near.wall,mid.wall);
    assert(!mid.det && !mid.coll);
    const records=o=>o.coll.map(({pts,k,top})=>({pts,k,top}));
    assert.deepEqual(records(near),records(plain));
    for(const mesh of [near.wall,near.det]){
      for(const a of [mesh.norm,mesh.uv,mesh.pos,mesh.col])assert(a.every(Number.isFinite));
      assert(mesh.idx.every(i=>i*3<mesh.pos.length));
    }
    for(const b of target){
      if(b.pts.length<8)continue;
      const one=await build(encodeChunk(tx,tz,[b],[]),demBuf,pohang,'near');
      if(!one.wall?.detail.includes(7010))continue;
      assert(b.hEst);
      assert.equal(one.coll.length,1);
      found.push(b.h);
      cost+=(one.wall.idx.length+one.det.idx.length)/3;
      const roof=one.coll[0].top;
      let high=0;
      for(let i=1;i<one.det.pos.length;i+=3)high=Math.max(high,one.det.pos[i]-roof);
      if(b.h===40.5)assert(high>3.55 && high<3.87,'two screens on the leading roofs');
    }
  }
  assert.deepEqual(found.sort((a,b)=>a-b),
    [28,31.5,31.5,31.5,31.5,31.5,34.5,34.5,34.5,34.5,37.5,37.5,37.5,40.5,40.5]);
  assert(cost<19000,'seafront geometry budget');
  assert.equal(w.north.walls(496,-936),homes);
  const coast=decodeChunk((await w.buildChunk(497,-935)).raw).buildings;
  const strip=coast.find(b=>b.pts.some((x,i)=>!(i%2) &&
    Math.abs(x-248655.312)<.15 && Math.abs(b.pts[i+1]+466974.182)<.15));
  assert.ok(strip && strip.h===10 && strip.k===0 && strip.pts.length===8,
    'keep the west strip at the estimated height of its low neighbours');
  console.log('Pohang Plaza',found.length,'residential volumes',cost,'near triangles');
}

export async function verifyCounters(w,atlas,manifest) {
  assert.deepEqual(atlas.fronts,counters.map(([tx,tz])=>[tx,tz]));
  let out,total=0,triangles=0;
  const types=new Set(),failures=[];
  const save=globalThis.self;
  globalThis.self={postMessage(m){out=m;}};
  try {
    await import('../../src/chunk-worker.js?northStores');
    await self.onmessage({data:{type:'init',grid:manifest.grid,tables:WORKER_TABLES,roofPalette:ROOF_PALETTE}});
    await verifyPohang(w,async(buffer,demBuf,walls,lod)=>{
      out=null;
      await self.onmessage({data:{type:'build',buffer,demBuf,walls,lod}});
      assert.equal(out?.type,'built',out?.message);
      return out;
    });
    for(const [tx,tz,rows] of counters) {
      assert.equal(w.north.walls(tx,tz),shops);
      const result=await w.buildChunk(tx,tz);
      const {buildings}=decodeChunk(result.raw);
      const demBuf=await w.buildTerrain(tx>>1,tz>>1);
      for(const row of rows){
        const match=buildings.filter(b=>row.slice(0,4).every((v,i)=>v===Math.round(b.pts[i]*10)));
        assert.equal(match.length,1,'Missing or ambiguous facade '+row);
        const b=match[0];
        assert.ok(Math.abs(row[4])*2<=b.pts.length);
        const buffer=encodeChunk(tx,tz,match,[]);
        const build=async(walls,lod='near')=>{
          out=null;
          await self.onmessage({data:{type:'build',buffer,lod,walls,demBuf}});
          assert.equal(out.type,'built',out.message);
          return out;
        };
        const plain=await build(homes),shop=await build(shops),mid=await build(shops,'mid');
        assert.equal(shop.shop,null);
        // A structured clone must preserve the association to this exact
        // ring even when multiple buildings share an edge or a cell.
        const coll=structuredClone(shop.coll);
        if(b.k===1 || b.k===2){
          assert.equal(coll.frontages?.size,1);
          const [edge,halfWidth]=coll.frontages.get(coll.find(item=>item.k===b.k).pts);
          assert.equal(edge,Math.abs(row[4])-1);
          assert(halfWidth>2 && halfWidth<=5.4);
        } else assert.equal(coll.frontages,undefined);
        const {frontages,...records}=shop.coll;
        assert.deepEqual(records,{...plain.coll});
        assert.deepEqual(shop.wall,plain.wall);
        assert(!mid.det);
        const added=((shop.det?.idx.length||0)-(plain.det?.idx.length||0))/3;
        if(added<=30)failures.push([row,b.h,b.k]);
        for(const f of [shop.det?.pos,shop.det?.norm,shop.det?.col])if(f)assert(f.every(Number.isFinite));
        // Check the actual packed GPU positions, including distant northern
        // cells where sub-centimetre details can collapse in Float32.
        const {pos,idx}=shop.det;
        for(let i=(plain.det?.idx.length||0);i<idx.length;i+=3){
          const a=idx[i]*3,b=idx[i+1]*3,c=idx[i+2]*3;
          const x=pos[b]-pos[a],y=pos[b+1]-pos[a+1],z=pos[b+2]-pos[a+2];
          const u=pos[c]-pos[a],v=pos[c+1]-pos[a+1],w=pos[c+2]-pos[a+2];
          if(x*v===y*u && y*w===z*v && z*u===x*w)failures.push(['flat',row,i]);
        }
        types.add(row[5]);total++;triangles+=added;
      }
    }
  }finally{
    if(save===undefined)delete globalThis.self;
    else globalThis.self=save;
  }
  console.log('KP storefronts',total,'types',types.size,'extra triangles',triangles);
  assert.deepEqual(failures,[]);
  assert.ok(total>160 && types.size>=15);
}
