import assert from 'node:assert/strict';
import {seats} from '../public/airports/cabin.js';
import {seatPlan} from '../public/airports/seats.js';
import {kioskSeat,settleTicket} from '../public/airports/seat-allocation.js';
import {regionalCheckIn} from '../public/airports/check-in.js';

const seat=label=>seats.find(s=>s.label===label);
function cabin(occupied) {
  const st={airCrew:{
    id:'local',
    passengers(room,visit) {
      assert.equal(room,'flight');
      for(const label of occupied)visit({id:'peer-'+label},seats.indexOf(seat(label))+1,-20);
    }
  }};
  return seatPlan(st,'flight',{at:123},{now:()=>123000},assert.fail);
}

for(const slot of [-29,0,1,13,99,14952638]){
  assert.equal(kioskSeat(slot,true),8+Math.abs(slot%14)+'A');
  assert.equal(kioskSeat(slot,false),8+Math.abs(slot%14)+'C');
  const labels=new Set();
  for(let i=0;i<28;i++){
    const key=String.fromCharCode(65+i);
    const window=kioskSeat(slot,true,key),aisle=kioskSeat(slot,false,key);
    assert.equal(window,kioskSeat(slot,true,key));
    assert.equal(seat(window).cls.id,'economy');
    assert.equal(seat(window).row,seat(aisle).row);
    assert.equal(seat(window).side,seat(aisle).side);
    assert.match(window,/[AF]$/);
    assert.match(aisle,/[CD]$/);
    labels.add(window);
  }
  assert.equal(labels.size,28);
}

{
  const desk=regionalCheckIn();
  const current=()=>({slot:1,elapsed:8,number:'KO1',dest:{code:'GMP'}});
  for(let i=0;i<10;i++)desk.scan(-2.35,17,.1,current,null,()=>{},'peer-b');
  assert.equal(desk.seat,kioskSeat(1,true,'peer-b'));
  assert.ok(!JSON.stringify(desk.pass).includes('peer-b'));
  desk.reset();
  assert.equal(desk.pass,undefined);
}

for(const [ticket,taken,expected] of [
  ['8C',[],'8C'],
  ['8C',['8C'],'8D'],
  ['8A',['8A','8F'],'7A'],
  ['6A',['6A','6F'],'7A'],
  ['24D',['24D','24C'],'23D'],
  ['3C',['3C'],'3D'],
  ['1A',['1A'],'1F']
]){
  const plan=cabin(taken);
  const assigned=settleTicket(plan,ticket);
  assert.equal(assigned.label,expected);
  assert.equal(plan.net.x,seats.indexOf(assigned)+1);
  plan.depart({x:0,z:2});
  assert.equal(plan.mine,assigned);
  plan.close();
}
{
  const plan=cabin([]);
  assert.equal(settleTicket(plan,'999Z'),undefined);
  assert.ok(plan.choose(seat('21B')));
  settleTicket(plan,'8C');
  assert.equal(plan.mine.label,'21B','keep an explicit selection');
}
{
  const plan=cabin(['1A','1F','2A','2F']);
  assert.equal(settleTicket(plan,'1A'),undefined,'no implicit class change by the kiosk');
  assert.equal(plan.net.x,0);
}
console.log('[PASS] Kiosk preferences, occupied rows, seat class and manual selection');
