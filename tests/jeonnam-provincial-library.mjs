import assert from 'node:assert/strict';
import {toLocal} from '../scripts/lib/modern-kit.mjs';
import {checkCivic} from './helpers/civic-landmark.mjs';

const deck=.814,front=23.254,back=-25.266,lip=-.168;
await checkCivic({
  id:'jeonnam-provincial-library',x:-45569,z:306392,ry:3.148593,h:27.416,dem:2.6,
  hidden:[4],excludeYards:true,fallback:0,clearance:9.4,pathClearance:3.4,meshClearance:3.4,
  check({wall,walk,roof,sight,nightAt}){
    // The light above the lettering should reach both ends of the
    // name but fall away before the edges of the stone fascia.
    if(nightAt){
      const light=u=>nightAt(u,26,deck+4.451,u,21.601,.003);
      for(const u of [-3.197,0,3.197]){
        const [r,g,b]=light(u);
        assert.ok(r>124&&r>g&&g>b,'dim nameplate at '+u);
      }
      for(const u of [-5.987,5.987])assert.ok(light(u)[0]<60,'lit beyond sign at '+u);
    }
    for(const s of [-1,1]){
      // Both banks of doors and both rows of round stone pillars.
      for(const u of [-2.509,2.51]){
        wall(u,s*15.37,deck+1.31,true);
        sight?.(u,s*19.79,deck+1.253,u,s*15.241);
        walk([[u,s*16.27,deck],[u,s*20.417,deck],[u,s*23.102,deck]]);
      }
      sight?.(-2.839,s*19.79,deck+1.253,-2.839,s*15.403);
      for(const x of [-5.331,5.331])wall(x,s*16.314,deck+1.4,true);
      // Check the opening and the main ridge independently of the
      // secondary roofs. Keep the patterned gable in front of the core.
      roof?.(s*1.13,.017,27.416);
      roof?.(s*27.86,.073,24.746);
      sight?.(s*44.83,1.02,5.22,s*38.586,1.02);
      // The timber panel spans the two levels under the gable. Test
      // between the battens and beside them, through the open rail.
      for(const h of [16.913,20.761])sight?.(s*44.83,1.345,h,s*38.72,1.345);
      sight?.(s*44.83,9.438,16.635,s*38.731,9.438);
      sight?.(s*44.83,9.438,16.39,s*38.591,9.438);
      // The layered verge hides the tops of the columns from the road.
      // Look under it as well as across the full depth of the recess.
      for(const v of [-10.998,10.998]){
        sight?.(s*44.83,v,16.419,s*38.943,v);
        sight?.(s*44.83,v,20.412,s*41.462,v);
        sight?.(s*40.317,v,20.412,s*38.943,v);
      }
      for(const x of [-23.068,23.068]){
        sight?.(x,s*22.8,16.635,x,s*17.449);
        sight?.(x,s*22.8,16.39,x,s*16.52);
      }
      wall(0,s*19.701,deck+1.57,false);
      walk([[s*39.793,-20.489,deck],[s*39.793,20.488,deck]]);
    }
    // The 22.5 m bicycle parking strip beside the reading rooms
    // includes three banks. Check their ends and the middle bicycle.
    for(const x of [-45553.9,-45546.4,-45538.9]){
      const point=(u,v)=>toLocal(x+45569+u,-19.8+v,3.148593);
      wall(...point(0,0),deck+.59,true);
      wall(...point(0,-1.506),deck+.59,false);
      for(const u of [-3.55,3.55]){
        roof?.(...point(u,0),deck+.78,.034,deck+1.81);
      }
      // Handlebars and saddle in the second occupied space.
      const centre=-3.55+2.5*7.1/9;
      roof?.(...point(centre,.046-.24),deck+1.04,.027,deck+1.82);
      roof?.(...point(centre,.046+.27),deck+.97,.026,deck+1.82);
      for(const s of [-1,1]){
        roof?.(...point(centre-s*.124,.126-s*.116),deck+.304+s*.116,.018,deck+.77);
      }
      roof?.(...point(2.15,0),deck,.025,deck+1.82);
    }
    walk([[-35.21,18.866,deck],[-35.21,21.39,deck],[-10.375,21.39,deck],
      [-9.968,19.487,deck],[-7.843,19.487,deck]]);
    // Leave a way out at either end of the narrow space between
    // the racks and the library, including for someone facing away.
    walk([[-34.452,21.374,deck],[-34.452,18.184,deck],[-11.213,18.279,deck],
      [-11.213,21.374,deck]]);
    // The eaves shelter both canopies. Probe from below the roof
    // to measure the smaller overhang and then the stone below it.
    roof?.(.461,20.031,21.358,.054);
    roof?.(.461,20.031,5.521,.023,11.12);
    roof?.(.461,20.031,deck,.041,deck+1.2);
    walk([[0,16.45,deck],[0,front,deck],[0,30.482,deck+(lip-deck)*(30.482-front)/(30.525-front)]]);
    // Along the inner side of the solar canopy and out under a span.
    walk([[-34.652,-20.386,deck],[12.902,-20.386,deck],[12.902,back,deck],
      [12.902,-32.828,deck+(lip-deck)*(-32.828-back)/(-32.901-back)]]);
    roof?.(-21.282,-20.111,deck,.03,deck+1.128);
    roof?.(-21.282,-20.111,5.394+4.79*4.06/6.404,.063,13.53);
    wall(-36.913,-23.012,deck+1.71,true);
  }
});
