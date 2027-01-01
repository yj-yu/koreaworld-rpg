import assert from 'node:assert/strict';
import { taskTravel } from '../src/task-travel.js';
import { placePin } from '../src/map-pins.js';

const st = { pos:{x:0,z:0}, mode:'walk' };
const contact = { x:72, z:14, name:'contact', live:true };
let mission = { x:74, z:0, phase:1 };
const map = { phoneGoal:contact, mission:()=>mission };
const fly = {
  dest:null, get on() { return !!this.dest; },
  start(dest) { this.dest = { ...dest }; },
};
const car = {
  autopiloting:false, destination:null,
  autopilot(on,x,z) { this.destination = [x,z]; return this.autopiloting = on; },
};
let driveFailed = false, driveErrors = 0;
let legs = 0, manual = false, failed = 0;
const nav = {
  step() {}, job:null,
  go(x,z) {
    legs++;
    return new Promise(done=>{ this.job = {x,z,done}; });
  },
  stop() { this.job?.done('stopped'); this.job = null; },
};
const api = taskTravel(map,st,{
  fly, takeoff:()=>{ st.mode = 'fly'; }, stopFly:()=>{ fly.dest = null; },
  aircraft:()=>false, traffic:()=>car, loadTraffic:async()=>{ if (driveFailed) throw Error('offline'); return car; },
  driveError:()=>{ driveErrors++; },
  walker:async()=>nav, interrupted:()=>manual, fallback:()=>{ failed++; },
});

// A late import cannot override a new target or restart a cancelled trip.
assert.equal(map.travelTarget(),contact);
const pending = map.travel(mission);
assert.equal(map.travelTarget(),mission);
map.travel(contact);
await pending;
assert.ok(map.moving(contact) && !map.moving(mission) && map.moving());
assert.equal(legs,1);
contact.x++;
api.step(.1);
assert.equal(legs,1);
contact.z+=9;
api.step(.1);
await Promise.resolve();
assert.equal(legs,2);
assert.equal(map.walkRoute().z,contact.z);
manual = true;
api.step(.1);
assert.equal(map.walkRoute(),undefined);
assert.ok(!map.moving());
manual = false;

map.travel(mission);
await Promise.resolve();
mission.phase++;
assert.equal(map.travelTarget(),contact);
api.step(.1);
assert.equal(nav.job,null);
assert.equal(failed,0);
const route = map.travel(mission);
await Promise.resolve();
nav.job.done('failed');
await route;
assert.ok(map.flyingTo(mission));
assert.equal(failed,1);
mission = null;
api.step(.1);
assert.ok(!map.moving() && !fly.on);

// Landed by the entrance to a high building. Walk the last few metres.
st.mode = 'walk';
mission = { x:1200, z:100, name:'tower' };
await map.travel(mission);
assert.ok(fly.on);
st.pos = {x:1167,z:100};
st.mode = 'walk';
fly.dest = null;
api.landed();
await Promise.resolve();
assert.equal(nav.job.x,1200);
nav.job.done('failed');
await Promise.resolve();
assert.ok(!fly.on && !map.moving());
assert.equal(failed,1);

st.mode = 'drive';
driveFailed = true;
await map.travel(mission);
assert.equal(driveErrors,1);
assert.equal(map.moving(),false);
driveFailed = false;
const cancelled = map.travel(mission);
map.travel(mission);
await cancelled;
assert.equal(car.autopiloting,false);
await map.travel(contact);
assert.deepEqual(car.destination,[contact.x,contact.z]);
await map.travel(mission);
assert.deepEqual(car.destination,[mission.x,mission.z]);
mission.x++;
api.step(.1);
assert.ok(!map.moving() && !car.autopiloting);

// A shared destination can have a quest, phone, search, transit stop and
// final appointment. A displaced arrow must still point along the trip.
for (const oy of [0, 73.6]) for (let a = 0; a < 2*Math.PI; a += .05) {
  for (const d of [0,1,40,74,120,186,232,50000]) {
    const used = [[0,-206]];
    for (let i = 0; i < 5; i++) {
      const prev = used.slice();
      const p = placePin(Math.cos(a)*d,Math.sin(a)*d+oy,oy,200,used);
      assert.ok(Math.hypot(p.x,p.y)<=200.01);
      assert.ok(Math.hypot(p.x,p.y-oy)>=63);
      for (const [x,y] of prev) assert.ok(Math.hypot(x-p.x,y-p.y)>=56);
      if (d>500) {
        assert.ok(p.off);
        assert.ok(Math.abs(Math.hypot(p.x,p.y)-200)<1e-6);
        assert.ok(Math.cos(a-p.angle)>1-1e-6);
        assert.ok(Math.abs(Math.hypot(p.tipX,p.tipY)-200)<1e-6);
        assert.ok(Math.cos(a-Math.atan2(p.tipY-oy,p.tipX))>1-1e-6);
      }
    }
  }
}
console.log('Task travel, moving contacts, handoff, driving and minimap bearings OK');
