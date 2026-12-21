import { citizenMemory } from '../public/npc/citizen-memory.js';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { clock, decodeTile, schedule, tileKey, EARLY, RETURN, SCHOOL, HOME } from '../public/npc/population-clock.js';
import { populationStream } from '../public/npc/population-stream.js';
import { homeCell } from '../public/npc/population-clock.js';
import { restoreCensus } from '../public/npc/census-return.js';
import { censusCitizen } from '../public/npc/npc-sim.js';

function load(k) {
  const raw = gunzipSync(readFileSync(new URL('../public/population-v1/'+k+'.bin',import.meta.url)));
  return raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength);
}
const meta = JSON.parse(new TextDecoder().decode(load('index')));
const bytes = new Uint8Array(load('clock')), sim = clock(bytes);
const codes = bytes.subarray(0, meta.count), familyDay = bytes.subarray(meta.count);
assert.equal(meta.count,400000);
const ids = new Uint32Array(meta.count), households = new Map();
const refs = new Set();
let sample;
for (const k of meta.tiles) {
  const t = decodeTile(load(k));
  for (let i=0; i<t.id.length; i++) {
    const j=t.index[i], id=t.id[i], h=t.household[i];
    assert.ok(id>0 && id<=4000000 && j<ids.length);
    const x=Math.floor(t.x[i]/500), z=Math.floor(t.z[i]/500);
    if (tileKey(x,z)!==k) {
      assert.equal(tileKey(Math.floor(t.dx[i]/500),Math.floor(t.dz[i]/500)),k);
      continue;
    }
    assert.equal(ids[j],0);
    const o=meta.origin;
    const home={lat:o.lat-t.z[i]/o.kz,lon:o.lon+t.x[i]/o.kx};
    assert.equal(homeCell(home,lon=>(lon-o.lon)*o.kx,lat=>(o.lat-lat)*o.kz),k);
    ids[j]=id;
    const family = households.get(h) || {size:t.unit[i]&7,count:0,home:t.home[i],code:familyDay[j]};
    family.count++;
    assert.equal(family.code,familyDay[j]);
    assert.equal(family.home,t.home[i]);
    households.set(h,family);
    for (const a of [t.mother[i],t.father[i],t.spouse[i]]) if (a) refs.add(a);
    const role = codes[j]>>6;
    assert.equal(role===1,!!t.work[i]);
    assert.equal(role===2,!!t.school[i]);
    if (!sample && role===1) sample={x,z,id,j};
  }
}
const unique = new Set(ids);
assert.equal(unique.size,400000);
assert(!unique.has(0));
for (const r of refs) assert(unique.has(r));
for (const h of households.values()) assert.equal(h.size,h.count);
for (let c=0;c<256;c++) {
  const plan=schedule(c,0,false,false);
  assert.equal(plan.at(-1)[0],96);
  assert(plan.every(([end],i)=>end>(plan[i-1]?.[0]||0)));
  assert(!schedule(c,0,false,true).some(([,a])=>a===SCHOOL));
}
const times=[];
for (let slot=0;slot<96;slot++) {
  const before=performance.now();
  const s=sim.advance({day:1,slot,weekend:false,vacation:false});
  times.push(performance.now()-before);
  assert.equal(s.home+s.work+s.outside+s.transit+s.school,400000);
  if (!slot) assert(codes.every((_,i)=>sim.stateAt(i)===HOME));
}
for (const weekend of [false,true]) {
  const day=12, slot=50, vacation=false;
  const expected = Array.from({length:256},(_,c)=>schedule(c,day,weekend,vacation).find(([end])=>end>slot)[1]);
  const stats = sim.advance({day,slot,weekend,vacation});
  let atHome=0;
  for (const [i,c] of (weekend?familyDay:codes).entries()) {
    assert.equal(sim.stateAt(i),expected[c]);
    if (expected[c]===HOME) atHome++;
  }
  assert.equal(stats.home,atHome);
}
let response;
const stream=populationStream(m=>{response=m;},load);
const {x,z,id,j}=sample;
const slot=schedule(codes[j],1,false,false)[0][0];
const query={tiles:[[x,z]],key:'here',slot,day:1,weekend:false,vacation:false};
await stream(query);
assert(response.rows[x+','+z].some(r=>r.id===id && r.name && r.act==='commute_transit'));
const walker=censusCitizen(response.rows[x+','+z].find(r=>r.id===id));
const fix={u:walker.uuid,cell:tileKey(x,z),h:slot/4};
const weekday=Date.parse('2026-01-02T00:00:00Z');
const restored=await restoreCensus(walker.uuid,fix,weekday,false,load);
assert.deepEqual(restored,walker);
const afterHours=await restoreCensus(walker.uuid,{...fix,h:0},weekday,false,load);
assert.deepEqual(afterHours,walker);
for (const invalid of [{u:'census:0'},{cell:'../../bad'},{cell:'0_0.bin'},{cell:'1_2?x'},{h:25}])
  assert.equal(await restoreCensus(walker.uuid,{...fix,...invalid},weekday,false,()=>assert.fail('unexpected file read')),undefined);
