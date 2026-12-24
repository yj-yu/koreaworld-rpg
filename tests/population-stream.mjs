import { citizenMemory } from '../public/npc/citizen-memory.js';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { clock, decodeTile, schedule, tileKey, EARLY, RETURN, SCHOOL, HOME } from '../public/npc/population-clock.js';
import { populationStream } from '../public/npc/population-stream.js';
import { homeCell, WEEKEND, WORK, sundayWorker, LATE, NIGHT, OUT, WEEKEND_OUT, dayRows } from '../public/npc/population-clock.js';
import { occOf } from '../public/lib/kr-wage.js';
import { restoreCensus } from '../public/npc/census-return.js';
import { censusCitizen, fieldJob, inWorkwear, WEAR_LUNCH, WEAR_TRIP } from '../public/npc/npc-sim.js';
import { storyRole } from '../public/npc/npc-story.js';
import { earns, SEEKING } from '../public/lib/kr-occupation.js';

function load(k) {
  const raw = gunzipSync(readFileSync(new URL('../public/population-v1/'+k+'.bin',import.meta.url)));
  return raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength);
}
const meta = JSON.parse(new TextDecoder().decode(load('index')));
const bytes = new Uint8Array(load('clock')), sim = clock(bytes);
const worksOn = Array.from({length:256},(_,c)=>Array.from({length:7},(_,d)=>+schedule(c,0,d%6===0,false,d).some(([,a])=>a===WORK))), atWork = Array(8).fill(0); // 요일(0 일요일)마다 일하는 취업자
const afterTen = {}; // 직업 대분류마다 [취업자, 밤 10시 뒤에도 일함, 밤새 일함]
const codes = bytes.subarray(0, meta.count), familyDay = bytes.subarray(meta.count,2*meta.count), shifts = bytes.subarray(2*meta.count);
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
    const family = households.get(h) || {size:t.unit[i]&7,count:0,home:t.home[i],code:familyDay[j]&63};
    family.count++;
    assert.equal(family.code,familyDay[j]&63);
    assert.equal(family.home,t.home[i]);
    households.set(h,family);
    for (const a of [t.mother[i],t.father[i],t.spouse[i]]) if (a) refs.add(a);
    const role = codes[j]>>6;
