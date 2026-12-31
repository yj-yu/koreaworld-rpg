import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {decodeChunk} from '../src/chunk-format.js';
import {heroLandmarkExclusion,inHeroLandmarkExclusion} from '../src/districts.js';
import {isHiddenFootprint} from '../scripts/lib/carriageway-buildings.mjs';
import {checkCivic} from './helpers/civic-landmark.mjs';

const x=8296,z=7846,ry=-110.35*Math.PI/180;
const roads=[],buildings=[];
// The access loop reaches into the next chunk. Include service roads
// and footways at their decoded width, even where they cross a tile edge.
for(const tile of ['16_15','16_16']){
  const data=decodeChunk(readFileSync('public/chunks/c_'+tile+'.bin'));
  if(tile==='16_15'){
    for(const key of [31,32,33])assert.ok(isHiddenFootprint(data.buildings[key].pts));
    assert.ok(!isHiddenFootprint(data.buildings[30].pts),'neighbour next to Hall 2');
  }
  for(const {pts:P} of data.buildings){
    if(isHiddenFootprint(P))continue;
    const xs=P.filter((v,i)=>i%2===0),zs=P.filter((v,i)=>i%2===1);
    const x0=Math.min(...xs),x1=Math.max(...xs),z0=Math.min(...zs),z1=Math.max(...zs);
    if(x0<x+152&&x1>x-152&&z0<z+152&&z1>z-152)buildings.push({P,x0,z0,x1,z1});
  }
  for(const {pts,w} of data.roads){
    for(let i=2;i<pts.length;i+=2)roads.push([pts[i-2],pts[i-1],pts[i],pts[i+1],w/2]);
  }
}
// Shop pins used by the generic building renderer need a surviving
// facade. A pin inside the new landmark would float in the hall.
const {origin:o,chunks}=JSON.parse(readFileSync('public/chunks/manifest.json'));
const hall=JSON.parse(readFileSync('public/data/world-static.json')).heroLandmarks.find(b=>b.id==='setec');
const plot=heroLandmarkExclusion(hall,lon=>(lon-o.lon)*o.kx,lat=>(o.lat-lat)*o.kz);
const tile=chunks['16,15'];
const signs=JSON.parse(readFileSync('public/chunks/'+tile.sFile));
assert.ok(signs.length>0,'keep the other shops on the block');
assert.equal(signs.length,tile.s);
for(const [a,b]of signs)assert.ok(!inHeroLandmarkExclusion(plot,a,b),'shop sign inside SETEC');

await checkCivic({
  id:'setec',x,z,ry,h:18.24,dem:19.3,hidden:[],seoul:{roads,buildings},
  clearance:.71,pathClearance:.75,meshClearance:.46,
  clearWalk:[
    [6.567,32.839,'전시장 입구'],[-104,-12,'컨벤션센터 입구'],
    [-1.995,-43.166,'제2전시실 하역구'],
  ],
  check({wall,roof,walk,nightAt,sight}){
    // The former shells must leave both sides of the plaza open.
    for(const u of [6.567,13.713]){
      const edge=.038+Math.max(0,u-12)*.004;
      walk([[u,22.816,.105],[u,25.912,.105],[u,33.655,edge]]);
    }
    // Keep the front of all eight glass leaves visible. The
    // shop and the two return walls stand close to the outer pair.
    for(const center of [6.567,13.713])for(const dx of [-1.92525,-.64175,.64175,1.92525]){
      const u=center+dx;
      walk([[u,22.836,.105],[u,25.671,.105]]);
      sight?.(u,25.132,1.818,u,22.322);
    }
    // Walk the sloped aprons in the direction of the shutters,
    // including the triangular hall on the far side of the lane.
    function approach(x,z,r,u,h,end,length,offsets,glass){
      const c=Math.cos(r),s=Math.sin(r);
      for(const d of offsets){
        const pos=t=>[x+(u+d)*c+t*s,z+(u+d)*s-t*c];
        const point=t=>[...pos(t),h+(end-h)*(t+.037)/(length+.037)];
        walk([point(.85),point(length-.1)]);
        sight?.(...pos(length-.17),h+1.737,...pos(glass));
      }
    }
    approach(-94.56,-3.56,Math.atan2(-33.87,-31.34),14.707,-.492,-.569,3.219,
      [-1.94,-.647,.647,1.94],.33);
    const ends=[-2.412,0,2.412],deg=Math.PI/180;
    approach(-90.741,11.712,-43.65*deg,30,.025,-.159,4.041,ends,.182);
    approach(-8.995,-40.51,0,7,-.276,-.615,4.624,ends,.182);
    approach(72.599,-23.63,45.98*deg,10.87,-.059,-.203,2.634,ends,.182);
    // The shop projects into this side of the glazed entrance.
    // Pass in front of its end wall, then turn towards the doors.
    wall(1,26.51,1.7,true);
    walk([[-1.614,26.51,.1],[-1.614,31.43,.058],[3.249,31.43,.058],
      [3.249,26.51,.1],[21.893,26.51,.1]]);
    for(const u of [-3.418,23.698])wall(u,31.41,1.621,true);
    for(const [u,v]of [[-10.914,64.145],[27.945,57.965]]){
      wall(u+1.277,v-.497,.994,true);
      wall(u-2.598,v+1.381,1.953,true);
      wall(u,v+.75,2.288,false);
    }
    // The pines occupy four beds in the median. Both walking
    // lanes continue past all four, including the last narrow gap.
    for(const [u,v]of [[9.83,49.126],[9.436,60.984],[9.033,73.155],[8.583,86.743]]){
      wall(u,v,1.55,true);
      for(const a of [u-1.414,u+1.414]){
        wall(a,v,1.55,false);
        wall(a,v,.615,false);
      }
    }
    for(const u of [-9.312,25.446]){
      wall(u,46.564-.061*u,1.718,true);
      wall(u+.95,46.564-.061*u,1.718,false);
    }
    if(!roof)return;
    // Inspect the ridges, the separate meeting block and the
    // guidance strip as the GLB is actually drawn beneath the canopy.
    roof(-1.432,32.448,18.24,.033);
    roof(-49.58,16.425,12.637);
    roof(11.076,-18.82,12.263);
    roof(68.17,17.19,12.7);
    roof(-87.3,-27.85,14.101);
    for(const u of [6.567,13.713])roof(u,23.264,.124,.004,.64);
    const [r,g,b]=nightAt(10.14,36,16.517,10.14,33.503);
    assert.ok(r>g+62&&g>b+44,'lettering lit above the lobby');
  },
});
