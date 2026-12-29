// Keep the vehicle, timetable and passengers fixed. Only the destination
// varies. Local metres stand in for projected coordinates in this fixture.
import assert from 'node:assert/strict';
import { createBusRiders, createShelterWait, createBusSeats } from '../public/npc/regional-crowd.js';
import { clock } from '../public/npc/population-clock.js';

function fixture(seoul, h = 8) {
  const bus = { active:true, isBus:true, slot:2, len:11, spawnN:1, doorAt:0, _dw:0,
    edge:{ id:7, kr:!seoul }, krt:3, motion:[0,0,0,0,0,0,0,0,1] };
  const flow = createBusRiders({seoul}), crowd = [], exits = [];
  flow.env = { h, toX:lon=>lon, toZ:lat=>lat };
  flow.onAlight = (b,n) => { assert.equal(b,bus); exits.push([b.doorAt,n.uuid]); };
  const ctx = {px:0,pz:0,unseen:()=>true};
  const frame = t => flow.frame(.1,t,[bus],crowd,ctx);
  function person(id, z, plan = [[7,9,'commute_transit','work']]) {
    const a = { x:-3, y:0, z:4, hs0:3, activity:'commute_transit', wt:1e9,
      npc:{uuid:id,plan,anchors:{work:{lat:z,lon:-4},home:{lat:290,lon:-5}}} };
    crowd.push(a);
    return a;
  }
  function stop(t,z,dwell=8) {
    ctx.px = bus.motion[4]; ctx.pz = bus.motion[6] = z;
    bus.motion[2] = bus._dw = dwell;
    bus.doorAt = t;
    frame(t);
  }
  function close(t) { bus.motion[2] = bus._dw = 0; frame(t); }
  return {bus,flow,ctx,crowd,exits,frame,person,stop,close};
}

for (const seoul of [true,false]) {
  const {flow,person,stop,close} = fixture(seoul);
  const resting = person('patient',140), queue = person('in-line',160);
  const pedestrian = person('walking-to-work',160);
  pedestrian.npc.commute = 'walk';
  resting.fell = {};
  stop(0,0);
  assert.ok(!resting._rd && !resting.st);
  assert.ok(!pedestrian._rd && !pedestrian.st);
  assert.equal(queue._rd,1);
  Object.assign(queue,{x:2,z:3,y:5,fell:{}});
  queue.st.in = true;
  close(1);
  assert.equal(flow.pool,0);
  assert.deepEqual(flow.stats.perCall[0].slice(2,4),[1,1],'only the waiting commuter counted at this stop');
  assert.ok(!queue.ab && !queue._rd && !queue.st && !queue._rb);
  assert.deepEqual([queue.x,queue.y,queue.z],[2,5,3]);
  stop(2,0);
  close(3);
  assert.deepEqual(flow.stats.perCall.at(-1).slice(2),[0,0,-1],'no eligible rider or queue distance');
}

for (const seoul of [true,false]) {
  const {bus,flow,person,frame,stop,close,exits} = fixture(seoul);
  const far = person('further',325), behind = person('behind',120),
    ahead = person('ahead',170,[[7,9,'commute_transit','shelter'],[9,17,'work_focus','work']]);
  stop(0,0);
  for (const a of [far,behind,ahead]) { assert.equal(a._rd,1); a.ab = 1; }
  frame(.5); close(1);
  assert.equal(flow.pool,3);
  // A weather/roster refresh or an hour change does not retarget a seated passenger.
  flow.env.h = 10;
  far.npc.anchors.work.lat = 145;
  stop(10,150,.5);
  assert.ok(bus.motion[2] > 2.4 && bus._dw === bus.motion[2]);
  frame(11.1); frame(12.5);
  assert.deepEqual(exits.map(r=>r[1]).sort(),['ahead','behind']);
  assert.ok(behind.pts[5] < behind.pts[3] && ahead.pts[5] > ahead.pts[3]);
  assert.ok(Math.abs(ahead.pts[5] - 170) < .01,'do not walk past the scheduled entrance');
  assert.equal(far._rd,3);
  const kept = [];
  flow.travelers(0,150,[bus],a=>kept.push(a));
  assert.equal(new Set(kept).size,3);
  close(13);
  stop(20,300); frame(21.1);
  assert.deepEqual(exits.at(-1),[20,'further']);
  assert.equal(far.ab,0);
  assert.equal(flow.pool,0);
}

// An upcoming turn takes the bus away. Leave here even though the
// current heading alone would have suggested staying seated.
for (const known of [true,false]) {
  const {bus,flow,person,stop,frame,exits} = fixture(false);
  const a = person('turn',520);
  flow.board(bus,a,0);
  const next = {stopS:350,pts:[0,150,0,200,400,200],cumLen:[0,50,450],dead:!known};
  bus.edge.nbs = {3:next};
  stop(5,150);
  frame(6.2);
  assert.equal(exits.length,known ? 1 : 0);
}