const employed = !!t.work[i] && !SEEKING.test(meta.job[t.job[i]]); // 구직 중인 사람은 출근하지 않는다
    assert.equal(role===1 || role===WEEKEND,employed);
    assert.equal(familyDay[j]>>6,role===WEEKEND ? WEEKEND : +!!shifts[j]);
    assert(employed || !shifts[j]);
    if (employed) { const g=afterTen[occOf(meta.job[t.job[i]])]??=[0,0,0]; g[0]++; g[1]+=!!shifts[j]; g[2]+=shifts[j]===NIGHT; }
    if (role===WEEKEND) assert.equal(sundayWorker(codes[j]),sundayWorker(familyDay[j]),'the weekday off days know about Sunday');
    if (employed) for (let d=0;d<7;d++) atWork[d] += worksOn[d%6 ? codes[j] : familyDay[j]][d];
    if (employed) atWork[7]++;
    assert.equal(role===2,!!t.school[i]);
    if (!sample && role===1 && !shifts[j]) sample={x,z,id,j};
  }
}
// 주말에도 일하는 사람이 있고, 그만큼 평일에 쉰다. 토요일 18 %(이름 있는 시민과 같게, 추정), 일요일은 토요일의 .4 (근로환경조사 2023)
{
  const s=atWork.map(n=>n/atWork[7]), week=s.slice(0,7).reduce((a,b)=>a+b);
  assert(Math.abs(s[6]-.18)<.015 && Math.abs(s[0]/s[6]-.4)<.05,'weekend '+s);
  assert(s.slice(1,6).every(x=>x>.92 && x<.98) && Math.abs(week-5)<.03,'weekday '+s);
  // 평일의 공휴일에는 일요일에 일하는 사람만 나온다
  for (let c=192;c<256;c++) assert.equal(schedule(c,0,true,false,3).some(([,a])=>a===WORK),sundayWorker(c));
  console.log('Employed at work, Sunday to Saturday',s.slice(0,7).map(x=>(100*x).toFixed(1)).join(' '));
}
// 평일 밤 10시~아침 6시에 일하는 취업자 14.2 %, 장치조작 29.0, 서비스 24 (생활시간조사 2024, 한국노동연구원 2026년 6월)
{
  const sum=k=>Object.values(afterTen).reduce((s,g)=>s+g[k],0), of=g=>afterTen[g][1]/afterTen[g][0];
  assert(Math.abs(sum(1)/sum(0)-.142)<.01,'all '+sum(1)/sum(0));
  assert(Math.abs(of('장치조작')-.29)<.02 && Math.abs(of('서비스')-.24)<.02 && of('사무')<.08,of('장치조작')+' '+of('서비스'));
  console.log('After 22:00',(100*sum(1)/sum(0)).toFixed(1),'all night',(100*sum(2)/sum(0)).toFixed(1));
  const at=(p,h)=>p.find(([end])=>end>h*4)[1];
  for (const shift of [LATE,NIGHT]) for (let c=0;c<256;c++) for (const dow of [undefined,0,1,2,3,4,5,6]) for (let d=0;d<7;d++) {
    const p=schedule(shift*256+c,d,dow%6===0,false,dow);
    assert(p.at(-1)[0]===96 && p.every(([end],i)=>end>(p[i-1]?.[0]||0)),'rows '+[shift,c,dow,d]);
  }
  for (let c=64;c<128;c++) {
    const wed=schedule(NIGHT*256+c,4,false,false,3), sat=schedule(NIGHT*256+c,4,true,false,6), mon=schedule(NIGHT*256+c,4,false,false,1), late=schedule(LATE*256+c,4,false,false,3);
    assert(at(wed,3)===WORK && at(wed,12)===HOME && at(wed,23)===WORK);
    assert(at(sat,3)===WORK && at(sat,23)===HOME && at(mon,3)===HOME && at(mon,23)===WORK,'Friday night ends on Saturday, the week starts on Monday night');
    assert(at(late,12)===HOME && at(late,20)===WORK && at(late,3)===HOME);
  }
}
const unique = new Set(ids);
assert.equal(unique.size,400000);
assert(!unique.has(0));
// 일하지 않는 어른이 모두 '무직'은 아니다: 주부, 대학생, 은퇴한 사람은 일자리를 찾는다고 말하지 않는다 (npc-sim.js idleJob)
{
  const n={}, row={name:'김영희',plan:[],members:3,job:'무직',anchors:{home:{label:'서울 마포구 합정동'},work:{label:''}}};
  for (let id=1;id<=4000;id++) for (const [age,female] of [[22,true],[27,false],[45,true],[45,false],[62,false],[62,true],[70,true]]) {
    const c=censusCitizen({...row,id,age,female}), k=age+(female?'f':'m'), r=storyRole(c);
    const q=n[k]??={}, z=c.occupation+"/"+r; q[z]=(q[z]||0)+1/4000;
    assert.equal(earns(c),false);
  }
  assert(n['45f']['가사/h']>.8 && n['45f']['무직/j']<.2 && n['45m']['무직/j']>.85);
  assert(n['22f']['대학생/t']>.7 && n['27m']['대학생/t']<.25 && n['62m']['은퇴/r']>.99 && n['62f']['가사/h']>.8 && n['70f']['은퇴/r']>.99);
  assert.equal(censusCitizen({...row,id:7,age:45,female:true,members:1}).occupation,'무직');
  assert.equal(censusCitizen({...row,id:7,age:45,female:true,work:9,job:'한식 조리사'}).occupation,'한식 조리사');
  const seek=censusCitizen({...row,id:7,age:45,female:true,work:0,job:'전직 한식 조리사, 현재 구직중'});
  assert(seek.occupation.startsWith('전직') && storyRole(seek)==='j' && !earns(seek) && seek.sim.workplace_id===null);
}
// 쉬는 날 외출은 서울 모형이 생활인구에 맞춘 값을 쓴다: 낮 1~2시에 가장 많고 오후 4시에도 거리에 사람이 있다
{
  const { WEEKEND: W } = await import('../public/npc/citizen-sim.js');
  for (const k of ['o1','o2']) assert.deepEqual(WEEKEND_OUT[k],W[k].slice(0,WEEKEND_OUT[k].length),'the same values as citizen-sim.js');
  const out=Array(24).fill(0);
  for (let c=0;c<64;c++) {
    const p=schedule(c,3,true,false,6);
    assert(p.at(-1)[0]===96 && p.every(([end],i)=>end>(p[i-1]?.[0]||0)));
    for (let h=0;h<24;h++) out[h]+=(p.find(([end])=>end>h*4+2)[1]===OUT)/64;
    const rows=dayRows(p);
    assert(rows.every((r,i)=>r[0]===(rows[i-1]?.[1]??0) && r[1]>r[0]) && rows.at(-1)[1]===24);
    assert(rows.every(r=>r[2]!=='errand_shop' || r[1]-r[0]<=2.25),'a long outing is more than shopping');
  }
  assert(out[13]>.28 && out[13]<.45 && out[16]>.12 && out[9]<.15 && out[19]>.18 && out[3]===0 && out[23]<.05,out.map(x=>x.toFixed(2)).join(' '));
}
// 작업복은 현장 직업만, 점심 길에 절반, 출퇴근길에 일부, 볼일 볼 때는 입지 않는다
{
  const share=(job,act)=>{ let n=0; for (let id=1;id<=8000;id++) n+=inWorkwear(id,job,act); return n/8000; };
  for (const job of ['전기 용접원','하역 및 적재 관련 단순 종사원','그 외 택배원']) {
    assert(fieldJob(job) && Math.abs(share(job,'lunch_local')-WEAR_LUNCH)<.03 && Math.abs(share(job,'commute_transit')-WEAR_TRIP)<.03,job);
    assert.equal(share(job,'errand_shop'),0);
  }
  for (const job of ['경리 사무원','한식 조리사','시내버스 운전원','주방 보조원','변호사']) assert(!fieldJob(job) && !share(job,'lunch_local'),job);
}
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
  if (!slot) assert(codes.every((_,i)=>shifts[i]===NIGHT ? sim.stateAt(i)===WORK || codes[i]>>6===WEEKEND : shifts[i] || sim.stateAt(i)===HOME));
}
for (const weekend of [false,true]) {
  const day=12, slot=50, vacation=false;
  const expected = Array.from({length:256},(_,c)=>schedule(c,day,weekend,vacation).find(([end])=>end>slot)[1]);
  const stats = sim.advance({day,slot,weekend,vacation});
  let atHome=0;
  for (const [i,c] of (weekend?familyDay:codes).entries()) if (!shifts[i]) {
    assert.equal(sim.stateAt(i),expected[c]);
    if (expected[c]===HOME) atHome++;
  }
  assert(stats.home>=atHome);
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
  for (const [i,code] of codes.entries()) if (departing[code] && !shifts[i]) {
    workers++;
    if (departing[code] < 28) first++;
  }
  assert.ok(Math.abs(first/workers - EARLY) < .01, 'resident-weighted departure share');
  console.log('Weekday departures before 07:00', first, 'of', workers);
}

