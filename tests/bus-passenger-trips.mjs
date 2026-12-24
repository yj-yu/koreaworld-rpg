// Track the same local walker through a traffic delay. A second vehicle
// on the same line must never inherit them, even if it reuses the slot.
import assert from 'node:assert/strict';
import { createBusRiders, createMetroFlow, createShelterWait, createTerminalFlow } from '../public/npc/regional-crowd.js';

for (const seoul of [false, true]) {
  const vehicle = () => ({active:true,isBus:true,spawnN:1,doorAt:0,slot:2,len:11,
    lineNo:'143',_dw:10,edge:{id:7,kr:!seoul},motion:[0,0,10,0,0,0,0,0,1]});
  const A = vehicle(), B = vehicle();
  const crowd = Array.from({length:6},(_,i) => ({
    x:-3-i,y:0,z:4,hs0:i*3,wt:1e9,activity:'commute_transit',npc:{uuid:'rider'+i}
  }));
  const riders = createBusRiders({seoul});
  riders.env = {h:19};
  const frame = (t,buses,people=crowd) => riders.frame(.1,t,buses,people,{px:0,pz:0,unseen:()=>true});
  const boarded = [];
  riders.onBoard = (bus,npc) => { assert.equal(bus,A); boarded.push(npc.uuid); };
  frame(0,[A]);
  const rider = crowd.find(a => a._rd === 1);
  rider.ab = 1;
  frame(1,[A]);
  assert.deepEqual(boarded,[rider.npc.uuid]);
  A.motion[2] = 0;
  frame(2,[A]);
  frame(3,[A,B]);
  frame(5,[A,B]);
  assert.equal(rider._rd,3,'no transfer onto the other bus');
  assert.equal(riders.stats.alight,0);
  B.motion[2] = 0;
  frame(6,[A,B]);
  frame(45,[A,B]);
  assert.equal(rider._rd,3,'still aboard in a long queue');
  assert.ok(rider.ab);
  const keep = (x, agents) => {
    const travelers = [];
    riders.travelers(x,0,agents,a => travelers.push(a));
    return travelers;
  };
  A.motion[4] = 750;
  assert.deepEqual(keep(750,[A,B]),[rider], 'retain by bus position, not boarding tile');
  assert.deepEqual(keep(0,[A,B]),[], 'the bus left the detail area');
  assert.deepEqual(keep(750,[B]),[], 'the vehicle was removed');
  A.motion[4] = 80;
  A.doorAt = 46; A.motion[2] = 10;
  frame(46,[A,B]);
  assert.deepEqual(keep(80,[A]),[rider], 'still aboard waiting for the rear door');
  frame(47.2,[A,B]);
  assert.equal(rider._rd,2);
  assert.equal(rider.ab,0);
  assert.ok(Math.abs(rider.x - 79.25)<.01,'same actor leaves at the rear door');
  const goal = rider.vi * 2;
  assert.ok(Math.abs(rider.pts[goal] - rider.x + 3) < .01 && rider.pts[goal+1] === rider.z,
    'the first waypoint is on the pavement, never a rest at the rear door');
  assert.equal(riders.stats.alight,1);
  assert.deepEqual(keep(80,[]),[rider], 'the walker is independent of the departing bus');
  frame(48,[],[]);
  assert.equal(riders.pending,0);
  assert.ok(crowd.every(a=>!a._rb && !a._rd && !a.ab));

  // The object can be recycled without a tick with closed doors.
  A.motion[4]=0; A.spawnN++; A.doorAt=49;
  frame(49,[A]);
  const next = crowd.find(a=>a._rd === 1);
  next.ab = 1; frame(50,[A]);
  A.spawnN++; A.doorAt=51;
  assert.deepEqual(keep(0,[A]),[],'a reused bus slot cannot reserve the old seat');
  frame(51,[A]); frame(54,[A]);
  assert.equal(next._rd,3,'different spawn cannot discharge old passengers');
  frame(55,[],[]);
  assert.ok(crowd.every(a=>!a._rb && !a._rd && !a.ab));
}

