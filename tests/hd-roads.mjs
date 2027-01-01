// Real WFS-derived tile files, loaded through the same public module as the game.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { ROOF_PALETTE } from '../src/chunk-format.js';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { hdNear, hdChunk } from '../public/traffic-ext/hd-roads.js';
import { retrySources } from '../src/tile-files.js';
import { busSurvey } from '../scripts/lib/bus-medians.mjs';
import { busCorridors } from '../scripts/lib/bus-platforms.mjs';
import { surveyCrossings } from '../scripts/lib/hd-crossings.mjs';
import { olderGuides } from '../scripts/lib/guide-revisions.mjs';

// Different surveys may replace the link IDs and the first dash. Only
// retire a dated, white B2 guide that follows the same physical lane.
{
  const path=(date,z=0,h=0,style=0)=>({style,date,points:[[0,z,h,0],[2000,z,h,2000]]});
  const old=path('20231026'),next=path('20231101',8,5);
  const keep=[path('20231101',-260),path('20231026',5,500),path('20231026',0,0,1),
    path('20231026',0,0,2),path(undefined),path('20231101',4)];
  const curved=path('20231026');
  curved.points.splice(1,0,[1000,34,0,1001]);
  curved.points[2][3]=2002;
  const rows=[old,next,curved,...keep];
  assert.deepEqual([...olderGuides(rows)],[old]);
  assert.deepEqual([...olderGuides(rows.reverse())],[old]);
  assert.equal(olderGuides([old]).size,0);
  // A matching path may start in the next bin. Never drop it for a
  // reverse survey, for the same date or for a track on a different deck.
  const reversed=path('20231101');
  reversed.points=[[2000,0,0,0],[0,0,0,2000]];
  assert.equal(olderGuides([old,reversed,path('20231026'),path('20231101',0,46)]).size,0);
  const across=path('20231027',-1);
  assert.deepEqual([...olderGuides([old,across])],[old]);
  // Two old versions can each be close to an intermediate one but not
  // to each other. Only a retained replacement may retire another line.
  const mid=path('20231028',12),last=path('20231029',24);
  assert.deepEqual([...olderGuides([mid,old,last])],[mid]);
}

// Small B3 rings crossing the seam at z=0. The two 533 bands have a
// 40 cm gap and staggered kerbs. The two outside 544 ramps are not
// walkable paint. A revision or nearby 5321 must not leave half a pair.
{
  const ring=(z,kind='533',date='20240105',x=0,y=3000,h=140)=>[
    [],['id',kind,'5','road',date],[[[x-620,z-h,y,1240,0,0,0,h*2,0,-1240,0,0,0,-2*h,0]]]
  ];
  const one=ring(-160),two=ring(160,'533','20240105',80);
  const compile=(...rows)=>surveyCrossings((layer,visit)=>{
    assert.equal(layer,'B3');
    for(const row of rows)visit(...row);
  }).raised;
  const ramps=[ring(-357,'544','20240105',0,3000,57),ring(357,'544','20240105',80,3000,57)];
  const pair=compile(two,...ramps,one);
  assert.equal(pair.length,1);
  assert.equal(pair[0].length,2);
  const [a,b]=pair[0];
  assert.ok(Math.abs(Math.abs(a.z-b.z)-a.h-b.h-40)<.01 && a.u*b.u+a.v*b.v<-.999);
  assert.equal(Math.abs(a.x-b.x),80);
  assert.equal(compile(one,two,ring(160,'5321')).length,0);
  assert.equal(compile(one,two,ring(160,'5321','20240105',0,3600)).length,1);
  assert.equal(compile(one,ring(160,'533','20220105')).length,0);
  assert.equal(compile(one,two,two).length,0);
  assert.equal(compile(ring(0,'533','20240105',0,3000,105)).length,0);
  assert.equal(compile(ring(0,'533','20240105',0,3000,105),
    ring(-160,'544','20240105',0,3000,55),ring(160,'544','20240105',0,3000,55)).length,1);
}


