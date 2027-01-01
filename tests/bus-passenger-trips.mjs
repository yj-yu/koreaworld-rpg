// Track the same local walker through a traffic delay. A second vehicle
// on the same line must never inherit them, even if it reuses the slot.
import assert from 'node:assert/strict';
import { createBusRiders, createShelterWait } from '../public/npc/regional-crowd.js';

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

// Waiting is an invitation to people already on the same pavement.
// Do not pull the nearest idle person through live traffic.
{
  const w = createShelterWait(null,{seoul:1});
  const nearby = {x:4,z:2,hs0:3}, along = {x:-4,z:14,hs0:7};
  const stop = [{x:-4,z:2,tx:0,tz:1}];
  const ctx = {px:-4,pz:2,ok:x=>Math.abs(x)>=3,unseen:()=>false};
  for (let t=1;t<=24 && !w.stats.joined;t++) w.frame(1,t,18.2,stop,[],[nearby,along],ctx);
  assert.ok(!nearby._rd,'do not cross a road to join a queue');
  assert.equal(along._rd,10,'invite the next person along the pavement');
}

// A commuter comes from the street while others wait under the shelter.
// Advance their walking targets, sharing the same door clock as traffic.
{
  const { doorPoint, doorOpen, onBus, gateZ, setForm } = await import('../public/traffic-ext/bus-doors.js');
  const { FORMS } = await import('../public/traffic-ext/bus-forms.js');
  // Waiting at the other kerb is not an invitation to walk through
  // the vehicle. Rotate the road as well as translating the bus.
  for (const yaw of [0, 1.2, Math.PI]) {
    const bus = {slot:7,active:true,isBus:true,spawnN:1,doorAt:1,len:11,
      edge:{id:3},_dw:10,motion:[0,0,10,0,101,0,217,Math.sin(yaw),Math.cos(yaw)]};
    const [x,z] = doorPoint(bus,0,-3), riders = createBusRiders({seoul:1});
    const across = Array.from({length:8},(_,i)=>({x,z,y:0,hs0:i,activity:'commute_transit',wt:1e9}));
    riders.frame(.1,1,[bus],across,{px:x,pz:z,unseen:()=>false});
    assert.equal(riders.stats.calls,1);
    assert.ok(across.every(a=>!a._rd && !a.st));
    // A closer shelter can be across the street. Only a queue on the
    // kerb side can reach this door, even on a rotated road.
    for (const both of [false,true]) {
      const shelter = createShelterWait(null,{seoul:1});
      const m = bus.motion, spot = (side,along) => {
        const [x,z] = doorPoint(bus,0,side);
        return {x:x+along*m[7],z:z+along*m[8],tx:m[7],tz:m[8]};
      };
      const wrong = spot(-3,0), right = spot(3.3,6);
      const spots = both ? [wrong,right] : [wrong];
      const crowd = Array.from({length:24},(_,i)=>({
        ...spot(i%2 ? -3 : 3, i/12),hs0:i*7,npc:{uuid:'p'+i}
      }));
      const ctx = {px:x,pz:z,unseen:()=>true};
      for (let t=1;t<=90;t++) shelter.frame(1,t,18.2,spots,[],crowd,ctx);
      for (const a of crowd) if (a.st) { a.x=a.st.x; a.z=a.st.z; }
      const line = place => shelter.spots.find(s=>s.x===place.x && s.z===place.z).line;
      assert.ok(line(wrong).length>=2);
      shelter.frame(1,91,18.2,spots,[bus],crowd,ctx);
      assert.ok(line(wrong).every(a=>a._rd===10),'leave the queue across the road in place');
      assert.equal(shelter.stats.calls,+both,'only the curb with an open door is served');
      if (both) assert.ok(line(right).some(a=>a._rd===11));
    }
  }
  // On a short bus the rear door can be opposite a full row. The
  // person stepping aside must not move onto the next waiting spot.
  {
    const bus = {slot:9,active:true,isBus:true,kind:'bus',spawnN:1,doorAt:1,len:FORMS.village.len,
      edge:{id:3,kr:true,stopS:10},_dw:10,motion:[10,0,10,0,101,0,217,0,1]};
    setForm(bus,FORMS.village);
    const [x,z] = doorPoint(bus,0,1.95), stop = [{x:x-1.1,z:z-1.5,tx:0,tz:1,k:1}];
    const opt = {sido:()=> '서울'}, ctx = {px:x,pz:z,unseen:()=>true};
    const riders = createBusRiders(opt), shelter = createShelterWait(riders,opt);
    riders.env = {h:18.2};
    const crowd = Array.from({length:12},(_,i)=>({
      x:x+33+i*.6,y:0,z:z+20,hs0:(10+i)*7+1288,spd:1.3,npc:{uuid:'waiting-'+i}
    }));
    for (let t=1;t<=90;t++) shelter.frame(1,t,18.2,stop,[],crowd,ctx);
    for (const a of crowd) if (a.st) { a.x=a.st.x; a.z=a.st.z; }
    // Two commuters arrive behind the rear exit, on the same pavement.
    for (const [i,lateral,along] of [[2,.4,4.32],[4,1.41,4.16]]) {
      crowd.push({x:x-lateral,z:z-along,y:0,hs0:1288+i*7,activity:'commute_transit',wt:1e9,spd:1.3,npc:{uuid:'street-'+i}});
    }
    riders.frame(.05,91,[bus],crowd,ctx);
    shelter.frame(.05,91,18.2,stop,[bus],crowd,ctx);
    const line = crowd.filter(a=>a._rd===10);
    assert.equal(line.length,4);
    assert.ok(line.some(a=>a.st.side));
    for (const a of line) for (const b of line) if (a!==b)
      assert.ok(Math.hypot(a.st.x-b.st.x,a.st.z-b.st.z)>.54,'separate targets while the door is open');
  }
  for (const form of [null, FORMS.metro]) {
    const bus = {slot:7,active:true,isBus:true,kind:'bus',spawnN:1,doorAt:91,len:form?.len || 11,
      edge:{id:3,stopS:5},_dw:10,motion:[5,0,10,0,101,0,217,0,1]};
    setForm(bus,form);
    const [x,z] = doorPoint(bus,0,1.95), stop = [{x:x-1.1,z:z-1.5,tx:0,tz:1}];
    const ctx = {px:x,pz:z,unseen:()=>true,ok:(x,z)=>onBus(bus,x,z)[0]<2.65};
    const riders = createBusRiders({seoul:1}), wait = createShelterWait(riders,{seoul:1});
    riders.env = {h:18.2,pavement:ctx.ok};
    const walker = i => ({x:x+40+i,z:z+20,y:0,spd:1.3,hs0:i*7+161,npc:{uuid:'r'+i}});
    const crowd = Array.from({length:12},(_,i)=>walker(10+i));
    for (let t=1;t<=90;t++) wait.frame(1,t,18.2,stop,[],crowd,ctx);
    for (const a of crowd) if (a.st) { a.x=a.st.x; a.z=a.st.z; }
    wait.spots[0].t=90;
    for (let i=0;i<6;i++) crowd.push({...walker(i),x:x-1-i*.85,z,activity:'commute_transit',wt:1e9});
    const joined = new Set(), inside = new Set(), seated = new Set();
    const boarding = (_,npc) => {
      assert.ok(!seated.has(npc) && inside.has(npc),'exactly one check-in after the step');
      const a = crowd.find(p=>p.npc===npc);
      assert.ok(!a.st && !a.buskLift, 'a seated rider lets go of the kerb and the step');
      seated.add(npc);
    };
    wait.onBoard = riders.onBoard = boarding;
    let lastExit = -1, first = Infinity, shelter = false;
    const dt = .05, m = bus.motion;
    let clearSpot = false;
    for (let i=0;i<700 && m[2]>0;i++) {
      const t = 91+i*dt, elapsed = bus._dw-m[2];
      // Once the waiter has moved aside, the kerb check should
      // not make them walk back to the same spot on every tick.
      const resting = crowd.filter(a=>a._rd===10 && a.st?.side);
      for (const a of resting) { a.x=a.st.x; a.z=a.st.z; }
      riders.frame(dt,t,[bus],crowd,ctx);
      for (const a of resting) {
        assert.ok(Math.hypot(a.x-a.st.x,a.z-a.st.z)<1e-6,'stable place while the door is open');
        clearSpot = true;
      }
      wait.frame(dt,t,18.2,stop,[bus],crowd,ctx);
      assert.ok(Math.abs(bus._dw-m[2]-elapsed)<1e-6,'holding the bus keeps the door open');
      let inDoor = 0;
      for (const a of crowd) {
        if (a._rd===2 && !a.ab && a.vi===1) {
          a.x -= a.spd*dt;
          if (onBus(bus,a.x,a.z)[0]<2.2) lastExit=t;
          else a.vi=2;
        }
        if (a.ab || a._rd!==1 && a._rd!==11) continue;
        joined.add(a.npc);
        if (a._rd===11) shelter = true;
        const s = a.st, [side,along] = onBus(bus,a.x,a.z);
        if (side<1.57 && Math.abs(along-gateZ(bus,0))<.48) {
          assert.ok(++inDoor===1 && doorOpen(bus,t)>.8,'one rider in the open door');
          first=Math.min(first,t);
        }
        if (s.in) inside.add(a.npc);
        const d = Math.hypot(s.x-a.x,s.z-a.z);
        if (d<.05) { if (s.h) a.ab=1; continue; }
        const k = Math.min(1,a.spd*dt/d);
        a.x += (s.x-a.x)*k; a.z += (s.z-a.z)*k;
      }
      m[2]=Math.max(0,m[2]-dt);
    }
    assert.ok(clearSpot,'a shelter passenger made room for people getting off');
    assert.ok(!m[2] && shelter && joined.size>=4 && lastExit>0 && first<Infinity);
    assert.deepEqual(seated,joined,'all selected riders made it up the step');
    if (form) assert.ok(first>lastExit,'wait for the single door to clear');
    else assert.ok(first<lastExit,'two doors still work in parallel');
  }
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
}
// Somebody at the door can come back. Don't send the people still
// waiting to their neighbour's spot, even when only z would change.
for (const tx of [0, .6]) {
  const wait = createShelterWait(null, {seoul:1});
  const stops = [{x:-2,z:4,tx,tz:Math.sqrt(1-tx*tx)}], ctx = {px:0,pz:0,unseen:()=>true};
  const crowd = Array.from({length:9}, (_,i)=>({x:-3-i*.3,z:4+i*.2,y:0,hs0:i*7}));
  const bus = {slot:2,active:true,isBus:true,len:11,spawnN:1,doorAt:1,_dw:10,
    edge:{id:3},motion:[0,0,9,0,0,0,4,0,1]};
  const step = (t,atStop=false)=>wait.frame(1,t,18.2,stops,atStop?[bus]:[],crowd,ctx);
  for (let t=1;t<=90;t++) step(t);
  const line = wait.spots[0].line, [first,...others] = line;
  assert.ok(others.length>=2);
  const targets = new Map(line.map(a=>[a,[a.st.x,a.st.z]]));
  const stays = a=>assert.deepEqual([a.st.x,a.st.z], targets.get(a));
  // Recheck the pavement without baking a temporary obstruction into
  // the place. A northbound stop can change just one coordinate.
  const {slots} = wait.spots[0];
  ctx.ok=()=>false;
  step(90.1);
  line.forEach((a,i)=>assert.deepEqual([a.st.x,a.st.z], slots[i]));
  ctx.ok=()=>true;
  step(90.2);
  line.forEach(stays);
  step(91,true);
  assert.equal(first._rd,11);
  others.forEach(stays);
  step(92);
  assert.equal(first._rd,10);
  line.forEach(stays);
  bus.doorAt++;
  step(93,true);
  assert.equal(first._rd,11);
  first.ab=1;
  step(94,true);
  assert.equal(wait.stats.boarded,1);
  for (let t=95;t<=104;t++) step(t);
  others.forEach(stays);
  assert.equal(line.length,targets.size);
  const joined=line.find(a=>!targets.has(a));
  assert.ok(joined);
  for (const a of others) assert.ok(Math.hypot(a.st.x-joined.st.x,a.st.z-joined.st.z)>.6);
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
  const kr = {slot:1,active:true,isBus:true,len:11,spawnN:1,doorAt:1,_dw:10,edge:{kr:true,id:3},motion:[0,0,9,0,0,0,4,0,1]};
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
