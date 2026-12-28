import assert from 'node:assert/strict';
import {checkMemorialTrees} from './helpers/memorial-trees.mjs';
import {checkCivic} from './helpers/civic-landmark.mjs';
import {toLocal} from '../scripts/lib/modern-kit.mjs';

const ry=2.78556;
const covered=checkMemorialTrees('busan-mobilization-museum',{
  count:10,
  walk:[[-16.03,78.94],[7.44,56.29],[-18.11,30.5],[-13.73,-20.2],[4.61,-45.11]],
  hillside:[[-47.74,47.09],[-34.97,17.41],[-66.91,21.12],[-57,-4.04],[54.53,52.57],
    [39.87,23.78],[41.44,-5.24],[-29.47,-10.38],[30.71,-36.69],[-36.64,-43.89]],
});
// The approach continues below the planted terrace. Keep the far
// end clear and stop before the first row of parked cars.
for(const u of [-17.8,-14.31,-10.84]){
  for(let v=59.2;v<=79.7;v+=.25)assert.ok(covered(u,v),'stair at '+[u,v]);
}
for(const p of [[-40.95,70.78],[-33.54,71.95],[-25.35,68.19]])assert.ok(covered(...p),'terrace at '+p);
for(const p of [[-5,76],[-16.2,88],[-31,79]])assert.ok(!covered(...p),'parking at '+p);

await checkCivic({
  id:'busan-mobilization-museum',excludeYards:true,x:186542,z:270933,ry,h:36.33,dem:70.98,
  entry:toLocal(19,-53,ry),fallback:34.19,hidden:[12],clearance:3.14,pathClearance:2.28,meshClearance:2.28,
  check({wall,roof,walk,floor,sight}){
    for(let i=0;i<4;i++){
      const u=6.013+i*.968;
      if(sight)assert.ok(sight(u,56.8,4.72,u,55.29,.009).emissiveMap);
      wall(u,55.55,4.72,true);
      wall(u,55.76,4.72,false);
    }
    // The closing edges have two metal mounts and a projecting pull.
    for(const u of [7.32,7.604]){
      for(const y of [3.972,4.824])sight?.(u+.12,55.352,y,u+.026,55.352,.009);
      sight?.(u,56.02,4.556,u,55.468,.009);
      wall(u,55.71,4.59,true);
      wall(u,55.71,5.36,false);
    }
    // Each metal cover sits on the gallery, not above the garden.
    // Trace both locations to catch a mix of local and facade depth.
    for(let i=0;i<9;i++)for(const u of [-6.08,12.94]){
      const v=-17.89+1.456*i+.655;
      roof?.(u,v,30.48,.026);
      roof?.(u,58.42+v,34.46,.009);
    }
    if(sight){
      const light=(...point)=>assert.ok(sight(...point).emissiveMap,'unlit marker at '+point.slice(0,3));
      // Look uphill from below each flight, then across its landing.
      for(const [l,r,v,V,y,Y,n,k,gap] of [
        [-17.83,-10.81,78.38,59.19,-7.59,3.21,3,20,.91],
        [-20.53,-12.19,55.23,-18.66,3.21,30.48,10,16,1.45]
      ]){
        const span=(v-V-gap*(n-1))/n,rise=(Y-y)/n;
        for(let i=0;i<n;i++){
          const a=v-i*(span+gap),H=y+rise*(i+1);
          for(const u of [l+.62,r-.62])for(const j of [0,k-1]){
            const z=a-span*j/k;
            light(u,z+.23,H-rise+rise*(j+.5)/k-.02,u,z+.017);
          }
          if(i===n-1)continue;
          const d=a-span-gap/2;
          light(l+1,d,H+.19,l+.249,d);
          light(r-1,d,H+.19,r-.249,d);
        }
      }
      // Give both garden paths their own line of low amber lights.
      for(let j=0;j<6;j++){
        const v=-12.1+j*7.06;
        light(-6.7,v,30.658,-7.294,v);
        light(13.5,v,30.658,14.164,v);
      }
    }
    // Check each tread on the exported mesh. On the walking plane
    // use the same height at its centre, including the landings.
    function flights(u,v,y,end,h,n,k,gap){
      const line=[],span=(v-end-(n-1)*gap)/n,rise=(h-y)/n;
      for(let i=0;i<n;i++){
        const a=v-(span+gap)*i,b=y+rise*i;
        line.push([u,a,b],[u,a-span,b+rise]);
        for(let j=0;j<k;j++){
          const t=(j+.5)/k,d=a-span*t,H=b+rise*t;
          roof?.(u,d,H,.035,H+1.6);
          floor?.(u,d,H,H-.17);
        }
      }
      return line;
    }
    // The stone caps run along both rails through every landing.
    // Sample off the rail centre to miss the metal pickets.
    function caps(l,r,v,end,y,h,n,gap){
      const depth=(v-end-(n-1)*gap)/n,rise=(h-y)/n;
      for(const u of [l+.13,r-.13])for(let i=0;i<n;i++){
        const a=v-i*(depth+gap),H=y+rise*(i+1)+.286;
        roof?.(u,a-depth/2,H-rise/2,.025,H-rise/2+.31);
        if(i+1<n)roof?.(u,a-depth-gap/2,H,.025,H+.31);
      }
    }
    caps(-17.83,-10.81,78.38,59.19,-7.59,3.21,3,.91);
    caps(-20.53,-12.19,55.23,-18.66,3.21,30.48,10,1.45);
    for(const i of [-1,0,1]){
      const u=-14.31+2.07*i,t=-16.39+2.45*i,v=57.91+i*.43;
      const a=flights(u,78.38,-7.59,59.19,3.21,3,20,.91);
      const d=flights(t,55.23,3.21,-18.66,30.48,10,16,1.45);
      walk([[u,79.49,-7.59-1.11*.613],...a,[u,v,3.21],[t,v,3.21],...d,
        [t,-21.6,30.48],[-4.31,-21.6,30.48],[-4.31,-45.21,30.48]]);
      const x=7.49+i*1.02;
      walk([[u,v,3.21],[x,v,3.21],[x,56.07,3.21]]);
      wall(x,55.21,4.86,true);
      roof?.(x,56.07,3.21,.021,5.36);
      roof?.(x,56.07,6.145,.05,7.31);
      wall(-20.54,26.13,14.71,true);
    }
    walk([[-14.38,-21.41],[12.13,-21.41],[12.13,23.83],[4.42,23.83],
      [4.42,32.48]].map(([u,v])=>[u,v,30.48]));
    wall(-5.32,55.47,5.11,true);
    wall(-2.92,55.47,5.11,false);
    wall(3.81,-40.54,32.88,true);
    wall(-17.83,74.91,-4.71,true);
    wall(3.58,10.56,31.02,true);
    wall(4.68,57.48,13.74,false);
    wall(4.68,57.48,16.22,true);
    roof?.(3.82,-40.61,36.33,.05);
    roof?.(-4.36,-43.21,30.48,.05);
    roof?.(3.44,10.73,32.93,.118);
    roof?.(-2.92,55.47,3.21,.052,6.47);
  },
});
