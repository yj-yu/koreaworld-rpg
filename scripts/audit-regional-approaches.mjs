// Replay the regional bridge approaches most exposed to the old 22 m
// tile-edge heuristic. Use the offline atlas, roads, DEM and real worker.
// node scripts/audit-regional-approaches.mjs [--limit=100] [--all]
import {workerFor,ROAD_Y} from './lib/regional-worker.mjs';
import assert from 'node:assert/strict';
import {regionalChunks} from './lib/paint-regions.mjs';
import {paintKey} from '../public/traffic-ext/paint-key.js';
import {paintChunk} from '../public/traffic-ext/hd-roads.js';

const limit=Number(process.argv.find(s=>s.startsWith('--limit='))?.slice(8) || Infinity);
const all=process.argv.includes('--all');
const stats={tiles:0,contacts:0,beforeOver25cm:0,afterOver25cm:0,maxBefore:0,maxAfter:0,examples:[]};
for await(const ch of regionalChunks()) {
  const {tx,tz,roads}=ch;
  if(!roads.some(r=>r.flags&1 && r.c<=4 && r.w>=5))continue;
  const paint=await paintChunk(ch);
  if(!paint)continue;
  const checks=[];
  for(const r of roads)if((r.flags&129)===1 && r.c<=4 && r.w>=5) {
    const record=paint.get(paintKey(r.c,r.w,r.flags,r.pts));
    if(!record)continue;
    for(const end of [0,1])if(record[end+1]===1) {
      const k=end?r.pts.length-2:0,x=r.pts[k],z=r.pts[k+1];
      if(!all && Math.max(Math.abs(x-500*tx-250),Math.abs(z-500*tz-250))<=228)continue;
      checks.push({x,z,c:r.c,w:r.w,end});
    }
  }
  if(!checks.length)continue;
  const {run,groundAt}=await workerFor(ch);
  const before=run(null),after=run({paint});
  assert.equal(before.length,after.length);
  for(const {x,z,c,w,end} of checks) {
    const ground=groundAt(x,z);
    const gap=paths=>{
      const road=paths.find(r=>r.bridge && r.c===c && r.w===w &&
        r.pts.at(-end)[0]===x && r.pts.at(-end)[1]===z);
      assert.ok(road,'Missing bridge '+[tx,tz,x,z]);
      // Short level crossings use the ground ribbon directly.
      return road.ys ? Math.abs(road.ys.at(-end)-ground-ROAD_Y[c]) : 0;
    };
    const a=gap(before),b=gap(after);
    assert.ok(Number.isFinite(a+b));
    if(a>.25)stats.beforeOver25cm++;
    if(b>.25)stats.afterOver25cm++;
    stats.maxBefore=Math.max(stats.maxBefore,a);
    stats.maxAfter=Math.max(stats.maxAfter,b);
    if(a>1 && stats.examples.length<5)stats.examples.push({tx,tz,x,z,before:a,after:b});
    stats.contacts++;
  }
  stats.tiles++;
  if(stats.tiles%500===0)console.error(stats.tiles,stats.contacts,stats.afterOver25cm);
  if(stats.tiles>=limit)break;
}
console.log(JSON.stringify(stats));
assert.ok(stats.contacts>0);
assert.equal(stats.afterOver25cm,0);
