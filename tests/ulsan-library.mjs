import assert from 'node:assert/strict';
import {checkCivic} from './helpers/civic-landmark.mjs';

await checkCivic({
  id:'ulsan-library',x:208825,z:225671,ry:.158,h:21.44,dem:5.12,
  entry:[-8.09,17.53],fallback:17.8,excludeYards:true,hidden:[4],
  clearance:59,pathClearance:60,meshClearance:59,
  clearWalk:[[-13.74,18.11],[-3.16,20.56],[-8.09,39.28],[-30.28,37.8]],
  check({wall,walk,roof,sight}){
    for(const u of [-11.35,-8.09,-4.83]){
      wall(u,17.56,1.7,true);
      walk([[u,18.11,.342],[u,20.58,.342],[u,41.98,.342],[u,50.2,.342-.204*8.22]]);
      for(const v of [21.48,26,34,37,42,53])wall(u,v,1.6,false);
      if(!sight)continue;
      roof(u,18.84,.342,.041,2);
      roof(u,19.1,5.76,.036,8);
      for(const x of [u-.56,u+.56]){
        assert.ok(sight(x,23,1.97,x,17.584).map,'sliding leaf '+x);
        assert.equal(sight(x,23,1.366,x,17.646).map,null,'door rail '+x);
      }
    }
    walk([[-13.98,19.7,.342],[-3.16,19.7,.342]]);
    walk([[-37,38,.342-7.57*.204],[-29.43,38,.342],[2.84,38,.342],[11,38,.342-8.16*.204]]);
    // Follow the two outer jambs past the seats and the planting.
    for(const u of [-12.844,-3.336])
      walk([[u,18.14,.342],[u,41.98,.342],[u,50.2,.342-.204*8.22]]);
    // From the court, skirt the two lamps along the children's wing.
    walk([[-14.12,23,.342],[-16.76,37.71,.342],[-27.5,37.83,.342]]);
    for(const p of [[-39,32],[29,22],[42,-25],[21,-36],[46,-18],[-.3,12],[-45,-19]])wall(...p,1.7,true);
    for(const p of [[-41,39],[26,35],[39,-36],[33,32],[52,16],[-49,39]])wall(...p,1.7,false);
    roof?.(1,-10,21.23);
    roof?.(1,-3,19.69);
    roof?.(-45,27.95,8.63);
    roof?.(24,26.8,11.06);
    // The top edge arches over the hall. Follow the cut under the
    // silver panels at three different heights from the forecourt.
    if(sight){
      for(const i of [2,23,51]){
        const t=(i+.45)/54,u=-50.3+98.74*t;
        const low=8.89+6.46*t-2.22*t*(1-t),high=18.39+5.22*t*(1-t);
        assert.equal(sight(u,33,low+.95*(high-low),u,19.48,.026).map,null);
      }
    }
  },
});