// Eastbound and westbound bus lanes, each with a 501 on its left.
// Keep survey centimetres, including height, throughout the compiler.
{
  function sample({grade=0,date='2025',footway,start=0,kind='4',length=2000,type='111',taper=false}={}) {
    const s=busSurvey(),bounds=[0,-200,length,200];
    const link=(id,type)=>[id,,,,,,,,'1',,type,,,'2025'];
    s.add(link('a',kind),[[0,200,0,length,0,0]]);
    s.add(link('b','4'),[[length,-200,grade,-length,0,0]]);
    return s.medians((layer,visit)=>{
      if(layer==='B2') {
        visit(bounds,['m','501',type,null,'a','2025'],[[0,40,0,length,0,0]]);
        const boundary=taper==='long'?[length,-89,grade,-length,80,0]:
          taper?[length,-16,grade,-510,-24,0,510-length,0,0]:[length,-40,grade,-length,0,0];
        visit(bounds,['n','501',type,null,'b',date],[boundary]);
      }
      if(layer==='A4' && footway!=null)visit([start,footway,length,footway+50],['kerb','3'],[[[
        start,footway,0,length-start,0,0,0,50,0,start-length,0,0,0,-50,0
      ]]]);
    });
  }
  const segments=sample();
  assert.equal(segments.length,1);
  assert.deepEqual(sample({type:'121'}),segments,'one centre for two opposed double lines');
  assert.ok(segments[0].every(([,z,gap,left,right])=>z===0 && gap===80 && left+right===320));
  assert.ok(segments[0].every(p=>p[5]===640));
  const taper=sample({taper:true});
  assert.ok(taper.length>1 && taper.at(-1).length<8,'short final width change');
  assert.equal(taper.at(-1).at(-1)[0],2000);
  assert.equal(taper[0].at(-1),taper[1][0],'continuous observations share the exact station');
  const long=sample({taper:'long',length:1500});
  assert.ok(long.length>=4 && long.every(p=>p.length<8));
  assert.equal(long.at(-1).at(-1)[0],1500);
  for(let i=1;i<long.length;i++)assert.equal(long[i-1].at(-1),long[i][0]);
  const close=sample({footway:380});
  assert.equal(close.length,1);
  assert.ok(close[0].every(p=>p[5]===380));
  const split=sample({footway:360,start:2500,length:4500});
  assert.ok(split.length>1 && split[0].every(p=>p[5]>=580));
  assert.equal(split.at(-1).at(-1)[5],360);
  for(let i=1;i<split.length;i++)assert.deepEqual(split[i-1].at(-1),split[i][0]);
  for(const bad of [{grade:90},{date:'2022'},{footway:-25},{footway:270},{kind:'6'},{length:220}])
    assert.deepEqual(sample(bad),[]);
}

// A short pair of ordinary links in the middle of an exclusive bus
// corridor. On this approach both first lanes have the same ITS road ID.
// A repeated lane number by itself is not proof of a median bus lane.
{
  function gap({stripe='311',year='2025',end=1800,Z=370,H=0,left='i',outer=1,
    its='road',grade=0,offset=0,turn=0,branch=false,exit='4',opposite='4',
    mark=true,duplicate=false,outerZ=520,backwards=false,missing=false}={}) {
    const s=busSurvey();
    const blue=(a,b,inner,right)=>s.boundary(['blue','504',stripe,inner,right,year],
      [backwards?[b,Z,H,a-b,0,0]:[a,Z,H,b-a,0,0]]);
    blue(0,end,left,'lane');
    if(!missing)blue(1800,3100,'j','next');
    function road(id,from,to,type,x,X,z=200,y=0,dz=0,n=1,road='road',right) {
      s.add([id,from,to,,right,,road,'3','1',,type,n,,'2025'],[[x,z,y,X-x,dz,0]]);
    }
    road('before','p','a','4',-1000,0);
    road('i','a','b','6',0,1800);
    road('j','b','c','6',1800,3100);
    road('after','c','q',exit,3100+offset,4100,200,grade,turn);
    road('lane','x','y','6',0,1800,outerZ,0,0,outer,its,'two');
    road('next','y','z','6',1800,3100,520,0,0,1,'road','three');
    if(branch)road('branch','c','d','4',3100,4100);
    if(duplicate)road('i','a','b','6',0,1800);
    road('other','r','s',opposite,3100,0,-200);
    const spans=s.medians((layer,visit)=>{
      if(layer!=='B2')return;
      visit([],['m','501','111',,'i','2025'],[[0,40,0,1800,0,0]]);
      visit([],['n','501','111',,'j','2025'],[[1800,40,0,1300,0,0]]);
      if(mark)visit([],['o','501','111',,'other','2025'],[[3100,-40,0,-3100,0,0]]);
    });
    return spans;
  }
  const runs=gap();
  assert.equal(runs.length,2);
  assert.deepEqual(runs.map(p=>[p[0][0],p.at(-1)[0]]),[[0,1800],[1800,3100]]);
  assert.ok(runs.every(p=>p.every(([,z,g])=>z===0 && g===80)));
  assert.ok(runs.every(p=>p.every(r=>r[8]===330)),'measure to the 504, even with offset A2 centres');
  for(const bad of [{stripe:'312'},{year:'2024'},{end:1290},{Z:90},{H:42},{left:'wrong'},
    {outer:2},{its:'ramp'},{outerZ:410},{grade:36},{offset:6},{turn:400},{branch:true},
    {exit:'6'},{opposite:'6'},{mark:false},{duplicate:true},{backwards:true},{missing:true}])
    assert.deepEqual(gap(bad),[],JSON.stringify(bad));
}

