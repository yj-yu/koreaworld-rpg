import assert from 'node:assert/strict';
import fs from 'node:fs';
import {sampleTri} from '../src/streamer.js';
import {checkCivic} from './helpers/civic-landmark.mjs';
import {checkGroundPoints} from './helpers/landmark-grounds.mjs';

// Keep the seats and figure beyond the plaza. The upper benches,
// arch and relief already have geometry above the street.
checkGroundPoints({
  keep:[
    ['bench',20211.7,2523.6],['stool',20220.8,2528],['figure',20202.6,2525.5],
    // These face each other across the path past the north end of the paving.
    ['bench',20295.2,2462.1],['bench',20297.9,2459.6],
    ['bench',20300.7,2463],['bench',20298.1,2465.5],
  ],
  replace:[
    ['bench',20188.4,2447.4],['steel',20263.8,2497.4],['relief',20251.2,2489.6],
    ['bench',20280.7,2479.8],['stool',20287.4,2471.3],
    ['stool',20184.9,2481.9],['stool',20187.9,2484.5],
  ],
});

const atlas=JSON.parse(fs.readFileSync('public/data/korea-atlas.json'));
const ref=47*105+24;
const pads=atlas.cfg.pads.filter(([tx,tz,k])=>tx===20&&tz===2&&k===ref);
assert.equal(pads.length,1);
const rows=pads[0][3],cells=new Map(rows);
assert.ok(rows.length>64&&cells.size===rows.length);
assert.ok(!cells.has(0),'preserve the central height sample');
for(const [k,rise] of cells)assert.ok(k+ref>=0&&k+ref<105**2&&Number.isInteger(rise));

const y=.32;
// Highest neighbouring ground samples seen on the full and fast tiles,
// in metres above the reference vertex. Read the actual pad offsets.
// The rim of the granite reaches partway into each 10 m cell.
function checkRim(i,j,u,v,heights){
  const k=j*105+i;
  const H=[k,k+1,k+105,k+106].map((offset,n)=>cells.has(offset)?cells.get(offset)*.1:heights[n]);
  assert.ok(sampleTri(H,2,2,i*10,j*10,10,u,v)<y-.04,'ground through paving at '+[u,v]);
}
checkRim(-6,0,-53.2,3.2,[0,0,1.3,1.1]);
checkRim(-5,0,-47.58,7.56,[0,0,1.1,0]);
checkRim(-5,1,-41.93,11.93,[1.1,0,1.4,0]);
checkRim(-1,4,-2.47,42.5,[0,0,1.5,0]);
// The eastern kerb also samples the vertex at (40,70). Keep the
// original ground there even when the offline terrain is lower.
assert.ok(!cells.has(7*105+4),'preserve the east kerb');
checkRim(3,7,35.56,71.95,[0,.6,.9,.9]);
checkRim(3,7,37.06,70,[0,.6,.9,.9]);
checkRim(4,6,40,66.21,[0,.6,.6,.7]);
checkRim(4,6,44.78,60.05,[0,.6,.6,.7]);
checkRim(6,2,68.05,29.99,[0,0,0,.4]);
checkRim(6,2,69.94,27.5,[0,0,0,.4]);

