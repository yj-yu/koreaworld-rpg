// Run with --base HEAD to compare a working tree against a committed seat plan.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {aircrew,attitude,flightPose} from '../public/online/aircrew.js';
import {seatPlan} from '../public/airports/seats.js';
import {seats} from '../public/airports/cabin.js';

const room='RSU';
const time={now:()=>12000};
const run={at:0};
const peers=Array.from({length:28},(_,i)=>({id:'p'+i,tx:i+1,stamp:4}));
let snapshot=peers;
const crew={
  id:'local',
  passengers(name,visit){
    assert.equal(name,room);
    for(let i=0;i<snapshot.length;i++){
      const p=snapshot[i];
      visit(p,p.tx,p.stamp);
    }
  }
};
const st={airCrew:crew};
const plan=seatPlan(st,room,run,time);
for(let i=0;i<100;i++)plan.refresh();
for(const p of peers)assert.equal(plan.peer(p),seats[p.tx-1]);

// The online renderer reads positions every frame, between room updates.
{
  const docked=seatPlan(st,room,run,time);
  let positions=0;
  const stand=x=>({
    position(seat){positions++;return {x:x+seat.x,y:3.45,z:-seat.z,yaw:0};},
    dispose(){}
  });
  docked.dock(stand(15));
  const [first,second]=peers;
  snapshot=[first,second];
  docked.refresh();
  const one=docked.peer(first),two=docked.peer(second);
  for(let frame=0;frame<60;frame++){
    if(frame%6===0)docked.refresh();
    assert.equal(docked.peer(first),one);
    assert.equal(docked.peer(second),two);
  }
  assert.equal(positions,2);
  assert.equal(one.world.x,15+seats[0].x);
  assert.equal(two.world.x,15+seats[1].x);
  const winner={id:'new',tx:first.tx,stamp:1};
  snapshot=[first,winner];
  docked.refresh();
  assert.equal(docked.peer(first),undefined);
  assert.equal(docked.peer(winner),one);
  assert.equal(docked.peer(second),undefined);
  snapshot=[winner,second];
  docked.refresh();
  assert.notEqual(docked.peer(second),two,'the vacated seat was released');
  docked.dock(stand(30));
  assert.equal(docked.peer(winner).world.x,30+seats[0].x);
  docked.depart();
  assert.equal(docked.peer(winner),seats[0],'in flight, use model space');
  docked.dock(stand(45));
  assert.equal(docked.peer(winner).world.x,45+seats[0].x);
  docked.close();
  assert.equal(docked.peer(winner),undefined);
}

// A rider replacing the previous winner is allowed a later timestamp.
const replacement={id:'a',tx:1,stamp:8};
const challenger={id:'b',tx:1,stamp:8};
snapshot=[challenger,replacement];
plan.refresh();
assert.equal(plan.peer(replacement),seats[0]);
assert.equal(plan.peer(challenger),undefined);
assert.equal(plan.peer(peers[0]),undefined);
for(const seat of seats.slice(1))assert.equal(plan.busy(seat),false);
challenger.stamp=7;
plan.refresh();
assert.equal(plan.peer(challenger),seats[0]);
challenger.tx=2;
replacement.stamp=NaN;
plan.refresh();
assert.equal(plan.busy(seats[0]),false);
assert.equal(plan.peer(challenger),seats[1]);
assert.ok(plan.choose(seats[0]));
replacement.stamp=13;
plan.refresh();
assert.equal(plan.mine,seats[0]);
assert.equal(plan.peer(replacement),undefined);
replacement.stamp=11;
plan.refresh();
assert.notEqual(plan.mine,seats[0]);
assert.equal(plan.peer(replacement),seats[0]);
st.airCrew=null;
plan.refresh();
for(const seat of seats)assert.equal(plan.busy(seat),false);
plan.close();

// A pilot on autopilot and a passenger can choose the same seat between
// snapshots. Both clients must agree on the winner before the next bid.
for(const lag of [-40,0,40]){
  const captain={id:'b',has:true,flight:room}, rider={id:'a',has:true,room};
  const driver={airCrew:aircrew(()=>true,[rider],captain.id)};
  let ms=93000;
  const clock={now:()=>ms};
  const pilot=seatPlan(driver,room,run,clock);
  driver.airPilot={seats:pilot};
  const passenger=seatPlan({airCrew:aircrew(()=>true,[captain],rider.id)},room,run,clock);
  const window=seats.find(s=>s.label==='18A');
  for(const who of lag<0?[pilot,passenger]:[passenger,pilot]){
    assert.ok(who.choose(window));
    ms+=Math.abs(lag);
  }
  for(let i=0;i<6;i++){
    ms+=100;
    captain.attitude=attitude(flightPose({},0,pilot.net.x));
    rider.tx=passenger.net.x;
    rider.tz=passenger.net.z;
    pilot.refresh();
    passenger.refresh();
    assert.equal(pilot.mine.label,'18A');
    assert.equal(passenger.mine.label,'18F');
  }
}

console.log('[PASS] Flight snapshots release departed peers and resolve pilot and passenger bids');

const arg=process.argv.indexOf('--base');
if(arg!==-1){
  const path='public/airports/seats.js';
  const url=new URL('../'+path,import.meta.url);
  const source=execFileSync('git',['show',process.argv[arg+1]+':'+path],{encoding:'utf8'})
    .replace(/from '([.][^']+)'/g,(_,ref)=>"from '"+new URL(ref,url).href+"'");
  const base=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
  st.airCrew=crew;
  const versions=[base.seatPlan,seatPlan].map(make=>make(st,room,run,time));
  for(snapshot of [[],peers]){
    const samples=[[],[]],n=20000;
    for(let i=0;i<12;i++)for(const j of [i%2,1-i%2]){
      const {refresh}=versions[j];
      const start=performance.now();
      for(let k=0;k<n;k++)refresh();
      const elapsed=performance.now()-start;
      if(i>=3)samples[j].push(1000*elapsed/n);
    }
    const [before,after]=samples.map(v=>v.sort((a,b)=>a-b)[4].toFixed(3));
    console.log(snapshot.length,'peers, median µs/refresh',before,'=>',after);
  }
  for(const version of versions)version.close();
}