// A2 and B2 often place a split at slightly different stations.
// Keep the B2 endpoint only across a real, aligned A2 continuation.
{
  function observed({node='j',offset=0,h=0,year='2025',d=0,stop=1955}={}) {
    const s=busSurvey();
    const add=(id,a,b,y,points)=>s.add([id,a,b,,,,,,'1',,'4',,,y],[points]);
    add('a','p','j','2025',[0,200,0,stop,0,0]);
    add('b',node,'q',year,[stop+offset,200,h,2000,d,0]);
    add('c','r','s','2025',[2000,-200,0,-2000,0,0]);
    const runs=s.medians((layer,visit)=>{
      if(layer!=='B2')return;
      visit([],['m','501','111',,'a','2025'],[[0,40,0,2000,0,0]]);
      visit([],['n','501','111',,'c','2025'],[[2000,-40,0,-2000,0,0]]);
    });
    return runs.at(-1).at(-1)[0];
  }
  assert.equal(observed(),2000);
  for(const bad of [{node:'k'},{offset:18},{h:35},{year:'2024'},{d:650},{stop:1930}])
    assert.ok(observed(bad)<2000,'unconfirmed A2 continuation '+JSON.stringify(bad));
}

// Directional widths measured in centimetres. A sidewalk on one
// side cannot shorten the other. A stale or elevated lane gives no fit.
{
  function widths({h=0,date='2025',reverse=false}={}) {
    const run=[[0,0,80,160,160,640,0,'2025'],[900,0,80,160,160,640,0,'2025']];
    return busCorridors((layer,visit)=>{
      if(layer==='A4')visit([0,-775,900,-700],['edge','3'],[[[
        0,-700,0,900,0,0,0,-75,0,-900,0,0,0,75,0
      ]]]);
      if(layer!=='A2')return;
      const lane=(x,z,d,y,time)=>visit([0,z,900,z],['lane',,,,,,,,'1',,'6',3,time],[[x,z,y,d,0,0]]);
      lane(0,1000,900,0,'2025');
      lane(reverse?0:900,-900,reverse?900:-900,h,date);
    },[run]).widths[0];
  }
  assert.deepEqual(widths(),{reach:[665,965],refs:[]});
  for(const opt of [{h:120},{date:'2023'},{reverse:true}])assert.equal(widths(opt),undefined);
}

// A stale approach must not erase either of the verified flanks, or
// inherit a wider pavement from its neighbours at the join.
{
  const run=Array.from({length:25},(_,i)=>[100*i,0,76,145,165,640,0,'2025']);
  function divided(a,b) {
    return busCorridors((layer,visit)=>{
      if(layer!=='A2')return;
      function lane(x,X,z,date='2025') {
        visit([Math.min(x,X),z,Math.max(x,X),z],['link',,,,,,,,'1',,'6',2,date],[[x,z,0,X-x,0,0]]);
      }
      lane(0,2400,1000);
      lane(a,0,-900);
      lane(b,a,-900,'2024');
      lane(2400,b,-750);
    },[run]);
  }
  const {medians,widths}=divided(900,1400);
  assert.deepEqual(medians,[run.slice(0,10),run.slice(9,15),run.slice(14)]);
  assert.deepEqual(widths,[{reach:[865,965],refs:[]},undefined,{reach:[715,965],refs:[]}]);
  const short=divided(600,1800);
  assert.deepEqual(short.medians,[run]);
  assert.deepEqual(short.widths,[undefined]);
  assert.equal(divided(700,1700).widths.filter(Boolean).length,2);
}

