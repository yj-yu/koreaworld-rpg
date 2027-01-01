import assert from 'node:assert/strict';
import {checkCivic} from './helpers/civic-landmark.mjs';
import {openMap} from '../tools/pc/world/terrain.mjs';
import {placements} from '../tools/pc/world/landmarks.mjs';

// The office belongs to (24,119), but its entrance is 5.5 m inside
// (24,120). The stored 18.18 m is not the offline terrain height.
const id='sejong-nts',fallback=39.963;
const map=await openMap();
try{
  const owner=await map.mesh(24,119);
  const matches=placements(24,119,owner).filter(p=>p.id===id);
  assert.equal(matches.length,1);
  assert.equal(matches[0].datum,'terrain');
  assert.ok(Math.abs(matches[0].location[2]/100-fallback)<.001);
}finally{
  map.restore();
}

await checkCivic({
  excludeYards:true,
  id,x:24926,z:119988,ry:.532,h:57.81,dem:18.18,
  entry:[2.4,21.73],fallback,hidden:[10],clearance:3,pathClearance:1,
  clearWalk:[[2.4,21.97],[-71.39,31.15],[-66.32,48.511],[71.92,24.52],[7.73,47.43]],
  check({wall,roof,walk,sight}){
    // Every group of openings must expose the glass behind the stone.
    // On the west side a single end cap once concealed all 88 panes.
    if(sight){
      function windows(a,b,endX,endZ,low,high,columns,rows,depth=0){
        const dx=(endX-a)/columns,dz=(endZ-b)/columns;
        const ux=Math.sign(dz),uz=-Math.sign(dx);
        for(let i=0;i<columns;i++)for(let j=0;j<rows;j++){
          const x=a+dx*(i+.5),z=b+dz*(i+.5),h=low+(high-low)*(j+.5)/rows;
          // The first row over the low east wing starts above its roof.
          const y=j===0&&low===17.64&&x>33.08?20.94:h;
          const material=sight(x+ux*4.18,z+uz*4.18,y,x-ux*depth,z-uz*depth);
          assert.ok(material.map,'recessed glazing missing at '+[x,y,z]+', '+material.name);
        }
      }
      windows(-60.82,9.04,-60.82,-18.51,17.64,53.83,11,8);
      windows(-47.32,9.04,-60.82,9.04,17.64,43.19,5,6);
      windows(9.6,9.04,-60.82,9.04,43.19,53.83,27,2);
      windows(54.92,16.35,-26.77,16.35,17.64,38.94,30,5);
      windows(54.92,-18.46,54.92,16.35,17.64,38.94,13,5);
      windows(-60.82,-18.51,-35.22,-18.51,20.39,43.19,10,5);
      windows(-60.82,-18.51,9.6,-18.51,43.19,53.83,27,2);
      // The north facade bridges two volumes with a 5 cm offset.
      const joint=-29.06+(54.92+29.06)/32;
      windows(-29.06,-18.61,joint,-18.61,17.64,38.94,1,5,.1);
      windows(joint,-18.61,54.92,-18.61,17.64,38.94,31,5,.15);
      windows(35.8,-18.46,54.92,-18.46,.17,17.64,7,4);
      for(const v of [-18.9,9.52])sight(-65,v,24.42,-61.68,v);
    }
    const porch=v=>.74-.55*(v-21.46)/7.86;
    for(const u of [-.85,2.4,5.65]){
      walk([[u,21.93,porch(21.93)],[u,29.32,.19],[u,33.12,.19],[u,37.06,.073],
        [u,45.75,-.149],...Array.from({length:5},(_,i)=>[u,45.945+.33*i,-.15-.156*(i+1)])]);
      for(let i=0;i<5;i++)roof?.(u,45.945+i*.33,-.15-.156*(i+1),.05,2.2);
      roof?.(u,24.52,porch(24.52),.075,5.21);
      wall(u,21.32,2,true);
      wall(u,24.52,6.02,true);
    }

    // The west landing rises towards the outer end. Its three south
    // flights keep that crossfall, even on the intermediate landing.
    const west=u=>.19-(8.3+u)*.034;
    const path=[[2.4,31.15,.19],[-8.3,31.15,.19],[-66.3,31.15,west(-66.3)]];
    for(let i=1;i<=13;i++){
      const u=-66.32-.39*(i-.5),y=west(-66.32)-.165*i;
      path.push([u,31.15,y]);
      roof?.(u,31.15,y,.05,5.21);
    }
    walk(path);
    for(const u of [-56.34,-40.83,-23.8]){
      const points=[[u,31.15,west(u)],[u,38.71,west(u)]];
      const lower=-.467-.0274*u;
      const edge=i=>i<5?38.78+i*.965:45.687-.01375*u+(i-5)*.239;
      for(let i=1;i<=13;i++){
        const v=(edge(i-1)+edge(i))/2;
        const y=i<=5?west(u)+(lower-west(u))*i/5:lower-.163*(i-5);
        // Probe both edges of each tread. Interpolating between
        // centres would give the height of a ramp over the steps.
        points.push([u,edge(i-1)+.041,y],[u,v,y],[u,edge(i)-.041,y]);
        roof?.(u,v,y,.05,6.2);
      }
      walk(points);
    }

    // Walk along both sides of the artwork, then between the plinths.
    for(const v of [32.78,38.01]){
      walk([[-62.76,v,west(-62.76)],[-18.94,v,west(-18.94)]]);
    }
    for(const u of [-46.24,-38.21,-48.83,-32.39]){
      wall(u,36.74,2.69,true);
    }
    wall(-42.46,34.35,2.3,true);
    wall(-44.11,36.31,5.5,true);
    wall(-44.11,34.35,2.3,false);
    wall(-46.24,36.74,5.53,false);
    roof?.(-48.83,36.02,west(-48.83)+.159,.045,5.7);
    // Check both sides of the eastern stair. Here the slope is across
    // the path, carrying the slope at the doors out to the last tread.
    for(const v of [24.52,26.6]){
      const y=porch(v),h=y+.011*(66.46-13.1);
      const points=[[2.4,v,y],[13.1,v,y],[66.44,v,h]];
      for(let i=1;i<=14;i++){
        const u=66.46+.39*(i-.5);
        points.push([u,v,h-.16*i]);
        roof?.(u,v,h-.16*i,.06,5.21);
      }
      walk(points);
    }
    wall(45,24,2,false);
    wall(45,24,9,true);
    wall(-34,1,26,false);
    wall(-34,1,45,true);
    wall(27,1,50,false);
    roof?.(-34,1,53.83);
    roof?.(-32,-8,57.81);
    roof?.(27.15,1.14,41.86);
    roof?.(42,3,55.71);
  },
});
