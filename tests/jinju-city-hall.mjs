import assert from 'node:assert/strict';
import {checkCivic} from './helpers/civic-landmark.mjs';

const deck=1.026,court=86.369,door=2.997+16.012*Math.cos(Math.PI/24);
const axis=4.1,front=11.014,top=48.173;
await checkCivic({
  id:'jinju-city-hall',x:99690,z:264754,ry:.03445,h:top,dem:28.1,
  hidden:[14,15],excludeYards:true,fallback:36.86,
  clearance:18.3,pathClearance:3.71,meshClearance:3.71,
  clearWalk:[[axis,14.963],[49.764,-11.527,'연결 통로'],[court,21.364,'의회 입구'],
    [court,34.33,'분수'],[-18.627,24.556,'서쪽 현관']],
  lookOut:[[court,door+1.01,deck,{underHood:true}]],
  check({wall,walk,roof,sight,nightBelow,dayBelow}){
    if(dayBelow){
      // Follow the grey lane up the west ramp. The south slope has
      // footpaths through grass, aligned with the hall and council.
      for(const [u,v,y]of [[-61.25,43.329,-.415],[-55.234,41.735,.197],[-48.536,39.959,.882]]){
        const [r,g,b]=dayBelow(u,v,y,.012,y+.31);
        assert.ok(r>=130&&r<=142&&g===r+1&&b===r,'west lane at '+u);
      }
      for(const [u,y,grass]of [[-23.625,-.641,true],[axis,-.952,false],
        [41.287,-1.37,true],[49.764,-1.465,false],[court,-1.502,false],[96.64,-1.502,true]]){
        const [r,g,b]=dayBelow(u,56.137,y,.012,y+.31);
        assert.ok(grass?g>r+15&&r>b+25:r>g&&g>b&&b>134,'south walk and verge at '+u);
      }
      for(const [v,y]of [[-13.15,.137],[-12.6,.226],[-9.945,.487],[-7.23,.663],[-2.228,.987]]){
        const [r,g,b]=dayBelow(49.764,v,y,.01,y+.37);
        assert.ok(r>g&&r-b<25&&b>123,'path beneath the bridge at '+v);
      }
      // A light footway passes between the red paving on each side.
      for(const v of [3.373,12.374,19.226]){
        const [r,g,b]=dayBelow(49.764,v,deck,.006,deck+.33);
        assert.ok(r>g&&r-b<25&&b>123,'paving under the link');
        for(const u of [45.367,53.873]){
          const [red,green,blue]=dayBelow(u,v,deck,.006,deck+.33);
          assert.ok(red-green>17&&green-blue>12,'brick court at '+[u,v]);
        }
      }
    }
    if(roof){
      // Alternating blue and cream wedges surround the flush jets.
      // A missing colour in the mesh builder turns both stones white.
      for(let j=0;j<24;j++){
        const t=j*Math.PI/12;
        const tile=(a,d,y)=>{
          const {object,face}=roof(court+a*Math.cos(t),34.362+d*Math.sin(t),deck+y,.008);
          const c=object.geometry.getAttribute('color');
          return c.getX(face.a)-c.getZ(face.a);
        };
        const contrast=tile(4.287,3.923,.063);
        assert.ok(j%2===0?contrast<-.044:contrast>.116,'fountain stone '+j);
        assert.ok(tile(8.298,7.529,.051)>.18,'bronze drain '+j);
        assert.ok(tile(2.944,2.676,.067)>.22,'inner spoke '+j);
      }
      for(const [u,v]of [[axis-3.91,14.451],[axis+3.85,16.48],
        [court-1.29,22.876],[court+1.39,22.876]]){
        const [r,g,b]=nightBelow(u,v,deck,.01,deck+.387);
        assert.ok(r>g&&g>b&&b>8,'pool of light at '+[u,v]);
      }
      // Each bank follows the ellipse down on either side of the paths.
      for(const s of [-1,1]){
        const x=court+14.775*s;
        for(const v of [33.591-4.275,33.591,33.591+4.275]){
          const {uv}=roof(x,v,deck+.637,.121);
          assert.ok(uv&&uv.x>.74&&uv.y>.901);
        }
        for(const edge of [-1,1]){
          roof(x+edge*2.529,33.591,deck+.28,.012);
          wall(x+edge*2.527,33.591,deck+.175,true);
          wall(x+edge*3.128,33.591,deck+.175,false);
        }
      }
      // Follow the same light across all four raised bands under the gable.
      for(const v of [21.447,22.283,23.119,23.955]){
        for(const shift of [-1.309,1.409]){
          const [r,g,b]=nightBelow(court+shift,v,deck+.038,.008,deck+.387);
          assert.ok(r>g&&g>b&&b>8,'light across the band at '+v);
        }
      }
      // The two slopes of the glazed roof rise to the same ridge.
      for(const sign of [-1,1]){
        const u=court+sign*1.593;
        roof(u,23.371,7.513,.031);
        wall(u,23.371,5.877,true);
        wall(u,23.371,deck+1.602,false);
      }
      roof(court,23.371,8.576,.027);
    }
    // All four leaves on both buildings, including the outer edges
    // where the council drum curves back towards its porch columns.
    for(const [center,v,half] of [[axis,front,2.679],[court,door,16.012*Math.sin(Math.PI/24)]]){
      for(const t of [-.8,-.25,.25,.8]){
        const u=center+t*half;
        walk([[u,30.719,deck],[u,v+4.288,deck],[u,v+.711,deck]]);
        wall(u,v+.191,deck+1.662,true);
        wall(u,v+.657,deck+1.662,false);
        sight?.(u,v+2.34,deck+1.613,u,v+.103);
        roof?.(u,v+.771,deck,.018,deck+2.644);
      }
    }
    for(const s of [-1,1]){
      const u=axis+3.97*s;
      wall(u,17.795,deck+1.637,true);
      walk([[court+s*1.67,46.838,deck],[court+s*1.67,19.638,deck]]);
    }
    // A visitor can leave the main entrance, cross the court and
    // pass under the link. Only the upper floor blocks a tall object.
    for(const z of [26.58,27.72,29.106]){
      walk([[axis,11.769,deck],[axis,z,deck],[court,z,deck],[court,19.638,deck]]);
    }
    for(const u of [46.291,50.43,54.631]){
      walk([[u,29.297,deck],[u,-1.58,deck]]);
      wall(u,-9.953,deck+1.731,false);
      wall(u,-9.953,deck+5.931,true);
      roof?.(u,-9.953,deck+9.428,.031);
    }
    const y=deck+4.082+(18.321-16.181)*.792/(18.321-front-.189);
    roof?.(axis,16.181,y,.028);
    roof?.(-18.122,-22.89,top,.025);
    sight?.(-40.843,1.291,20.267,-40.843,-8.891);
    sight?.(-17.013,-1.346,23.941,-17.013,-13.257);
    // The return of the east wing faces the long approach to the link.
    // Both rows of windows must sit in front of the stone facing.
    for(const y of [deck+2.137,deck+6.977])
      sight?.(42.64,6.781,y,42.64,-.708);
    roof?.(court,11.587,deck+23.467,.036);
    roof?.(court+4.17,34.362,deck+.063,.01);
  }
});
