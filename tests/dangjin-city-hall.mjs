import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createKoreaTiles} from '../scripts/lib/korea-tiles.mjs';
import {heroLandmarkExclusion} from '../src/districts.js';
import {checkCivic} from './helpers/civic-landmark.mjs';

const x=-29302,z=75088,ry=Math.PI/2,deck=1.46;
const {pads}=JSON.parse(readFileSync('public/data/korea-atlas.json')).cfg;
const tiles=[74,75],all=pads.filter(([i,j])=>i===-30&&tiles.includes(j));
const here=all.filter(([,,q])=>q===101*105+72||q===3*105+72);
assert.equal(here.length,2);
assert.deepEqual(here.map(([,j])=>j).sort(),tiles);
const K=createKoreaTiles('.');
K.around(x,z);
const roads=K.segsNear(x,z,278);
assert.ok(roads.length);
// Two samples of padding on each side give the two tiles five
// common rows. A different height on either copy leaves a crack.
const levels=new Map(),used=new Set();
let shared=0;
for(const row of all){
  if(here.includes(row))continue;
  const [,j,q,cells]=row;
  used.add(j+':'+q);
  for(const [delta]of cells)used.add(j+':'+(q+delta));
}
for(const [,j,q,cells,needsDem,wet,sand,level]of here){
  assert.ok(needsDem&&level===43.6&&!wet.length&&!sand.length);
  assert.ok(cells.some(([d])=>!d));
  for(const [d,h]of cells){
    const n=q+d,key=j+':'+n;
    assert.ok(!used.has(key)&&Number.isInteger(h)&&n>=0&&n<105*105);
    used.add(key);
    const a=-30000+(n%105-2)*10,b=j*1000+(Math.floor(n/105)-2)*10;
    for(const [u,v,s,t,w]of roads)
      assert.ok(K.segP(a,b,u,v,s,t)[0]>w+Math.SQRT2*10,'changed road ground');
    const coord=a+','+b;
    if(levels.has(coord)){
      assert.ok(Math.abs(b-75000)<=20);
      assert.equal(levels.get(coord),h,'tile seam '+coord);
      shared++;
    }
    levels.set(coord,h);
  }
}
assert.equal(levels.size,473);
assert.equal(shared,89);
for(const [coord,h]of levels){
  const [a,b]=coord.split(',').map(Number);
  if(Math.abs(b-75000)<=20){
    const i=2+(a+30000)/10;
    for(const j of tiles)assert.ok(used.has(j+':'+((2+(b-j*1000)/10)*105+i)));
  }
  for(const k of [[a+10,b],[a,b+10]]){
    const n=levels.get(k.join(','));
    if(n!==undefined)assert.ok(Math.abs(n-h)<=37,'steep hillside at '+coord);
  }
}
for(const a of [-29310,-29300])for(const b of [75080,75090])
  assert.equal(levels.get(a+','+b),0,'ground at the marker');

// Keep the mapped toilet across the service lane when the surrounding
// grounds are made again. Its centre falls inside the search radius.
const {origin}=JSON.parse(readFileSync('public/chunks/manifest.json'));
const {heroLandmarks}=JSON.parse(readFileSync('public/data/world-static.json'));
const site=heroLandmarks.find(p=>p.id==='dangjin-city-hall');
assert.ok(site.groundsByOutline);
const {poly}=heroLandmarkExclusion(site,lon=>(lon-origin.lon)*origin.kx,lat=>(origin.lat-lat)*origin.kz);
const toilet=[-29404.4,75164.1];
assert.ok(Math.hypot(toilet[0]-x,toilet[1]-z)<site.exclusionRadius);
assert.ok(!K.pip(...toilet,poly));
for(let i=0,j=poly.length-2;i<poly.length;j=i,i+=2)
  assert.ok(K.segP(...toilet,poly[j],poly[j+1],poly[i],poly[i+1])[0]>46,'service lane clearance');

