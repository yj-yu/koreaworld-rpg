// Walk up to the paving outside a large landmark. The canopy and upper
// floors project onto the same 2D obstacle grid used by automatic walking.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Scene, Vector3 } from 'three';
import { createAutoFly } from '../src/autofly.js';
import '../scripts/lib/world-static.mjs';
import { ChunkCollider } from '../src/streamer.js';
import { taskTravel } from '../src/task-travel.js';
import { phoneDestination } from '../public/nav/landmark-entrance.js';
import { plan } from '../public/nav/nav.js';

// A quarter turn puts the local forward axis along world X. Check each
// approach independently, including in builds without its regional model.
const paving = {
  'naju-kepco': [32,-13,.5],
  'wonju-nhis': [40,2,.815], // .807 and .824 on the two versions of the slope
  'daegu-kogas': [36,-48,.17],
  'jeonju-nps': [31,-23.54,-1.871],
};
for (const [id,[dx,dz]] of Object.entries(paving)) {
  const pin = { x:20, z:50, name:id, route:true };
  const entries = [{ ...pin, id, ry:Math.PI/2 }];
  const {walkTo} = phoneDestination(pin,null,{entries});
  assert.ok(Math.hypot(walkTo.x-pin.x-dx,walkTo.z-pin.z-dz) < 1e-6,id);
}
const sites = [
  'civic-incheon-city-hall', 'terminal-cheongju', 'civic-suwon-convention',
  'goyang-kintex-1', 'goyang-kintex-2', 'daejeon-national-science-museum',
  'wonju-nhis',
];
const pack = JSON.parse(readFileSync('public/data/landmarks-meta.json'));
// Exercise every installed office with the actual collision and paving data.
for (const {id} of pack.meta) if (Object.hasOwn(paving,id) && !sites.includes(id)) sites.push(id);
// Door approach and a point on its outside path, in each landmark's local metres.
// The left door in Namak avoids the old column on the centreline.
const porches = {
  'civic-busan-city-hall': [35.41, 14.86, 42.26, 18.98],
  'civic-jeonnam-office': [55.1, 22, 60.6, 55],
  'civic-chungnam-office': [-60.93, -18.87, -54.45, -37],
  'lib-cheongju-municipal': [-1.75, 16.75, -1.75, 47.3, 22.5],
};
sites.push(...Object.keys(porches));
const { SEOUL_ORIGIN: { lat, lon, kx, kz } } = await import('../src/districts.js');
pack.meta = pack.meta.filter(m => sites.includes(m.id));
globalThis.fetch = async url => {
  assert.equal(url, 'data/landmarks-meta.json');
  return Response.json(pack);
};
globalThis.document = { createElement: () => ({ getContext: () => ({
  fillRect() {}, createLinearGradient: () => ({ addColorStop() {} }),
}) }) };
const { createLandmarkManager } = await import('../src/landmarks/index.js');
const collider = new ChunkCollider(), heightAt = () => 0;
const landmarks = createLandmarkManager({ scene:new Scene(), coll:collider, heightAt, hasTerrainAt:()=>true });
const world = { streamer:{collider}, heightAt, coverAt:()=>0 };

