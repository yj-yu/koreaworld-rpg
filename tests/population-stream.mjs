import { citizenMemory } from '../public/npc/citizen-memory.js';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { clock, codeBlock, localRows, decodeTile, schedule, lunchPlace, EAT_OUT, LUNCH, CANTEEN, farmer, pupil, goesTo, ACADEMY, ACADEMY_JOIN, tileKey, LEAVE_HOUR, COMMUTE, commuteSlots, LEAVE, ARRIVE, RETURN, SCHOOL, HOME } from '../public/npc/population-clock.js';
import { populationStream } from '../public/npc/population-stream.js';
import { homeCell, WEEKEND, WORK, sundayWorker, LATE, NIGHT, OUT, WEEKEND_OUT, WALK, WALK_DAYS, dayRows, WORSHIP, believer } from '../public/npc/population-clock.js';
import { WALK_AGE, WALKERS } from '../scripts/bake-work-hours.mjs';
import { occOf } from '../public/lib/kr-wage.js';
import { restoreCensus } from '../public/npc/census-return.js';
import { censusCitizen, fieldJob, inWorkwear, WEAR_LUNCH, WEAR_TRIP, inSuit, SUIT_DESK, SUIT_OTHER, SUIT_OFF, ownSurname, idleJob } from '../public/npc/npc-sim.js';
import { storyRole } from '../public/npc/npc-story.js';
import { earns, SEEKING } from '../public/lib/kr-occupation.js';