const c=Math.cos(1.0795),s=Math.sin(1.0795);
const foyer=(x,v)=>[-46.91+c*x+s*v,-11.76-s*x+c*v];
const path=(...P)=>P.map(([u,v,h=y])=>[u,v,h]);
await checkCivic({
  id:'hanam-arts-center',x:20220,z:2450,ry:-.659,h:32.24,dem:27,
  hidden:[4,12,12],excludeYards:true,fallback:31.5,
  clearance:3.2,meshClearance:3.2,
  // End the last painted stripe at the angled drive. Preserve its
  // neighbours and the last complete bay by the north promenade.
  parkingCells:{
    clip:[[20197,2509]],
    keep:[[20203,2517],[20209,2519],[20211,2519],[20267,2429]],
  },
  check({wall,walk,roof,sight,floor,nightAt}){
    // Check the seat top below the porch, both rows of the east
    // promenade and the smaller seats along the auditorium walk.
    for(const [u,v] of [[-26.58,17.3],[-28.13,20.91],[-5.23,-22.26],[-11.04,-16.74],
      [-8.78,-24.56],[-12.45,-26.53],[-10.04,-12.52],[-16.26,-27.91],
      [66.24,-13.61],[66.33,-24.43],[66.76,-17.18],[66.85,-27.64],[71.36,-23.65],[71.61,-12.71],[71.63,-16.28],[71.62,-27.36]]){
      wall(u,v,y+.38,true);
      roof?.(u,v,y+.45,.011,y+.652);
    }
    // The first seat by the tree bed has a back. The other opens
    // towards the planting. Leave the ends clear along the path.
    wall(66.24,-13.34,y+.74,true);
    wall(66.33,-24.16,y+.74,false);
    for(const [u,v]of [[66.24,-13.61],[66.33,-24.43]]){
      wall(u,v-.57,y+.29,false);
      wall(u,v+.67,y+.42,false);
      walk(path([u-1.27,v-.77],[u+1.27,v-.77]));
    }
    // Two seats share a landing beside the small auditorium. Walk up
    // to them, between them and along the wall on the raised paving.
    const landing=1.53;
    for(const [u,v]of [[-8.22,46.72],[-4.25,46.93]]){
      wall(u,v,landing+.38,true);
      wall(u,v,landing+.61,false);
      roof?.(u,v,landing+.45,.011,landing+.71);
    }
    for(const u of [-6.76,-6.21,-5.66]){
      walk([[u,34.38,y],[u,35.11,y],[u,44.71,landing],[u,47.45,landing]]);
      for(const v of [35.101,35.122,41.749,44.696,44.733,47.54]){
        const h=y+(landing-y)*Math.max(0,Math.min(1,(v-35.11)/9.6));
        roof?.(u,v,h,.021,h+.95);
      }
    }
    walk([[-9.18,45.6,landing],[-3.72,45.6,landing]]);
    if(nightAt)for(const v of [37.22,40.87,44.33]){
      const h=y+.376+(landing-y)*(v-35.11)/9.6;
      assert.deepEqual([...nightAt(-4.02,v,h,-3.02,v)],[255,212,134]);
    }
    // The southern path ends beside a porch seat. Check the last
    // step in each direction, where the short end meets the walk.
    walk(path([-29.37,25.1],[-29.37,21.68]));
    walk(path([69.16,-27.93],[69.16,-10.16]));
    walk(path([-11.8056,-12.8248],[-9.47,-16.49],[-1.56,-18.65]));
    // Two routes cross below the openwork piece at the east.
    // The camera must stop at both supports and the crown.
    for(const [u,v] of [[63.13,9.32],[64.88,11.99],[52.76,-1.97],[55.24,-1.97],[49.01,12.172]])
      wall(u,v,y+1.42,true);
    roof?.(64.005,10.655,y+3.391,.009);
    wall(64.005,10.655,y+3.3,true);
    wall(64.005,10.655,y+1.79,false);
    walk(path([64.119,16.12],[64.119,5.83]));
    walk(path([62.15,15.29],[62.15,5.83]));
    for(const v of [8.54,10.1,11.068,12.91])
      walk(path([67.87,v],[60.63,v]));
    walk(path([53.91,-5.25],[53.91,2.31]));
    roof?.(52.76,-1.97,y+2.71,.011,y+5.7);
    roof?.(55.24,-1.97,y+3.38,.011,y+5.7);
    // Cast through the visible band on both sides. The unlit metal
    // and the luminous inlay need to meet at the same depth.
    if(nightAt){
      const r=Math.hypot(.875,1.335);
      const point=(p,w)=>[64.005+(.875*p-1.335*w)/r,10.655+(1.335*p+.875*w)/r];
      for(const x of [-r,r])for(const side of [-1,1]){
        const rgb=nightAt(...point(x,side*1.41),y+1.54,...point(x,side*.154));
        assert.deepEqual([...rgb],[255,212,134]);
      }
    }
    // The five roof lights follow the large hall, not the axis of
    // the forecourt. The court must stay open directly below the sky.
    for(let i=0;i<5;i++){
      const u=-15.91+i*5.82+2.04;
      roof?.(...foyer(u,-5.15),25.2,.006);
      if(i===0)roof?.(u,-5.15,5.463,.047);
      if(i===2||i===3)roof?.(u,-5.15,y,.047);
    }
    // A diagonal across each return should hit the same plane on
    // foot and in the mesh, including the two short side approaches.
    for(const [u,v,h]of [
      [73.68,-29.712,.32-.965*.5-.372],
      [75.19,37.51,.32-1.73*.5-1.75*.25],
      [-41.65,37.51,.32-1.01*.25-1.75*.25],
      [73.68,-27.12,.32-1.93*.25]
    ]){
      roof?.(u,v,h,.019,h+1.123);
      floor?.(u,v,h);
    }
    roof?.(-19.84,30.55,y,.047);
    for(const shift of [-1.842,0,1.842]){
      walk(path([72.77,12.91+shift,y-.6*1.254/6.04],[72.17,12.91+shift],[-15.41,12.91+shift]));
      walk(path([31.87+shift,12.91],[31.87+shift,26.32]));
      walk(path([20.21+shift,-24.72],[20.21+shift,-14.62]));
      walk(path([20.58+shift,12.91],[20.58+shift,8.632],[20.58+shift,2.68,-2.4],[20.58+shift,-10.58,-2.4]));
      for(const u of [-10.27+shift,-.57+shift]){
        walk(path(foyer(u,27.88),foyer(u,37.54)));
        wall(...foyer(u,26.88),y+1.33,true);
        roof?.(...foyer(u,30.07),5.463,.06,6.128);
      }
    }
    for(const offset of [-3.07,-1.842,-.614,.614,1.842,3.07]){
      for(const u of [-10.27+offset,-.57+offset])
        sight?.(...foyer(u,28.91),y+1.428,...foyer(u,26.957));
      sight?.(20.21+offset,-23.672,y+1.411,20.21+offset,-25.622);
      sight?.(31.87+offset,25.274,y+1.411,31.87+offset,27.221);
    }
    // Check the closing jambs past the transparent sidelights. The
    // transom rails used to end without an upright on either side.
    for(const k of [-4.572,4.572]){
      sight?.(20.21+k,-23.672,y+.994,20.21+k,-25.543,.006);
      sight?.(31.87+k,25.274,y+.994,31.87+k,27.142,.006);
    }
    for(const [u,v,h] of [[20.21,-23.91,y],[31.87,25.82,y],[21.41,-5.5,-2.4],[66.18,9.16,y]]){
      floor?.(u,v,h,Infinity);
      roof?.(u,v,h,.055,h+1.59);
    }
    for(let k of [-1,1]){
      wall(20.21+k*6.738,-22.66,1.72,true);
      walk(path([20.21+k*3.75,-24.881],[20.21+k*5.13,-21.71]));
    }
    roof?.(20.21,-22.61,9.937,.011);
    // The wash under each hood falls on the white tile band.
    // Check from inside the lower court so the parapet cannot
    // hide a missing lamp or a misplaced texture sample.
    for(const u of [15.31,17.76,23.06,25.51]){
      roof?.(u,-12.91,.244,.006,.38);
      if(nightAt){
        const [r,g,b]=nightAt(u,-12.37,-.684,u,-13.149,.006);
        assert.ok(r>68&&r>g&&g>b,'warm wash over the outdoor stage');
      }
    }
    // The two gallery roofs carry the inner row of colonnade posts.
    // Cross the shaft above each roof, below the walk's upper beam.
    for(const [v,h] of [[-17.476,10.053],[-10.064,5.363]]){
      wall(49.478,v,h+.672,true);
      wall(50.332,v,h+.672,false);
      roof?.(49.478,v,12.204,.015);
      roof?.(49.478,v,h+.436,.015,h+.658);
    }
    // The tree beds keep a straight path on either side. A camera
    // above the coping must still see the trunk as a solid obstacle.
    for(const [u,v] of [[-7.461,1.14],[.986,-3.18],[10.846,23.256],[66.712,-2.753]]){
      wall(u,v,y+1.76,true);
      wall(u+1.947,v,y+.55,false);
    }
    // Both rows of columns interrupt the east-west line. Walk around
    // them, keeping the fascia and the pier beside the foyer solid.
    walk(path([71.79,19.52],[61.063,19.52],[59.463,20.84],[47.465,20.84],[45.89,19.52],[35.75,19.52]));
    walk(path(foyer(11.8,30.45),foyer(17.5,30.45),[-9.47,-16.49],[-1.56,-18.65],[3.615,-18.28],[3.615,16.74]));
    for(const [u,v] of [[49.478,4.76],[57.617,12.172],[9.62,-8.11],[31.511,-1.76],
      [49.478,19.52],[57.617,19.52],[-16.86,-9.05]])
      wall(u,v,y+.555,true);
  }
});