await stream({...query,slot:0});
assert.deepEqual(response.rows,{});
await Promise.all([stream(query),stream({...query,key:'away',tiles:[[10000,10000]]})]);
assert.equal(response.key,'away');
assert.deepEqual(response.rows,{});
times.sort((a,b)=>a-b);
console.log('Population',ids.length,'households',households.size,'median/p95 ms',times[48],times[91]);

// A slot can have a high original index even if all earlier sidewalk placements failed.
const {create} = await import('../public/npc/npc-sim.js');
const raw = readFileSync(new URL('../public/data/citizens/capacity.bin',import.meta.url));
const prev = globalThis.Worker;
const requests = [];
let worker;
globalThis.Worker = class {
  constructor() { worker=this; }
  postMessage(m) { requests.push(m); }
  terminate() {}
};
try {
  const game=create(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength),{econ:false,nationsim:false});
  game.prep([[x,z]],12,false);
  assert.equal(requests.length,1);
  const {key}=requests[0];
  const r={id,age:32,female:false,job:'worker',household:7,home:1,work:4,members:1,name:'A',
    anchors:{home:{label:'A B'},work:{label:'C'}},plan:[],act:'lunch_local'};
  worker.onmessage({data:{t:'census',key:'stale',rows:{}}});
  assert.equal(game.gen,0);
  worker.onmessage({data:{t:'census',key,stats:{total:400000},rows:{[x+','+z]:[r,{...r,id:id+1}]}}});
  const used=new Set([id]);
  const walker = game.who(x,z,80,12,false,[],used);
  assert.equal(walker.npc.npc_id,id+1);
  assert(game.retainWalker({_cid:'cr:'+x+','+z+':80',npc:walker.npc}));
  assert(!game.retainWalker({_cid:'cr:999,999:1',npc:walker.npc}));
  assert.equal(game.who(x,z,70,12,false,[],used),null);
  game.dispose();

  // Reuse the accepted slot and the existing worker reply. A different player,
  // an old quarter-hour reply and a reserved walker cannot take another slot.
  {
    const at=Date.parse('2026-12-14T12:00:00+09:00'), place='Mapo';
    let journal=citizenMemory(), calls=0;
    const target='census:'+(id+2), bonds={};
    journal.apply({type:'talk',id:target,place,at:at-60000,comforted:true});
    const street=create(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength),{
      econ:false,nationsim:false,
      reunionPicker:weekend=>{calls++;return journal.reunionPicker(place,at,weekend,bonds);}
    });
    const prep=h=>street.prep([[x,z]],h,false);
    const slot=reserved=>street.who(x,z,99,12,false,[],reserved)?.npc;
    prep(12);
    const msg=requests.at(-1), size=requests.length;
    assert.equal(calls,0);
    assert.ok(!JSON.stringify(msg).includes(target));
    const rows=[id,id+1,id+2].map(id=>({id,age:34,job:'worker',household:id,home:1,work:4,members:1,
      name:'A',anchors:{home:{label:'A B'},work:{label:'C'}},plan:[],act:'lunch_local'}));
    worker.onmessage({data:{t:'census',key:msg.key,stats:{total:400000},rows:{[x+','+z]:rows}}});
    prep(12);
    const used=new Set();
    assert.equal(slot(used).uuid,target);
    assert.equal(slot(used).npc_id,id);
    assert.equal(slot(used).npc_id,id+1);
    assert.equal(slot(used),undefined);
    assert.equal(calls,1);
    assert.equal(requests.length,size);
    prep(12);
    assert.equal(slot(new Set([id+2])).npc_id,id);
    prep(12.25);
    assert.equal(slot(new Set()),undefined);
    assert.equal(street.retainWalker({_cid:'cr:'+x+','+z+':99',npc:{npc_id:id}}),true);
    const current=requests.at(-1);
    worker.onmessage({data:{t:'census',key:current.key,stats:{total:400000},rows:{[x+','+z]:rows.slice(0,2)}}});
    prep(12.25);
    assert.equal(slot(new Set()).npc_id,id);
    journal=citizenMemory();
    prep(12);
    worker.onmessage({data:{t:'census',key:msg.key,stats:{total:400000},rows:{[x+','+z]:rows}}});
    assert.equal(slot(new Set()).npc_id,id);
    // A conversation can change who gets a free slot without contacting
    // the worker, overwriting occupied slots or requesting a larger crowd.
    const before=requests.length;
    bonds[target]={bond:{place,at:at-61000,friends:true,last:'askQuiet',revision:3}};
    prep(12);
    assert.equal(slot(new Set([id+2])).npc_id,id);
    prep(12);
    const available=new Set();
    assert.equal(slot(available).uuid,target);
    assert.equal(slot(available).npc_id,id);
    assert.equal(slot(available).npc_id,id+1);
    assert.equal(slot(available),undefined);
    prep(12);
    assert.equal(slot(new Set()).npc_id,id,'no repeated priority when offscreen');
    assert.equal(requests.length,before);
    street.dispose();
  }
} finally {
  if (prev) globalThis.Worker=prev;
  else delete globalThis.Worker;
}

