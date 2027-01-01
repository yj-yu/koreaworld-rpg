import assert from 'node:assert/strict';
import {checkCivic} from './helpers/civic-landmark.mjs';

await checkCivic({
  id:'jinju-copyright-museum',x:102033,z:264864,ry:.06135,h:39.44,dem:21.44,
  entry:[46.76,-4.79],fallback:34.75109,hidden:[6],excludeYards:true,
  clearance:25.18,pathClearance:4.26,meshClearance:4.26,
  clearWalk:[[48.47,-7.17],[48.47,-2.36],[68.49,-7.17],[68.49,-2.36]],
  check({wall,walk,roof,sight}){
    const step=1.54,upper=5.882;
    const apron=u=>u<=58.27?step:step-2.601*(u-58.27)/12.94;
    for(const v of [-6.86,-5.48,-4.1,-2.72]){
      wall(46.741,v,step+1.68,true);
      walk([[47.59,v],[50.73,v],[58.27,v],[71.17,v]],apron);
      if(!sight)continue;
      assert.ok(sight(52.71,v,step+1.65,46.898,v).map,'east door');
      assert.equal(sight(52.71,v,step+1.13,46.927,v).map,null,'glass marking');
      roof(48.43,v,step,.049,step+1.5);
      roof(56.12,v,step,.049);
      roof(63.72,v,apron(63.72),.034);
    }
    wall(49.18,-8.36,step+1.45,true);
    wall(49.18,-4.79,step+1.45,false);
    wall(49.18,-4.79,5.851,true);
    wall(47.09,4.07,step+14.518,true);
    wall(47.09,-11.53,step+21.13,true);
    // West steps, including the break between the two runs.
    const ramp=(_,v)=>{
      if(v>=12.58)return step;
      if(v>=7.588)return step+.167*Math.ceil((12.58-v)/.384-1e-8);
      if(v>=5.678)return step+13*.167;
      return step+.167*(13+Math.min(13,Math.ceil((5.678-v)/.384-1e-8)));
    };
    for(const a of [-41.96,-40.43,-39.28]){
      // Include every tread. A half-metre survey can skip a 38 cm tread.
      const run=v=>Array.from({length:13},(_,i)=>[a,v+(i+.5)*.384]);
      walk([[a,-4.71],[a,.231],...run(.686),[a,5.96],[a,7.27],...run(7.588),
        [a,12.743],[a,13.21],[a,17.28]],ramp);
      if(!roof)continue;
      for(const v of [14.77,11.69,7.25,6.3,4.34,.79,-4.71])roof(a,v,ramp(a,v),.043);
    }
    for(const v of [-3.555,-2.425]){
      walk([[-39.31,v],[-41.79,v]],()=>upper);
      wall(-38.386,v,upper+1.68,true);
      if(!sight)continue;
      assert.ok(sight(-41.684,v,upper+1.693,-38.556,v).map,'west landing');
      assert.equal(sight(-41.684,v,upper+1.057,-38.593,v).map,null,'west door marking');
    }
    wall(-42.785,4.16,ramp(0,4.16)+.52,true);
    wall(-41.23,-6.106,6.226,true);
    // Tall enough to walk through the shade of the exhibition wing.
    // The pairs of columns block only their own bays, including on
    // the far side of the driveway.
    for(const u of [-20.322,-7.286,7.348]){
      for(const v of [14.46,18.962])wall(u,v,step+1.51,true);
      wall(u,16.62,step+1.61,false);
    }
    for(const v of [11.75,12.98,16.65]){
      walk([[-20.94,v],[13.28,v],[53.61,v],[58.25,v]],()=>step);
      if(roof)for(const u of [-11.16,1.34,11.95])roof(u,v,step,.072,step+1.51);
    }
    for(const u of [-18.18,-3.26,2.81,11.29]){
      wall(u,13.85,6.09,true);
      wall(u,13.85,3.21,false);
    }
    wall(-24.91,14.01,step+1.5,true);
    walk([[51.64,-16.9],[51.64,17.06]],()=>step);
    if(!sight)return;
    roof(48.34,-4.227,6.269);
    roof(-8.18,13.56,11.474,.062);
    roof(10.39,-7.01,39.026,.064);
    roof(-32.45,-2.697,27.582,.071);
    // A standing viewer under the balcony looks past both returning
    // walls. The uppermost openings also expose the lower roof.
    assert.ok(sight(-36.97,25.01,8.84,-36.97,16.536).map,'glass inside balcony');
    assert.equal(sight(-47.13,18.431,9.08,-34.06,18.431).map,null,'open stair corner');
    roof(-36.88,-12.47,27.612,.042);
    assert.ok(sight(-45.92,-11.66,35.02,-24.844,-11.66).map,'sky terrace behind screen');
    // Two street-facing elevations of the uninterrupted glazed corner.
    assert.ok(sight(55.31,3.71,19.77,47.202,3.71).map,'east return');
    assert.ok(sight(44.92,17.48,19.77,44.92,7.692).map,'south return');
  },
});
