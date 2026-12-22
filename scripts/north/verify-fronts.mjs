// Exercise the packed footprints and the actual near worker with terrain.
// A north storefront is a visual detail, never a business in the KR economy.
import assert from 'node:assert/strict';
import { counters } from '../../public/app-ext/north-shops.js';
import { decodeChunk, encodeChunk, ROOF_PALETTE } from '../../src/chunk-format.js';
import { WORKER_TABLES } from '../../src/worker-tables.js';

const homes=new URL('../../public/app-ext/north-homes.js',import.meta.url).href;
const shops=new URL('../../public/app-ext/north-fronts.js',import.meta.url).href;
export function facade(atlas,tx,tz) {
  return atlas.fronts.some(([x,z])=>x===tx && z===tz)?shops:homes;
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
