import assert from 'node:assert/strict';
import {checkHighrise} from './helpers/regional-highrise.mjs';

await checkHighrise({
  id:'bucheon-richensia',x:-17507,z:7929,top:240.7,dem:15.33,axis:[49,70],
  // One merged podium outline and the separate B footprint.
  replaced:[[-17518,7926],[-17480,7961]],
  inspect(m){
    assert.equal(m.coll.filter(a=>a.pts.length===16&&a.h===224.8).length,2);
    assert.equal(m.coll.filter(a=>a.h===239.7).length,2);
  },
  walk(blocked){
    for(let d=-20;d<=44;d++)for(const u of [-4,0,4])assert.ok(!blocked(u,d,1),'clear arcade '+[u,d]);
    for(const side of [-1,1]){
      assert.ok(blocked(side*8.6,33,1),'doorpost');
      assert.ok(blocked(side*14,14,1),'shop');
      assert.ok(!blocked(side*6,12,1),'pedestrian route under bridge');
    }
    assert.ok(blocked(0,12,11),'overhead bridge');
    assert.ok(blocked(0,25,10),'canopy');
  },
  visit({blocked,raycast}){
    for(const u of [-42.5,42.5]){
      const v=260-raycast(u,0,260);
      assert.ok(Math.abs(v-239.7)<.06,'deck '+v);
      assert.ok(blocked(u,0,237)&&!blocked(u,0,241));
    }
    for(const u of [-53.16,31.67]){
      const wall=raycast(u,47,67,[0,0,-1]);
      const bay=raycast(u,47,22,[0,0,-1]);
      assert.ok(wall-bay>1.7&&wall-bay<2.4,'projecting garden '+[wall,bay]);
    }
    assert.ok(Math.abs(raycast(0,27,2,[0,1,0])-7.7)<.06);
  },
});
console.log('[PASS] Bucheon Richensia, two roof decks, projecting gardens, through passage and night lighting');