await checkCivic({
  id:'dangjin-city-hall',x,z,ry,h:47.619,dem:43.6,fallback:45.58,
  hidden:[15],clearance:47,pathClearance:40,meshClearance:40,excludeYards:true,
  clearWalk:[[-41.877,-6.379,'현관'],[-41.877,43.571,'남측 보도'],
    [15.74,-20.897,'통로'],[13.124,51.324,'의회 북측'],[-7.913,74.577,'의회 입구']],
  check({wall,walk,roof,sight,nightAt,nightBelow}){
    if(nightAt){
      // The blue council name descends beside the tall window.
      const letters=[[3.6975,14.1581],[3.682,12.5501],[3.6664,10.7409],
        [3.9491,9.109],[3.682,7.7584]];
      for(const [u,y]of letters){
        const [r,g,b]=nightAt(u,94,y,u,72.485);
        assert.ok(b>=192&&b>g&&g>r);
      }
      // Read two letters on either side of the fold at the top.
      for(const [u,v,y]of [[-11.2249,6.2255,39.9899],[-3.3179,8.784,39.9899],
        [5.6455,9.5828,39.605],[13.8181,7.7066,40.0517]]){
        const [r,g,b]=nightAt(u,59,y,u,v,.028);
        assert.ok(b>g&&g>r&&r>=200);
      }
      for(const [u,v]of [[-47.22,-2.51],[-36.539,-4.68],[-7.913,71.73],[-5.28,72.29]]){
        const [r,g,b]=nightBelow(u,v,deck,.008,deck+.48);
        assert.ok(r>g&&g>b&&b>7,'warm light under canopy '+[u,v]);
      }
    }
    const main=-41.877,hall=-7.913;
    for(const sign of [-1.5,-.5,.5,1.5]){
      const u=main+sign*1.5585;
      walk([[u,79.385,.926],[u,34.249,.887],[u,12.953,deck],[u,-5.739,deck]]);
      wall(u,-6.507,deck+1.667,true);
      sight?.(u,.619,deck+1.536,u,-6.468);
      const a=hall+sign*1.5105;
      walk([[a,79.259,deck],[a,69.771,deck]]);
      wall(a,68.964,deck+1.642,true);
      sight?.(a,74.108,deck+1.613,a,69.049);
    }
    // Follow the paving past the lamp by the bend, both ways, then
    // enter the space under the raised chamber to reach the doors.
    for(const t of [-1.173,0,1.321]){
      const run=[[15.74+t,-18.73],[15.74+t,19.18],[16.325+t,29.661],
        [13.123+t,51.324],[11.241+t,61.84],[9.492+t,68.787],[7.741+t,73.763],
        [3.122,76.321+t],[hall,76.85+t],[hall,69.703]];
      walk(run.map(([u,v])=>[u,v,deck]));
    }
    for(const [u,v]of [[20.287,3.443],[22.944,-21.748],[71.458,-6.772],
      [main+5.38,.325],[hall-4.396,73.168],[7.227,63.153]])
      wall(u,v,deck+.594,true);
    wall(15.74,1.543,11.867,false);
    wall(15.74,1.543,14.177,true);
    wall(hall,71.347,5.889,true);
    wall(main,-2.61,5.992,true);
    roof?.(main,-2.812,6.167,.021,8.141);
    roof?.(main+.36,-2.812,6.099,.021,8.141);
    roof?.(hall,73.947,5.268,.023,7.444);
    roof?.(-10.162,51.781,18.014,.019);
    roof?.(9.611,-11.478,43.402,.024);
    roof?.(15.523,2.157,deck+.059,.019,8.076);
    // The shading fins step out with the curtain wall. The split in
    // the bar is visible above the court even at the widest floor.
    sight?.(9.78,26.88,29.2025,9.78,11.246,.043);
    for(const [u,v,y]of [[-83.355,-54.422,-16.366],[77.562,99.629,-2.034],
      [24.618,-32.391,.013],[-51.617,79.385,-.661]])
      roof?.(u,v,y,.025);
  }
});