// A short older piece of the two general traffic lanes can complete
// the section only through an unambiguous pair of same-level nodes.
{
  function measured({end=1,length=2800,node=0,y=0,offset=0,reverse=false,duplicate=false,
    broken=false,rank='3',date='20190827',route='21',space=310}={}) {
    const run=Array.from({length:25},(_,i)=>[100*i,0,76,145,165,640,0,'20231025']);
    return busCorridors((layer,visit)=>{
      if(layer!=='A2')return;
      const lane=(x,X,z,h,p)=>visit([Math.min(x,X),z,Math.max(x,X),z],p,[[x,z,h,X-x,0,0]]);
      lane(0,2400,1000,0,['opposite',,,,,,,,'1',,'6',3,24,'20231025']);
      // The left side flows from high X to low X.
      const x=end?0:length,other=end?-3000:length+3000;
      for(const no of [1,2]) {
        const z=no===1?-620:-620-space,j='j'+no;
        const old=['o'+no,end?'in'+no:j,end?j:'out'+no,no===2?'o1':null,no===1?'o2':null,
          null,null,rank,'1',route,'6',no,length/100,date];
        lane(length,0,z,0,old);
        const key=no===node?'detour':j;
        const live=['n'+no,end?key:'far'+no,end?'far'+no:key,no===2?'n1':null,no===1&&!broken?'n2':null,
          null,null,'3','1','21','6',no,30,'20231025'];
        const a=reverse?2*x-other:other,b=x+offset;
        lane(end?b:a,end?a:b,z,y,live);
        if(duplicate && no===2)lane(end?b:a,end?a:b,z,y,['branch',...live.slice(1)]);
      }
    },[run]);
  }
  for(const end of [0,1]) {
    const out=measured({end});
    assert.deepEqual(out.widths,[{reach:[895,965],refs:[]}]);
    assert.equal(out.medians[0].length,25);
  }
  for(const fail of [{node:1},{node:2},{y:40},{offset:20},{reverse:true},{duplicate:true},
    {broken:true},{rank:'2'},{route:'22'},{date:'20240415'},{length:3300},{space:235}])
    assert.deepEqual(measured(fail).widths,[undefined],JSON.stringify(fail));
}

// A simple A4 footway is not necessarily a median platform. Check the
// dedicated and general lanes on either side at the surveyed height.
{
  function fit({height=0,reverse=false,date='2025',kind='4',extra=false,hole=false}={}) {
    const kerb=[0,370,0,6000,0,0,0,300,0,-6000,0,0,0,-300,0];
    return busCorridors((layer,visit)=>{
      if(layer==='A4')visit([0,370,6000,670],['island','3'],[hole?[kerb,kerb]:[kerb]]);
      if(layer!=='A2')return;
      function lane(z,type,year,back=false) {
        visit([0,z,6000,z],[type,,,,,,,,'1',,type,year],[[back?6000:0,z,height,back?-6000:6000,0,0]]);
      }
      lane(200,kind,'2025');
      lane(840,'6',date,reverse);
      if(extra)lane(500,'6','2025');
    },[[[0,0,80,160,160,370,0],[6000,0,80,160,160,370,0]]]).platforms;
  }
  const [island]=fit();
  assert.ok(island.p.length>=40 && island.p[0][0]<island.p.at(-1)[0]);
  assert.ok(island.p.slice(2,-2).every(([,z,,Z])=>Math.abs(z-370)<1 && Math.abs(Z-670)<1));
  for(const bad of [{height:140},{date:'2020'},{reverse:true},{kind:'6'},{hole:true},{extra:true}])
    assert.deepEqual(fit(bad),[]);
}

