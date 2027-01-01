import assert from 'node:assert/strict';
import {displayKm,direction,octant,remaining} from '../public/journey/regional-pass/wayfinding.js';
import {createPass,reach} from '../public/journey/regional-pass/progress.js';
import {sourceRoutes} from '../scripts/regional-pass/atlas-build.mjs';
import {categoryFor} from '../public/journey/regional-pass/atlas-index.js';
import {toWorld} from '../scripts/heritage-kr/ground.mjs';

const compass = [
  [0,-1,'North'],[1,-1,'Northeast'],[1,0,'East'],[1,1,'Southeast'],
  [0,1,'South'],[-1,1,'Southwest'],[-1,0,'West'],[-1,-1,'Northwest']
];
for (const [index,[dx,dz,name]] of compass.entries()) {
  for (const metres of [1,120,2000,300000]) {
    const bearing = octant(dx*metres,dz*metres);
    assert.equal(bearing,index);
    assert.equal(direction(bearing,true),name);
    assert.match(direction(bearing),/^[가-힣]+$/);
    assert.equal(octant(-dx*metres,-dz*metres),(index+4)%8);
  }
}
assert.equal(octant(0,0),null);
assert.equal(octant(0,NaN),null);
assert.equal(octant(Infinity,-1),null);
assert.equal(direction(null),'');
assert.equal(direction(-1),'');
assert.equal(displayKm(null),'');
assert.equal(displayKm(-1),'');
assert.equal(displayKm(NaN),'');
assert.equal(displayKm(0),'0 m');
assert.equal(displayKm(.12),'120 m');
assert.equal(displayKm(1),'1.0 km');
assert.equal(displayKm(1.234),'1.2 km');

let checkpoints = 0;
for (const route of sourceRoutes()) {
  const saved = {};
  const map = {dest:{label:'manual'}};
  let writes = 0;
  const pass = createPass({
    saved,save:()=>writes++,map:()=>map,toXZ:toWorld,english:()=>true
  });
  assert.ok(pass.start(categoryFor(route.id),route));
  let previous = Infinity;
  for (let i=0;i<route.stops.length;i++) {
    const {x,z} = pass.active;
    const marker = map.dest;
    const checkpoint = saved.passTrip;
    const before = writes;
    const position = {x,z};
    const here = remaining(pass.active,position,toWorld,reach);
    assert.equal(here.reached,true);
    assert.equal(here.bearing,null);
    assert.equal(here.next,0);
    assert.equal(here.stops.length,route.stops.length-i);
    assert.equal(here.count,here.stops.length);
    assert.equal(here.stops[0].stop,route.stops[i]);
    assert.equal(here.stops[0].index,i);
    assert.equal(here.stops[0].leg,0);
    assert.ok(here.after<previous);
    previous = here.after;
    if (i===route.stops.length-1) assert.equal(here.total,0);
    const approach = remaining(pass.active,{x:x+reach+1,z},toWorld,reach);
    assert.equal(approach.reached,false);
    assert.equal(direction(approach.bearing,true),'West');
    assert.ok(Math.abs(approach.total-here.after-(reach+1)/1000)<1e-9);
    const noGps = remaining(pass.active,null,toWorld,reach);
    assert.equal(noGps.bearing,null);
    assert.equal(noGps.total,null);
    assert.equal(noGps.next,null);
    assert.equal(noGps.reached,false);
    assert.equal(noGps.after,here.after);
    // A chain can lead past a later stop first. The arrow must never
    // advance just because that other checkpoint is closer.
    if (i+1<route.stops.length) {
      const [,,lat,lon] = route.stops[i+1];
      const [otherX,otherZ] = toWorld(lat,lon);
      const ahead = remaining(pass.active,{x:otherX,z:otherZ},toWorld,reach);
      assert.equal(ahead.stops[0].stop,route.stops[i]);
      assert.ok(ahead.next>reach/1000);
    }
    assert.equal(map.dest,marker);
    assert.equal(saved.passTrip,checkpoint);
    assert.equal(writes,before);
    assert.ok(pass.step(x,z));
    checkpoints++;
  }
  assert.equal(pass.active,null);
  assert.equal(map.dest.label,'manual');
  assert.deepEqual(saved.passStamps,[route.id]);
  assert.equal(remaining({route,index:-1},null,toWorld,reach),null);
  assert.equal(remaining({route,index:route.stops.length},null,toWorld,reach),null);
}
console.log('Offline bearings and remaining legs at',checkpoints,'checkpoints');
