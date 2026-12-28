import assert from 'node:assert/strict';
import {checkHighrise} from './helpers/regional-highrise.mjs';

await checkHighrise({
  id:'gwangju-mujin-store',x:-8417,z:266946,dem:36.5,top:47.82,axis:[54,2.3],
  replaced:[[-8415,266967],[-8414,266935]],
  inspect(m){
    assert.equal(m.coll[0].pts.length,13);
    assert.equal(m.coll.filter(p=>p.low===-3&&p.h===4.56).length,6);
    assert.equal(m.coll.filter(p=>p.h===46.11).length,8);
  },
  walk(blocked){
    assert.ok(!blocked(1.5,-42,1)&&blocked(1.5,-40,1),'north vestibule');
    assert.ok(!blocked(33.8,-12,1)&&blocked(31,-12,1),'east gate');
    assert.ok(!blocked(-29,-12,1)&&blocked(-25,-12,1),'west entrance');
    assert.ok(blocked(25,-36,47.4)&&!blocked(25,-36,48),'stair cap');
    assert.ok(!blocked(1,-5,47)&&blocked(1,-25,46.13),'ninth floor setback');
    assert.ok(blocked(7.08,1.57,45)&&!blocked(7.08,1.57,47),'cooling tower');
    for(let q=-27;q<30;q++)assert.ok(!blocked(q,-46,1),'north pavement');
  },
  visit({raycast}){
    const roof=(x,z)=>60-raycast(x,z,60);
    assert.ok(Math.abs(roof(25,-36)-47.82)<.02);
    assert.ok(Math.abs(roof(1,-25)-46.46)<.02);
    assert.ok(Math.abs(roof(1.49,-43.4)-7.63)<.09,'vault');
    const edge=(x,y)=>65-raycast(x,-65,y,[0,0,1]);
    assert.ok(edge(1.2,20)>edge(1.2,12)+.46,'picture projects');
    assert.ok(edge(1.2,13)>edge(1.2,41)+.65,'limestone edge');
    assert.ok(Math.abs(raycast(1.49,-43.44,0,[0,1,0])-4.42)<.09,'lit soffit');
  },
});
console.log('[PASS] Mujin-daero barrel canopies, returns, stair and two roof levels');