// 출근 시각(통계청 통근 근로자 이동 특성 2024: 7시 이전 출근 31.5 %, 5시 전 퇴근은 수도권 2023 32.4 %): 일하는 사람 코드 64개 x 7일
{
  let n = 0, early = 0, beforeFive = 0, afterSeven = 0;
  const departing = new Uint8Array(256);
  for (let c = 64; c < 128; c++) {
    for (let d = 0; d < 64; d++) {
      const p = schedule(c, d, false, false);
      assert.ok(p.every(([end], i) => end > (p[i-1]?.[0] || 0)), 'nonpositive interval ' + c + ' day ' + d);
      assert.equal(p.at(-1)[0], 96);
      if (!d) departing[c] = p[0][0];
      if (d >= 7) continue;
      n++;
      if (p[0][0] < 28) early++;
      const at = p.findIndex(r => r[1] === RETURN);
      assert.ok(at > 0);
      const w = p[at-1][0];
      if (w < 68) beforeFive++;
      if (w >= 76) afterSeven++;
    }
  }
  assert.ok(Math.abs(early/n - EARLY) <= .5/64, 'round to the nearest worker code');
  assert.ok(Math.abs(beforeFive/n - .3) < .05 && afterSeven/n > .08 && afterSeven/n < .2);
  let workers = 0, first = 0;
  for (const code of codes) if (departing[code]) {
    workers++;
    if (departing[code] < 28) first++;
  }
  assert.ok(Math.abs(first/workers - EARLY) < .01, 'resident-weighted departure share');
  console.log('Weekday departures before 07:00', first, 'of', workers);
}
