import assert from 'node:assert/strict';
import { taskTravel } from '../src/task-travel.js';

// Route planning resolves between animation frames. Boarding a regional bus,
// entering a station, or taking manual control may happen before the next tick.
function journey(mode='walk') {
  const st = { mode, pos:{ x:202150, z:260140 } };
  const goal = { x:202300, z:260130, phase:1 };
  const map = { mission:()=>goal };
  const route = Promise.withResolvers();
  const traffic = Promise.withResolvers();
  const module = Promise.withResolvers();
  const events = [];
  const walker = {
    go(x,z) { events.push(['walk',x,z]); return route.promise; },
    stop() { route.resolve('stopped'); },
    step() {},
  };
  const car = {
    autopilot(on,x,z) {
      events.push(['drive',on,x,z]);
      return this.autopiloting = on;
    },
  };
  const fly = {
    get on() { return !!this.dest; },
    start(d) { this.dest = d; events.push(['fly',d.x,d.z]); },
  };
  const api = taskTravel(map,st,{
    fly, takeoff:()=>{ st.mode = 'fly'; }, stopFly:()=>{ fly.dest = null; },
    traffic:()=>car, aircraft:()=>!!st.aircraft, interrupted:()=>!!st.manual,
    loadTraffic:()=>traffic.promise, walker:()=>module.promise,
    fallback:()=>events.push('fallback'), driveError:()=>events.push('error'),
  });
  return { st, map, goal, route, traffic, module, walker, api, car, fly, events };
}

for (const interrupt of [
  ({car})=>{ car.riding = true; },
  ({st})=>{ st.seat = {}; },
  ({st})=>{ st.airRide = {}; },
  ({st})=>{ st.metro = {}; },
  ({st})=>{ st.mode = 'drive'; },
  ({st})=>{ st.manual = true; },
]) {
  for (const phase of ['import', 'offline', 'route', 'failed']) {
    const j = journey();
    const trip = j.map.travel(j.goal);
    const planning = phase === 'route' || phase === 'failed';
    if (planning) {
      j.module.resolve(j.walker);
      await Promise.resolve();
      assert.equal(j.events.length,1);
    }
    interrupt(j);
    const before = j.st.mode;
    if (phase === 'offline') j.module.reject(Error('offline'));
    else j.module.resolve(j.walker);
    if (phase === 'route') j.route.reject(Error('no path'));
    else j.route.resolve('failed');
    await trip;
    assert.equal(j.st.mode,before);
    assert.deepEqual(j.events,planning ? [['walk',j.goal.x,j.goal.z]] : []);
    assert.equal(j.map.moving(),false);
  }
}

// Normal fallback when the route really is unreachable still works.
{
  const j = journey();
  const trip = j.map.travel(j.goal);
  j.module.resolve(j.walker);
  j.route.resolve('failed');
  await trip;
  assert.deepEqual(j.events,[['walk',j.goal.x,j.goal.z],'fallback',['fly',j.goal.x,j.goal.z]]);
  assert.ok(j.map.flyingTo(j.goal));
}

// Dismount then mount again while the regional traffic provider is loading.
// A later driving session must not inherit the previous car's route.
for (const fail of [false,true]) {
  const j = journey('drive');
  const trip = j.map.travel(j.goal);
  j.st.mode = 'walk';
  j.api.step(.016);
  j.st.mode = 'drive';
  if (fail) j.traffic.reject(Error('offline'));
  else j.traffic.resolve(j.car);
  await trip;
  assert.deepEqual(j.events,[]);
  assert.equal(j.map.moving(),false);
}

// A moving citizen can leave the starting point before the driver or walker
// is ready. Avoid searching for the old point even for one frame.
for (const mode of ['walk','drive']) {
  const j = journey(mode);
  j.goal.live = true;
  const trip = j.map.travel(j.goal);
  j.goal.x += 30;
  if (mode === 'walk') {
    j.module.resolve(j.walker);
    await Promise.resolve();
    assert.deepEqual(j.events,[['walk',j.goal.x,j.goal.z]]);
    j.api.step(.016);
    assert.ok(j.map.moving(j.goal));
    j.route.resolve('stopped');
  } else {
    j.traffic.resolve(j.car);
  }
  await trip;
  if (mode === 'drive') assert.deepEqual(j.events,[['drive',true,j.goal.x,j.goal.z]]);
}
// A live contact who boards a vehicle can leave walking range during load.
{
  const j = journey();
  j.goal.live = true;
  const trip = j.map.travel(j.goal);
  j.goal.z += 900;
  j.module.resolve(j.walker);
  await trip;
  assert.deepEqual(j.events,[['fly',j.goal.x,j.goal.z]]);
}
console.log('Regional trip handoffs, delayed routes and moving destinations OK');
