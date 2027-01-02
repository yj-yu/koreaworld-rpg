// Use the actual provider and Vista producer. --worker measures a cold
// background pass, a camera turn, an interrupted trip and a new provider.
// --profiles exercises those transitions at each live terrain radius.
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { existsSync,mkdtempSync,readdirSync,readFileSync,rmSync,statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Worker } from 'node:worker_threads';
import { centre } from '../scripts/lib/skyline-lots.mjs';
import { decodeChunk } from '../src/chunk-format.js';
import { surfaceAt } from '../tools/pc/surface.mjs';
import { openLandscape } from '../tools/pc/world/landscape.mjs';
import { landscapePlan } from '../tools/pc/world/scenery.mjs';
import { validTile } from '../tools/pc/world/terrain.mjs';
import { places } from '../tools/pc/world/visits.mjs';

const at=name=>places.find(p=>p.key===name).site.tile;
function checkWalls(bytes,count,tile,relief,source) {
  assert.equal(bytes.toString('ascii',0,4),'KWR1');
  assert.deepEqual([bytes.readInt32LE(4),bytes.readInt32LE(8)],tile);
  assert.equal(bytes.readUInt32LE(12),count?2:1);
  assert.equal(bytes.readUInt32LE(16),0);
  if (!count) return;
  const wall=24+bytes.readUInt32LE(20);
  assert.equal(bytes.readUInt32LE(wall),3);
  assert.equal(bytes.readUInt32LE(wall+12),20*count);
  assert.equal(bytes.readUInt32LE(wall+16),30*count);
  const height=surfaceAt(relief),seen=new Set();
  for (let i=0;i<count;i++) {
    let east=0,south=0,roof=-Infinity,foot=Infinity;
    for (let k=0;k<20;k++) {
      const v=wall+24+(20*i+k)*56;
      east+=bytes.readFloatLE(v+4)/2000;
      south-=bytes.readFloatLE(v)/2000;
      const h=bytes.readFloatLE(v+8)/100;
      roof=Math.max(roof,h);
      foot=Math.min(foot,h);
      if (k<16) assert.equal(bytes.readFloatLE(v+36),1);
      else assert.equal(bytes.readFloatLE(v+36),-1);
    }
    assert(east>=-.0001 && east<1000 && south>=-.0001 && south<1000);
    const x=tile[0]*1000+east,z=tile[1]*1000+south,ground=height(x,z);
    assert(Number.isFinite(ground) && foot<=ground-1.499);
    const lot=source.find(b=>Math.abs(x-b.x)<.001 && Math.abs(z-b.z)<.001 && Math.abs(roof-ground-b.h)<.001);
    assert(lot,'Missing source for '+[x,z,roof-ground]);
    assert(!seen.has(lot),'Duplicate skyline building');
    seen.add(lot);
  }
}

async function locations() {
  const view=await openLandscape(),{korea}=view.map;
  let pending=0,peak=0,active,reads=[],total=0,first;
  const original=korea.buildChunk;
  korea.buildChunk=async (i,j)=>{
    assert.deepEqual([Math.floor(i/2),Math.floor(j/2)],active);
    peak=Math.max(peak,++pending);
    try {
      const result=await original(i,j);
      reads.push(result.raw);
      return result;
    } finally {pending--;}
  };
  try {
    const check=async (key,tile)=>{
      active=tile;
      reads=[];
      const baked=view.city(...tile),result=await view.render(...tile,1);
      const {bytes,buildings,instances}=result;
      assert.equal(pending,0);
      assert(reads.length<=4);
      assert.equal(new Set(instances.map(i=>i.id)).size,instances.length);
      if (key==='seoul') assert(baked?.buildings>0);
      if (baked) {
        assert.equal(buildings,baked.buildings);
        assert.equal(reads.length,0);
      } else {
        if (['daegu','busan','jeju'].includes(key)) assert(buildings>0,key);
        const lots=reads.flatMap(raw=>decodeChunk(raw).buildings.filter(b=>b.h>=16).map(b=>{
          const [x,z]=centre(b.pts);
          return {x:Math.fround(x),z:Math.fround(z),h:b.h};
        }));
        checkWalls(bytes,buildings,tile,view.ground(...tile),lots);
      }
      return result;
    };
    for (const {key,site} of places) {
      const result=await check(key,site.tile);
      total+=result.buildings;
      if (key==='daegu') first=result.bytes;
    }
    assert(first.equals((await check('daegu',at('daegu'))).bytes));
    assert(peak<=4);
    console.log('[PASS] Vista source lots, roof heights, Seoul HLOD and revisit',places.length,'tiles',total,'buildings');
  } finally {view.close();}
}

