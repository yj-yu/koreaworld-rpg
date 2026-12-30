import assert from 'node:assert/strict';
import {checkHighrise} from './helpers/regional-highrise.mjs';

await checkHighrise({
  id:'anseong-gongdo-mall',x:14918,z:63457,dem:23.4,top:63,axis:[112.3,108.4],
  replaced:[[14944,63517]],
  inspect(m){
    assert.equal(m.coll[0].pts.length,23);
    assert.ok(m.coll.some(p=>p.pts.length===19&&p.h<1),'pool');
    assert.ok(m.coll.some(p=>p.pts.length===15&&p.h===14.82),'garage');
    assert.equal(m.coll.filter(p=>p.h===63).length,1);
  },
  walk(blocked){
    // Follow the fountain on both sides, then turn towards the glazing.
    for(let d=110;d>=71;d-=.5){
      assert.ok(!blocked(4,d,-.35)&&!blocked(28,d,-.35),'approach '+d);
    }
    assert.ok(blocked(16,89,-.41)&&!blocked(16,89,1.5),'pool');
    assert.ok(blocked(15.95,68,1)&&!blocked(15.95,71,1),'vestibule');
    assert.ok(blocked(-20,64.8,8)&&!blocked(-20,65.4,2),'display');
    assert.ok(blocked(32,-118,58)&&!blocked(43,-118,58),'north lookout');
    assert.ok(blocked(11,-126,3)&&!blocked(11,-132,2),'north door');
    assert.ok(blocked(270,62,3)&&!blocked(270,94,3),'annex');
    assert.ok(blocked(-98,101,0)&&!blocked(-98,104,0),"planting bed");
    assert.ok(blocked(-94,81,6)&&!blocked(-94,95,1),'west corner');
  },
  visit({raycast}){
    const roof=(a,d)=>71-raycast(a,d,71);
    assert.ok(Math.abs(roof(32,-116)-63)<.03);
    assert.ok(Math.abs(roof(16,67)-28.68)<.04);
    assert.ok(Math.abs(roof(-4,-29)-26.89)<.14);
    assert.ok(Math.abs(roof(275,70)-14.82)<.1);
    assert.ok(Math.abs(roof(62,-3)-25.03)<.05||Math.abs(roof(62,-3)-24.92)<.05,"roof duct");
    assert.ok(Math.abs(roof(15.97,89.83)-.041)<.06);
    const south=h=>80-raycast(16,80,h,[0,0,-1]);
    assert.ok(south(4.4)>71.71&&south(2)<69.94);
    const bay=h=>101-raycast(-112,101,h,[0,0,-1]);
    assert.ok(bay(9)-bay(7)<.25,"escalator stays close to glazing");
    assert.ok(bay(19)>bay(9)+.64,'raised edge of the screen');
  },
});
console.log('[PASS] Anseong north tower, south arcade, fountain, screen, garage, skylights and lighting');
