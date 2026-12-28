import assert from 'node:assert/strict';
import {seatNear,seats} from '../public/airports/cabin.js';
import {seatPlan} from '../public/airports/seats.js';
import {kioskSeat,settleTicket} from '../public/airports/seat-allocation.js';
import {regionalCheckIn} from '../public/airports/check-in.js';

// Compare the aisle search to an exhaustive walk of the printed seats.
// Include the gaps at emergency exits, the exact reach boundary and
// equally distant rows. Remote passengers may occupy a whole row.
function exhaustive(x,z,reach,available){
  let best,d=reach*reach;
  for(const seat of seats){
    const q=((seat.x-x)*.55)**2+(seat.z-z)**2;
    if(q<d && (available?available(seat):Math.abs(x)<.6 || (x>0)===(seat.x>0))){
      best=seat;
      d=q;
    }
  }
  return best;
}

const stations=[-1.45,14.4,22.6,29.45];
for(const s of seats){
  if(s.letter!=='A')continue;
  const next=seats.find(t=>t.row===s.row+1);
  stations.push(s.z,s.z+.95,s.z-.95);
  if(next)stations.push((s.z+next.z)/2);
}
for(const z of stations)for(const x of [-1.06,-.32,0,.32,1.06]){
  for(const [reach,available] of [[.95],[1.5,s=>s.row%3===0],[60,s=>s.letter==='F'],[60,()=>false]]){
    assert.equal(seatNear(x,z,reach,available),exhaustive(x,z,reach,available));
  }
}

const seat=label=>seats.find(s=>s.label===label);
function cabin(occupied,toast=assert.fail) {
  const st={airCrew:{
    id:'local',
    passengers(room,visit) {
      assert.equal(room,'flight');
      for(const label of occupied)visit({id:'peer-'+label},seats.indexOf(seat(label))+1,-20);
    }
  }};
  return seatPlan(st,'flight',{at:123},{now:()=>123000},toast);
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

// The same peer snapshot can reach this client before or after pushback.
// A delayed bid must not turn a window into a middle seat or change class
// while seats in the selected class remain available.
for(const requested of seats){
  const plan=cabin([requested.label]);
  const mirror=settleTicket(plan,requested.label);
  assert.equal(mirror.row,requested.row);
  assert.equal(mirror.x,-requested.x);
}
for(const [label,taken,expected] of [
  ['8A',['8A'],'8F'],
  ['6A',seats.filter(s=>s.row>=5&&s.row<=7).map(s=>s.label),'9A'],
  ['3C',['3C','3D'],'4C']
]){
  const early=cabin(taken);
  const assigned=settleTicket(early,label);
  assert.equal(assigned.label,expected);
  const peers=[],late=cabin(peers,()=>{});
  settleTicket(late,label);
  late.depart(seat(label));
  peers.push(...taken);
  late.refresh();
  assert.equal(late.mine,assigned);
  assert.equal(late.net.x,early.net.x);
  assert.equal(late.lastSeat,assigned);
  late.refresh();
  assert.equal(late.mine,assigned);
}
{
  const peers=[],plan=cabin(peers,()=>{});
  plan.choose(seat('1A'));
  plan.depart(seat('1A'));
  peers.push('1A','1F','2A','2F');
  plan.refresh();
  assert.equal(plan.mine.label,'3A','a full class still allows a belted passenger to sit');
}
console.log('[PASS] Kiosk preferences, occupied rows, seat class and manual selection');
