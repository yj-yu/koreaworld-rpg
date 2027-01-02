import test from 'node:test';
import assert from 'node:assert/strict';
import { profile,nextDeparture,planOvernight,dayType,nextDay,saveNightChoice,readNightChoice } from '../public/journey/rail-night-core.js';
const leg=(from,to,seconds=900)=>({from:{name:from},to:{name:to},seconds});
const route=(legs)=>({start:legs[0].from,end:legs.at(-1).to,legs});
test('weekday and weekend last trains differ at Bongyang',()=>{
  assert.equal(dayType(2),'wd'); assert.equal(dayType(6),'sat');
  assert.notEqual(profile('봉양',2).last,profile('봉양',6).last);
});
test('exact departure is boardable and after-last rolls into next service day',()=>{
  assert.equal(nextDeparture('봉양',profile('봉양','wd').first,'wd').missed,false);
  const late=nextDeparture('봉양',profile('봉양','wd').last+1,'wd');
  assert.equal(late.missed,true); assert.equal(late.nextDay,true);
  assert.equal(nextDay(6),0);
});
test('transfer buffer forces a later train instead of pretending a missed connection works',()=>{
  const r=route([leg('봉양','제천',35*60),leg('제천','원주',50*60)]);
  const p=planOvernight(r,{hour:22,day:2,transferMinutes:12});
  assert.equal(p.route,r);
  assert.ok(p.options[0].legs[1].departure>=p.options[0].legs[0].arrival+12);
});
test('missed last-train choice and saved choice survive a reload',()=>{
  const r=route([leg('봉양','제천')]);
  const p=planOvernight(r,{hour:23.5,day:6});
  assert.equal(p.missed,true); assert.equal(p.options[0].kind,'overnight');
  const store=new Map(); const s={getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v)};
  p.selected=p.options[0];
  assert.equal(saveNightChoice(p,s),true);
  assert.equal(readNightChoice(s).key,'next');
});
console.log('[PASS] rail-night core');
