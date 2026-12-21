// Run the web suit at the native player's fixed step, without a renderer.
// Exercise an empty sky, water, a tower, an overpass and an autopilot route.
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { createFlightStep, createAutoFly, FLY_MAX, FLY_TOP } from '../../../src/autofly.js';

const dt=1/60;
const up=[0,0,true,1], down=[0,0,false,-1], fast=[1,0,true,0], coast=[0,0,false,0];
function run({y=3,floor=0,water=false,roof=-Infinity,ceiling=Infinity}={}) {
  const pos=new Vector3(0,y,0), flyVel=new Vector3();
  const st={pos,flyVel,camPitch:0,camYaw:0,yaw:0};
  const hits={clamps:0,pushes:0,roofs:0};
  const coll={
    roofAt(){hits.roofs++;return roof;},roadCeilAt:()=>ceiling,
    push(){hits.pushes++;}
  };
  const height=()=>floor;
  const auto=createAutoFly(coll,height);
  const simulate=createFlightStep(st,new Vector3(),coll,height,()=>water?3:0,height,()=>hits.clamps++);
  const step=(keys=coast,count=1)=>{
    let result;
    for (let n=0;n<count;n++) {
      result=simulate(dt,keys,pos.y-floor,auto);
      assert.ok([pos.x,pos.y,pos.z,flyVel.x,flyVel.y,flyVel.z,result.speed].every(Number.isFinite));
      if (result.arrived || result.land!==null) break;
    }
    return result;
  };
  return {st,pos,flyVel,step,hits,auto};
}

const low=run({y:120}),high=run({y:1300}),rise=run();
const vmax=(sim,n)=>sim.step(fast,n).speed;
assert.ok(Math.abs(vmax(low,720)-FLY_MAX)<1e-6);
assert.ok(Math.abs(vmax(high,1200)-FLY_TOP)<1e-6);
assert.equal(high.hits.roofs,0);
assert.equal(high.hits.pushes,0);
assert.equal(low.hits.pushes,720);
assert.equal(high.hits.clamps,1200);
rise.step(up,1200);
assert.equal(rise.pos.y,2500);
const tower=run({y:523,roof:520,floor:20});
assert.equal(tower.step(down,120).land,500);
assert.equal(tower.pos.y,521);
assert.equal(tower.step(up).land,null);
const bridge=run({ceiling:12});
bridge.step(up,60);
assert.equal(bridge.pos.y,11.2);
assert.equal(bridge.flyVel.y,0);
const water=run({y:5,water:true});
assert.equal(water.step(down,30).land,null);
assert.ok(Math.abs(water.pos.y-4.55)<1e-6);
assert.equal(water.step(fast,30).skim,3.55);
water.pos.y=50;
assert.equal(water.step().skim,null);
const route=run({floor:2,y:6});
route.auto.start({x:800,z:600});
assert.ok(route.step(coast,1500).arrived);
assert.ok(Math.hypot(route.pos.x-800,route.pos.z-600)<3 && route.pos.y<3.6);
route.auto.stop();
assert.equal(route.step().arrived,false);
console.log('[PASS] Flight, kph', Math.round(low.flyVel.length()*3.6), Math.round(high.flyVel.length()*3.6),
  'roof',tower.hits.roofs,'water',water.pos.y,'arrival m',route.pos.toArray().map(x=>x.toFixed(2)).join(','));
