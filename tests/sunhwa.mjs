// Enter each office from its own sidewalk. Both tiles share one
// terrain patch but have different lamp, shop and door lists.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {checkFittedTowers} from './helpers/fitted-towers.mjs';

const sites=new Map([
  ['sunhwa-aia',{
    detail:true,tile:'-2_1',index:43,center:[-569.104,633.238],floors:27,
    inward:[0,1],landing:[-9.8,4.91,129.9],
  }],
  ['sunhwa-pacific',{
    detail:true,tile:'-1_1',index:296,center:[-439.75,570.45],floors:23,
    inward:[1,0],landing:[-1.63,0.79,107.5],
  }],
  ['sunhwa-office',{
    detail:true,tile:'-2_1',index:36,center:[-509.738,605.363],floors:20,
    inward:[-1,0.049],landing:[2.97,3.8,85.5],
  }],
  ['sunhwa-orange',{
    detail:true,tile:'-1_1',index:297,center:[-490.775,640.337],floors:19,noHlod:true,
    inward:[-1,0.047],landing:[1.28,-1.01,78.9],
  }],
  ['sunhwa-fn',{
    detail:true,tile:'-1_1',index:298,center:[-462.842,677.125],floors:20,
    inward:[-1,-0.008],landing:[-9.4,1.26,93.4],
  }],
  ['sunhwa-bank',{
    detail:true,tile:'-1_1',index:272,center:[-434.336,716.086],floors:19,noHlod:true,
    inward:[-1,0.1577],landing:[-1.71,-6.7,79.8],
  }],
]);

const names=JSON.parse(readFileSync('public/data/tower-names.json'));
for(const {center:[x,z]} of sites.values()){
  assert.ok(!names.some(([u,v])=>Math.hypot(u-x,v-z)<7),'old facade lettering at '+[x,z]);
}
await checkFittedTowers(sites,'-1_0',({site,roof})=>{
  if(site.index===43)roof(8.26,-5,126.25);
  if(site.index===296)roof(-18.2,1,104.11);
  if(site.index===298){
    roof(11,0,76.818);
    roof(15,7,80.528);
  }
});
console.log('[PASS] Six Sunhwa office entrances on two tiles, separate roofs and the lower finance wing');
