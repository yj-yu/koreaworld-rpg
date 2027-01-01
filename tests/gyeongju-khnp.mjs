import {Vector3} from 'three';
import {landmarkSight} from './helpers/landmark-sight.mjs';
import {checkCivic} from './helpers/civic-landmark.mjs';
await checkCivic({
  id:'gyeongju-khnp',x:212949,z:196660,ry:.307,h:54.68,dem:88.23,
  entry:[44,15.71],fallback:169.36,hidden:[15],excludeYards:true,clearance:77.75,pathClearance:53,meshClearance:53,
  clearWalk:[[40.13,16.41],[35.57,31],[44.69,46],[40.13,84]],
  check({wall,roof,floor,walk,sight}){
    const grade=(_,v)=>v<23?.43:v<50?.43-(v-23)*.008:v<76?.214-(v-50)*.047:-1.008-(v-76)*.099;
    // Cross every seam and return under the canopy at each door.
    for(const u of [35.57,40.13,44.69]){
      walk([[u,16.41],[u,23],[u,50],[u,76],[u,111.94]],grade);
      wall(u,15.57,1.61,true);
      wall(u,16.23,1.61,true);
      wall(u,16.41,1.61,false);
      wall(u+1.14,16.3,1.61,true);
      wall(u+1.14,16.38,1.61,false);
      wall(u+2.28,16.38,1.61,true);
      wall(u+2.28,16.48,1.61,false);
      wall(u,19.72,4.67,true);
      wall(u,19.72,4.36,false);
      roof?.(u,21.7,4.94);
      // The canopy used to hide half of a second sign. Keep the
      // glass above it clear across all three entrance bays.
      for(const t of [-.7,.64])sight?.(u+t,27.41,6.27,u+t,15.71);
      for(const v of [23.85,39.61,58.61,86.54,103.11])roof?.(u,v,grade(u,v),.05);
    }
    // Walk across each grassy shoulder from the path. A road-side
    // approach must rise with the cross fall, in both directions.
    for(const v of [28.5,38,57,70,84,99.5]){
      const sides=v<50?[26+(v-23)*5/27,54-(v-23)/9]:
        v<76?[31+(v-50)*3/26,51-(v-50)/13]:[34,49];
      for(const s of [-1,1]){
        if(s<0&&v<70)continue;
        const edge=sides[s<0?0:1],width=v<38?1.76:8.1;
        const turf=(u,z)=>grade(u,z)-.028-(u-edge)*s*.213;
        walk([[edge+.2*s,v],[edge+width*s,v]],turf);
        roof?.(edge+1.04*s,v,turf(edge+1.04*s,v),.05);
      }
    }
    // The face and the back of the name stone are parallel. Check
    // both sides at shoulder height, above the low planting curb.
    for(const a of [-1.4,0,1.4])for(const d of [-1,1]){
      const contact=(t,hit)=>wall(22.46+a*Math.cos(.36)+t*d*Math.sin(.36),
        58.88-a*Math.sin(.36)+t*d*Math.cos(.36),2.26,hit);
      contact(.85,true);
      contact(1.11,false);
    }
    // Walk down the bank below the name stone. Its east end used to
    // cover the existing shoulder at v=70. Keep that cross fall too.
    const bank=(_,v)=>.482-(v-64.31)*4.322/9.48;
    walk([[18.7,65.08],[18.7,68.15],[18.7,73.25]],bank);
    for(const v of [65.35,68.48,71.52,73.11])
      roof?.(18.7,v,bank(18.7,v),.03);
    // A shallow valley passes under the bridge. The glazed door
    // and benches must leave two side lanes and the centre open.
    for(const u of [-56.26,-53.07,-49.84]){
      const t=-98.74,H=2.37-.2*(t+109.1)/20.6;
      walk([[u,t,H],[u,-88.5,2.17],[u,-77,1.69],[u,-59,1.69],[u,-39,2.98],
        [u,-35.7,2.98],[u,-16.6,-.66]]);
      floor?.(u,-66.5,1.69);
      roof?.(u,-66.5,1.69,.05,8.9);
      roof?.(u,-83.04,2.17-.48*5.46/11.5,.05);
    }
    wall(-57.99,-72.49,1.9,true);
    wall(-47.98,-67.83,1.89,true);
    wall(11.42,45.6,3,true);
    wall(31.27,22.42,2.28,true);
    wall(22.46,58.88,2.47,true);
    wall(22.46,58.88,4.19,false);
    roof?.(22.46,58.88,3.54,.18);
    for(const [u,v,base] of [[55.23,26.73,.06],[53.4,43.17,.19],[51.92,59.38,.79]]){
      wall(u,v,grade(u,v)+2.1,true);
      roof?.(u,v,grade(u,v)+8.42+base);
    }
    wall(98,15.7,14,true);
    wall(98,16.72,14,false);
    wall(-86,-56,11,true);
    wall(-53,-69,8.47,false);
    wall(-53,-69,12.8,true);
    wall(-67,57,15.91,true);
    wall(74,29,4.7,true);
    wall(19.58,47.92,5.4,true);
    wall(23.91,47.92,5.4,false);
    roof?.(35,-8,54.46);
    roof?.(27,4.17,53.61);
    roof?.(42,-1,52.51);
    roof?.(-80,-62,19.64);
    roof?.(75,22,10.32);
    floor?.(40.13,48,.23);
  },
});

// Each pair of doors has a central joint. Look between the handles
// and the side posts, then look up from the covered approach.
const {finish}=await landmarkSight('gyeongju-khnp');
for(const u of [35.57,40.13,44.69]){
  for(const k of [-1,1]){
    const x=u+k*1.14;
    finish(new Vector3(x,2.01,18),new Vector3(x,2.01,15.979),'glazed leaf at '+x);
    finish(new Vector3(x,3.74,18),new Vector3(x,3.74,15.972),'transom at '+x);
  }
}
for(const v of [17.41,20.21,22.47])for(let i=0;i<11;i++){
  const x=32.497+i*1.53;
  finish(new Vector3(x,3.9,v),new Vector3(x,4.498,v),'recessed light at '+[x,v]);
}