const file = name => new URL('../public/'+name, import.meta.url);
const read = path => new Uint8Array(fs.readFileSync(file(path))).buffer;
const manifest = JSON.parse(fs.readFileSync(file('chunks/manifest.json')));
const {origin:O} = manifest;
const calls = new Set();
let broken=false,brokenCity=false,timeout=false,cityReads=0,guideReads=0;
globalThis.fetch=async url=>{
  calls.add(url.href);
  const data=fs.readFileSync(url);
  if(url.pathname.endsWith('/hd-guides/0_0.bin'))guideReads++;
  if (url.search) assert.equal(createHash('sha256').update(data).digest('hex').slice(0,10),url.searchParams.get('v'));
  if(url.pathname.endsWith('/seoul-lines/1_1.bin')) {
    cityReads++;
    if(timeout) {
      timeout=false;
      throw new DOMException('slow pack','TimeoutError');
    }
  }
  return new Response(broken || brokenCity && /\/(seoul-lines|hd-guides)\//.test(url.pathname) && url.search ?
    data.subarray(0,25) : data);
};
async function region(lat,lon) {
  const rows=await hdNear((lon-O.lon)*O.kx,(O.lat-lat)*O.kz,500);
  for (const [k,a] of Object.entries(rows)) {
    if (k!=='bumps') assert.ok(a.length>0,'empty '+[lat,lon,k]);
    assert.ok(a.every(row=>row.every(Number.isFinite)));
    assert.equal(a.length,new Set(a.map(row=>row.join(','))).size,'duplicated tile seam '+k);
  }
  return rows;
}
const gwang=await region(37.573,126.977);
assert.ok(gwang.bumps.length);
assert.ok(calls.size<=5,'national roads are fetched locally');
await region(35.1578,129.0597);
await region(35.865,128.594);
assert.ok(Object.values(await hdNear(-95000,-85000,100)).every(a=>!a.length));
broken=true;
const gangnam=()=>hdNear(4800,7600,100);
assert.equal((await gangnam()).links.length,0,'truncated data safely ignored');
broken=false;
assert.ok((await gangnam()).links.length,'retry after transient failure');
assert.ok(![...calls].some(s=>s.includes('/seoul-lines/')),'traffic skips city paint');
assert.ok(![...calls].some(s=>s.includes('/hd-guides/')),'traffic skips the 3D paint supplement');
brokenCity=true;
const cold=await hdChunk({tx:8,tz:15});
assert.ok(!cold.city && cold.lanes.length,'an incomplete city file keeps the national survey');
assert.equal(cold.survey,undefined,'corrupt guides do not reach the mesh');
assert.equal(guideReads,1);
brokenCity=false;
assert.equal(cityReads,1,'do not retry corrupt binary content');
timeout=true;
const [recovered,shared]=await Promise.all([hdChunk({tx:8,tz:15}),hdChunk({tx:8,tz:15})]);
assert.equal(cityReads,3,'retry one timed out pack once for both pending meshes');
assert.equal(guideReads,2,'share one replacement curve pack');
assert.deepEqual(recovered.survey,shared.survey);
assert.equal(recovered.survey.paths.length,11,'all 525 paths in Gangnam');
assert.ok(recovered.survey.paths.some(p=>p.length>29 && p[0]===0),'curved white junction guide');
assert.ok(recovered.survey.turns.some(p=>p[0]===2 && Math.hypot(p[1]-4354.8,p[2]-7611.3)<.1));
assert.ok(recovered.survey.medians.some(([gap,width,x,z])=>gap>.8 && gap<1 && width>3 && width<3.5 &&
  Math.hypot(x-4372,z-7581.9)<.2),'paired bus lanes approaching Gangnam');
assert.ok(shared.city.some(([x,z,,,k])=>k>=32 && k<52 && Math.hypot(x-4377,z-7605)<25),
  'Gangnam guides survive the first load without leaving the chunk');
assert.ok(recovered.city.some(a=>a[4]===17),'central bus lines after a retry');
assert.ok(recovered.city.every(([x,z])=>Math.abs(x-4250)<=315 && Math.abs(z-7750)<=315));
assert.deepEqual(recovered.lanes,cold.lanes);
const south=await hdChunk({tx:-1,tz:-1});
assert.deepEqual(south.lanes,(await hdNear(-250,-250,250)).lanes,'no extra traffic segments');
assert.ok(south.border.some(([,z,,Z,k])=>k===501 && z< -540 && Z> -540),
  'include the end of the opposite Sejong-daero centre line for rendering');
