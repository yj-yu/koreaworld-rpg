import assert from 'node:assert/strict';
import {checkCivic} from './helpers/civic-landmark.mjs';

const deck=1.926,main=3.592,wing=-25.319;
await checkCivic({
  id:'jecheon-city-hall',x:107032,z:48139,ry:0,h:30.87,dem:267.17,fallback:267.95,
  hidden:[14],clearance:118,pathClearance:83,meshClearance:83,excludeYards:true,
  clearWalk:[[main,13.617,'중앙 현관'],[wing,16.122,'민원실'],
    [-14.257,19.587,'서측 보행로'],[23.417,12.143,'동측 진입로']],
  check({wall,walk,roof,sight,nightBelow,dayBelow}){
    if(nightBelow){
      // Two different ceilings. Check the pools below each fitting,
      // the stone joint across them and the three raised door strips.
      const light=(u,v,rise=0)=>{
        const [r,g,b]=nightBelow(u,v,deck+rise,.008,deck+.41);
        assert.ok(r>g&&g>b&&b>8,'entrance paving at '+[u,v]);
        return r;
      };
      for(const side of [-1,1]){
        const u=main+side*3.786;
        for(let i=0;i<5;i++)assert.ok(light(u,13.074+1.243*i)>68);
        light(u,16.185,.024);
        const s=wing+side*2.477;
        for(const v of [14.871,16.447,18.594])assert.ok(light(s,v)>63);
        light(s,17.372,.024);
      }
      for(const [m,v,half]of [[main,11.817,4.124],[wing,14.173,2.248]]){
        const u=m-half;
        light(u+.067,v+.711,.037);
        light(u+.178,v+.711,.054);
        light(u+.238,v+1.423,.046);
      }
      // Keep the luminance lower away from the lamps.
      for(const [m,d]of [[main,3.786],[wing,2.477]]){
        const [r]=nightBelow(m,16.447,deck,.008,deck+.41);
        assert.ok(light(m-d,16.447)>r+34);
      }
    }
    if(dayBelow){
      // Check the sloped paint at both blue bays and the green verges
      // below them. Reversing V on the lower lot used the lamp colours.
      for(const [u,h]of [[-19.7,1.766],[22.29,1.392]]){
        const [r,g,b]=dayBelow(u,25.46,h,.011);
        assert.ok(b>g+32&&g>r+53,'blue parking bay at '+u);
      }
      for(const [u,h]of [[-12.94,.634],[14.72,.232]]){
        const [r,g,b]=dayBelow(u,35.427,h,.011);
        assert.ok(g>r+8&&r>b+32,'grass below the retaining wall at '+u);
      }
      // Each arm continues over the last break in the slope.
      for(const [u,v,h]of [[-10.142,45.578,-1.914],[13.781,45.638,-2.525]]){
        const [r,g,b]=dayBelow(u,v,h,.011);
        assert.ok(r>96&&b>g&&g>r,'drive below the crossing at '+u);
      }
      // The west drive used to pick up light from the entrance mat.
      const drive=[-22.314,40.683,-.186,.011];
      const [r,g,b]=dayBelow(...drive);
      assert.ok(r>96&&g>r&&b>g&&b<154,'west drive asphalt');
      assert.ok(Math.max(...nightBelow(...drive))<6,'dark asphalt at night');
    }
    // The short return to the east used to lose 35 cm in one tick.
    // Include the two triangles meeting at the end of the footpath.
    walk([[25.341,16.636,deck],[28.284,16.636,deck],
      [34.322,16.636,-.198],[41.884,16.636,-4.393]]);
    walk([[-39.803,21.277,-1.675],[-33.71,21.277,deck],[-25.919,21.277,deck]]);
    // The two diagonals from the lower lot pass on opposite sides of
    // the same patch of asphalt. Keep the planter clear of both.
    walk([[-17.22224,33.374,1.03127],[-13.65214,31.384,1.40976]]);
    walk([[-10.34269,33.374,1.02506],[-12.91146,31.384,1.4091]]);
    for(const side of [-1.5,-.5,.5,1.5]){
      const u=main+side*2.089,v=wing+side*1.1345;
      walk([[u,30.962,1.481],[u,21.277,deck],[u,12.561,deck]]);
      walk([[v,30.962,1.498],[v,21.277,deck],[v,14.938,deck]]);
      wall(u,11.706,deck+1.545,true);
      wall(v,14.117,deck+1.591,true);
      sight?.(u,17.841,deck+1.648,u,11.911,.033);
      sight?.(v,18.411,deck+1.654,v,14.267,.033);
    }
    for(const v of [19.673,20.294,20.939])
      walk([[wing,14.955,deck],[wing,v,deck],[main,v,deck],[main,12.655,deck]]);
    for(const u of [-7.731,-6.684])
      walk([[u,20.263,deck],[u,7.731,deck]]);
    for(const k of [-1,1]){
      wall(main+k*4.979,18.271,deck+.688,true);
      wall(wing+k*3.361,18.542,deck+.632,true);
    }
    for(const [u,v]of [[-13.676,16.484],[17.617,10.787],[-19.76,32.271],[21.748,32.271]])
      wall(u,v,v>30 ? 1.37 : deck+.191,true);
    wall(-35.938,-1.16,deck+8.241,true);
    wall(7.766,-15.349,deck+7.163,true);
    wall(main,16.261,deck+4.267,true);
    wall(wing,16.614,deck+4.189,true);
    roof?.(main,16.732,6.474,.023);
    roof?.(wing,17.221,6.483,.022);
    roof?.(wing+.394,17.221,6.419,.023);
    roof?.(main+.672,16.914,deck,.07,4.118);
    roof?.(wing-.631,16.13,deck,.07,4.162);
    roof?.(6.635,-2.161,27.059,.04);
    roof?.(16.542,2.441,22.942,.029);
    // The stone path passes either side of the round planter. Check
    // the top of the rim, the tree and the two caps over the screens.
    for(const v of [-2.576,1.028])roof?.(26.639,v,22.942,.025);
    roof?.(27.622,-.762,23.193,.024);
    roof?.(26.639,-.762,26.97,.03);
    for(const v of [-8.946,2.252])roof?.(24.651,v,24.802,.025);
    roof?.(-21.136,4.732,24.33,.046);
  }
});
