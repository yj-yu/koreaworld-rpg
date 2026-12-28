import {checkCivic} from './helpers/civic-landmark.mjs';
await checkCivic({
  excludeYards:true,
  id:'daegu-kogas',x:154557,z:186366,ry:.167,h:50.18,dem:98.03,
  entry:[48,22.43],fallback:123.494,hidden:[14],clearance:9.5,pathClearance:9.5,
  clearWalk:[[34.02,22.34],[62.83,22.34],[64.07,53],[39.85,88.5],[57.15,88.5]],
  check({wall,floor,roof,walk}){
    // Both building and plaza face east of south. A half metre walk down
    // the driveway crosses the two grades and ends below the lobby datum.
    const grade=v=>v<24?.914:v<53?.914-(v-24)*.062:-.884-(v-53)*.098;
    for(const u of [42.58,48,53.42])walk([[u,23],[u,24],[u,53],[u,88]],(_,v)=>grade(v));
    for(const v of [36,51,65,81,88])roof?.(48,v,grade(v),.081);
    // The far left jamb is uphill from the central door. Check both
    // jambs as well as the three centrelines under the projecting roof.
    for(const u of [40.62,44.54,46.04,49.96,51.46,55.38]){
      floor?.(u,22.98,.914);
      roof?.(u,22.98,.914,.044,3);
    }
    wall(34.24,43,1.12,true);
    wall(63.423,43,.44,true);
    wall(48,22.22,1.6,true);
    wall(48,30,6.69,true);
    wall(48,30,4.07,false);
    wall(37.59,31.2,2.68,true);
    wall(19.48,63.17,5.17,true);
    wall(-54.8,48.78,1.41,true);
    wall(-48,54,2.08,false);
    wall(-48,54,9.55,true);
    wall(-36,69,.31,false);
    wall(-36,69,2.18,true);
    wall(-31.1,7,17.64,false);
    wall(-31.1,7,23.81,true);
    wall(6,11,41.29,true);
    wall(6,11,47.51,false);
    wall(6,11,49.84,true);
    wall(82,10,27.24,false);
    wall(59.1,7,31.45,true);
    wall(59.1,7,33.44,false);
    wall(82,13,16.16,true);
    wall(82,13,17.24,false);
    roof?.(48,31,7.03,.1);
    for(const u of [42.58,48,53.42])roof?.(u,29,grade(29),.081,3);
    roof?.(-64,34,16.17,.25);
    for(const v of [65.8,69,72.62,79.58]){
      const y=3.65-(v-64.71)*.132;
      roof?.(-36,v,y,.055);
      // Starting between the sheets must hit the sloping underside.
      roof?.(-36,v,y-.14,.01,y-.07);
    }
    roof?.(12,12,50,.17);
    roof?.(59.1,7,31.93,.17);
    roof?.(82,13,16.58,.14);
  },
});
