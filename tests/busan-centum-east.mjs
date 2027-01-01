import assert from 'node:assert/strict';
import {checkHighrise} from './helpers/regional-highrise.mjs';

await checkHighrise({
  id:'busan-centum-east',x:189977,z:265926,top:60,dem:7.8,axis:[93.6,-61.4],
  neighbours:['busan-centum-department','busan-centum-mall'],
  replaced:[[189987,265915]],
  inspect(m){
    assert.equal(m.coll[0].pts.length,10);
    assert.equal(m.coll[0].h,46.8);
    assert.equal(m.coll[1].low,12.37);
    assert.equal(m.coll[1].pts.length,27);
  },
  walk(blocked){
    // The western passage stays open with all three buildings present.
    for(let d=-38;d<=40;d+=.5){
      assert.ok(!blocked(-28.2,d,2),'alley at '+d);
      assert.ok(blocked(-22,d,4),'wall at '+d);
    }
    for(const a of [8.7,24.1]){
      assert.ok(blocked(a,46,6)&&!blocked(a,50,6),'entrance '+a);
      assert.ok(blocked(a,50,17)&&!blocked(a,58,17),'curved wall '+a);
    }
    assert.ok(blocked(16.51,59.61,0)&&!blocked(8,59.61,-.43),'separate planting beds');
    assert.ok(blocked(45,-12,3)&&!blocked(46,25,3.8),'clear eastern path');
    assert.ok(blocked(16.36,51,3)&&!blocked(13,51,3),'pier');
    assert.ok(blocked(38,27,4)&&!blocked(42,27,4),'BEXCO side');
    assert.ok(!blocked(-22,51,41)&&blocked(-18.2,47,41),'corner bay');
    assert.ok(blocked(18,8,57)&&!blocked(-5,42,48),'roof');
  },
  visit({raycast}){
    const lip=raycast(52,12,45,[-1,0,0]);
    const door=raycast(52,12,7.47,[-1,0,0]);
    assert.ok(door-lip>1.76&&door-lip<2.59,'east frame');
    const returnZ=57-raycast(41.52,57,29,[0,0,-1]);
    assert.ok(returnZ>45&&returnZ<46.68,'frame terminates behind the street corner');
    const z=(a,h)=>68-raycast(a,68,h,[0,0,-1]);
    assert.ok(z(9,28)>55.7&&z(9,28)<56.71,'centre');
    assert.ok(z(-7,28)<53.3&&z(25,28)<53.6,'edges');
    assert.ok(z(8.7,1.6)<47.93&&z(8.7,1.6)>46.95,'recess');
    const soffit=5+raycast(8.7,52,5,[0,1,0]);
    assert.ok(soffit>12.1&&soffit<12.5);
    const highest=66-raycast(12.59,-14.28,66);
    assert.ok(Math.abs(highest-60)<.04);
    const lift=66-raycast(-17.9,45.61,66);
    assert.ok(Math.abs(lift-54.61)<.04);
  },
});
console.log('[PASS] Centum City east store, three sites, side passage, two doors and projecting bow');
