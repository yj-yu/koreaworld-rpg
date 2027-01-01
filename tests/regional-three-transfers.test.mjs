import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {calendar,withCalendar} from '../public/phone/transit/calendar.js';
import {preparePack} from '../public/phone/transit/catalog.js';
import {createPlanner} from '../public/app-ext/regional-transit/planner.js';
const xy=(lat,lon)=>[(lon-126.978)*88237.38064104556,(37.5665-lat)*110950];
function load(region,slug) {
  const id='kr-'+region+'-'+slug;
  const source=new URL('../public/data/regional-transit/'+id+'.json',import.meta.url);
  const area=preparePack(JSON.parse(readFileSync(source)),id,xy);
  const pack=withCalendar(area,calendar('2026-12-18'));
  return {pack,planner:createPlanner(pack)};
}
function change(data,first,second,code,at,connect,target) {
  const {pack,planner}=data;
  const find=name=>pack.routes.find(r=>r.id===name);
  const a=find(first),b=find(second),bay=b.stops[0];
  const end=b.stops.find(s=>pack.stops[s].name===target);
  assert.equal(pack.stops[bay].id,code);
  assert.ok(a.stops.slice(1).includes(bay));
  const trip=planner.plan(a.stops[0],end,at,{maxTransfers:1});
  assert.deepEqual(trip.legs.map(l=>[pack.routes[l.route]?.id,l.depart]),[[first,at],[second,connect]]);
  assert.equal(trip.legs[0].to,bay);
  assert.equal(trip.legs[1].from,bay);
  assert.ok(trip.legs[0].arrive+2<=connect);
  const resume=t=>planner.plan(bay,end,t,{transferArrival:t,maxTransfers:0});
  assert.equal(resume(connect-2).legs[0].depart,connect);
  assert.ok(!resume(connect-1).legs.some(l=>l.depart===connect));
}

// Gumi 15179964 and national stop GMB26. Arrival estimates are not published times.
test('Gumi 960 connects with 74-1 at Kyungwoon University',()=>{
  change(load('gyeongbuk','gumi'),'gumi-96010','gumi-74-121','gumi-GMB26',800,907,'강정(봉한2리방면)');
});
// Gimcheon 15091884 uses the same terminal at both ends of the change.
test('Gimcheon retains the published 15:20 departure at the coach terminal',()=>{
  change(load('gyeongbuk','gimcheon'),'gimcheon-장전885-7','gimcheon-김천772-3','gimcheon-GCB4720793',870,920,'초록매실마루앞');
});


// Changnyeong 15005337 rows 1898, 1912, 2600 and 2611.
test('The 11:20 from Yeongsin can connect at Yeongsan with the noon bus to Namji',()=>{
  const data=load('gyeongnam','changnyeong');
  change(data,'changnyeong-33-2-부곡','changnyeong-44-2-남지','changnyeong-TSB391000454',680,720,'월령');
  const {planner,pack}=data;
  const line=pack.routes.find(r=>r.id==='changnyeong-44-2-남지');
  const trip=planner.plan(line.stops[0],line.stops[5],701,{transferArrival:701,maxTransfers:0});
  assert.equal(trip.legs[0].depart,720);
});


// Yeongyang 15054389. Only boarding at the registered terminal is tested.
test('Yeongyang and Jinbo use their own second bus when resuming a transfer',()=>{
  const {planner,pack}=load('gyeongbuk','yeongyang');
  for(const [id,minute,target] of [['110-1',610,'양구'],['373-2',980,'진막골']]){
    const line=pack.routes.find(r=>r.id==='yeongyang-'+id);
    const to=line.stops.find(s=>pack.stops[s].name===target);
    const resume=t=>planner.plan(line.stops[0],to,t,{transferArrival:t,maxTransfers:0});
    assert.equal(resume(minute-2).legs[0].depart,minute);
    assert.ok(!resume(minute-1).legs.some(l=>l.depart===minute));
  }
});
