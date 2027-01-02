import assert from 'node:assert/strict';
import test from 'node:test';
import { planRecovery,formatRecovery,saveRecovery,readRecovery,clearRecovery } from '../public/app-ext/regional/access/rail-recovery.js';

const page={v:1,places:[['봉양',0,0],['제천',1,1],['원주',2,2],['청량리',3,3]],trips:[
  [0b0111110,0,1601,1360,1,1420,2,1480,3,1560],
  [0b0111110,0,1602,1380,1,1440,2,1500,3,1580],
  [0b0000100,0,1701,1320,1,1380,2,1440,3,1500],
]};
const store=new Map(), storage={getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)};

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
