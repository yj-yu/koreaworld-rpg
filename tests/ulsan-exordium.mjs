import assert from 'node:assert/strict';
import {checkHighrise} from './helpers/regional-highrise.mjs';

await checkHighrise({
  id:'ulsan-exordium',x:206876,z:223385,top:201,dem:13.65,
  replaced:[[206851,223383],[206902,223386]],
  inspect(m){
    const heights=m.coll.slice(1).map(a=>a.h);
    assert.equal(m.coll[0].h,23.9);
    assert.equal(heights.filter(h=>h===191.5).length,2);
    assert.equal(heights.filter(h=>h===200.41).length,2);
    assert.equal(m.coll.filter(c=>c.pts.length===28&&c.low===23.9).length,2);
  },
  walk(blocked){
    for(const [u,d] of [[-26,21],[25,23.8]]){
      assert.ok(blocked(u,d-1,1),'inside entrance');
      assert.ok(!blocked(u,d+2,1),'outside entrance');
    }
    for(let u=-53;u<=53;u++)assert.ok(!blocked(u,30,1),'Gangbuk-ro approach');
    assert.ok(!blocked(0,21,1)&&blocked(0,19,1),'recess in the middle');
    assert.ok(!blocked(-95,3,1),'neighbouring tower remains separate');
  },
  visit({blocked,raycast}){
    for(const [u,d] of [[-26,-2],[26,1]]){
      const roof=212-raycast(u,d,212);
      assert.ok(Math.abs(roof-200.74)<.09,'drum roof '+roof);
      assert.ok(blocked(u,d,197)&&!blocked(u,d,202));
      const door=raycast(u,36,1.72,[0,0,-1]);
      const awning=raycast(u,36,4.53,[0,0,-1]);
      assert.ok(door-awning>2&&door-awning<3,'projecting canopy '+[door,awning]);
      const wall=raycast(u,36,75.6,[0,0,-1]);
      const recess=raycast(u,36,73,[0,0,-1]);
      assert.ok(recess-wall>.65,'recessed transfer level '+[recess,wall]);
    }
  },
});
console.log('[PASS] Taehwagang Exordium, two towers, transfer level, entrances and roof fans');