const square=await hdChunk({tx:-1,tz:-2});
// A cold arrival at Gwanghwamun. The east halo can succeed when the
// local national pack and several paint sources time out twice. Keep
// the partial mesh for that visit, then rebuild even without travelling.
{
  const real=globalThis.fetch, fail=new Set([
    'hd/-1_-1.bin','paint/-1_-1.bin','seoul-lines/-1_-1.bin','hd-guides/0_0.bin'
  ]), counts=new Map();
  let late=true;
  globalThis.fetch=async(url,opts)=>{
    const file=url.pathname.split('/').slice(-2).join('/');
    counts.set(file,(counts.get(file)||0)+1);
    if(late && fail.has(file))throw new DOMException('slow pack','TimeoutError');
    return real(url,opts);
  };
  try {
    const {hdChunk:visit}=await import('../public/traffic-ext/hd-roads.js?late');
    async function arrive() {
      const chunk={key:'-1,-2',tx:-1,tz:-2},readers=[];
      const data=await visit(chunk,read=>readers.push(read));
      if(readers.length)chunk.waitSources={readers,next:3000};
      return {chunk,data};
    }
    const [a,b]=await Promise.all([arrive(),arrive()]);
    assert.ok(a.data.lanes.length>0 && a.data.lanes.length<square.lanes.length);
    assert.equal(a.data.survey,undefined);
    assert.equal(a.data.paint,undefined);
    assert.deepEqual(b.data,a.data);
    for(const chunk of [a.chunk,b.chunk])assert.equal(chunk.waitSources.readers.length,fail.size);
    assert.deepEqual(structuredClone(a.data),a.data,'only data in worker messages');
    const visible=new Map([[a.chunk.key,a.chunk]]);
    await retrySources(a.chunk,visible,2999);
    for(const file of fail)assert.equal(counts.get(file),2,file);
    late=false;
    const previous=new Map(counts);
    await Promise.all([a.chunk,a.chunk,b.chunk].map(chunk=>retrySources(chunk,visible,3000)));
    assert.equal(a.chunk.staleT,true);
    assert.equal(a.chunk.waitSources,null);
    assert.ok(!b.chunk.staleT,'a previous visit cannot overwrite this view');
    const fixed=await arrive();
    assert.deepEqual(fixed.data,square);
    assert.ok(!fixed.chunk.waitSources);
    for(const [file,n] of counts)
      assert.equal(n,previous.get(file)+Number(fail.has(file)),'share only failed packs '+file);
    const empty=await visit({tx:-190,tz:-170},()=>assert.fail('empty region is not a failure'));
    assert.equal(empty,null);
    // An unavailable catalogue, unlike an empty one, must not suppress
    // the matching data on later visits. Stop polling during an outage.
    const {hdChunk:open}=await import('../public/traffic-ext/hd-roads.js?catalogues');
    let unavailable=true,reads=0;
    globalThis.fetch=async(url,opts)=>{
      if(unavailable && url.pathname.endsWith('/index.json')) {
        reads++;
        return new Response('[]');
      }
      return real(url,opts);
    };
    const waiting=[],other=[];
    const gangnam={tx:8,tz:15};
    assert.equal(await open(gangnam,r=>waiting.push(r)),null);
    assert.equal(waiting.length,5);
    assert.equal(await open(gangnam,r=>other.push(r)),null);
    assert.deepEqual(await Promise.all(waiting.map(r=>r())),[null,null,null,null,null]);
    const n=reads;
    await Promise.all(waiting.map(r=>r()));
    assert.equal(reads,n,'failed catalogue checks back off');
    unavailable=false;
    assert.deepEqual(await Promise.all(other.map(r=>r())),[true,true,true,true,true]);
    assert.deepEqual(await open(gangnam),recovered);
  } finally {globalThis.fetch=real;}
}
for(const [a,b] of [[-76.8,-850.8],[-66.9,-553.35]]) {
  const [, ,u,v,w,h,X,Z]=square.survey.bikes.find(([x,z])=>Math.hypot(a-x,b-z)<.03);
  assert.ok(Math.abs(u)<.01 && Math.abs(v)>.999 && w>11 && h>1.1 && h<1.3);
  assert.ok(square.crossings.some(([x,z])=>Math.hypot(x-X,z-Z)<.1),'measured pedestrian neighbour');
}
// On either side of the Gwanghwamun cell boundary. Measured ramp polygons must not become walking axes.
{
  const rows=(await hdChunk({tx:-1,tz:-1})).survey.raised;
  const single=rows.find(g=>Math.hypot(g[0][0]+476.61,g[0][1]+424.8)<.03);
  assert.equal(single.length,1);
  assert.ok(Math.abs(single[0][4]-5.88)<.02 && Math.abs(single[0][5]-2.05)<.02);
  const pair=square.survey.raised.find(g=>Math.hypot(g[0][0]+469.35,g[0][1]+550.22)<.03);
  assert.equal(pair.length,2);
  assert.deepEqual(rows.find(g=>Math.hypot(g[0][0]+469.35,g[0][1]+550.22)<.03),pair,
    'the road in the southern tile continues to both northern bands');
  assert.ok(Math.abs(pair[0][2]+pair[1][2])<.001 && Math.abs(pair[0][3]+pair[1][3])<.001);
}
// South of Hangang Bridge. The 2023-11-01 survey of this white 525 guide begins 88 cm
// later than the 2023-10-26 survey. Both phases together look solid.
{
  const {paths}=(await hdChunk({tx:-4,tz:11})).survey;
  const has=(x,z,X,Z)=>paths.some(p=>p[0]===0 && Math.hypot(p[1]-x,p[2]-z)<.03 &&
    Math.hypot(p.at(-2)-X,p.at(-1)-Z)<.03);
  assert.ok(has(-1950.13,5893.40,-1908.96,5839.20),'B223AD700920');
  assert.ok(!has(-1950.87,5893.87,-1909.01,5839.25),'old phase B223AC719002');
  assert.ok(has(-1947.78,5895.77,-1906.27,5840.74),'adjacent lane B223AD700919');
  assert.ok(has(-1920.87,5864.78,-1938.09,5869.87) &&
            has(-1912.17,5863.41,-1936.83,5869.30),'keep partial overlaps');
}
const west=(await hdChunk({tx:-7,tz:11})).survey.platforms;
const east=(await hdChunk({tx:-6,tz:11})).survey.platforms;
const platform=west.find(p=>p.owned && Math.hypot(p.profile[0][0]+3073,p.profile[0][1]-5857)<1);
assert.ok(platform && platform.profile.at(-1)[0]>-3000);
assert.deepEqual(east.find(p=>!p.owned),{...platform,owned:false},'one mesh across the tile boundary');
// The real worker must transfer the updated arrays, including on the
// first chunk built after init. Never leave detached sidewalk views.
let msg;
globalThis.self={postMessage:(value,transfer)=>{
  if (value.road) for (const v of Object.values(value.road)) if (ArrayBuffer.isView(v))
    assert.ok(transfer.includes(v.buffer),'road array missing from transfer list');
  msg=structuredClone(value,{transfer});
}};
await import('../src/chunk-worker.js');
await self.onmessage({data:{type:'init',grid:manifest.grid,roofPalette:ROOF_PALETTE,tables:WORKER_TABLES,
  structs:read('data/road-structures.bin'),sm:file('structs/road-structs.js').href}});
