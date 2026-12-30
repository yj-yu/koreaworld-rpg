import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createKoreaTiles} from '../scripts/lib/korea-tiles.mjs';
import {heroLandmarkExclusion} from '../src/districts.js';
import {checkCivic} from './helpers/civic-landmark.mjs';

const x=63349,z=291339,ry=-.0184;
const {pads}=JSON.parse(readFileSync('public/data/korea-atlas.json')).cfg;
const reference=3817;
const rows=pads.filter(([i,j])=>i===63&&j===291);
const hall=rows.filter(([, ,q])=>q===reference);
assert.equal(hall.length,1,'one grading plan for Gwangyang City Hall');
const [[,,q,cells,needsDem,,,level]]=hall;
assert.ok(needsDem&&level===25.4);
const tiles=createKoreaTiles('.');
tiles.around(x,z);
const roads=tiles.segsNear(x,z,220);
assert.ok(roads.length);
const occupied=new Set();
for(const row of rows){
  if(row===hall[0])continue;
  occupied.add(row[2]);
  for(const [n]of row[3])occupied.add(row[2]+n);
}
const grade=new Map();
for(const [d,h]of cells){
  const k=q+d;
  assert.ok(!occupied.has(k)&&!grade.has(k)&&Number.isInteger(h));
  assert.ok(k%105>=6&&k%105<99&&k>=6*105&&k<99*105);
  const u=63000+10*(k%105-2),v=291000+10*(Math.floor(k/105)-2);
  for(const [a,b,c,f,w]of roads)
    assert.ok(tiles.segP(u,v,a,b,c,f)[0]>w+10,'slope reaches a street');
  grade.set(k,h);
}
assert.equal(grade.size,149);
for(const d of [0,-1,-105,-106])assert.equal(grade.get(q+d),0);
assert.ok(!grade.has(q+841)&&!grade.has(q-311),'leave the gate buildings on their own ground');

// Sample the mapped fence runs on both sides of the forecourt. Allow
// for the 3 cm half width and the furthest point between samples.
const {origin}=JSON.parse(readFileSync('public/chunks/manifest.json'));
const {heroLandmarks}=JSON.parse(readFileSync('public/data/world-static.json'));
const site=heroLandmarks.find(p=>p.id==='gwangyang-city-hall');
assert.ok(site.groundsByOutline);
// The old hall's 47.5 m side puts both ends halfway between codec
// ticks. Rounding world coordinates moved the entire row by 10 cm.
const former=site.yardFootprints.find(b=>b.h===14.5);
assert.deepEqual(former,{tx:126,tz:582,h:14.5,pts:[
  63313.2,291311.5,63385.7,291311.5,63385.7,291359,63313.2,291359,
]},'Gwangyang parking reference in the original chunk');
const {poly}=heroLandmarkExclusion(site,lon=>(lon-origin.lon)*origin.kx,lat=>(origin.lat-lat)*origin.kz);
function outside(a,b,gap){
  assert.ok(!tiles.pip(a,b,poly),'fence or rack inside the forecourt');
  for(let i=0,j=poly.length-2;i<poly.length;j=i,i+=2)
    assert.ok(tiles.segP(a,b,poly[j],poly[j+1],poly[i],poly[i+1])[0]>gap,'forecourt clearance');
}
outside(63424.9,291420.4,9.5);
for(const run of [
  [[63283.4,291432.7],[63283.7,291400.1],[63283.9,291367.5]],
  [[63283.4,291350.8],[63283.8,291321.7],[63284.2,291292.5]],
  [[63415.3,291289.3],[63415.8,291321.1],[63416.5,291356.9],
    [63417.1,291392.6],[63417.7,291428.4],[63417.8,291435.1]]
]){
  for(let j=1;j<run.length;j++){
    const [a,b]=run[j-1],[c,d]=run[j];
    const n=Math.ceil(Math.hypot(c-a,d-b)/.1);
    for(let i=0;i<=n;i++)outside(a+(c-a)*i/n,b+(d-b)*i/n,2.08);
  }
}

const deck=.937;
const road=v=>-.318-.029*(v-37.663);
await checkCivic({
  id:'gwangyang-city-hall',x,z,ry,h:27.356,dem:25.4,fallback:34.13,
  hidden:[4,4],clearance:5.5,pathClearance:3.4,meshClearance:3.4,excludeYards:true,
  clearWalk:[[.719,15.531,'본관 현관'],[-53.631,14.961,'서관 현관'],
    [46.176,14.519,'동관 현관'],[.719,37.522,'차양 앞'],[-5.489,52.363,'회차로']],
  check({wall,walk,roof,sight,nightBelow}){
    if(nightBelow){
      // The two rows of lights continue over both paving joints.
      // Beyond the last pair, follow the slope down to the drop-off.
      const lit=(u,v)=>{
        const y=v<=32.036?deck:deck+(-.159-deck)*(v-32.036)/4.586;
        const [r,g,b]=nightBelow(u,v,y,.008,y+.293);
        assert.ok(r>g&&g>b&&b>6,'warm entrance paving at '+[u,v]);
        return r;
      };
      for(const u of [-.949,2.387]){
        roof(u,10.72,deck+.023,.007,deck+.293);
        roof(u,11.138,deck+.014,.007,deck+.293);
        for(const v of [11.411,17.291,21.973,22.242,27.214,31.702,32.318])lit(u,v);
        assert.ok(lit(u,21.702)>lit(.719,21.702)+21);
        assert.ok(lit(u,32.446)>lit(u,34.318)+21);
      }
    }
    for(const [u,v,n,w]of [[.719,9.569,6,5.619],[-53.631,12.857,4,3.791],[46.176,12.346,4,3.819]]){
      for(let i=0;i<n;i++){
        const a=u+(i+.5-n/2)*w/n;
        sight?.(a,v+2.138,deck+1.595,a,v+.087);
        wall(a,v-.102,deck+1.596,true);
        walk([[a,v+4.683,deck],[a,v+.68,deck]]);
      }
    }
    for(const u of [-2.402,3.84])wall(u,31.893,2.29,true);
    wall(.719,26.329,2.75,false);
    wall(.719,26.329,5.849,true);
    wall(.719,50.491,1.16,true);
    // Travel out of the centre doors and down the steps to the lane.
    walk([[.719,10.258,deck],[.719,32.036,deck],[.719,36.622,-.159],
      [.719,37.448,-.159],[.719,37.663,-.318],[.719,42.516,road(42.516)]]);
    walk([[-53.631,17.329,deck],[-53.631,24.885,deck],[-31.617,24.885,deck]]);
    walk([[46.176,17.321,deck],[46.176,24.835,deck],[30.398,24.835,deck]]);
    // The two ways around the pine rejoin at the south approach.
    for(const side of [-1,1]){
      const axis=.719,u=axis+side*7.352;
      const route=[[axis,42.516],[u,44.627],[u,55.712],[axis,59.034],[axis,64.819]];
      walk(route.map(([x,v])=>[x,v,road(v)]));
    }
    walk([[-53.631,40.611,road(40.611)],[46.176,40.611,road(40.611)]]);
    roof?.(.719,23.567,5.934,.026);
    roof?.(13.264,1.352,24.596,.04);
    roof?.(-16.578,11.812,20.96,.044);
    roof?.(.123,-13.716,24.574,.022);
  }
});
