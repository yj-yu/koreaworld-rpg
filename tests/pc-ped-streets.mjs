// Source streets and real road surfaces. No sampled save or running renderer.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { initTerrainOverview,pickY } from '../src/streamer.js';
import { PED_STREETS } from '../public/props/ped-streets-data.js';
import { PED_STREETS_MORE } from '../public/props/ped-streets-more-data.js';
import { PED_STREETS_CHUNCHEON } from '../public/props/ped-streets-chuncheon-data.js';
import { PED_STREETS_INCHEON } from '../public/props/ped-streets-incheon-data.js';
import { openMap,manifest } from '../tools/pc/world/terrain.mjs';
import { localWorker } from '../tools/pc/world/local-worker.mjs';
import { roadLighting } from '../tools/pc/world/lamps.mjs';
import { shopRooms } from '../tools/pc/world/shop-rooms.mjs';
import { sampleSites } from '../tools/pc/world/site-surfaces.mjs';
import { marketSites,hasMarketSites } from '../tools/pc/world/market-sites.mjs';
import { stationSites,hasStationSites } from '../tools/pc/world/station-sites.mjs';
import { shopfrontSites,hasShopfrontSites } from '../tools/pc/world/shopfront-sites.mjs';
import { pedStreets,hasPedStreets,pedNeighbours } from '../tools/pc/world/ped-streets.mjs';
import { footprint } from '../tools/pc/world/ped-surface.mjs';

const source=[PED_STREETS,PED_STREETS_MORE,PED_STREETS_CHUNCHEON,PED_STREETS_INCHEON];
const pieces=source.flatMap(x=>x.p),owners=new Map();
const utc=Date.UTC(2026,8,15,4),country=process.argv.includes('--country');
for(const {p,e} of source) for(const [x,z] of [...p,...e]) {
  const tx=Math.floor(x/1000),tz=Math.floor(z/1000),key=tx+'_'+tz;
  const i=Math.floor(x/500),j=Math.floor(z/500);
  if(!owners.has(key)) owners.set(key,new Set());
  const set=owners.get(key);
  for(let u=i-1;u<=i+1;u++) for(let v=j-1;v<=j+1;v++)
    if(Math.floor(u/2)!==tx || Math.floor(v/2)!==tz) set.add(u+','+v);
}
assert.equal(owners.size,14);
for(const [key,ring] of owners) {
  const [x,z]=key.split('_').map(Number);
  assert(hasPedStreets(x,z));
  assert.deepEqual(pedNeighbours(x,z),ring,'Only the required adjacent 500 m chunks');
}
assert(!hasPedStreets(0,0));
assert.equal(pedNeighbours(0,0).size,0);
assert.deepEqual(pedStreets({tx:0,tz:0,coll:{},heightAt:assert.fail}),[]);

const seen=new Set(),flags=new Set(),tally={planter:0,bench:0,lamp:0,bollard:0};
let area=0,tris=0,streets=0,ownersTested=0;
function verifyPaving({pos,idx,siteTags},ctx) {
  const {heightAt,coll,centreCollider,tx,tz}=ctx;
  for(let i=0;i<idx.length;i+=3) {
    const a=3*idx[i],b=3*idx[i+1],c=3*idx[i+2];
    const x=tx*1000+(pos[a]+pos[b]+pos[c])/3,z=tz*1000+(pos[a+2]+pos[b+2]+pos[c+2])/3;
    const y=(pos[a+1]+pos[b+1]+pos[c+1])/3,h=heightAt(x,z);
    const top=Math.max(h,coll.roadAt(x,z,h+1.4,h),centreCollider.roadAt(x,z,h+1.4,h));
    const A=Math.abs((pos[a]-pos[c])*(pos[b+2]-pos[c+2])-(pos[a+2]-pos[c+2])*(pos[b]-pos[c]))/2;
    assert(A>0,'No collapsed paving after float32 conversion');
    assert(Math.abs(y-top-.012)<=.002,'Paving must follow the local walkable surface');
    assert(!coll.hits({x,z},.000001),'No paving inside existing buildings');
    const band=siteTags[2*idx[i]+1];
    flags.add(band);
    for(let j=i;j<i+3;j++) {
      assert.equal(siteTags[2*idx[j]],63);
      assert.equal(siteTags[2*idx[j]+1],band);
    }
    area+=A;
    tris++;
  }
}

