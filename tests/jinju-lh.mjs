import {checkCivic} from './helpers/civic-landmark.mjs';
await checkCivic({
  id:'jinju-lh',x:103084,z:264989,ry:0,h:99.7,dem:19.07,entry:[25,-14.44],
  fallback:55.55,hidden:[4,7,13],clearance:24,pathClearance:59,
  clearWalk:[[25,-2],[25,36],[25,51],[47.81,73],[57.4,79],[54.4,42.1]],
  check({wall,floor,roof}){
    for(let z=41;z>=-13;z--)wall(25,z,1.6,false);
    wall(25,-15,1.6,true);
    wall(25,-9,5.86,true);
    wall(25,-9,3.6,false);
    wall(13.54,-10.73,3,true);
    wall(85,-16,6,false);
    wall(85,-16,10.49,true);
    wall(81.34,-15.39,4,true);
    wall(10,73,5,true);
    wall(121,-29,3,true);
    wall(121,-29,16,false);
    wall(23,-36,61,true);
    wall(55,48,6,true);
    wall(55,37,1.6,true);
    for(const v of [-12,-7,-2,7,16,24,37]){
      const y=v< -5.28?.34+(v+14.6)*.14/9.32:v<14?.48+(v+5.28)*.74/19.28:1.22+(v-14)*.38/27;
      floor?.(25,v,y);
      if(v>0)roof?.(25,v,y,.07);
    }
    // Follow each path both ways. The landing is more than one step
    // above grade, so carry the last height returned by the game.
    function walk(points,grade){
      for(const route of [points,[...points].reverse()]){
        let previous=grade(route[0][1]);
        for(let j=1;j<route.length;j++){
          const [a,c]=route[j-1],[d,k]=route[j];
          const n=Math.ceil(Math.hypot(d-a,k-c)*2);
          for(let i=0;i<=n;i++){
            const u=a+(d-a)*i/n,v=c+(k-c)*i/n;
            wall(u,v,previous+1.6,false);
            previous=floor?.(u,v,grade(v),previous)??grade(v);
          }
        }
      }
    }
    walk([[25,15],[25,40.8],[24.6,51],[29.58,58.53],[36,65.39],[41.94,70.08],
      [47.81,73],[57.4,79],[62.06,92],[63.29,104]],
      v=>v<41?1.22+(v-14)*.38/27:v<73?1.6+(v-41)*.58/32:2.18-(v-73)*3.19/32);
    walk([[36.3,-1],[37.8,6],[41.4,16.3],[45.15,24.16],[49.58,33.52],[51.82,38.21],[54.4,42.1]],
      v=>.7+v*.055);
    for(const [u,v,y] of [[24.6,51,1.78125],[47.81,72.94,2.179],[62.06,92,.286]])roof?.(u,v,y,.09);
    for(const [u,v] of [[38,6],[41.4,16.3],[45.15,24.16],[49.58,33.52],[51.82,38.21]]){
      wall(u,v,1.72,false);
      floor?.(u,v,.7+v*.055,.7+(v-1)*.055);
      roof?.(u,v,.7+v*.055,.08);
    }
    roof?.(25,-9,6.38);
    roof?.(1,72,11.9);
    roof?.(116,-26,11.9,.3);
    roof?.(17,-27,87.4);
    roof?.(33,-36.1,88,.09);
  },
});
