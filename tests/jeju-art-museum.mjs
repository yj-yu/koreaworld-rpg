import assert from 'node:assert/strict';
import {checkCivic} from './helpers/civic-landmark.mjs';

await checkCivic({
  id:'jeju-art-museum',x:-43087,z:456444,ry:-1.7634,h:18.63,dem:256.71,
  entry:[-7.09,26.08],fallback:258.59813,hidden:[14],excludeYards:true,
  clearance:116.83,pathClearance:87.61,meshClearance:87.61,
  clearWalk:[[-18.56,27.23],[7.03,27.23],[-9.64,47.45],[-4.54,47.45],[-7.09,75.52]],
  check({wall,walk,roof,sight}){
    const h=2.77;
    const ramp=(_,v)=>v<60.12?h:v<72.34?h-.121*(v-60.12)/12.22:
      v<81.28?2.649-.263*(v-72.34)/8.94:2.386-5.23*(v-81.28)/12.86;
    for(const u of [-9.286,-7.822,-6.358,-4.894]){
      wall(u,26.054,4.14,true);
      walk([[u,26.78],[u,43.37],[u,47.33],[u,58.93],[u,60.12],[u,72.34],[u,81.28],[u,94.06]],ramp);
      if(!sight)continue;
      assert.ok(sight(u,32.35,h+1.68,u,26.164).map,'glazed leaf');
      assert.equal(sight(u,32.35,h+1.11,u,26.274).map,null,'safety strip');
      roof(u,27.07,h,.057,h+1.42);
      roof(u,47.18,h,.042,h+1.41);
      roof(u,82.64,ramp(u,82.64),.046);
    }
    assert.ok(ramp(-7.09,79.98)+1.67>h+1.18,'view of the pool over the lawn');
    if(roof)roof(-7.09,79.98,ramp(-7.09,79.98),.036);
    // Stand under the long lintel between the middle piers. Neither
    // the portal nor its reflection should block the crossing.
    for(const u of [-24.14,-17.32,-10.5,-3.68,3.14])wall(u,47.01,h+.514,true);
    wall(-7.09,47.01,h+1.63,false);
    wall(11.77,53.41,h+1.41,true);
    walk([[9.65,51.98],[9.65,55.06],[13.91,55.06],[13.91,51.98],[9.65,51.98]],()=>h-.164);
    wall(-7.09,47.01,8.84,true);
    wall(-31.09,37.12,h+1.58,false);
    wall(-31.09,37.12,8.78,false);
    wall(-32.59,37.12,8.78,true);
    // At the end of the side walk, turn around the broad pier.
    wall(-30.97,47.17,4.13,true);
    walk([[-30.97,43.92],[-30.97,44.54],[-28.77,44.54],[-28.77,49.55],[-30.97,49.55]],
      ()=>h-.164);
    for(const v of [27.23,32.11,42.75])walk([[-18.56,v],[7.03,v]],()=>h);
    walk([[-31.09,13.72],[-31.09,43.11]],()=>h);
    // The rim is a shallow step on each side, even where the bridge
    // crosses the two different terrain grids. Walk across both edges.
    for(const v of [49.59,54.75,57.83]){
      const y=u=>u< -9.871||u> -4.309?h-.164:h;
      walk([[-30.98,v],[18.41,v]],y);
      if(roof)for(const u of [-24.51,8.27])roof(u,v,h-.104,.024,h+1.31);
    }
    walk([[-34.52,59.37],[-7.09,59.37],[25.59,59.37]],()=>h);
    // The entrance surface stays continuous across the corner of
    // the western approach, clear of the small building to the north.
    const edge=(x,v)=>{
      const t=(v-60.12)/12.22,s=(x+31.06)/21.189;
      return h-.121*t-6.419*Math.max(0,t-s);
    };
    walk([[-29.21,60.12],[-29.21,71.44],[-10.14,71.44],[-10.14,60.12]],edge);
    for(const p of [[16.28,39],[-30.41,47.31],[-24.94,31.93],[-11.63,-26],[22.3,-37.16]])
      wall(...p,5.39,true);
    if(!sight)return;
    roof(-7.09,47.21,9.01);
    roof(8.79,8.05,18.579,.033);
    roof(-7.81,-23.76,14.956);
    assert.ok(sight(-23.82,45.28,5.39,-23.82,42.971).map,'glass pavilion on the pond');
  },
});