assert.equal(msg.type,'ready');
const hd=await hdChunk({tx:0,tz:0});
function build(data) {
  self.onmessage({data:{type:'build',id:1,key:'0,0',lod:'near',buffer:read('chunks/c_0_0.bin'),
    demBuf:read('chunks/height_0_0.bin'),hd:data}});
  assert.equal(msg.type,'built',msg.message);
  return msg;
}
const before=build(null), after=build(hd);
assert.ok(after.road.detail.includes(3));
assert.ok(after.road.detail.length>before.road.detail.length);
assert.ok(after.road.detail.length-before.road.detail.length<=4096);
assert.deepEqual(before.roadSegs,after.roadSegs);
for (const way of after.roadSegs) for (const s of way.sidewalkSurfaces||[]) assert.equal(s.buffer,after.road.pos.buffer);
// A line slower than the wait: the tile is built without the pack, and the next one who asks takes the same transfer.
{
  const slow=await import('../public/traffic-ext/hd-roads.js?slow'), was=globalThis.fetch, asked=new Map();
  globalThis.fetch=async url=>{ asked.set(url.pathname,(asked.get(url.pathname)||0)+1); await new Promise(r=>setTimeout(r,150)); return new Response(fs.readFileSync(url)); };
  slow.patience(40);
  assert.equal((await slow.hdNear(4800,7600,100)).links.length,0,'do not wait for ever');
  let links=0; // the list first, then one pack after another
  for(let i=0;i<8 && !links;i++) { await new Promise(r=>setTimeout(r,200)); links=(await slow.hdNear(4800,7600,100)).links.length; }
  assert.ok(links,'what came in meanwhile is used');
  assert.ok([...asked.values()].every(n=>n===1),'nothing is started twice');
  globalThis.fetch=was;
}
console.log('[PASS] HD map tiles, fallback and worker transfer');
