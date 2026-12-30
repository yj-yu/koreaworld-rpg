import {checkCivic} from './helpers/civic-landmark.mjs';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {terracePads} from '../src/korea-stream.js';
import {sampleTri} from '../src/streamer.js';
import {toWorld} from '../scripts/lib/modern-kit.mjs';

// A walk on level ground can still pass when the mesh is underground.
// Replay the terrain reader on the three observed entrance profiles.
// The two survey points north of the steps must remain untouched.
const pads=JSON.parse(readFileSync('public/data/korea-atlas.json')).cfg.pads.filter(
  ([tx,tz,q])=>tx===8&&tz===191&&(q===8641||q===8748));
assert.deepEqual(pads.map(p=>[p[2],p[4]]),[[8641,0],[8748,1]]);
const terrain=[];
for(const [north,rear,missing,anchor] of [[35.1,35.9,0,34.064],[35.2,36.1,0,34.264],[34.2,35.4,1,40.164]]){
  const n=105,H=new Float32Array(n*n).fill(42),C=new Uint8Array(n*n),D=new Uint8Array(n*n).fill(missing);
  H[8641]=north;
  H[8748]=rear;
  terracePads(8,191,H,C,D,pads);
  const at=(u,v)=>{
    const [a,b]=toWorld(u,v,-.4743);
    return sampleTri(H,n,n,7980,190980,10,8270+a,191853+b,C);
  };
  const y=at(8.2,-17.63);
  assert.ok(Math.abs(y-anchor)<.019,'entrance '+y);
  for(const [q,h] of [[8641,north],[8748,rear]])assert.ok(Math.abs(H[q]-h)<.001,'shifted reference');
  for(const [i,h] of H.entries()){
    if(i===8641||i===8748||h===42&&!C[i])continue;
    // The shared rows on the south start at 191980. No changed
    // ground sample may reach the road or the next tile.
    const a=7980+(i%n)*10,b=190980+Math.floor(i/n)*10;
    const span=Math.hypot(129.8,263.6);
    const gap=Math.abs((a-8265.7)*263.6+(b-192057.3)*129.8)/span-8.3;
    assert.ok(b<191980&&gap>14.15,'terrain at '+[a,b,gap]);
  }
  terrain.push((u,v)=>at(u,v)-y);
}