function verifyFixtures({slabs,fixtures,placed,original},ctx,parts) {
  const {heightAt,coll,centreCollider}=ctx;
  for(const {it,index} of slabs) {
    const [x,z,yaw,,,,street]=pieces[index];
    assert.deepEqual([it.x,it.z,it.yaw],[x,z,yaw]);
    assert.deepEqual([Math.floor(x/1000),Math.floor(z/1000)],[ctx.tx,ctx.tz]);
    seen.add(street);
    streets++;
  }
  for(const [k,n] of Object.entries(placed)) {
    assert.equal(n,fixtures.filter(f=>f.k===k).length);
    assert(n<=original[k]);
    tally[k]+=n;
  }
  const plants=parts.find(p=>p.key==='ped-boxwood');
  assert.equal(placed.planter*1300,(plants?.part.idx.length??0)/3,'Five source shrubs per planter');
  for(const {k,items} of fixtures) {
    const base=items[0],{x,z,yaw}=base;
    const bed=k==='bench'?{x,z,yaw,s:[.5,.01,1.6]}:base;
    const heights=[];
    for(const [u,v] of [[x,z],...footprint(bed)]) {
      const h=heightAt(u,v);
      const road=pickY(coll.roadAt(u,v,h+1.4,h),centreCollider.roadAt(u,v,h+1.4,h),h);
      const ground=pickY(h,road,h);
      heights.push(ground);
      for(const c of [coll,centreCollider]) {
        assert(!c.inTrafficLane(u,v,ground),'No fixture inside a vehicle lane');
        assert(!c.onTrack(u,v,.1),'No fixture in train clearance');
      }
    }
    assert(Math.max(...heights)-Math.min(...heights)<=(k==='bench'?.105:.14));
    const foot=base.y-({planter:.225,bench:.45,lamp:2.825,bollard:.375})[k];
    assert(Math.abs(foot-Math.max(...heights))<1e-6);
  }
}

const map=await openMap();
try {
  const file=new URL('../public/'+manifest.terrain.overview,import.meta.url);
  initTerrainOverview(manifest.grid,Uint8Array.from(readFileSync(file)).buffer);
  const send=await localWorker(manifest);
  for(const key of country?owners.keys():['142_188','-32_10']) {
    const [tx,tz]=key.split('_').map(Number),signs=[];
    await map.prepare(tx,tz);
    const light=roadLighting(manifest,map,tx,tz,await map.ground(tx,tz));
    for(let x=2*tx;x<=2*tx+1;x++) for(let z=2*tz;z<=2*tz+1;z++) {
      const fronts={},job=await map.cell(x,z,'near',fronts);
      const chunk=await send({id:1,...job},'built');
      if(chunk.shop) chunk.shop.rooms=shopRooms(chunk,job,manifest,send,fronts.rows,signs);
      light.include(job.key,chunk);
    }
    const before=new Map(light.coll.byChunk),extra=light.coll.extra.slice();
    let ctx,report;
    const build=opts=>{
      ctx=opts;
      return pedStreets({...ctx,inspect:r=>{report=r;}});
    };
    const out=await sampleSites({tx,tz,map,send,utc,signs,...light},[
      [hasMarketSites,marketSites,hasMarketSites],[hasStationSites,stationSites,hasStationSites],
      [()=>hasShopfrontSites(tx,tz,light.shops),shopfrontSites],[hasPedStreets,build,pedNeighbours]
    ]);
    assert.equal(before.size,light.coll.byChunk.size);
    for(const [id,list] of before) assert.equal(list,light.coll.byChunk.get(id));
    assert.deepEqual(light.coll.extra,extra);
    const parts=out.filter(a=>a.key.startsWith('ped-'));
    for(const {part:{pos,norm,col,uv,siteTags,idx}} of parts) {
      for(const field of [pos,norm,col,uv,siteTags]) assert(field.every(Number.isFinite));
      assert(idx.every(i=>i<pos.length/3));
    }
    const paving=parts.find(p=>p.key==='ped-paving').part;
    verifyPaving(paving,ctx);
    verifyFixtures(report,ctx,parts);
    // A late DEM causes sampleSites to retry. Never retain a partial street.
    if(!ownersTested++) {
      const stop=new Error('missing tile');
      assert.throws(()=>pedStreets({...ctx,heightAt(){throw stop;}}),e=>e===stop);
      const again=pedStreets(ctx);
      for(const {key,part} of parts) {
        const rebuilt=again.find(p=>p.key===key).part;
        for(const attr of ['pos','norm','col','uv','idx','finish']) assert.deepEqual(rebuilt[attr],part[attr]);
      }
    }
  }
} finally {map.restore();}
assert.deepEqual(flags,new Set([1,2]));
assert.deepEqual(seen,country?new Set([0,1,2,3,4,5,6]):new Set([0,6]));
for(const n of Object.values(tally)) assert(n>0);
assert(streets>=(country?1200:180) && area>(country?20000:3000));
console.log('Pedestrian streets checked', {ownersTested,streets,area:Math.round(area),tris,...tally});