for (const id of sites) {
  const m = landmarks.get(id);
  const pin = { name:m.name, x:m.x, z:m.z, route:true };
  for (const extra of [{daily:true}, {live:true}, {route:false}, {near:true},
    {approach:[1,2]}, {name:'Other'}, {x:m.x+3}])
    assert.equal(phoneDestination({...pin,...extra},null,landmarks).walkTo,undefined,id);
  const goal = phoneDestination(pin,null,landmarks), door = goal.walkTo;
  assert.ok(door,id + ' missing walking entrance');
  assert.equal(phoneDestination(goal,goal,landmarks),goal,'taxi within walking range');
  assert.deepEqual(phoneDestination(goal,null,landmarks).walkTo,door,'directions after a taxi ride');
  assert.equal(collider.hits(door,.36,null),false,id);
  let start;
  if (Object.hasOwn(porches,id)) {
    const [u,v,a,b,landingV] = porches[id], c = Math.cos(m.ry), s = Math.sin(m.ry);
    const point = (x,z) => ({x:m.x+x*c+z*s, z:m.z+z*c-x*s});
    start = point(a,b);
    const expected = point(u,v);
    if (landingV != null) expected.landing = point(u,landingV);
    assert.deepEqual(door,expected,id);
    // Reopening a favourite supplies rounded coordinates. Keep that exact pin
    // for driving and the map. An unlabelled map click gets a nearby name.
    const x = (Number((lon+m.x/kx).toFixed(5))-lon)*kx;
    const z = (lat-Number((lat-m.z/kz).toFixed(5)))*kz;
    const saved = phoneDestination({...pin,x,z},null,landmarks);
    assert.deepEqual([saved.x,saved.z,saved.walkTo],[x,z,door],id);
    assert.equal(phoneDestination({...pin,name:m.name+' 근처'},null,landmarks).walkTo,undefined,id);
  } else {
    // Jeonju's path runs diagonally towards the gate at (31.01, 64).
    const heading = m.ry + (id === 'jeonju-nps' ? Math.atan2(31.01-23.54, 64-31) : 0);
    assert.ok(door && Math.hypot(door.x-goal.x,door.z-goal.z)>25,id);
    start = { x:door.x+24*Math.sin(heading), z:door.z+24*Math.cos(heading) };
  }
  const st = { mode:'walk', pos:start }, map = { phoneGoal:goal, mission:()=>null };
  const fly = createAutoFly(collider,heightAt);
  let dest, found, carGoal;
  const walker = {
    async go(x,z,opts) {
      dest = {x,z};
      found = await plan(world,start.x,start.z,x,z,{cache:false,goalR:opts.goalR});
      if (!found.ok || found.part) return 'failed';
      st.pos = { x:found.end[0], z:found.end[1] };
      return 'arrived';
    },
    stop() {},
  };
  const car = { autopilot(on,x,z) { if (on) carGoal = [x,z]; return this.autopiloting = on; } };
  const trip = taskTravel(map,st,{
    walker:async()=>walker, traffic:()=>car, aircraft:()=>false, loadTraffic:async()=>car,
    fly, stopFly:()=>fly.stop(), fallback() {}, takeoff() { st.mode = 'fly'; },
  });
  await map.travel(goal);
  assert.deepEqual(dest,{x:door.x,z:door.z},id);
  assert.ok(found.ok && !found.part && !fly.on && !map.moving(),id);
  assert.ok(Math.hypot(st.pos.x-door.x,st.pos.z-door.z)<1,id);
  if (Object.hasOwn(paving,id)) {
    // Follow the planner's polyline over the sloped drop-off, including turns.
    assert.ok(Math.abs(landmarks.platformAt(door.x,door.z)-m.y-paving[id][2]) < .012, id);
    let last = landmarks.platformAt(start.x,start.z);
    for (let i = 1; i < found.pts.length; i++) {
      const [x,z] = found.pts[i-1], [u,v] = found.pts[i];
      const steps = Math.ceil(Math.hypot(u-x,v-z)/.5);
      for (let j = 1; j <= steps; j++) {
        const p = { x:x+(u-x)*j/steps, z:z+(v-z)*j/steps };
        const y = landmarks.platformAt(p.x,p.z);
        assert.ok(Math.abs(y-last) < .055, id + ' missing or discontinuous paving');
        assert.equal(collider.hits(p,.36,null),false,id + ' blocked approach');
        last = y;
      }
    }
  }
  // The same selected destination still belongs to the road network.
  st.mode = 'drive';
  await map.travel(goal);
  assert.deepEqual(carGoal,[m.x,m.z],id);
  trip.stop();
  // Starting in flight retains the original pin. A long walking trip
  // uses the suit automatically, then lands outside the doors.
  st.mode = 'fly';
  await map.travel(goal);
  assert.deepEqual([fly.dest.x,fly.dest.z],[m.x,m.z],id);
  trip.stop();
  st.mode = 'walk';
  st.pos = { x:door.x+800, z:door.z };
  await map.travel(goal);
  const landing = door.landing || door;
  assert.equal(collider.hits(landing,.36,null),false,id);
  assert.deepEqual([fly.dest.x,fly.dest.z],[landing.x,landing.z],id);
  // A rotated building's bounding box can cover the plaza. Stop on
  // the paving, never at the height of the roof next to it.
  const out = new Vector3();
  assert.equal(fly.step(.05,{...landing,y:3},out),false,id);
  assert.equal(fly.step(.05,{...landing,y:.5},out),true,id);
  // At a sheltered door, a landing outside the roof should resume walking.
  if (door.landing) {
    dest = null;
    walker.go = (x,z) => { dest = st.pos = {x,z}; return 'arrived'; };
  }
  st.pos = landing; st.mode = 'walk'; fly.stop(); trip.landed();
  if (door.landing) {
    await new Promise(resolve => setImmediate(resolve));
    assert.deepEqual(dest,{x:door.x,z:door.z},id);
    assert.equal(fly.on,false,id);
  }
  assert.ok(!map.moving(),id);
}

const index = {name:'고양 킨텍스(KINTEX)',x:-20488.7198,z:-11383.47,route:true};
const hall = landmarks.get('goyang-kintex-1');
const first = phoneDestination({name:hall.name,x:hall.x,z:hall.z,route:true},null,landmarks);
assert.ok(first.walkTo);
const secondHall = landmarks.get('goyang-kintex-2');
const second = phoneDestination({name:secondHall.name,x:secondHall.x,z:secondHall.z,route:true},null,landmarks);
// Integrate the actual flight controller in both directions. An arrival
// high above the plaza or an extra walk towards the roof fails this test.
for (const [from,to] of [[first,second],[second,first]]) {
  const pos = new Vector3(from.walkTo.x,2,from.walkTo.z), velocity = new Vector3();
  const st = {mode:'walk',pos}, map = {phoneGoal:to,mission:()=>null};
  const fly = createAutoFly(collider,heightAt);
  const trip = taskTravel(map,st,{
    fly, traffic:()=>null, stopFly:()=>fly.stop(), takeoff() { st.mode = 'fly'; },
  });
  await map.travel(to);
  assert.ok(fly.on && map.moving(to));
  let frames = 0;
  while (!fly.step(.05,pos,velocity)) {
    assert.ok(++frames < 600,'flight stalled');
    pos.addScaledVector(velocity,.05);
  }
  assert.ok(pos.y < 1.6 && Math.hypot(pos.x-to.walkTo.x,pos.z-to.walkTo.z)<3);
  st.mode = 'walk'; fly.stop(); trip.landed();
  assert.ok(!map.moving(),'the plaza completes the transfer');
}
assert.deepEqual(phoneDestination(index,null,landmarks).walkTo,first.walkTo);
assert.equal(phoneDestination({...index,x:index.x+4},null,landmarks).walkTo,undefined);
console.log('[PASS]',sites.length,'walkable forecourts, short taxi handoff, ground arrivals and original driving pins');