// The shelter queue used to borrow its last boarder again at the very
// next shelter. No other pedestrians are available in this scene.
{
  const riders = createBusRiders(), wait = createShelterWait(riders);
  riders.env = {h:19};
  const a = {x:-3,z:4,hs0:0,npc:{uuid:'commuter'}};
  const bus = {slot:2,active:true,isBus:true,len:11,spawnN:1,doorAt:1,_dw:10,
    edge:{kr:true,id:7},motion:[0,0,9,0,0,0,0,0,1]};
  const ctx = {px:0,pz:0,unseen:()=>true};
  const queue = t => wait.frame(1,t,18,[{x:ctx.px-2,z:4,tx:0,tz:1}],[bus],[a],ctx);
  for (let t = 1; t <= 6; t++) {
    queue(t);
    if (a._rd === 11) a.ab = 1;
  }
  assert.equal(wait.stats.boarded,1);
  assert.equal(wait.pool,0);
  assert.equal(riders.pool,1);
  bus.motion[2] = 0;
  for (let t = 7; t <= 70; t++) {
    ctx.px = bus.motion[4] = (t-6)*10;
    riders.frame(1,t,[bus],[a],ctx);
    queue(t);
  }
  assert.equal(wait.stats.joined,1);
  assert.ok(a.ab);
  bus.doorAt = 71; bus.motion[2] = 10;
  riders.frame(1,71,[bus],[a],ctx);
  riders.frame(1,72,[bus],[a],ctx);
  assert.equal(riders.stats.alight,1);
  assert.ok(!a.ab && Math.abs(a.x-639.25)<.01);
  assert.equal(a.npc.uuid,'commuter');
  assert.equal(wait.pending,0);

  // The traffic manager can retire a vehicle with its doors still open.
  // A person walking toward that door must stay at the shelter.
  const other = {x:-3,z:4,hs0:0,npc:{uuid:'waiting'}};
  const line = createShelterWait(riders), stop = [{x:-2,z:4,tx:0,tz:1}];
  ctx.px = bus.motion[4] = 0;
  for (let t = 1; t <= 6; t++) line.frame(1,t,18,stop,[bus],[other],ctx);
  assert.equal(other._rd,11);
  line.frame(1,7,18,stop,[],[other],ctx);
  assert.equal(line.pending,0);
  assert.equal(other._rd,10);
  assert.equal(other._bus,null);
  assert.equal(line.stats.boarded,0);

  // An injury on the way to the door cancels the trip at the current
  // position. The saved pavement position is no longer a safe return.
  line.frame(1,8,18,stop,[bus],[other],ctx);
  assert.equal(other._rd,11);
  other.x = 1; other.z = 5; other.fell = {state:'claimed'};
  for (let t = 9; t <= 18; t++) line.frame(1,t,18,stop,[bus],[other],ctx);
  assert.deepEqual([other.x,other.z],[1,5]);
  assert.ok(!other.st && !other._rd && !other._bus && !other._rb);
  assert.deepEqual(line.waiting,[0]);
  other.fell = null; other.kdT = 1.4;
  for (let t = 19; t <= 29; t++) line.frame(1,t,18,stop,[bus],[other],ctx);
  assert.equal(line.stats.joined,1);
  other.kdT = 0; bus.slot++; bus.doorAt++;
  for (let t = 30; t <= 45; t++) {
    line.frame(1,t,18,stop,[bus],[other],ctx);
    if (other._rd === 11) other.ab = 1;
  }
  assert.equal(line.stats.boarded,1,'back on the next service after recovery');
}
// Falling on the step as the door closes must not hide the passenger,
// reserve a seat or record a boarding, even if the vehicle disappears.
for (const retired of [false, true]) {
  const riders = createBusRiders(), ctx = {px:0,pz:0,unseen:()=>true};
  const bus = {slot:2,active:true,isBus:true,len:11,spawnN:1,doorAt:1,_dw:10,
    edge:{kr:true,id:7},motion:[0,0,9,0,0,0,0,0,1]};
  const people = Array.from({length:5},(_,i) => ({
    x:-3-i,y:0,z:4,hs0:i*3,wt:1e9,activity:'commute_transit',npc:{uuid:'step'+i}
  }));
  riders.onBoard = () => assert.fail('boarded during treatment');
  riders.frame(.1,0,[bus],people,ctx);
  const a = people.find(p => p._rd === 1);
  assert.ok(a);
  a.kdT = 9; a.st.in = 1; a.buskLift = .2; a.x = -1;
  bus.motion[2] = 0;
  riders.frame(.1,1,retired ? [] : [bus],people,ctx);
  assert.ok(!a.ab && !a.st && !a._rd && !a.buskLift);
  assert.equal(a.x,-1);
  assert.equal(riders.stats.board,0);
  assert.equal(riders.pool,0);
  bus.motion[2] = 9; bus.doorAt++;
  riders.frame(.1,2,[bus],[a],ctx);
  assert.ok(!a._rd,'another bus cannot pick up a fallen passenger');
}
// The metro and intercity queues use the same street walkers.
for (const rail of [false, true]) {
  const flow = rail ? createMetroFlow({rate:()=>[0,60]}) : createTerminalFlow();
  const stops = [rail ? {x:0,z:0,mx:0,mz:2,y:0,yaw:0} : {x:0,z:0,fx:1,fz:0,rx:0,rz:1,left:-1}];
  const a = {x:1,z:1,npc:{uuid:'transfer'}}, ctx = {px:0,pz:0,h:18,unseen:()=>false};
  const frame = t => flow.frame(1,t,stops,[a],ctx);
  for (let t = 1; t <= 8; t++) frame(t);
  assert.equal(a._rd,rail ? 5 : 6);
  a.x = 2; a.kdT = 9;
  for (let t = 9; t <= 18; t++) frame(t);
  assert.ok(!a._rd && !a._rb && !a.ab && !a.st);
  assert.equal(a.x,2);
  a.kdT = 0;
  for (let t = 19; t <= 26; t++) frame(t);
  assert.equal(a._rd,rail ? 5 : 6);
}
// Seoul shelters (scene.userData.xsS) queue too: more people wait, a city bus (edge without kr) takes them, a regional one does not
{
  const { WAIT_SEOUL, waitTarget } = await import('../public/npc/regional-crowd.js');
  assert.ok(waitTarget(18, 3, false, 1, ...WAIT_SEOUL) >= waitTarget(18, 3) && waitTarget(3, 3, false, 1, ...WAIT_SEOUL) <= 1);
  const riders = createBusRiders({seoul:1}), wait = createShelterWait(riders, {seoul:1}), ctx = {px:0,pz:0,unseen:()=>true};
  const crowd = Array.from({length:12},(_,i) => ({x:-3-i*.3,z:4+i*.2,hs0:i*7,npc:{uuid:'s'+i}}));
  for (let t = 1; t <= 90; t++) wait.frame(1,t,18.2,[{x:-2,z:4,tx:0,tz:1}],[],crowd,ctx);
  const n = crowd.filter(a=>a._rd===10).length, spots = new Set(crowd.filter(a=>a._rd===10).map(a=>a.st && a.st.x.toFixed(1)+','+a.st.z.toFixed(1)));
  assert.ok(n >= 3 && spots.size === n, 'a Seoul queue of '+n+' on its own spots');
  // 줄 선 사람이 모두 차도를 똑같이 보지 않는다: 대부분 버스가 오는 쪽(-u)으로 돌아서 있다
  const q0 = wait.spots[0], up = crowd.filter(a=>a._rd===10).filter(a=>Math.sin(a.st.yaw)*-q0.ux + Math.cos(a.st.yaw)*-q0.uz > Math.sin(q0.yaw)*-q0.ux + Math.cos(q0.yaw)*-q0.uz + .2).length;
  assert.ok(up >= 1 && new Set(crowd.filter(a=>a._rd===10).map(a=>a.st.yaw.toFixed(2))).size > 1, 'waiters turn toward the coming bus, not one row facing the road ' + up + '/' + n + ' ' + crowd.filter(a=>a._rd===10).map(a=>a.st.yaw.toFixed(2)+':'+((a._wh>>>3)%100)).join(' '));
  const kr = {slot:1,active:true,isBus:true,len:11,spawnN:1,doorAt:1,_dw:10,edge:{kr:true,id:3},motion:[0,0,9,0,-2.5,0,4,0,1]};
  for (let t = 91; t <= 96; t++) wait.frame(1,t,18.2,[{x:-2,z:4,tx:0,tz:1}],[kr],crowd,ctx);
  assert.equal(crowd.filter(a=>a._rd===11).length,0,'a regional bus does not take Seoul riders');
  const city = {...kr, edge:{id:3}, spawnN:2, doorAt:2};
  wait.frame(1,97,18.2,[{x:-2,z:4,tx:0,tz:1}],[city],crowd,ctx);
  const door = [...crowd.filter(a=>a._rd===10)].map(a=>{ const m=city.motion, dx=m[4]+m[7]*city.len*.36-m[8]*1.95-a.st.x, dz=m[6]+m[8]*city.len*.36+m[7]*1.95-a.st.z; return Math.cos(Math.atan2(dx,dz)-a.st.yaw); });
  assert.ok(door.every(c=>c > .99), 'everyone still waiting looks at the bus standing there');
  for (let t = 98; t <= 102; t++) { wait.frame(1,t,18.2,[{x:-2,z:4,tx:0,tz:1}],[city],crowd,ctx); for (const a of crowd) if (a._rd===11) a.ab = 1; }
  assert.ok(wait.stats.boarded >= 1, 'the city bus takes them on');
  console.log(`[PASS] Seoul shelter queue: ${n} waiting at 18 h, ${wait.stats.boarded} boarded`);
}
console.log('[PASS] Seoul and regional passengers stay with the same bus across delays and slot reuse');
