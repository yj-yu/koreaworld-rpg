import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {toLocal} from '../scripts/lib/modern-kit.mjs';
import {createKoreaTiles} from '../scripts/lib/korea-tiles.mjs';
import {checkCivic} from './helpers/civic-landmark.mjs';

const x=190503,z=266250,ry=.557,deck=.638;
const entrance=toLocal(-3,0,ry);
const atlas=JSON.parse(readFileSync('public/data/korea-atlas.json'));
const tile=atlas.cfg.pads.filter(([a,d])=>a===190&&d===266);
const datum=27*105+52;
const own=tile.filter(([,,ref])=>ref===datum);
assert.equal(own.length,1);
const cells=own[0][3];
assert.ok(cells.length>50);
// One paint sample from each parking row beside the site. Changing
// any of the four corners of its 10 m cell can tip a five-metre stripe
// into the ground even when both ends still clear the paving.
const stripes=[
  [190432.313,266237.812],[190462.696,266284.844],[190471.761,266298.264],
  [190483.376,266317.114],[190519.824,266181.287],[190569.133,266261.056]
];
const occupied=new Set();
for(const [,,ref,changes]of tile){
  if(ref===datum)continue;
  occupied.add(ref);
  for(const [offset]of changes)occupied.add(ref+offset);
}

// APEC-ro separates the museum from the exhibition centre. Do not
// edit a road triangle or any vertex used to seat a neighbouring hall.
const K=createKoreaTiles('.');
K.around(x,z);
const roads=K.segsNear(x,z,157);
assert.ok(roads.length);
for(const [offset]of [[0],...cells]){
  const i=datum+offset;
  assert.ok(!occupied.has(i),'overlapping tile correction');
  occupied.add(i);
  const X=190000+(i%105-2)*10,Z=266000+(Math.floor(i/105)-2)*10;
  for(const [px,pz]of stripes)
    assert.ok(Math.max(Math.abs(X-px),Math.abs(Z-pz))>=10,'parking stripe reached at '+[px,pz]);
  for(const [a,b,p,q,w]of roads)
    assert.ok(K.segP(X,Z,a,b,p,q)[0]>w+Math.SQRT2*10,'road reached at '+[X,Z]);
}

await checkCivic({
  id:'busan-museum-of-art',x,z,ry,h:22.674,dem:5.6,fallback:20.7,
  entry:entrance,hidden:[4,15],excludeYards:true,clearance:22,
  pathClearance:8,meshClearance:8,
  clearWalk:[[-11.81,-41.689,'주 출입구'],[-22.605,-.622,'조각공원'],
    [23.625,-2.531,'마당'],[7.549,49.121,'계단실']],
  check({wall,walk,roof,sight,nightAt}){
    const path=points=>walk(points.map(([u,v])=>[u,v,deck]));
    for(const u of [-13.059,-11.508,-9.958,-8.407,-3.932,-2.374,-.816,.742]){
      path([[u,-50.242],[u,-46.877],[u,-40.463]]);
      wall(u,-39.628,deck+1.443,true);
      wall(u,-40.442,deck+1.443,false);
      sight?.(u,-43.198,deck+1.643,u,-39.711);
    }
    for(const v of [-1.356,.206,1.775,3.337]){
      path([[-32.675,v],[-19.485,v]]);
      wall(-18.511,v,deck+1.633,true);
      wall(-19.493,v,deck+1.633,false);
    }
    for(const v of [-3.621,-2.032,-.421,1.168]){
      path([[31.218,v],[19.118,v]]);
      wall(18.159,v,deck+1.633,true);
      wall(19.092,v,deck+1.633,false);
    }

    // Walk both sides of the handrail opening from the sloping apron,
    // then follow the outside of the benches to the two side doors.
    for(const u of [-13.059,.742])
      walk([[u,-68.23,-4.726],[u,-59.719,-.611],[u,-50.603,deck],[u,-40.462,deck]]);
    path([[-31.238,-24.23],[-31.238,14.175],[-31.238,1.713],[-19.526,1.713]]);
    path([[30.218,-23.648],[30.218,15.809],[30.218,-2.167],[19.166,-2.167]]);
    for(const u of [-15.166,3.137])wall(u,-56.926,.292,true);

    // Approach all three sides without crossing a support. The service
    // stair faces away from the main door and extends past the last bay.
    for(const u of [-22.381,21.118]){
      path([[-10.748,-46.719],[u,-46.719],[u,-26.754],[u,1.127],[u,44.752]]);
      wall(u,-35.482,deck+1.486,false);
      wall(u,-35.482,deck+8.291,true);
    }
    wall(9.108,52.64,deck+1.614,true);
    wall(9.108,53.638,deck+1.614,false);
    for(const [u,v]of [[-6.173,-41.36],[-26.823,-16.364],[25.929,-6.056],[-24.616,32.298]])
      wall(u,v,deck+1.586,true);

    // Check all four folded roofs and the front face of every bright
    // strip. A box of the correct height would miss all eight slopes.
    for(const [v,w]of [[-41.829,-28.658],[-17.179,-5.241],[6.717,17.893],[31.483,41.459]]){
      for(const t of [.178,.479,.683]){
        const h=22.674-2.296*(1-Math.abs(2*t-1));
        roof?.(1.088,v+(w-v)*t,h,.022);
      }
    }
    for(let i=0;i<5;i++)sight?.(-5.314,-56.416,6.543+i*3.049,-5.314,-48.275);
    // Look just outside the structural corners. Both faces of the
    // luminous screen and the opaque rails should turn the corner.
    if(nightAt)for(const [x,side]of [[-18.259,-1],[26.11,1]]){
      const u=x+side*.019;
      const corner=nightAt(u,-50,12.641,u,-48.275);
      const edge=nightAt(x+side*.782,-48.258,6.543,x+side*.037,-48.258);
      assert.ok(Math.min(...corner,...edge)>145,'unlit return on the APEC-ro screen');
      sight(x+side*.126,-50,8.057,x+side*.126,-48.434);
      sight(x+side*.782,-48.357,17.205,x+side*.196,-48.357);
    }
    // The nameplate stays inside the solid pier between the two windows.
    for(const u of [5.637,10.917])sight?.(u,-42.51,2.789,u,-39.807);
    for(const [u,y]of [[10.757,2.997],[6.029,3.063]])sight?.(u,-42.51,y,u,-39.868);
    // Two wide panels and two smaller ones stand proud of the stone.
    // The joint between the lower pair stays open to the backing wall.
    for(const [x,y]of [[-23.5,18],[-23.5,14],[-25.4,11],[-21.2,11]])
      sight?.(x,-44.1,y,x,-42.008);
    sight?.(-23.3,-44.1,11,-23.3,-41.85);
    roof?.(-10.282,-47.732,deck,.015,deck+1.641);
  }
});