// The built game splits the codes by home tile (scripts/lib/population-codes.mjs): the same people do the same things, without clock.bin
{
  const { splitCodes } = await import('../scripts/lib/population-codes.mjs');
  const buf = k => gunzipSync(readFileSync(new URL('../public/population-v1/'+k+'.bin',import.meta.url)));
  const { index, blocks } = splitCodes(buf), asked = [];
  const built = async k => {
    asked.push(k);
    if (k === 'index') return new TextEncoder().encode(JSON.stringify(index)).buffer;
    const b = blocks.get(k); return b ? b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength) : load(k);
  };
  const run = async (load, at) => { const out=[], ask=populationStream(m=>out.push(m),load); for (const m of at) await ask(m); return out; };
  const near = (x,z) => [-1,0,1].flatMap(a => [-1,0,1].map(b => [x+a,z+b]));
  const at = [[sample.x,sample.z],[-5,18],[sample.x,sample.z]].flatMap(([x,z]) => [[36,false,2],[60,true,0],[94,false,5]].map(([slot,weekend,dow]) => ({key:[x,z,slot].join(),day:20000+dow,slot,weekend,vacation:false,dow,tiles:near(x,z)})));
  const [a,b] = [await run(async k => load(k), at), await run(built, at)];
  assert.equal(a.length,at.length); assert.ok(a.some(m => Object.keys(m.rows).length));
  assert.deepEqual(b,a);
  assert.ok(!asked.includes('clock') && asked.some(k => k[0]==='c'));
  const failed = await run(async k => { if (blocks.has(k)) throw Error('offline'); return built(k); }, at.slice(0,1));
  assert.ok(failed[0].error, 'a missing block is reported like a missing tile');
}