// A curved road has a better stop past the bend. Interpolate along the
// polyline and use route order even when the same edge occurs twice.
{
  const {bus,flow,person,stop,frame,close,exits} = fixture(false);
  const a = person('bend',150);
  a.npc.anchors.work.lon = 185;
  flow.board(bus,a,0);
  const next = {kr:true,stopS:200,pts:[0,150,0,170,200,170,900,170],cumLen:[0,20,220,920]};
  bus.kro = {seq:[bus.edge,{},bus.edge,next]};
  bus.kri = 2;
  stop(10,150); frame(12);
  assert.equal(exits.length,0);
  close(13);
  bus.edge = next; bus.kri = 3;
  bus.motion[4] = 180;
  stop(18,170);
  close(18.4);
  assert.equal(exits.length,0,'premature closure cannot count an arrival');
  assert.equal(flow.pool,1);
  stop(20,170); frame(21.1);
  assert.deepEqual(exits,[[20,'bend']]);
  assert.ok(a.pts[5] < a.pts[3],'the original intent survived the early close');
}

// Use the actual household timetable for a return commute. Both halves
// of the trip are directed home, even when the workplace is nearer.
{
  const pop = clock(new Uint8Array(800000).fill(64));
  pop.advance({day:0,slot:68,weekend:false,vacation:false});
  const {bus,flow,person,stop,frame,close,exits,ctx,crowd} = fixture(false,17.1);
  const a = person('home',150,pop.plan(0));
  const wait = createShelterWait(flow);
  a.wt = 0; a.hs0 = 0;
  bus.motion[2] = bus._dw = 10;
  for (let t = 1; t <= 6; t++) {
    wait.frame(1,t,17.1,[{x:-2,z:4,tx:0,tz:1}],[bus],crowd,ctx);
    if (a._rd === 11) a.ab = 1;
  }
  assert.equal(wait.stats.boarded,1);
  stop(10,150); frame(11.1); close(12);
  assert.equal(exits.length,0);
  stop(20,300); frame(21.1);
  assert.deepEqual(exits,[[20,'home']]);
  assert.ok(a.pts[5] < a.pts[3]);
}
// A streamed road can request retirement without actually replacing
// the player's vehicle. The same passenger and seat survive the delay.
{
  const {bus,flow,person,frame,stop} = fixture(false);
  const a = person('through',145);
  const trip = {bus,spawn:bus.spawnN,stops:0};
  const seats = createBusSeats({trip:()=>trip,self:()=>null,journal:()=>({apply:()=>true})});
  a.npc.displayName = 'commuter';
  bus.motion[2] = 10;
  flow.board(bus,a,0);
  seats.board(bus,a.npc);
  assert.ok(seats.view().offer());
  flow.onAlight = seats.alight;
  bus.motion[2] = 0; bus.doorAt = null; bus.respawn = 1;
  frame(40);
  const kept = [];
  flow.travelers(0,0,[bus],r=>kept.push(r));
  assert.deepEqual(kept,[a]);
  assert.equal(seats.view().left,false);
  stop(50,150); frame(51.1);
  assert.equal(seats.view().left,true);
  assert.equal(a.ab,0);
  bus.spawnN++;
  assert.equal(seats.view(),null);
}

// The background hash requests zero exits on this call. A scheduled
// rider still gets off. Unrelated people with no local trip stay aboard.
{
  const {bus,flow,person,frame,stop,exits} = fixture(true);
  bus.edge.id = 3;
  for (const a of [person('missing',NaN),person('distant',450000),person('here',105)]) flow.board(bus,a,0);
  stop(10,100); frame(11.2);
  assert.deepEqual(exits,[[10,'here']]);
  assert.equal(flow.pool,2);
}
// A walker who reaches the old 25 m cut-off in view is never hidden
// or assigned an old path back across town. Only join the network once.
for (const connected of [true,false]) {
  const {bus,flow,ctx,person,stop,frame,close} = fixture(true);
  const a = person('walking',111);
  flow.board(bus,a,0);
  stop(10,150); frame(11.2); close(12);
  a.x = a.pts[4]; a.z = a.pts[5];
  let joins = 0;
  flow.env.joinWalk = (actor,g) => {
    assert.equal(actor,a); assert.equal(g.z,111);
    joins++;
    return connected;
  };
  ctx.unseen = () => false;
  frame(24); frame(64);
  assert.equal(joins,1);
  assert.equal(a.ab,0);
  assert.equal(!!a.wt,!connected);
  ctx.unseen = () => true;
  frame(65);
  assert.equal(flow.walking,0);
  assert.equal(a.ab,1);
}
// A short stretch of pavement at the stop may be the only connection.
// Try when the rider reaches it, never on the step down or each frame.
for (const atKerb of [true,false]) {
  const {bus,flow,ctx,person,stop,frame,close} = fixture(true);
  const a = person('kerb',195);
  flow.board(bus,a,0);
  ctx.unseen = () => false;
  const calls = [];
  flow.env.joinWalk = actor => {
    calls.push(actor.z);
    return atKerb || calls.length > 1;
  };
  stop(10,150); frame(11.1); close(12);
  assert.equal(calls.length,0);
  a.x = a.pts[2]; a.z = a.pts[3]; a.vi = 2;
  for (let i=0;i<30;i++) frame(13+i/30);
  assert.deepEqual(calls,[a.pts[3]]);
  a.x = a.pts[4]; a.z = a.pts[5];
  frame(29); frame(63);
  assert.equal(calls.length,atKerb ? 1 : 2);
  assert.equal(a.ab,0);
  assert.equal(a.wt,0);
  ctx.unseen = () => true;
  frame(64);
  assert.equal(flow.walking,0);
}
console.log('[PASS] destinations, return commute, door timing and onward directions');
