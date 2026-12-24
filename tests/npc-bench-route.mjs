// Exercise the real walk, turn and sit at the three park seats. A seated
// snapshot alone misses the walker going through the backrest on arrival.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { benchPath, stepBench, slideBench } from '../public/npc/npc-places.js';
import { turnStride, stepGait } from '../public/npc/gait.js';
const { sin, cos, hypot, abs } = Math;
const data = name => JSON.parse(readFileSync(new URL('../public/'+name,import.meta.url)));
const benches = data('data/npc/places.json').bn;
assert.equal(benches.length,3);
const models = data('models/citizens/manifest.json').archetypes;
assert.deepEqual([1,3,8].map(i=>models[i].id), ['kr-office-f','kr-youth-f','kr-senior-f']);
let cases=0, detours=0, largest=0;
for (const [,ox] of benches) for (const scale of [.95,1,1.125]) for (const hz of [15,30,60,120]) {
  const half = ox ? 1.53 : .9;
  for (const [sx,sz] of [[0,3.2],[.1,-2.1],[-.3,-2.9],[2.95,-.15],[-3,0]]) {
    const yaw = (cases+1)*.733, u=sin(yaw), v=cos(yaw);
    const s = {x:119.1, z:-319.55, y:22, yaw, seatHeight:.462*scale};
    const x=s.x+sx*v+sz*u, z=s.z+sz*v-sx*u, dt=1/hz;
    const a = {x,z,y:22.08,yaw:yaw+.25,st:s,wt:2.4,arch:models[cases%9].id,hs:1,p:.34,spd:1.35};
    assert.ok(benchPath(a,s,half,()=>true));
    if(sz<0) { assert.ok(s.trail.length>4); detours++; }
    let sat=false, down=false, up=false, met=false;
    for(let f=0;f<32*hz;f++) {
      a.wt=Math.max(0,a.wt-dt);
      const px=a.x, pz=a.z;
      const busy = sat && !met;
      if(busy) met=true;
      const walking = stepBench(a,dt,busy,turnStride);
      stepGait(a,walking?hypot(a.x-px,a.z-pz):0,dt,walking,a.sit?-2:0);
      if (s.rest) slideBench(a);
      const dx=(a.x-s.x)*v-(a.z-s.z)*u, dz=(a.x-s.x)*u+(a.z-s.z)*v;
      const speed=hypot(a.x-px,a.z-pz)/dt;
      if(!s.rest) {
        assert.ok(speed<=1.351, 'walk speed');
        if(abs(dx)<half*scale+.23) assert.ok(dz>.25*scale+.19 || dz<-.37*scale-.19,'walk intersects the bench');
      } else {
        largest=Math.max(largest,speed);
        assert.ok(!walking && speed<1.32 && abs(dx)<.001 && cos(a.yaw-yaw)>.996,'turn before lowering, no snap');
        const t = s.seatPhase;
        assert.ok(abs(dz-(.25*scale+.33)*(1-t*t*(3-2*t)))<.001,'same phase for both rigs');
        if(a.sit && a.fadeMode!=null) down=true;
        if(a.sit && a.fadeMode==null) {
          assert.ok(down && hypot(dx,dz)<1e-5);
          sat=true;
        }
        if(a.fadeMode===-2) { assert.ok(sat); up=true; }
      }
      if(!a.wt) break;
    }
    assert.ok(sat && down && up && met && !a.sit && !a.wt && hypot(a.x-x,a.z-z)<.001);
    cases++;
  }
}
const fromBehind = {x:0,z:-2}, bench = () => ({x:0,z:0,seatHeight:.462,yaw:0});
assert.equal(benchPath(fromBehind,bench(),.9,()=>false),false,'never cross a blocked path');
const one = bench();
assert.ok(benchPath(fromBehind,one,.9, x=>x<1),'use the free end');
assert.ok(one.trail.some((x,i)=>!(i%2) && x<-1.25));
assert.equal(benchPath({x:0,z:3},bench(),.9, (x,z)=>z<1.2||z>1.7),false,'blocked approach');
assert.equal(benchPath({x:0,z:0},bench(),.9,()=>true), false);
console.log('[PASS] Bench approaches, rests and departures',{cases,detours,largest});
