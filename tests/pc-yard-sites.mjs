// Replay the original 500 m owners with the same neighbouring road, land,
// rail and building data used by UE. Do not open a session or a save.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {initTerrainOverview} from '../src/streamer.js';
import {openMap,manifest} from '../tools/pc/world/terrain.mjs';
import {localWorker} from '../tools/pc/world/local-worker.mjs';
import {roadLighting} from '../tools/pc/world/lamps.mjs';
import {sampleSites} from '../tools/pc/world/site-surfaces.mjs';
import {railSites} from '../tools/pc/world/rail-sites.mjs';
import {places} from '../tools/pc/world/visits.mjs';
import {yardOwners,yardProviders,yardTracks} from '../tools/pc/world/block-yards.mjs';
import {benchAsset} from '../tools/pc/world/park-seats.mjs';

const country=process.argv.includes('--country'),utc=Date.UTC(2026,8,12);
const targets=new Set(country?places.map(p=>p.site.tile.join('_')):['36_132']);
targets.add('-3_180'); // Iksan station, original ground track exclusion
if(country) targets.add('27_106'); // Sejong park district
const tally={tiles:0,owners:0,tracks:0,stalls:0,lines:0,benches:0,lamps:0,trees:0,faces:0,bytes:0};
const seats=new Set();
let deviation=0,overRoad=0,overWater=0,inWall=0,nearTrack=0,overlap=0,worstFoot=0;
function railDistance(x,z,[ax,az,bx,bz]) {
  const u=bx-ax,v=bz-az,d=(u*u+v*v)||1;
  const t=Math.min(1,Math.max(0,((x-ax)*u+(z-az)*v)/d));
  return Math.hypot(x-ax-u*t,z-az-v*t);
}
function check({view,ctx,items,lines,records:r,plants,seats:models}) {
  const {tx,tz,coll,heightAt:H,coverAt}=view,tracks=ctx.rails();
  tally.owners++;tally.tracks+=tracks.length;
  tally.stalls+=r.stalls.length;tally.lines+=r.lines;
  tally.benches+=models.length;tally.trees+=plants.length;
  assert(models.length<=r.benches+r.gBenches+r.pBenches);
  assert(plants.length<=r.trees+r.gTrees+r.pTrees);
  for(const {x,z} of [...r.stalls,...r.bays]) {
    if(tracks.some(s=>railDistance(x,z,s)<3.4)) nearTrack++;
  }
  for(const m of [...plants,...models]) {
    const [n,e,h]=m.location,x=tx*1000+e*.01,z=tz*1000-n*.01;
    assert([n,e,h,m.yaw,...m.scale].every(Number.isFinite));
    assert(m.scale.every(v=>v>0));
    assert.notEqual(coverAt(x,z),3);
    if(m.asset==='models/tree-zelkova') continue;
    assert.equal(m.asset,benchAsset);
    assert(Math.abs(m.scale[1]*1.8-1.6)<1e-6);
    const base=h*.01+m.scale[2]*.004+.004;
    worstFoot=Math.max(worstFoot,Math.abs(base-H(x,z)));
    assert(Math.abs(h*.01+m.scale[2]*.467-H(x,z)-.48)<1e-5);
    const key=[x,z].map(x=>x.toFixed(3)).join(',');
    if(seats.has(key)) overlap++;
    seats.add(key);
  }
  const heads=items.filter(t=>t.lh);
  assert.equal(heads.length,items.filter(t=>t.s[1]===6 || t.s[1]===6.5).length);
  tally.lamps+=heads.length;
  if(!lines) return;
  const {pos,idx}=lines.part;
  for(let i=0;i<idx.length;i+=3) {
    const a=3*idx[i],b=3*idx[i+1],c=3*idx[i+2];
    const x=tx*1000+(pos[a]+pos[b]+pos[c])/3,z=tz*1000+(pos[a+2]+pos[b+2]+pos[c+2])/3;
    const y=(pos[a+1]+pos[b+1]+pos[c+1])/3,h=H(x,z);
    assert((pos[b+2]-pos[a+2])*(pos[c]-pos[a])>(pos[b]-pos[a])*(pos[c+2]-pos[a+2]));
    const r=Math.min(...[.018,.023,.035].map(l=>Math.abs(y-h-l)));
    deviation=Math.max(r,deviation);
    if(coll.kindAt(x,z,false,h) || view.centreCollider?.kindAt(x,z,false,h)) overRoad++;
    if(coverAt(x,z)===3) overWater++;
    if(coll.hits({x,z},.000001)) inWall++;
    tally.faces++;
  }
}
const map=await openMap();
try {
  initTerrainOverview(manifest.grid,Uint8Array.from(readFileSync(new URL('../public/'+manifest.terrain.overview,import.meta.url))).buffer);
  const send=await localWorker(manifest);
  for(const key of targets) {
    const [tx,tz]=key.split('_').map(Number);
    await map.prepare(tx,tz);
    const light=roadLighting(manifest,map,tx,tz,await map.ground(tx,tz));
    for(let x=2*tx;x<=2*tx+1;x++) for(let z=2*tz;z<=2*tz+1;z++) {
      const job=await map.cell(x,z,'near'),chunk=await send({id:1,...job},'built');
      light.include(job.key,chunk);
    }
    const before=new Map(light.coll.byChunk),extra=light.coll.extra.slice();
    const owners=yardOwners(tx,tz,manifest,light.coll),yardTrees=[],trees=[],street=[];
    if(key==='0_0') assert.equal(owners.length,0);
    const {segments,inspect}=yardTracks(owners);
    await railSites({tx,tz,map,send,utc,...light,inspect});
    const options=yardProviders({tx,tz,manifest,hanok:map.korea.atlas?.cfg?.hanok,owners,trees,yardTrees,
      street,segments,inspect:check});
    const benches=tally.benches,plants=tally.trees;
    const out=await sampleSites({tx,tz,map,send,utc,...light},options);
    assert.equal(tally.benches-benches,street.length);
    assert.equal(tally.trees-plants,yardTrees.length);
    assert.equal(trees.length,0);
    assert.deepEqual(light.coll.byChunk,before);
    assert.deepEqual(light.coll.extra,extra);
    for(const {part:p} of out) {
      assert(p.pos.every(Number.isFinite) && p.norm.every(Number.isFinite));
      assert(p.idx.every(i=>i<p.pos.length/3));
      assert(p.siteTags.every((x,i)=>i%2?(x===0 || x===9):x>=32 && x<=38));
      tally.bytes+=p.idx.byteLength+p.pos.length/3*56;
    }
    if(process.env.KOOP_YARD_LOG) console.log(key,{overRoad,overWater,inWall,nearTrack,overlap,deviation});
    tally.tiles++;
  }
} finally {map.restore();}
console.log('Yards',tally,{deviation,overRoad,overWater,inWall,nearTrack,overlap,worstFoot});
assert(tally.stalls && tally.faces && tally.tracks && tally.benches && tally.lamps && tally.trees);
assert.equal(nearTrack,0);
assert.equal(overRoad+overWater+inWall,0);
assert.equal(overlap,0);
assert(deviation<.002);
assert(worstFoot<.08);
