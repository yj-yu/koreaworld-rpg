// Run from the repository root. Both directions are built through the live
// timetable so this checks platform leads, lane offsets and final grades.
import assert from 'node:assert/strict';
import {createTimetable} from '../public/metro/metro-service.js';
import {trackBetween} from '../public/metro/metro-rail.js';
import {railAlignment,railNetwork,intercityGround} from '../public/metro/intercity.js';
import {corridors} from '../public/metro/intercity-tracks.js';
import {railReserve} from '../public/metro/rail-reserve.js';
import {obstacleIndex,origin,ground,intersects} from './lib/rail-obstacles.mjs';

const {stations,services}=railNetwork(origin);
const near=obstacleIndex();
const cold=intercityGround(ground);
function verifiedGround(x,z) {
  const y=cold(x,z);
  assert.ok(Math.abs(y-ground(x,z))<.001,'missing elevation at '+x+','+z);
  return y;
}
const table=createTimetable(stations,services,verifiedGround,(a,b,line)=>railAlignment(a,b,line,corridors));
const pairs=new Set(),before=new Set(),after=new Set();
const median=p=>({x:(p.x+p.farX)/2,z:(p.z+p.farZ)/2});
let legs=0,open=0,covered=0,shallow=0,base=0,conflicts=0;
for(const {line,stops} of services) {
  let forward;
  for(const reverse of [false,true]) {
    const start=stations.find(s=>s.id===stops.at(reverse?-1:0));
    const run=table.runs(table.platforms(start,line)[0])[0];
    if(!reverse) forward=run;
    assert.equal(run.tracks.length,stops.length-1);
    for(const [i,track] of run.tracks.entries()) {
      const opposite=forward.tracks.at(-1-i).points;
      const key=line+' '+run.order[i].name+' → '+run.order[i+1].name;
      if(!reverse) pairs.add(stops[i]+'/'+stops[i+1]);
      legs++;
      const space=railReserve();
      space.add(track,key);
      const points=track.points;
      for(const [j,p] of points.entries()) {
        if(reverse) {
          const q=opposite.at(-1-j);
          assert.ok(Math.hypot(p.farX-q.x,p.farZ-q.z,p.y-q.y)<.01,key+' asymmetric at '+j);
        }
        if(!j) continue;
        const q=points[j-1],a=median(p),b=median(q);
        assert.ok(Math.abs(p.y-q.y)<=.080001*Math.hypot(p.x-q.x,p.z-q.z),key+' grade at '+j);
        assert.ok(Math.cos(p.yaw-q.yaw)>.9,key+' bend at '+j);
        // The bridge lip extends 3.09 m beyond each track centre.
        const walls=near(a,b,5.3).filter(w=>intersects(a,b,w,5.3));
        if(!p.kind && !q.kind) {
          covered++;
          if(walls.length && Math.min(p.ground-p.y,q.ground-q.y)<4.5) {
            // The 30 m station throat and 52 m level lead must meet
            // the platform. Only those grade-limited spans may need a
            // covered gallery instead of a fully buried bore.
            const lower=Math.max(points[0].y-.079*Math.max(0,q.d-82),
              points.at(-1).y-.079*Math.max(0,track.length-p.d-82));
            assert.ok(Math.min(p.ground,q.ground)-lower<5.5,key+' shallow tunnel at '+j);
            shallow++;
          }
          continue;
        }
        open++;
        const x=(a.x+b.x)/2,z=(a.z+b.z)/2,y=(p.y+q.y)/2;
        assert.ok(space.tree(x,z,y-2,8) && space.blocked(x,z,y-2,7),key+' unprotected span '+j);
        for(const wall of walls) if(Math.min(p.y-p.ground,q.y-q.ground)<=wall.height+2) {
          after.add(wall);
          if(conflicts++<10) console.error(key,Math.round(p.d),x,z);
        }
      }
      const axis=k=>run.platforms[k].axis;
      const original=railAlignment(axis(i),axis(i+1),line,corridors,{});
      const raw=trackBetween(axis(i),axis(i+1),ground,original).points;
      for(let j=1;j<raw.length;j++) {
        const p=raw[j],q=raw[j-1];
        if(!p.kind && !q.kind) continue;
        base++;
        const a=median(p),b=median(q);
        for(const w of near(a,b,5.3))
          if(Math.min(p.y-p.ground,q.y-q.ground)<=w.height+2 && intersects(a,b,w,5.3)) before.add(w);
      }
    }
  }
}
console.log({services:services.length,pairs:pairs.size,legs,base,open,covered,shallow,conflicts,footprints:[before.size,after.size]});
assert.ok(legs && open>.9*base,'excessive loss of open track');
assert.equal(conflicts,0,'exposed deck intersects buildings');
