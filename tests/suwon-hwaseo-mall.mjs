import assert from 'node:assert/strict';
import {checkHighrise} from './helpers/regional-highrise.mjs';

const corner=(a,d)=>[-97.4+.758*a-.652*d,41.6+.652*a+.758*d];
await checkHighrise({
  id:'suwon-hwaseo-mall',x:1194,z:30963,top:49.8,dem:55.4,axis:[1,-.4925],
  replaced:[[1205,30954]],
  inspect(m){
    assert.equal(m.coll[1].pts.length,32);
    assert.equal(m.coll[1].low,21.25);
    assert.equal(m.coll[1].h,44.8);
  },
  walk(blocked){
    assert.ok(!blocked(...corner(0,-8),1),'recessed entry');
    assert.ok(blocked(...corner(0,-11.2),1),'closed doors');
    assert.ok(blocked(...corner(-3.1,8.6),1),'column');
    for(const a of [-40,17]){
      assert.ok(blocked(a,45,1)&&!blocked(a,49,1),'front approach');
    }
    assert.ok(!blocked(134,9,1)&&blocked(129,9,1),'east door');
    assert.ok(!blocked(6,-55,1)&&blocked(6,-50,1),'parking side');
    assert.ok(!blocked(...corner(0,3),1)&&blocked(...corner(0,3),6),'terrace overhead');
    assert.ok(!blocked(0,0,45)&&blocked(-70,0,45.8),'garden and reading room');
  },
  visit({raycast,blocked}){
    assert.ok(Math.abs(55-raycast(-87,-31,55)-49.8)<.03,'vent');
    assert.ok(Math.abs(55-raycast(0,0,55)-44.8)<.03,'roof');
    const door=y=>raycast(...corner(0,16),y,[.652,0,-.758]);
    assert.ok(door(1.73)>24.4&&door(4.6)<23.2,'canopy and recessed entrance');
    let last=7;
    for(let j=0;j<36;j++){
      const angle=(j+.5)*.0335;
      const p=corner(2+17*Math.sin(angle),-7+17*Math.cos(angle));
      const y=9-raycast(...p,9);
      assert.ok(y<last&&last-y<.51,'step '+j+' at '+y);
      assert.ok(blocked(...p,y-.21),'stair collision '+j);
      last=y;
    }
  },
});
console.log('[PASS] Starfield Suwon, four approaches, curved stairs, canopy, rooftop garden and light');
