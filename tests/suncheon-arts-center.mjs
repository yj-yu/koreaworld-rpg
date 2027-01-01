import assert from 'node:assert/strict';
import {checkCivic} from './helpers/civic-landmark.mjs';

const y=1.642,t=.372,d=3.56,k=26.63,l=29.51;
const axes=[d-5.92,d,d+5.92];
await checkCivic({
  id:'suncheon-arts-center',x:44760,z:288020,ry:-2.923,h:29.41,dem:23.1,
  hidden:[4],excludeYards:true,fallback:85.5,clearance:1.03,meshClearance:1.03,
  check({wall,walk,roof,sight,floor,nightAt}){
    if(nightAt){
      // Keep the facing stones around the rounded ends, including
      // the lower bed beside the service path. The west return has
      // the same paving as the path above it.
      for(const [u,z,h] of [[-5.243,29.558,1.16],[-17.579,26.212,.96]]){
        assert.deepEqual([...nightAt(u,z+.53,h,u,z,.005)],[0,0,0]);
      }
      const slope=-20.287-4.546*(t-.01)/(t+1.846);
      assert.deepEqual([...nightAt(slope-.56,28.348,.01,slope,28.348,.005)],[0,0,0]);
      // The bevel at the east tip used to sample the red banner.
      const granite=(u,h,z)=>nightAt(u,28.53,h,u,z,.027);
      for(const [u,h,z] of [[18.708,1.809,26.633],[15.59,1.923,26.642]]){
        const [r,g,b]=granite(u,h,z);
        assert.ok(g>50&&r>g&&g>b,'stone bevel outside the lit granite at '+u);
      }
      for(const u of [16.196,17.142,18.088]){
        assert.ok(granite(u,1.494,26.678)[0]>74);
      }
      assert.ok(granite(17.142,2.412,26.678)[0]<60);
      assert.ok(nightAt(-2.36,28.914,8.838,-2.36,25.492)[2]>34);
      assert.ok(nightAt(9.48,28.914,8.838,9.48,25.492)[0]>64);
      // A horizontal ray meets the paving as it rises beside the hedge.
      const spill=v=>{
        const h=t+(.532-t)*(k-v)/(k-23.042);
        return nightAt(-18.71,v+.19,h,-18.71,v,.02)[0];
      };
      for(const v of [23.854,25.245]){
        assert.deepEqual([...nightAt(-19.54,v,.81,-18.345,v)],[255,212,134]);
        assert.ok(spill(v)>65);
      }
      assert.ok(spill(24.568)<14);
    }
    // Three paths over the same seven steps. Keep the runner level
    // under the barrel roof, including between the two front posts.
    for(const u of axes){
      for(const x of [u-.635,u+.633]){
        wall(x,17.939,y+1.58,true);
        sight?.(x,19.78,y+1.42,x,17.945);
      }
      walk([[u,18.74,y],[u,k,y],[u,l,t],[u,29.762,t]]);
      for(let i=0;i<7;i++){
        const v=k+(i+.5)*(l-k)/7,p=y-(i+.5)*(y-t)/7;
        floor?.(u,v,p,p);
        roof?.(u,v-.064,y-i*(y-t)/7,.033,y+.28);
        roof?.(u,v+.064,y-(i+1)*(y-t)/7,.033,y+.28);
      }
      roof?.(u,20.462,y,.029,y+.502);
    }
    walk([[-4.143,20.523,y],[.66,20.523,y],[d,20.523,y],[11.955,20.523,y]]);
    const edge=34.573,run=edge-30.596;
    const ramp=v=>t-(v-30.596)*(t+1.997)/run;
    // Stay in the paved surface through the last height probe.
    walk([[d,30.016,t],[d,30.596,t],[d,34.55,ramp(34.55)]]);
    walk([-9.071,-.031,13.82].map(u=>[u,31.387,ramp(31.387)]));
    for(const s of [-1,1]){
      walk([[d+s*1.619,19.115,y],[d+s*1.619,k,y],[d+s*1.619,l,t]]);
      wall(d+s*2.405,25.957,y+.93,true);
      wall(d+s*2.405,22.369,y+1.58,false);
      wall(d+s*1.619,22.369,y+1.63,false);
    }
    roof?.(d,24.479,y+2.207+2.405,.048,8.14);
    for(const u of [-11.24,-5.32,.6,6.52,12.44]){
      wall(u,25.176,y+.75,true);
      sight?.(u,26.379,10.86,u,25.714,.027);
    }
    // A planter and the west pier leave a narrow side path. Check
    // both directions and the blocking collision at the pier itself.
    wall(13.286,25.176,y+.152,true);
    walk([[13.657,29.641,t],[13.657,l,t],[13.657,k,y],[13.657,24.222,y]]);
    walk([[-18.627,28.348,t],[-12.631,28.348,t]]);
    for(let u of [-15.27,-13.66])
      walk([[u,28.348,t],[u,30.479,t]]);
    for(let i=0;i<3;i++)
      wall(-16.056+1.567*i,29.268,t+.48,true);
    for(let v of [22.367,22.834])
      walk([[-4.973,v,y],[11.638,v,y]]);
    // Lift the camera under the bridge on the east service alley.
    wall(-19.532,-4.817,2.331,false);
    wall(-19.532,-4.817,7.514,true);
    wall(-16.328,-4.817,2.331,true);
    sight?.(-25.154,-4.817,3.117,-17.514,-4.817);
    for(let i=0;i<5;i++){
      const x=-20.854+i*1.311+.57,v=11.666+i*1.491;
      sight?.(x,v+.688,7.871,x,v+.048);
    }
    // The offline hillside used to show through the outer west
    // pavers. Follow the gentle rise from the foot of the stair.
    const high=.532;
    for(const u of [-19.814,-18.867]){
      walk([[u,23.042,high],[u,k,t],[u,28.34,t]]);
      for(const v of [23.065,23.829,25.654,26.591,26.67]){
        const h=t+(high-t)*Math.max(0,k-v)/(k-23.042);
        roof?.(u,v,h,.014,h+.964);
        floor?.(u,v,h);
      }
    }
    // Where the outer paths return behind the stair, the verges
    // continue down past the low detail hillside.
    for(const [u,v,h]of [[-20.287,22.042,-.55633],[-21.4235,22.542,-.60667],[21.4815,22.896,-.378]]){
      roof?.(u,v,h,.019,h+.928);
      floor?.(u,v,h);
    }
    roof?.(17.6,-23.901,29.41);
    roof?.(-6.221,-19.56,28.417);
    roof?.(.279,9.831,22.473,.038);
    roof?.(-14.122,22.789,19.374);
    // Check the cut face clear of the lettering and the two shoulders.
    for(let u of [16.09,17.12,18.17])
      sight?.(u,30.613,1.542,u,26.678,.018);
    roof?.(17.181,26.432,2.691,.113);
    wall(17.142,26.079,1.694,true);
    sight?.(9.48,29.744,16.73,9.48,26.378);
  },
});
