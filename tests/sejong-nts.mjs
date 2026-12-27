import {checkCivic} from './helpers/civic-landmark.mjs';

await checkCivic({
  id:'sejong-nts',x:24926,z:119988,ry:.532,h:57.81,dem:18.18,
  entry:[2.4,21.73],fallback:39.963,hidden:[10],clearance:3,pathClearance:1,
  clearWalk:[[2.4,21.97],[-71.39,31.15],[-66.32,48.511],[71.92,24.52],[7.73,47.43]],
  check({wall,roof,walk}){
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
