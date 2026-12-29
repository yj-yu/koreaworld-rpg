import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {TILE,decodeTile,tileName,tileOf} from '../public/grounds/format.js';
import {decode} from '../public/grounds/plots/format.js';
import {createElsewhere} from '../scripts/lib/grounds/barriers/elsewhere.mjs';
import {checkCivic} from './helpers/civic-landmark.mjs';

// The main and small halls surround a garden. The original circle
// would erase a bench, a pergola and the pavement beyond the plaza.
const reserved=createElsewhere();
assert.equal(reserved(-23949.8,178172.1),'landmark','bench on the plaza');
assert.equal(reserved(-23993.7,178144.6),null,'bench in the outer garden');
assert.equal(reserved(-23900.5,178200.5),null,'garden pergola');
assert.equal(reserved(-24028.4,178119.5),null,'pavement beside the street');

// Check the generated tile too. Rejecting a whole garden at its
// centre loses the outer seats even if the point checks above pass.
const tx=tileOf(-23928),tz=tileOf(178106);
const file=tileName('plots',tx,tz);
const garden=decodeTile(readFileSync('public/data/grounds/'+file)).map(
  row=>decode(row,tx*TILE+row[0]/10,tz*TILE+row[1]/10));
function present(kind,x,z){
  return garden.some(p=>p.kind===kind&&Math.hypot(x-p.x,z-p.z)<.2);
}
assert.ok(present('bench',-23993.7,178144.6),'outer seat is still drawn');
assert.ok(present('pergola',-23900.5,178200.5),'pergola is still drawn');
assert.ok(!present('bench',-23949.8,178172.1),'no seat on the plaza');

// Removing the lawn under the apron uncovered a parking space at
// (-23988.19, 178154.52). The eastern stripe crossed the surviving
// bushes. Check the 3 m probe of the 2 m yard cell at its near end.
assert.ok(present('shrubs',-23986.6,178152.5),'shrubs beside the apron');
assert.ok(present('shrubs',-23988.8,178150.6),'next row of shrubs');
for(const p of garden){
  if(Math.hypot(p.x+23928,p.z-178106)<104)
    assert.notEqual(reserved(p.x,p.z),'landmark','plot on a modelled surface at '+p.k);
}

await checkCivic({
  id:'gunsan-arts-center',x:-23928,z:178106,ry:-1.105,h:32.614,dem:20.74,
  entry:[-15.6,46.51],fallback:20.17,hidden:[4,5,9,14],excludeYards:true,
  // Clip the stripe across the shrubs, two left by the old lawn
  // and five dividers along the side walls. Keep the next row.
  parkingCells:{
    clip:[[-23987,178153],[-23989,178151],[-23975,178177],[-23957,178065],
      [-23985,178071],[-23977,178075],[-23881,178075],[-23871,178117]],
    keep:[[-23983,178159],[-23955,178061],[-23983,178073],[-23975,178071],[-23873,178105],[-23873,178121]],
  },
  clearance:15,pathClearance:3,meshClearance:3,
  clearWalk:[[-15.6,47.521],[-8.85,53.571],[-22.253,54.613]],
  check({wall,walk,roof,sight}){
    for(const [u,v] of [[-21.972,46.51],[-15.6,46.51],[-9.228,46.51],[41.023,41.706],[46.845,41.706]]){
      for(const n of [-1.347,-.449,.449,1.347]){
        const x=u+n;
        wall(x,v+.094,1.68,true);
        wall(x,v+.785,1.68,false);
        walk([[x,v+.758,.744],[x,55.33,.744]]);
        if(!sight)continue;
        assert.ok(sight(x,v+3.925,1.996,x,v+.04).map,'door glass');
        assert.equal(sight(x,v+3.925,1.752,x,v+.122).map,null,'horizontal rail');
        roof(x,v+1.716,.744,.048,2.882);
      }
    }
    walk([[-22.24,53.172,.744],[12.65,53.172,.744],[46.383,53.172,.744]]);
    // The paving repeats across the plaza. At each change of material
    // the sloping surface must meet the tiles above it.
    for(const i of [1,5,10,14]){
      const u=-37.17+90.78*i/15;
      for(const v of [55.84,55.86,62.132,67.79]){
        const y=.744-3.314*Math.max(0,v-55.847)/12.57;
        roof?.(u,v,y,.038,1.17);
      }
    }
    // The pale wall catches a pool of light above the dark stone.
    if(sight){
      const u=-34.83-2.233*.612,v=46.612-38.172*.612;
      assert.equal(sight(u-2,v,3.112,u,v).map,null,'granite base');
      assert.ok(sight(u-2,v,16.091,u,v).map,'lit west wall');
    }
    // The two outer tracks used to clip the projecting corners on
    // opposite sides of the bridge. Exercise both on the way back up.
    for(const dx of [-1.831,0,1.781]){
      walk([[16.47+dx,54.779,.744],[16.47+dx,32.68,.744],
        [25.637+dx,23.24,-.769],[36.337+dx,7.11,-3.51],[44.376+dx,-9.39,-6.931]]);
    }
    const t=(61.172-55.847)/(68.417-55.847),west=-57.015,turn=-37.17;
    walk([[-50.114,61.172],[-43.114,61.172]],x=>{
      const r=(x-west)/(turn-west);
      return -1.564-1.006*t+2.308*Math.max(0,r-t);
    });
    // Follow the paving past the east wall on the way to the avenue.
    // The low end of this strip must tuck under the coarse terrain.
    walk([[54.271,48.193],[65.756,48.193]],u=>.744-5.521*(u-53.61)/13.803);
    roof?.(65.75,31.81,-4.112,.026,.144);
    wall(-5.31,6.99,12.97,true);
    wall(63.18,10.262,8.21,true);
    wall(16.363,33.31,2.533,false);
    wall(16.363,33.31,9.631,true);
    if(roof){
      roof(8.74,-13.59,32.614,.093);
      roof(59.384,14.086,23.717,.083);
      roof(16.371,33.338,.744,.07,4.2);
    }
  },
});