await checkCivic({
  excludeYards:true,
  id:'jeonju-nps',x:8270,z:191853,ry:-.4743,h:47.18,dem:34.07,entry:[8.2,-17.63],
  fallback:40.164,hidden:[14],clearance:15.15,pathClearance:18,
  clearWalk:[[6.72,-16.43],[9.68,-16.43],[23.54,31],[31.01,64],[26.02,2.24]],
  check({wall,floor,roof,walk}){
    // Three parallel lines bend towards the east wing, preserving
    // the field between the two halls.
    const approach=[
      [8.2,-16.43,.96],[8.2,-9.1,.96],[10.79,-4.91,.96],[15.2,3.12,.22927],
      [19.41,12,-.57881],[23.54,31,-1.87081],[31.01,64,-5.03881],[33.55123,93.78,-7.00429],
    ];
    for(const offset of [-1.32,0,1.32]){
      const u=8.2+offset;
      const line=approach.map(([x,v,y])=>[x+offset,v,y]);
      walk(line);
      if(floor)for(const ground of terrain){
        for(let i=1;i<line.length;i++){
          const [a,b,h]=line[i-1],[c,d,k]=line[i];
          const n=Math.ceil(Math.hypot(c-a,d-b)/.45);
          for(let j=0;j<=n;j++){
            const t=j/n,x=a+(c-a)*t,z=b+(d-b)*t;
            assert.ok(ground(x,z)<h+(k-h)*t-.012,'covered paving at '+[x,z]);
          }
        }
      }
      wall(u,-17.23,2.47,true);
      wall(u,-15.46,4.96,false);
      wall(u,-15.46,5.24,true);
      for(const [x,v,y] of approach.slice(2))roof?.(x+offset,v,y,.052);
    }
    // Cross the lawn and follow the change of grade near the west hall.
    walk([[28.32,57.38],[20.4,59.4],[11.23,61.18],[2.75,61.36],[-6.4,60.77],
      [-14.57,59.15],[-21,57.52],[-26.69,55.5],[-31,53.52]],(x,v)=>
      -1.87081-(v-31)*.096+.031*Math.min(0,x-20.9-(v-31)*7.47/33)+.016*Math.min(0,x+21));
    roof?.(2.75,61.36,-5.58,.09);
    // Both flights of the west stair and the level landings.
    const steps=Array.from({length:12},(_,i)=>-4.4+i*1.02);
    const lower=Array.from({length:10},(_,i)=>11.62+(i+.5)*.415);
    for(const u of [-15.48,-11.78,-9.81]){
      // Fan out with the diagonal west wall before reaching the stair.
      walk([[Math.max(u,-13.67),-15.51],[u,-9.1],...[-5.42,...steps,10.61,...lower,17.24].map(v=>[u,v])],
        (_,v)=>.96-Math.max(0,Math.min(12,1+Math.floor((v+4.91)/1.02)))*.143
          -Math.max(0,Math.min(10,1+Math.floor((v-11.62)/.415)))*.135);
    }
    for(const [i,v] of steps.entries())roof?.(-11.78,v,.96-(i+1)*.143,.036);
    for(const [i,v] of lower.entries())roof?.(-11.78,v,-.756-(i+1)*.135,.036);
    walk([[-11.78,16.97,-2.106],[-11.78,17.42,-2.106],[-11.78,20.26,-2.57744]]);
    wall(-15.48,-15.51,2.56,true);
    wall(-8.88,.18,1.38,true);
    wall(-8.88,12,-.46,true);
    for(const ground of terrain){
      for(const u of [-15.48,-11.78,-9.81]){
        assert.ok(ground(u,15.39)<-2.13,'covered bottom tread');
        assert.ok(ground(u,17.21)<-2.106,'covered west landing');
      }
      assert.ok(ground(-31,53.52)<-5.92,'crosswalk at the hall');
      assert.ok(ground(54.96,51.794)<-3.09,'pool at the garden');
    }
    // Walk past the columns, climb the side stair, turn over its top
    // landing and follow the roof path around the long planting beds.
    const climb=Array.from({length:40},(_,i)=>[24.16,-9.11+(i+.5)*.415]);
    const turn=[[13.6,-12.33],[24.16,-12.33],[24.16,-9.34],...climb,[24.16,9.05]];
    walk(turn,(_,v)=>v< -9.11?.96:v>7.49?7.92:1.134+.174*Math.floor((v+9.11)/.415));
    walk([[24.16,9.05],[33.05,9.05],[46.82,6.39],[48.26,9.48],
      [51.51,24.55],[56.83,48.32]],()=>7.92);
    // The lower entrance sits between the columns beneath
    // the upper flight. Neither of the railings reaches the ground.
    for(const u of [23.01,24.16,25.31]){
      wall(u,2.24,.48,false);
      wall(u,2.24,1.13,false);
      wall(u,1.23,5.07,true);
    }
    const side=.96-.091*(2.24+4.91);
    for(const v of [1.94,2.24,2.54]){
      const y=.96-.091*(v+4.91);
      const flight=Array.from({length:6},(_,i)=>[22.94+.392*(i+.5),v,side-.119-i*.1574]);
      walk([[18.93,v,y],[22.54,v,y],[22.83,v,y],
        ...flight,[25.64,v,side-.906],[26.02,v,side-.906]]);
    }
    wall(26.54,2.24,.93,true);
    wall(24.12,3,.41,true);
    wall(24.16,4.31,-.48,true);
    wall(23.01,1.23,6.24,true);
    wall(24.16,1.23,6.24,false);
    wall(49.01,6.64,8.71,false);
    // From the preceding tread the next riser must clear a shin. Allow
    // 2 cm for rounding. This also catches a solid spanning too many steps.
    for(const [i,[u,v]] of climb.entries()){
      wall(u,v,.96+i*.174+.48,false);
      if(i%3===0)roof?.(u,v,1.134+i*.174,.029);
    }
    roof?.(24.16,9.66,7.92,.06);
    roof?.(51.51,24.55,7.95,.08);
    wall(4.02,-16.42,1.81,true);
    wall(16.87,-10.61,2.79,true);
    wall(43.45,-15.02,22.24,true);
    wall(11,-16.67,29.75,true);
    wall(11,-16.67,11,false);
    wall(-48,48,9.62,true);
    wall(45.73,26,5.79,true);
    // The final tree along the eastern wall is the closest planter to
    // the avenue. The low edge of the pool reaches the lawn in two tiers.
    wall(61.82,34.82,1.03,true);
    wall(8.2,40,1.06,false);
    wall(45,63.25,-3.86,true);
    wall(45,63.25,-3.44,false);
    floor?.(8.2,-13,.96);
    roof?.(-32.1,-40.14,47.14,.11);
    roof?.(-47,60,14.1,.12);
    roof?.(-31.89,2.12,12.79,.06);
    roof?.(-26.4,1.71,13.13,.046);
    roof?.(8.2,-31.61,44.64);
    roof?.(41.96,-4.64,8.46,.15);
  },
});