function load(k) {
  const raw = gunzipSync(readFileSync(new URL('../public/population-v1/'+k+'.bin',import.meta.url)));
  return raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength);
}
const meta = JSON.parse(new TextDecoder().decode(load('index')));
const bytes = new Uint8Array(load('clock')), sim = clock(bytes);
const worksOn = Array.from({length:256},(_,c)=>Array.from({length:7},(_,d)=>+schedule(c,0,d%6===0,false,d).some(([,a])=>a===WORK))), farmOn = Array.from({length:64},(_,c)=>Array.from({length:7},(_,d)=>+schedule(384+c,0,d%6===0,false,d).some(([,a])=>a===WORK))), atWork = Array(8).fill(0); // 요일(0 일요일)마다 일하는 취업자
const FARMER = /재배원|사육자/;
const elders = [0,0]; // 일하지 않는 65세 이상, 그 가운데 아침에 산책하는 사람
const afterTen = {}; // 직업 대분류마다 [취업자, 밤 10시 뒤에도 일함, 밤새 일함]
const codes = bytes.subarray(0, meta.count), familyDay = bytes.subarray(meta.count,2*meta.count), shifts = bytes.subarray(2*meta.count);
assert.equal(meta.count,400000);
const ids = new Uint32Array(meta.count), households = new Map();
const refs = new Set();
const walks = [Array(768).fill(0), Array(768).fill(0)];
let sample;
for (const k of meta.tiles) {
  const t = decodeTile(load(k), meta), raw = decodeTile(load(k)); // 농부가 된 사람의 줄은 옛 일터 타일에도 남는다
  for (let i=0; i<t.id.length; i++) {
    const j=t.index[i], id=t.id[i], h=t.household[i];
    assert.ok(id>0 && id<=4000000 && j<ids.length);
    const x=Math.floor(t.x[i]/500), z=Math.floor(t.z[i]/500);
    if (tileKey(x,z)!==k) {
      assert.equal(tileKey(Math.floor(raw.dx[i]/500),Math.floor(raw.dz[i]/500)),k);
      continue;
    }
    assert.equal(ids[j],0);
    const o=meta.origin;
    const home={lat:o.lat-t.z[i]/o.kz,lon:o.lon+t.x[i]/o.kx};
    assert.equal(homeCell(home,lon=>(lon-o.lon)*o.kx,lat=>(o.lat-lat)*o.kz),k);
    ids[j]=id;
    if (t.walk[i]) {
      walks[0][codes[j] + 256*shifts[j]]++;
      walks[1][familyDay[j] + 256*shifts[j]]++;
    }
    const family = households.get(h) || {size:t.unit[i]&7,count:0,home:t.home[i],code:familyDay[j]&63};
    family.count++;
    assert.equal(family.code,familyDay[j]&63);
    assert.equal(family.home,t.home[i]);
    households.set(h,family);
    for (const a of [t.mother[i],t.father[i],t.spouse[i]]) if (a) refs.add(a);
    const role = codes[j]>>6;
const employed = !!t.work[i] && !SEEKING.test(meta.job[t.job[i]]); // 구직 중인 사람은 출근하지 않는다
    const farms = employed && FARMER.test(meta.job[t.job[i]]); // 농부는 역할 2에 저녁조 부호를 쓴다
    assert.equal(role===1 || role===WEEKEND || farms,employed);
    assert.equal(farmer(codes[j]+256*shifts[j]),farms);
    if (farms) assert.equal((codes[j]&63)%7,(familyDay[j]&63)%7,'the same day off in both codes');
    assert.equal(familyDay[j]>>6,farms ? 2 : role===WEEKEND ? WEEKEND : +(employed && !!shifts[j]));
    if (!employed && shifts[j] && !t.school[i]) assert(role===0 && shifts[j]===LATE && (t.sexage[i]&127)>=WALK_AGE,'only older people without a job walk in the morning');
    if (role===0 && (t.sexage[i]&127)>=WALK_AGE) { elders[0]++; elders[1]+=shifts[j]===LATE; }
    if (employed) { const g=afterTen[occOf(meta.job[t.job[i]])]??=[0,0,0]; g[0]++; g[1]+=!farms&&!!shifts[j]; g[2]+=shifts[j]===NIGHT; }
    if (role===WEEKEND) assert.equal(sundayWorker(codes[j]),sundayWorker(familyDay[j]),'the weekday off days know about Sunday');
    if (employed) for (let d=0;d<7;d++) atWork[d] += farms ? farmOn[(d%6 ? codes[j] : familyDay[j])&63][d] : worksOn[d%6 ? codes[j] : familyDay[j]][d];
    if (employed) atWork[7]++;
    const age=t.sexage[i]&127, level=pupil(codes[j]+256*shifts[j]);
    assert.equal(level,!employed && t.school[i] ? age<13 ? 0 : age<16 ? 1 : 2 : -1,'elementary, middle and high school');
    assert.equal(role===2,level===0 || level===1 || farms);
    if (!sample && role===1 && !shifts[j] && !t.walk[i]) sample={x,z,id,j};
  }
}
// 주말에도 일하는 사람이 있고, 그만큼 평일에 쉰다. 토요일 18 %(이름 있는 시민과 같게, 추정), 일요일은 토요일의 .4 (근로환경조사 2023).
//   한 주에 엿새 밭에 나가는 농부가 있어 한 사람이 일하는 날은 5일보다 조금 많다
{
  const s=atWork.map(n=>n/atWork[7]), week=s.slice(0,7).reduce((a,b)=>a+b);
  assert(Math.abs(s[6]-.18)<.015 && Math.abs(s[0]/s[6]-.4)<.06,'weekend '+s);
  assert(s.slice(1,6).every(x=>x>.92 && x<.98) && Math.abs(week-5.045)<.03,'weekday '+s);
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
    assert(at(late,9)===HOME && at(late,20)===WORK && at(late,3)===HOME);
  }
}
assert.deepEqual(meta.walks, walks, 'count a short commute once, at home');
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
  assert(n['45f']['가사/h']>.8 && n['45f']['무직/u']<.2 && n['45m']['무직/u']>.85);
  assert(n['22f']['대학생/t']>.7 && n['27m']['대학생/t']<.25 && n['62m']['은퇴/r']>.9 && n['62f']['가사/h']>.8 && n['70f']['가사/h']>.7 && n['70f']['은퇴/r']>.2);
  assert.equal(censusCitizen({...row,id:7,age:45,female:true,members:1}).occupation,'가사'); // 혼자 살아도 살림을 한다
  assert.equal(censusCitizen({...row,id:7,age:45,female:false,members:1}).occupation,'무직');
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
// 평일에 일하지 않는 사람: 모두가 날마다 같은 시간에 두 번 나가지 않는다. 오후 내내 누군가 나와 있고, 열에 하나쯤은 집에만 있다
{
  const out=Array(24).fill(0); let stay=0;
  for (let c=0;c<64;c++) {
    const p=schedule(c,3,false,false,3);
    assert(p.at(-1)[0]===96 && p.every(([end],i)=>end>(p[i-1]?.[0]||0)));
    stay+=!p.some(([,a])=>a===OUT)/64;
    for (let h=0;h<24;h++) out[h]+=(p.find(([end])=>end>h*4+2)[1]===OUT)/64;
  }
  assert(stay>.05 && stay<.25,'home all day '+stay);
  assert(out[10]>.15 && out[14]+out[15]>.1 && out[16]>.04 && out[18]>.05 && out[6]===0 && out[23]===0,out.map(x=>x.toFixed(2)).join(' '));
  // 퇴근 뒤 볼일은 한 시각에 몰리지 않고 하루 셋에 한 명이 나간다
  const starts=new Set(); let went=0;
  for (let c=64;c<128;c++) { const p=schedule(c,3,false,false,3), k=p.findLastIndex(([,a])=>a===OUT); if (k>0) { went++; starts.add(p[k-1][0]); assert(p[k][0]<=94); } }
  assert(went/64>.25 && went/64<.4 && starts.size>=8,went+' '+starts.size);
}
// 아침 산책: 일하지 않는 65세 이상의 일부가 6~8시에 45~75분 걷고, 그 밖의 하루는 산책하지 않는 이웃과 같다
{
  assert(Math.abs(elders[1]/elders[0]-WALKERS)<.01,'walkers '+elders);
  let days=0, walks=0, early=0;
  for (let c=0;c<64;c++) for (let d=0;d<64;d++) for (const dow of [3,6]) {
    const p=schedule(LATE*256+c,d,dow===6,false,dow), k=p.findIndex(([,a])=>a===WALK);
    assert(p.at(-1)[0]===96 && p.every(([end],i)=>end>(p[i-1]?.[0]||0)));
    days++; if (k<0) { assert.deepEqual(p,schedule(c,d,dow===6,false,dow)); continue; }
    walks++; early+=p[k-1][0]<=26 && p[k][0]>26;
    const from=p[k-1][0]/4, to=p[k][0]/4;
    assert(from>=6 && from<=7 && to-from>=.75 && to-from<=1.25);
    assert.equal(dayRows(p)[k][2],'park_leisure');
  }
  assert(Math.abs(walks/days-WALK_DAYS)<.02 && early/days>.2);
  assert(sim.advance({day:3,slot:26,weekend:false,vacation:false,dow:3}).outside>.015*400000,'the street at 6:30 is not only commuters');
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
// 한국은 결혼해도 성을 바꾸지 않는다: 아내는 남편 성을 쓰지 않고, 이름과 다른 가족의 성은 그대로다
{
  let same=0, kim=0; const row={plan:[],members:3,job:'무직',age:41,anchors:{home:{label:'서울 마포구 합정동'},work:{label:''}}};
  for (let id=1;id<=8000;id++) { const n=censusCitizen({...row,id,name:'김서연',female:true,spouse:id+1}).displayName; assert.equal(n.slice(1),'서연'); same+=n[0]==='김'; kim+=ownSurname(id,'박하나')[0]==='이'; }
  assert(same/8000>.2 && same/8000<.26 && kim/8000>.13 && kim/8000<.18,same+' '+kim);
  assert.equal(censusCitizen({...row,id:5,name:'김서연',female:true}).displayName,'김서연');
  assert.equal(censusCitizen({...row,id:5,name:'김서준',female:false,spouse:6}).displayName,'김서준');
  assert.equal(ownSurname(5,'남궁서연').slice(1),'서연'); assert.equal(ownSurname(5,'선우진').slice(1),'우진');
}
// 아이의 이름은 태어난 해에 많이 지은 이름이다 (kid-names.js, 대법원 출생신고 이름 순위). 성과 어른의 이름은 그대로다
{
  const row={plan:[],members:4,job:'',school:1,anchors:{home:{label:'서울 마포구 합정동'},work:{label:'초등학교'}}}, given=(age,female,name='김유진')=>{ const c={}; for (let id=1;id<=8000;id++) { const n=censusCitizen({...row,id,age,female,name}).displayName; assert.equal(n[0],'김'); c[n.slice(1)]=(c[n.slice(1)]||0)+1; } return Object.entries(c).sort((a,b)=>b[1]-a[1]); };
  assert(given(2,true).slice(0,2).every(([n])=>['이서','서아'].includes(n))); assert.equal(given(15,false,'김지훈')[0][0],'민준');
  assert(!given(2,true).some(([n])=>n==='유진'), 'a name of another generation'); assert(given(2,true,'김보름').some(([n,k])=>n==='보름' && k>7000), 'a rare name stays');
  assert.equal(censusCitizen({...row,id:9,age:20,female:true,name:'김유진'}).displayName,'김유진');
  assert.equal(censusCitizen({...row,id:9,age:3,female:true,name:'남궁유진'}).displayName.slice(0,2),'남궁');
  const [a,b]=[21,22].map(id=>censusCitizen({...row,id,mother:7,age:7,female:true,name:'김유진'}).displayName); assert.notEqual(a,b,'siblings');
}
// 정장이나 재킷은 사무직의 출퇴근길과 점심에 남 45.8 %, 여 36.7 %(잡코리아 2018, 직장인 1,117명). 볼일을 보거나 일하지 않는 사람은 거의 평상복이다
{
  const share=(...a)=>{ let n=0; for (let id=1;id<=8000;id++) n+=inSuit(id,...a); return n/8000; }, near=(a,b,w)=>assert(Math.abs(a-b)<.02,w+' '+a);
  for (const f of [false,true]) {
    near(share(f,'경리 사무원','commute_transit',true),SUIT_DESK[+f],'desk'); near(share(f,'경리 사무원','lunch_local',true),SUIT_DESK[+f],'lunch');
    near(share(f,'한식 조리사','commute_transit',true),SUIT_OTHER,'cook');
    near(share(f,'경리 사무원','errand_shop',true),SUIT_OFF,'errand'); near(share(f,'전직 경리 사무원, 현재 구직중','errand_shop',false),SUIT_OFF,'no job');
  }
  for (let id=1;id<=500;id++) assert(!inSuit(id,true,'경리 사무원','errand_shop',true) || inSuit(id,true,'경리 사무원','commute_transit',true),'who shops in a jacket also works in one');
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
  if (!slot) assert(codes.every((_,i)=>shifts[i]===NIGHT && pupil(codes[i]+512)<0 ? sim.stateAt(i)===WORK || codes[i]>>6===WEEKEND : pupil(codes[i]+512)<0 && shifts[i] || sim.stateAt(i)===HOME));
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
  walker.npc.commute='walk';
  assert(game.retainWalker({_cid:'cr:'+x+','+z+':80',npc:walker.npc}));
  assert.equal(walker.npc.commute,r.commute,'a retained walker takes the current trip');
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

// 고령층의 취업 (경제활동인구조사 고령층 부가조사 2026년 5월: 55 ~ 64세 71.5 %, 65 ~ 79세 47.8, 55 ~ 79세 남 68.1, 여 51.5). 경제활동인구조사 2025년 11월: 20대, 30대, 40대, 50대의 남녀. 모자란 몫은 decodeTile이 집 가까운 일로 채우고, 넘치는 몫은 쉬게 한다
{
  const n = {}, w = {}, seen = new Uint8Array(meta.count), add = (o, k) => o[k] = (o[k] || 0) + 1; let hired = 0, rested = 0, gap = 0; const young = [0, 0, 0, 0], jobless = {}, idle = [{ n: 0 }, { n: 0 }];
  for (const k of meta.tiles) {
    const raw = decodeTile(load(k)), t = decodeTile(load(k), meta);
    for (let i = 0; i < t.id.length; i++) {
      const j = t.index[i], age = t.sexage[i] & 127, works = [1, WEEKEND].includes(codes[j] >> 6) || farmer(codes[j] + 256 * shifts[j]);
      if (seen[j]) continue; seen[j] = 1;
      const seeks = SEEKING.test(meta.job[t.job[i]]), band = age < 20 ? 0 : age < 60 ? Math.floor(age / 10) * 10 : 60;
      if (works || seeks) { const g = jobless[band] ??= [0, 0]; g[0]++; g[1] += seeks; }
      if (age >= 15 && !works && !seeks) { const f = t.sexage[i] >> 7, what = t.school[i] ? '학생' : idleJob(t.id[i], age, !!f, t.unit[i] & 7).replace('대학생', '학생'); idle[f].n++; add(idle[f], what); }
      if (raw.work[i] && SEEKING.test(meta.job[raw.job[i]])) assert.ok(seeks ? raw.work[i] === t.work[i] : !t.work[i] && meta.job[t.job[i]] === '무직', 'a job seeker keeps looking or stops');
      else if (raw.work[i] !== t.work[i] && !(raw.work[i] && FARMER.test(meta.job[t.job[i]]))) {
        assert.ok(age >= 20 && age < 75 && !SEEKING.test(meta.job[t.job[i]]));
        assert.equal(works, !!t.work[i]);
        if (t.work[i]) { hired++; assert.ok(!raw.work[i]); assert.equal(tileKey(t.dx[i] / 500, t.dz[i] / 500), k, 'the borrowed workplace is in the tile of the home'); }
        else { rested++; assert.equal(meta.job[t.job[i]], '무직'); }
      }
      if (age >= 20 && age < 30) { const five = age < 25 ? 0 : 2; young[five]++; young[five + 1] += works; }
      if (age >= 20 && age < 60) { const g = Math.floor(age / 10) * 10 + (t.sexage[i] >> 7 ? 'f' : 'm'); add(n, g); if (works) add(w, g); }
      if (age < 55 || age > 79) continue;
      for (const g of [age < 65 ? '55' : '65', t.sexage[i] >> 7 ? 'f' : 'm']) { add(n, g); if (works) add(w, g); }
    }
  }
  for (const [g, rate] of [['55', .715], ['65', .478], ['m', .681], ['f', .515]]) assert.ok(Math.abs(w[g] / n[g] - rate) < .015, 'older workers ' + g + ' ' + w[g] / n[g]);
  for (const [g, rate] of Object.entries({ '20m': .577, '20f': .614, '30m': .87, '30f': .74, '40m': .912, '40f': .698, '50m': .874, '50f': .686 })) { const d = Math.abs(w[g] / n[g] - rate); gap = Math.max(gap, d); assert.ok(d < .015, 'at work ' + g + ' ' + w[g] / n[g]); }
  for (const [i, rate] of [[0, .423], [2, .714]]) assert.ok(Math.abs(young[i + 1] / young[i] - rate) < .015, 'twenties ' + young[i + 1] / young[i]); // 20 ~ 24세, 25 ~ 29세
  // 실업률 (경제활동인구조사 2025년 11월: 20대 5.5 %, 30대 2.9, 40대 1.8, 50대 1.4, 60세 이상 1.2). 20대는 20 ~ 24세와 25 ~ 29세의 실업자를 더한 값
  for (const [g, rate] of Object.entries({ 20: .055, 30: .029, 40: .018, 50: .014, 60: .012 })) assert.ok(Math.abs(jobless[g][1] / jobless[g][0] - rate) < .004, 'unemployed ' + g + ' ' + jobless[g][1] / jobless[g][0]);
  // 일하지도 찾지도 않는 사람 (비경제활동인구 부가조사 2025년 8월: 여성은 가사와 육아 64.2 %, 재학 16.0, 연로 10.1. 남성은 가사와 육아 3.8, 재학 26.9)
  for (const [f, what, rate] of [[1, '가사', .642], [1, '학생', .16], [1, '은퇴', .101], [0, '가사', .038], [0, '학생', .269]]) assert.ok(Math.abs(idle[f][what] / idle[f].n - rate) < .015, 'inactive ' + f + what + ' ' + idle[f][what] / idle[f].n);
  console.log('Unemployment by age', Object.entries(jobless).map(([g, [k, s]]) => g + ' ' + (100 * s / k).toFixed(1)).join(', '));
  console.log('Residents given a local job', hired, 'resting', rested, 'widest gap to the survey', (100 * gap).toFixed(1), Object.keys(n).map(g => g + ' ' + (100 * w[g] / n[g]).toFixed(1)).join(', '));
}

// 농부 (경제활동인구조사 2026년 1 ~ 10월 평균: 130만 명, 20대 3.5만, 30대 4.8만, 40대 7.7만, 50대 16.5만, 60세 이상 97.4만. 표본 취업자를 전국 2,904.6만 명으로 늘려 견준다)
{
  const ages = {}, sido = {}, couples = [0, 0], seen = new Map(); let all = 0, farmers = 0;
  for (const k of meta.tiles) {
    const raw = decodeTile(load(k)), t = decodeTile(load(k), meta);
    for (let i = 0; i < t.id.length; i++) {
      if (seen.has(t.id[i]) || !t.work[i] || SEEKING.test(meta.job[t.job[i]])) continue;
      const job = meta.job[t.job[i]], dong = meta.dong[t.dong[i]], new_ = FARMER.test(job) && t.work[i] === t.home[i], g = sido[dong.split(' ')[0]] ??= [0, 0];
      seen.set(t.id[i], { job, spouse: t.spouse[i], new_ }); all++; g[0]++;
      if (!FARMER.test(job)) continue;
      farmers++; g[1]++; const band = Math.min(60, Math.floor((t.sexage[i] & 127) / 10) * 10); ages[band] = (ages[band] || 0) + 1;
      if (!new_) continue;
      const km = Math.hypot(t.dx[i] - t.x[i], t.dz[i] - t.z[i]) / 1000;
      assert.ok(km > .19 && km < .91 && tileKey(t.dx[i] / 500, t.dz[i] / 500) === tileKey(t.x[i] / 500, t.z[i] / 500), 'the field lies near the home, in its tile');
      assert.ok(!/동$/.test(dong) || !/구 |^(서울|부산|대구|인천|광주|대전|울산)/.test(dong), dong);
    }
  }
  for (const p of seen.values()) if (p.new_ && seen.get(p.spouse)?.new_) { couples[0]++; couples[1] += seen.get(p.spouse).job === p.job; }
  assert.equal(couples[1], couples[0], 'a couple tends the same crop');
  for (const [g, k] of Object.entries({ 20: 35, 30: 48, 40: 77, 50: 165, 60: 974 })) assert.ok(Math.abs(ages[g] * 29046 / all - k) < .1 * k, 'farmers aged ' + g + ' ' + ages[g] * 29046 / all);
  assert.ok(Math.abs(farmers / all - .0448) < .002 && sido.서울특별시[1] < 20 && sido.전라남도[1] / sido.전라남도[0] > .12);
  console.log('Farmers', farmers, (100 * farmers / all).toFixed(2) + ' % of workers', JSON.stringify(ages));
}

// 직업 대분류의 남녀 비율 (ko-personas-tables.json kscoNat)과 전체 (경제활동인구조사 2025년 11월)
{
  const { ksco, kscoNat } = JSON.parse(readFileSync(new URL('../public/data/npc/ko-personas-tables.json', import.meta.url))), sex = [{ n: 0 }, { n: 0 }], seen = new Set();
  for (const k of meta.tiles) {
    const t = decodeTile(load(k), meta);
    for (let i = 0; i < t.id.length; i++) {
      const job = meta.job[t.job[i]]; if (seen.has(t.id[i]) || !t.work[i] || SEEKING.test(job)) continue;
      seen.add(t.id[i]); const g = sex[t.sexage[i] >> 7], o = occOf(job); g.n++; g[o] = (g[o] || 0) + 1;
    }
  }
  const miss = sex.map((g, f) => ksco.reduce((s, o, i) => s + Math.abs((g[o] || 0) / g.n - kscoNat[f][i]), 0));
  assert.ok(miss[0] < .1 && miss[1] < .09, 'occupations by sex ' + miss); // 고치기 전 남 .20, 여 .22
  for (const [o, rate] of Object.entries({ 사무: .182, 서비스: .125, 판매: .085, 농림어업: .047, 기능원: .077, 장치조작: .1, 단순노무: .139, 전문가: .232 })) assert.ok(Math.abs((sex[0][o] + sex[1][o]) / (sex[0].n + sex[1].n) - rate) < .015, o);
  console.log('Occupations by sex, summed gap to the statistics', miss.map(x => (100 * x).toFixed(1)).join(' '));
}

// 통계청 통근 근로자 이동 특성 2024: 집을 나서는 시(6시대 15.7 %, 7시대 31.5, 8시대 28.7), 퇴근(17시대 25.5, 18시대 28.5, 19시대 19.0), 출근 36.5분
// 2020 인구주택총조사 통근 시간: 15분 미만 22.0 %, 45분 미만 79.0. 먼 일터일수록 오래 걸리고, 같은 사람은 날마다 같은 시간이 걸린다
{
  const leave = Array(24).fill(0), quit = Array(24).fill(0); let n = 0;
  for (let c = 64; c < 128; c++) for (let d = 0; d < 64; d++) {
    const p = schedule(c, d, false, false), at = k => p.findIndex(r => r[1] === k);
    assert.ok(p.every(([end], i) => end > (p[i-1]?.[0] || 0)), 'nonpositive interval ' + c + ' day ' + d);
    assert.equal(p.at(-1)[0], 96);
    const from = p[at(LEAVE)-1][0], to = p[Math.max(at(LEAVE), at(ARRIVE))][0], off = p[at(RETURN)-1][0];
    assert.equal(to - from, commuteSlots(c), 'the same trip every day');
    n++; leave[from >> 2]++; quit[off >> 2]++;
  }
  for (const [h, share] of [[6, .157], [7, .315], [8, .287]]) assert.ok(Math.abs(leave[h]/n - share) < .02, 'leaves home at ' + h + ': ' + leave[h]/n);
  for (const [h, share] of [[17, .255], [18, .285], [19, .19]]) assert.ok(Math.abs(quit[h]/n - share) < .03, 'leaves work at ' + h + ': ' + quit[h]/n);
  for (const table of [LEAVE_HOUR, COMMUTE]) assert.equal(table.reduce((s, [, k]) => s + k, 0), 64);
  const trips = Array(8).fill(0), byKm = {}, seen = new Uint8Array(meta.count); let workers = 0, minutes = 0;
  for (const k of meta.tiles) {
    const t = decodeTile(load(k), meta);
    for (let i = 0; i < t.id.length; i++) {
      const j = t.index[i], role = codes[j] >> 6, farms = farmer(codes[j] + 256 * shifts[j]); // 농부는 15분 안에 밭에 닿는다
      if (seen[j] || role !== 1 && role !== WEEKEND && !farms) continue;
      seen[j] = 1;
      const slots = farms ? 1 : commuteSlots(codes[j]), km = Math.hypot(t.x[i]-t.dx[i], t.z[i]-t.dz[i])/1000, g = byKm[km < 1 ? 0 : km < 3 ? 1 : km < 6 ? 2 : km < 12 ? 3 : 4] ??= [0, 0];
      workers++; trips[slots]++; minutes += 15*slots; g[0]++; g[1] += 15*slots;
    }
  }
  const mean = Object.values(byKm).map(([k, m]) => m/k);
  assert.ok(Math.abs(minutes/workers - 36.5) < 2 && Math.abs(trips[1]/workers - .22) < .03 && Math.abs((trips[1]+trips[2])/workers - .79) < .03, 'commute ' + minutes/workers);
  assert.ok(mean.every((m, i) => !i || m > mean[i-1]) && mean[0] < 20 && mean[4] > 75, 'by distance ' + mean);
  console.log('One way commute', (minutes/workers).toFixed(1), 'min; under 1, 3, 6, 12 km and farther:', mean.map(m => m.toFixed(0)).join(' '));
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
  // One resident found again by ID: the same person and the same day, without the 738 KB of codes of everybody else.
  asked.length = 0;
  for (const cell of [fix.cell,'-1_2','1_-1']) for (const id of [...decodeTile(load(cell)).id].slice(0,300).filter((_,i) => i%60===0)) for (const rest of [false,true]) {
    const u = 'census:'+id, where = {u,cell,h:9.5};
    const mine = await restoreCensus(u,where,weekday,rest,built);
    assert.ok(mine);
    assert.deepEqual(mine,await restoreCensus(u,where,weekday,rest,load));
  }
  assert.ok(!asked.includes('clock'));
  const failed = await run(async k => { if (blocks.has(k)) throw Error('offline'); return built(k); }, at.slice(0,1));
  assert.ok(failed[0].error, 'a missing block is reported like a missing tile');
}

// 농부의 철 (농촌 주민 조사: 하루 농사일 농번기 6.7시간, 농한기 3.2시간). 토요일에도 밭에 나가고 한 주에 하루 쉰다
{
  const hours = rows => rows.reduce((n, [end, a], i) => n + (a === WORK ? end - (rows[i-1]?.[0] ?? 0) : 0), 0) / 4;
  const codes = Array.from({ length: 64 }, (_, i) => 256 + 128 + i), mean = days => {
    const h = days.flatMap(d => codes.map(c => schedule(c, d, false, false, 3))).map(rows => {
      rows.forEach(([end], i) => assert.ok(end > (rows[i-1]?.[0] ?? 0) && end <= 96)); assert.equal(rows.at(-1)[0], 96);
      return hours(rows);
    }).filter(Boolean);
    return h.reduce((a, b) => a + b) / h.length;
  };
  const busy = mean([95, 130, 200, 230, 300]), off = mean([5, 40, 80, 310, 350]);
  assert.ok(codes.every(farmer) && Math.abs(busy - 6.7) < .25 && Math.abs(off - 3.2) < .25, 'farm hours ' + busy + ' ' + off);
  for (const c of codes) assert.equal([0,1,2,3,4,5,6].filter(dow => hours(schedule(c, 130 + dow, dow % 6 === 0, false, dow)) > 0).length, 6);
  console.log('Farm hours a day', busy.toFixed(2), 'April to October,', off.toFixed(2), 'November to March');
}

// 학생의 오후 (2025년 초중고 사교육비 조사: 참여율 초 84.4, 중 73.0, 고 63.0 %, 한 주 7.4, 7.2, 6.6시간)
{
  const spent = (rows, x) => rows.reduce((n, [end, a], i) => n + (a === x ? end - (rows[i-1]?.[0] ?? 0) : 0), 0) / 4, done = [];
  [128, 640, 512].forEach((base, level) => {
    let hours = 0, joins = 0, home = 0;
    for (let c = 0; c < 64; c++) {
      assert.equal(pupil(base + c), level); let any = 0;
      for (const vacation of [false, true]) for (let d = 98; d < 105; d++) {
        const dow = d % 7, rows = schedule(base + c, d, dow % 6 === 0, vacation, dow), h = spent(rows, ACADEMY);
        rows.forEach(([end], i) => assert.ok(end > (rows[i-1]?.[0] ?? 0))); assert.equal(rows.at(-1)[0], 96);
        assert.ok(rows.every(([end, a]) => a !== ACADEMY || end <= 88), 'academies close at 22:00');
        assert.equal(spent(rows, SCHOOL) > 0, !vacation && dow % 6 !== 0); assert.equal(h > 0, dow % 6 !== 0 && goesTo(base + c, d, dow));
        if (!vacation) { hours += h; any ||= h; if (dow === 3) home += rows.find(([, a]) => a === SCHOOL)[0] / 4 / 64; }
      }
      joins += !!any;
    }
    assert.ok(Math.abs(joins / 64 - ACADEMY_JOIN[level]) < .01 && Math.abs(hours / 64 - [7.4, 7.2, 6.6][level]) < .3, 'academy ' + [level, joins / 64, hours / 64]);
    done.push(home.toFixed(1) + ' h, ' + (100 * joins / 64).toFixed(0) + ' %, ' + (hours / 64).toFixed(1) + ' h a week');
  });
  console.log('School ends, academy:', done.join('; '));
}

// 직장인의 점심 (잡코리아 2020년 7월: 회사 밖 음식점 34.5, 편의점 14.0 %. 구내식당과 도시락은 밖에 나오지 않는다)
{
  const place = [0, 0, 0]; let n = 0;
  for (let j = 0; j < meta.count; j++) { const role = codes[j] >> 6, c = codes[j] + 256 * shifts[j]; if (role === 1 || role === WEEKEND) { place[lunchPlace(c)]++; n++; } }
  assert.ok(Math.abs(place[0] / n - EAT_OUT[0]) < .02 && Math.abs(place[1] / n - EAT_OUT[1]) < .02, 'lunch ' + place.map(k => k / n));
  for (const base of [64, 320]) for (let c = base; c < base + 64; c++) for (let d = 0; d < 7; d++) {
    const rows = schedule(c, d, false, false, 3), kinds = rows.map(r => r[1]);
    rows.forEach(([end], i) => assert.ok(end > (rows[i-1]?.[0] ?? 0)));
    if (!kinds.includes(LUNCH) && !kinds.includes(CANTEEN)) { assert.ok(rows.find(r => r[1] === ARRIVE || r[1] === WORK)[0] > 43); continue; } // 11시 무렵에 출근한 사람은 점심을 먹고 온다
    assert.equal(kinds.includes(LUNCH), lunchPlace(c) < 2); assert.equal(kinds.includes(CANTEEN), lunchPlace(c) > 0);
    // 안에서 먹어도 끼니로 적힌다: [.., 'lunch_local', 'work', 1, 실내]
    const meals = dayRows(rows).filter(r => r[2] === 'lunch_local'); assert.ok(meals.length && meals.every(r => r[3] === 'work') && meals.some(r => r[5]) === lunchPlace(c) > 0);
  }
  console.log('Workers at lunch: restaurant, convenience store, inside', place.map(k => (100 * k / n).toFixed(1)).join(' '));
}
{ // Sunday worship: about 16.3 % of people every week (2025 religion survey), indoors, families together, on no other day
  const plan = (c, d, dow) => schedule(c, d, dow % 6 === 0, false, dow), goes = rows => rows.some(([, a]) => a === WORSHIP);
  let n = 0, all = 0;
  for (let i = 0; i < 400000; i++) { all++; if (goes(plan(sim.codesOf(i)[1], 3, 0))) n++; }
  assert.ok(Math.abs(n / all - .163) < .01, 'worship ' + n / all);
  for (let c = 0; c < 768; c++) for (let d = 0; d < 64; d++) {
    for (let dow = 1; dow < 7; dow++) assert.ok(!goes(plan(c, d, dow)));
    const rows = plan(c, d, 0), k = rows.findIndex(([, a]) => a === WORSHIP);
    assert.ok(rows.every(([e], i) => !i || e > rows[i - 1][0]) && rows.at(-1)[0] === 96);
    if (k < 0) continue;
    assert.ok(believer(c) && rows[k][0] - rows[k - 1][0] === 5 && rows[k - 1][0] >= 36 && rows[k][0] <= 49);
    assert.equal(dayRows(rows)[k][5], 1);
  }
  console.log('Sunday worship', (100 * n / all).toFixed(1), '%');
}

// Same timetable and age, different doors. Test the small code header
// before the tile arrives, the actual two walkers and a later restore.
{
  const wd = 128, family = 0, h = new Uint32Array(1536);
  h[wd] = h[768 + family] = 2;
  const walks = [Array(768).fill(0),Array(768).fill(0)];
  walks[0][wd] = walks[1][family] = 1;
  const header = new Uint8Array(h.buffer), packed = Uint8Array.of(wd,wd,family,family,0,0);
  const bytes = new ArrayBuffer(2*65), t = decodeTile(bytes);
  for (let i=0;i<2;i++) {
    t.index[i]=i; t.id[i]=t.household[i]=i+1; t.home[i]=1; t.unit[i]=1;
    t.sexage[i]=11; t.school[i]=1; t.dx[i]=i ? 1200 : 480;
  }
  const school = {tiles:['0_0'],clock:Buffer.from(header).toString('base64'),walks,
    origin:{lat:0,lon:0,kx:1,kz:1},job:[''],dong:[''],school:['','school'],schoolName:['','school']};
  const edge = bytes.slice(0), doors = decodeTile(edge);
  doors.dx.set([865,866]);
  assert.deepEqual([...decodeTile(edge, school).walk],[1,0],'include the street detour before rounding up');
  const near = decodeTile(bytes, school), sim = clock(header, walks);
  assert.deepEqual([...near.walk],[1,0]);
  const d = {day:162,weekend:false,dow:5,vacation:false};
  const p = schedule(wd,d.day,d.weekend,d.vacation,d.dow);
  const enter=p[0][0]+2, leave=p.find(([,a])=>a===SCHOOL)[0];
  const first=sim.advance({...d,slot:enter-2});
  assert.equal(first.home,1);
  assert.equal(first.transit,1);
  sim.put(near.index,packed);
  const at=(slot,expected)=>{
    const s=sim.advance({...d,slot});
    assert.deepEqual([s.home,s.transit,s.school],expected);
    const visible={};
    localRows(near,school,sim,new Set(['0,0','2,0']),visible);
    return Object.values(visible).flat().map(r=>r.id).sort();
  };
  assert.deepEqual(at(enter-2,[1,1,0]),[2]);
  assert.deepEqual(at(enter-1,[0,2,0]),[1,2]);
  assert.deepEqual(at(enter,[0,0,2]),[]);
  assert.deepEqual(at(leave,[0,2,0]),[1,2]);
  assert.deepEqual(at(leave+1,[1,1,0]),[2]);
  assert.deepEqual(at(leave+2,[2,0,0]),[]);
  const restore = async (id,h) => restoreCensus('census:'+id,{u:'census:'+id,cell:'0_0',h},
    Date.parse('2026-06-12T00:00:00+09:00')+h*36e5,false,async k=>{
      if (k==='index') return new TextEncoder().encode(JSON.stringify(school)).buffer;
      if (k==='0_0') return bytes;
      assert.equal(k,codeBlock('0_0'));
      const block=new Uint8Array(16+packed.byteLength);
      block.set(new Uint8Array(Int32Array.of(1,0,0,2).buffer));block.set(packed,16);
      return block.buffer;
    });
  const morning=await restore(1,(enter-1)/4), evening=await restore(1,19);
  assert.equal((await restore(1,leave/4)).commute,'walk');
  assert.equal(evening.commute,undefined,'the mode belongs to the commute, not every outing');
  assert.equal(morning.commute,'walk');
  assert.deepEqual(morning.walkTo,[480,0]);
  assert.deepEqual((await restore(1,leave/4)).walkTo,[0,0]);
  assert.equal(evening.walkTo,undefined);
  assert.deepEqual(morning.plan, evening.plan);
  assert.deepEqual(morning.plan, sim.plan(0,true));
  assert.deepEqual((await restore(2,7)).plan,sim.plan(1,false));
  const legacy = clock(header);
  legacy.put(near.index,packed);
  assert.equal(legacy.advance({...d,slot:enter-2}).transit,2);
  assert.deepEqual(legacy.plan(0),legacy.plan(1));
  assert.equal(sim.advance({...d,vacation:true,slot:enter-2}).transit,0);
}

// A short walk changes only the trip, including the return from a night shift.
for (const shift of [0, LATE, NIGHT]) {
  const code = 65 + 256 * shift;
  const usual = schedule(code,162,false,false,5), foot = schedule(code,162,false,false,5,true);
  const hours = rows => dayRows(rows).filter(r => r[2] === 'work_focus');
  assert.deepEqual(hours(foot),hours(usual));
  const trips = dayRows(foot).filter(r => r[2] === 'commute_transit');
  assert.deepEqual(trips.map(([from,to]) => to - from),[.25,.25]);
}
