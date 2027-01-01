import assert from 'node:assert/strict';
import {checkCivic} from './helpers/civic-landmark.mjs';

const deck=1.183,landing=42.788,foot=46.433,low=.037,lip=-.233;
await checkCivic({
  id:'namdo-sori-hall',x:-45448,z:306392,ry:-1.581796,h:26.526,dem:2.6,
  hidden:[12],excludeYards:true,fallback:0,clearance:13.2,pathClearance:9.1,meshClearance:9.1,
  check({wall,walk,roof,sight,nightAt,nightBelow}){
    for(const s of [-1,1]){
      // The glass, the portico, then both ways down to the square.
      for(const u of [s*1.289,s*2.781]){
        wall(u,26.752,deck+1.27,true);
        sight?.(u,32.738,deck+1.465,u,26.613);
        walk([[u,27.659,deck],[u,landing,deck],[u,foot,low],
          [u,53.761,low+(lip-low)*(53.761-foot)/(54.384-foot)]]);
      }
      for(const v of [30.685,34.343]){
        wall(s*4.066,v,deck+1.18,true);
        wall(0,v,deck+1.18,true);
        wall(s*2.089,v,deck+1.18,false);
      }
      // Light passes through the five openings between the courses.
      // A slightly wider ray should meet the raised rim instead.
      if(nightAt){
        for(const [v,y,pitch,rim,depth] of [[21.504,17.594,4/3,.16,.027],[34.396,7.08,5/11,.057,.016]]){
          const sample=u=>nightAt(s*u,v+2,y,s*u,v)[0];
          const wallLight=sample(pitch/2);
          for(const u of [0,pitch,2*pitch]){
            assert.ok(sample(u)>wallLight+70,'round light at '+[s*u,v,y]);
            const x=s*(u+rim);
            sight(x,v+2,y,x,v+depth,.012);
          }
        }
      }
      if(nightBelow){
        // Under the porch the two doorways are brighter than the
        // margins. On the stair the lamps sit along the outer edges.
        for(const v of [29.407,33.463]){
          const sample=u=>nightBelow(s*u,v,deck,.01,deck+1)[0];
          assert.ok(sample(2.061)>sample(6.88)+64,'porch lights at '+[s,v]);
        }
        const run=(foot-landing)/7,rise=(deck-low)/7;
        for(let i=0;i<7;i++){
          const v=landing+(i+.5)*run,h=deck-(i+.5)*rise;
          const sample=u=>nightBelow(s*u,v,h,.008,h+.483)[0];
          assert.ok(sample(7.87)>sample(2.1)+50,'step lamp at '+[s,i]);
        }
      }
      // The first tile projects beyond the timber on each verge.
      sight?.(s*.213,23,20.13,s*.213,21.721);
      sight?.(s*.193,36,7.944,s*.193,34.559);
      // The stair and ramp are divided by the planting and the rail.
      for(const v of [46.827,47.563,49.343]){
        wall(s*10.71,v,.867,true);
        wall(s*14.942,v,.856,false);
      }
      wall(s*17.686,46.91,1.161,true);
      walk([[s*2.72,29.48,deck],[s*14.893,29.48,deck],[s*14.893,landing,deck],
        [s*14.893,54.218,deck+(lip-deck)*(54.218-landing)/(54.384-landing)]]);
      roof?.(s*10.052,-15.513,26.393);
    }
    // The centre post occupies this diagonal approach. Test it at
    // shin height as well as testing the open bays on both sides.
    wall(-.451,30.93,deck+.5,true);
    // The upper roof and the lower porch should both cover the lobby.
    roof?.(.451,29.111,13.96,.16);
    roof?.(.419,31.391,7.91,.038,11);
    roof?.(.527,29.111,deck,.031,deck+1.29);
    roof?.(4.174,44.612,deck-(deck-low)/2,.032);
    sight?.(24.591,3.821,5.266,16.789,3.821);
    // The two northeast walls must leave a passage to the loading bay.
    wall(-14.922,-27.048,1.566,true);
    wall(-14.922,-28.254,1.566,false);
    wall(-8.273,-32.052,1.566,false);
    wall(-6.167,-32.052,1.566,true);
  }
});
