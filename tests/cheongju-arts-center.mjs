import assert from 'node:assert/strict';
import {createElsewhere} from '../scripts/lib/grounds/barriers/elsewhere.mjs';
import {checkCivic} from './helpers/civic-landmark.mjs';

// Test the setback on both sides of the same edge. A circular
// exclusion used to take in the public art beyond the entrance.
const reserved=createElsewhere();
assert.equal(reserved(43450,102541),'landmark','inside the court');
assert.equal(reserved(43450,102538.8),'landmark','two metre margin');
assert.equal(reserved(43460.8,102536.7),null,'figure beside the entrance');
assert.equal(reserved(43464.4,102539.9),null,'stone beside the entrance');

await checkCivic({
  id:'cheongju-arts-center',x:43386,z:102563,ry:1.5359,h:27.74,dem:61.21,
  entry:[-6.98,32.12],fallback:54.7,hidden:[14],excludeYards:true,
  clearance:11,pathClearance:21,meshClearance:11,
  clearWalk:[[-14.3,32.81],[-6.98,32.99],[.34,32.99],[-19.659,36.13],[-21.64,54.25]],
  check({wall,walk,roof,sight}){
    // A riser lamp is visible from the tread below it. The stone at
    // the centre of the same step stays dark.
    if(sight)for(let i=0;i<7;i++){
      const v=39.86+i*.46,y=1.638-1.146*(i+1)/7+.082;
      for(const u of [-10.1,-3.86])
        assert.ok(sight(u,v+.31,y,u,v+.021,.006).map,'recessed stair light');
      assert.equal(sight(-6.98,v+.31,y,-6.98,v,.006).map,null,'stone riser');
    }
    for(const u of [-14.3,-6.98,.34]){
      for(const du of [-1.2585,-.4195,.4195,1.2585]){
        const x=u+du;
        wall(x,32.14,2.2,true);
        wall(x,32.83,2.2,false);
        const steps=Array.from({length:7},(_,i)=>[x,39.86+.46*(i+.5),1.638-1.146*(i+1)/7]);
        walk([[x,32.82,1.638],[x,39.64,1.638],...steps,[x,43.25,.492],[x,56.52,.492]]);
        if(!sight)continue;
        assert.ok(sight(x,36.832,2.92,x,32.185).map,'door leaf');
        assert.equal(sight(x,36.832,2.703,x,32.265).map,null,'brushed steel rail');
        roof(x,33.89,1.638,.036,3.3);
        roof(x,41.01,1.638-3*.163714,.035,3.31);
      }
    }
    for(const x of [-21.98,-20.24,6.23,8.13]){
      walk([[x,37.83,1.638],[x,39.86,1.638],[x,53.28,.492],[x,56.43,.492]]);
      if(roof)roof(x,46.57,1.065,.048);
    }
    for(const x of [-10.992,-2.968]){
      for(let i=0;i<6;i++){
        const v=43.818+i*1.778;
        wall(x,v,.743,true);
        wall(x+.743,v,.743,false);
        walk([[x-.82,v+.889,.492],[x+.82,v+.889,.492]]);
      }
    }
    // Keep a straight route just inside each outer row of pots.
    for(const u of [-17.78,3.806])walk([[u,43.15,.492],[u,55.14,.492]]);
    // The coarse hillside falls away to the neighbouring annex.
    // Crossing towards the apron used to start 27 cm above it.
    for(const v of [54.79,56.31]){
      const incline=Array.from({length:16},(_,i)=>{
        const t=(i+.01)/15.02;
        return [-26.216+2.816*t,v,-2.874+3.366*t];
      });
      walk([...incline,[-19.28,v,.492],[-6.98,v,.492]]);
    }
    for(const u of [-17.96,-10.64,-3.32,4]){
      wall(u,35.814,2.22,true);
      wall(u+.974,35.814,2.22,false);
    }
    // Check the exposed ends of the landing from below the entrance.
    // The granite return closes the gap to each outer stair rail.
    for(const u of [-23.036,9.361]){
      sight?.(u,30.846,.757,u,31.709);
      wall(u,31.751,.826,true);
    }
    roof?.(16.876,73.245,-4.107,.028);
    wall(-7.2,-25.51,21.44,true);
    wall(-39.3,-4.91,7.54,true);
    wall(35.63,-13.1,6.67,true);
    if(roof){
      roof(-6.98,5.57,21.374,.087);
      roof(24.11,-5.53,10.643,.046);
    }
  },
});