function checkOuter(folder,[x,z],inner,stats) {
  const dir=join(folder,'Horizon'),name=x+'_'+z+'.kwr';
  assert.deepEqual(readdirSync(dir),[name]);
  const path=join(dir,name),bytes=readFileSync(path),old=new Map();
  assert.equal(bytes.toString('ascii',0,4),'KWR1');
  assert.deepEqual([bytes.readInt32LE(4),bytes.readInt32LE(8)],[x,z]);
  assert.equal(bytes.readUInt32LE(12),1);
  assert.equal(bytes.readUInt32LE(16),0);
  assert.equal(bytes.readUInt32LE(20)+24,bytes.length);
  assert.equal(bytes.toString('ascii',24,28),'KWM1');
  const v=bytes.readUInt32LE(28),n=bytes.readUInt32LE(32),outer=inner+8;
  assert.equal(stats.outer,outer);
  assert.equal(stats.bytes,bytes.length);
  assert.equal(stats.triangles,n/3);
  assert.equal(bytes.length,40+v*56+n*4);
  const p=new Float32Array(bytes.buffer,bytes.byteOffset+40,v*14);
  const idx=new Uint32Array(bytes.buffer,bytes.byteOffset+40+v*56,n);
  assert(p.every(Number.isFinite));
  const clamp=q=>Math.max(-inner,Math.min(inner,Math.floor(q/10)));
  let joined=0,area=0;
  for (let k=0;k<v;k++) {
    const u=p[k*14+1]/10000,w=-p[k*14]/10000;
    const span=Math.max(Math.abs(u-5),Math.abs(w-5));
    assert(span>=inner*10+5 && span<=outer*10+5);
    if (span!==inner*10+5) continue;
    const i=clamp(u),j=clamp(w),file=(x+i)+'_'+(z+j)+'.kwr';
    if (!old.has(file)) old.set(file,readFileSync(join(folder,'Vista',file)));
    const loc=(w-10*j)*11+u-10*i;
    assert.deepEqual(bytes.subarray(48+k*56,96+k*56),old.get(file).subarray(48+loc*56,96+loc*56));
    joined++;
  }
  assert.equal(joined,(2*inner+1)*40);
  for (let k=0;k<idx.length;k+=3) {
    const a=14*idx[k],b=14*idx[k+1],c=14*idx[k+2];
    const cross=(p[b+1]-p[a+1])*(p[c]-p[a])-(p[b]-p[a])*(p[c+1]-p[a+1]);
    assert(cross>0);
    area+=cross;
  }
  assert.equal(area,2*((2*outer+1)**2-(2*inner+1)**2)*100000**2);
  return statSync(path,{bigint:true}).mtimeNs;
}

async function background(vista=12,place='daegu') {
  // The full Vista radius and one actual District. Keep the large
  // 121-tile District sweep out of this priority and eviction replay.
  const range={vista,district:0},folder=mkdtempSync(join(tmpdir(),'koop-vista-'));
  const centre=[...at(place),1,2,0],dir=join(folder,'Vista');
  const list=()=>readdirSync(dir).filter(name=>name.endsWith('.kwr')).sort();
  const stamp=name=>statSync(join(dir,name),{bigint:true}).mtimeNs;
  const plan=target=>landscapePlan(target,range,validTile).filter(p=>p.level===1).map(p=>p.x+'_'+p.z+'.kwr');
  const start=performance.now(),initial=process.memoryUsage.rss();
  const worker=new Worker(new URL('../tools/pc/world/landscape-worker.mjs',import.meta.url),
    {workerData:{folder,range},execArgv:[]});
  let first,peak=initial,outerTime,stats;
  const timer=setInterval(()=>{
    peak=Math.max(peak,process.memoryUsage.rss());
    if (!first && existsSync(join(dir,centre[0]+'_'+centre[1]+'.kwr'))) first=performance.now();
  },5);
  async function send(...targets) {
    const response=once(worker,'message',{signal:AbortSignal.timeout(90000)});
    for (const target of targets) worker.postMessage(target);
    const [ack]=await response,target=targets.at(-1),order=plan(target);
    assert(!ack.warning,ack.warning);
    assert.deepEqual(ack.centre,target);
    assert.deepEqual(ack.ready,[order.length,1]);
    stats=ack.backdrop;
    outerTime=checkOuter(folder,target,range.vista,stats);
    assert.deepEqual(list(),[...order].sort());
    assert.deepEqual(readdirSync(join(folder,'District')).filter(k=>k.endsWith('.kwr')),
      [target[0]+'_'+target[1]+'.kwr']);
    return order.map(stamp);
  }
  try {
    const times=await send(centre);
    const done=performance.now();
    assert(first && first<done);
    const district=join(folder,'District',centre[0]+'_'+centre[1]+'.kwr');
    assert(statSync(district,{bigint:true}).mtimeNs>=times.at(-1),'District before Vista');
    const gaps=times.slice(1).map((n,i)=>Number(n-times[i])/1e6);
    assert(gaps.every(ms=>ms>=0),'Vista priority order');
    const before=list().map(stamp),previousOuter=outerTime;
    await send([...centre.slice(0,4),2]);
    assert.deepEqual(list().map(stamp),before,'Unnecessary rewrite on turn');
    assert.equal(outerTime,previousOuter,'Repeated distant terrain on a camera turn');
    console.log('[PASS]',place,'live 100 m boundary,',40*(2*vista+1),'shared samples and cached outer terrain',stats);
    console.log('Cold worker including startup,',times.length,'Vista tiles and one District',
      {firstMs:Math.round(first-start),totalMs:Math.round(done-start),maxGapMs:Math.ceil(Math.max(...gaps)),
        peakAddedMiB:Math.ceil((peak-initial)/2**20)});
    await send([...at('busan'),1,1,0],[...at('jeju'),2,2,4]);
    assert(!readdirSync(dir).some(name=>name.endsWith('.partial')));
    console.log('[PASS] Complete Vista before District, cached turn, latest jump and old tile eviction');
  } finally {
    clearInterval(timer);
    await worker.terminate();
    rmSync(folder,{recursive:true,force:true});
  }
}

if (process.argv.includes('--profiles')) {
  for (const [radius,place] of [[4,'ulsan'],[8,'chungbuk'],[12,'daegu']]) await background(radius,place);
} else if (process.argv.includes('--worker')) await background();
else await locations();
