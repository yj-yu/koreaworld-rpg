import assert from 'node:assert/strict';
import test from 'node:test';
import { planRecovery,formatRecovery,saveRecovery,readRecovery,clearRecovery } from '../public/app-ext/regional/access/rail-recovery.js';

const page={v:1,places:[['봉양',0,0],['제천',1,1],['원주',2,2],['청량리',3,3]],trips:[
  [0b0111110,0,1601,1360,1,1420,2,1480,3,1560],
  [0b0111110,0,1602,1380,1,1440,2,1500,3,1580],
  [0b0000100,0,1701,1320,1,1380,2,1440,3,1500],
]};
const store=new Map(), storage={getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)};
page.from=['봉양','기차역','p'];

test('weekday and weekend masks select different service sets',()=>{
  assert.equal(planRecovery(page,{day:1,now:22*60,destination:3}).source.trip,1601);
  assert.equal(planRecovery(page,{day:2,now:22*60,destination:3}).source.trip,1701);
});
test('after the last train, recovery rolls to the next service day',()=>{
  const p=planRecovery(page,{day:1,now:23*60+1,destination:3});
  assert.equal(p.missed,true); assert.equal(p.options[0].kind,'overnight');
  assert.ok(p.options[0].departure>=1440);
  assert.match(formatRecovery(p.options[0]),/다음 서비스일/);
});
test('real intermediate stops are exposed as via choices',()=>{
  const p=planRecovery(page,{day:1,now:22*60,destination:3});
  assert.deepEqual(p.options.filter(x=>x.kind==='via').map(x=>x.viaName),['제천','원주']);
});
test('save, restore and cancel are route-bound',()=>{
  const p=planRecovery(page,{day:1,now:22*60,destination:3}); p.selected=p.options[0];
  assert.equal(saveRecovery(p,storage),true);
  assert.equal(readRecovery(page,storage).destination,3);
  assert.equal(clearRecovery(storage),true); assert.equal(readRecovery(page,storage),null);
});


test('saved recovery is bound to the station page and service-day clock',()=>{
  const p=planRecovery(page,{day:1,now:22*60,destination:3}); p.selected=p.options[0]; p.from=page.from;
  assert.equal(saveRecovery(p,storage),true);
  assert.equal(readRecovery(page,storage).day,1);
  const other={...page,from:['제천','기차역','p']};
  assert.equal(readRecovery(other,storage),null);
  store.set('koop:regional-rail-recovery:1', JSON.stringify({version:2,from:'봉양|기차역|p',day:1,now:99999,destination:3,key:p.selected.key,trip:p.selected.trip[2]}));
  assert.equal(readRecovery(page,storage),null);
});
test('a destination with no current-day train still rolls into the next service day',()=>{
  const noMonday={...page,trips:page.trips.map(t=>[4,...t.slice(1)])};
  const p=planRecovery(noMonday,{day:1,now:23*60,destination:3});
  assert.equal(p.missed,true);
  assert.equal(p.options[0].kind,'overnight');
  assert.ok(p.options[0].departure>=1440);
});


test('searches across the weekly service mask after a weekend gap', () => {
  const sparse = { ...page, trips: page.trips.map(trip => [0b0000001, ...trip.slice(1)]) };
  const planned = planRecovery(sparse, { day: 1, now: 23 * 60, destination: 3 });
  assert.equal(planned.missed, true);
  assert.equal(planned.options[0].day, 0);
  assert.equal(planned.options[0].serviceDaysAhead, 6);
});

test('rejects unsafe transfer buffers and keeps multiple later choices', () => {
  assert.throws(() => planRecovery(page, { day: 1, destination: 3, transferMinutes: 5 }), /Invalid recovery input/);
  const planned = planRecovery(page, { day: 1, now: 21 * 60, destination: 3, transferMinutes: 15 });
  assert.ok(planned.options.filter(option => option.kind === 'direct').length >= 2);
  assert.equal(planned.options[0].transferMinutes, 15);
});

test('via choice is a real stop and recovery save remains idempotent', () => {
  const planned = planRecovery(page, { day: 1, now: 22 * 60, destination: 3 });
  planned.selected = planned.options.find(option => option.kind === 'via');
  assert.equal(saveRecovery(planned, storage), true);
  assert.equal(saveRecovery(planned, storage), true);
  const restored = readRecovery(page, storage);
  assert.equal(restored.key, planned.selected.key);
});
