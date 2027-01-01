import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createKoreaTiles} from '../scripts/lib/korea-tiles.mjs';
import {heroLandmarkExclusion} from '../src/districts.js';
import {sampleTri} from '../src/streamer.js';
import {checkCivic} from './helpers/civic-landmark.mjs';

const x=83094,z=24914,ry=.92445;
const {pads}=JSON.parse(readFileSync('public/data/korea-atlas.json')).cfg;
const keys=new Set(['82,24,9974','82,25,104','83,24,9776','83,25,326']);
const rows=pads.filter(row=>keys.has(row.slice(0,3).join(',')));
assert.equal(rows.length,keys.size,'the hillside spans four tiles');
const K=createKoreaTiles('.');
K.around(x,z);
const roads=K.segsNear(x,z,282);
assert.ok(roads.length);
const levels=new Map(),used=new Set();
for(const row of pads){
  if(rows.includes(row))continue;
  const [i,j,q,cells]=row;
  used.add([i,j,q].join(','));
  for(const [d]of cells)used.add([i,j,q+d].join(','));
}
for(const [i,j,q,cells,needsDem,wet,sand,y]of rows){
  assert.ok(needsDem&&y===174.6&&!wet.length&&!sand.length);
  assert.ok(cells.some(([d])=>d===0));
  for(const [d,h]of cells){
    const n=q+d,key=[i,j,n].join(',');
    assert.ok(!used.has(key)&&Number.isInteger(h)&&n>=0&&n<105*105,key);
    used.add(key);
    const a=i*1000+10*(n%105-2),b=j*1000+10*(Math.floor(n/105)-2);
    for(const [u,v,s,t,w]of roads)
      assert.ok(K.segP(a,b,u,v,s,t)[0]>w+21,'terrain near the road');
    const pt=a+','+b;
    if(levels.has(pt))assert.equal(levels.get(pt),h,'terrain seam '+pt);
    levels.set(pt,h);
  }
}
// The southwest sample lies on all four tiles. Check their two
// padding rows on both axes, even beyond the nominal tile boundary.
assert.equal(levels.size,233);
let shared=0;
for(const [pt,h]of levels){
  const [a,b]=pt.split(',').map(Number);
  let copies=0;
  for(const i of [82,83])for(const j of [24,25]){
    const u=(a-1000*i)/10+2,v=(b-1000*j)/10+2;
    if(u<0||u>104||v<0||v>104)continue;
    assert.ok(used.has([i,j,u+v*105].join(',')),'missing copy of '+pt);
    copies++;
  }
  shared+=copies-1;
  for(const near of [[a+10,b],[a,b+10]]){
    const t=levels.get(near.join(','));
    if(t!==undefined)assert.ok(Math.abs(h-t)<=36,'terrain step at '+pt);
  }
}
assert.equal(shared,71);
// The two park fountains straddle the terrain seam. The old straight
// apron covered both. Keep the full 4.8 m basins clear of the paving.
const {origin}=JSON.parse(readFileSync('public/chunks/manifest.json'));
const {heroLandmarks}=JSON.parse(readFileSync('public/data/world-static.json'));
const site=heroLandmarks.find(p=>p.id==='wonju-city-hall');
assert.ok(site.groundsByOutline);
const {poly}=heroLandmarkExclusion(site,lon=>(lon-origin.lon)*origin.kx,lat=>(origin.lat-lat)*origin.kz);
// Both rims cross a ten metre grid line. Sample the three adjacent
// cells with the same triangle split as the ground mesh.
const terrace=[];
for(const j of [24980,24990,25000,25010])for(const i of [83110,83120]){
  assert.ok(levels.has(i+','+j),'missing park terrace at '+[i,j]);
  terrace.push(levels.get(i+','+j)/10);
}
for(const [a,b]of [[83114.4,24991.9],[83116.2,24999.3]]){
  const rim=[];
  for(let i=0;i<64;i++){
    const t=i*Math.PI/32,u=a+2.4*Math.cos(t),v=b+2.4*Math.sin(t);
    assert.ok(!K.pip(u,v,poly),'fountain under theatre approach');
    rim.push(sampleTri(terrace,2,4,83110,24980,10,u,v));
  }
  assert.ok(Math.max(...rim)-Math.min(...rim)<.36,'slope across fountain at '+[a,b]);
}
for(const a of [83090,83100])for(const b of [24910,24920])
  assert.equal(levels.get(a+','+b),0,'flat origin');

const deck=1.874,main=18.143,theatre=-51.344;
await checkCivic({
  id:'wonju-city-hall',x,z,ry,h:55.875,dem:174.6,fallback:187.1,
  hidden:[4,4,4],clearance:35,pathClearance:13,meshClearance:13,excludeYards:true,
  clearWalk:[[main,25.115,'중앙 현관'],[main,39.438,'차양'],
    [theatre,32.251,'공연장 정문'],[-36.881,8.882,'백운아트홀']],
  check({wall,walk,roof,sight,floor,nightBelow}){
    if(nightBelow){
      // Two amber strips flank the cool glass roof. Check the drive
      // above and below both breaks of slope, then the theatre doors.
      const wash=(u,v,y)=>nightBelow(u,v,y,.009,y+.287);
      for(const [v,y]of [[24.841,deck],[26.685,deck],[26.926,deck],[31.221,deck],
        [34.0365,(deck+1.52)/2],[39.9685,(1.52+.167)/2]]){
        const [r,g,b]=wash(main,v,y);
        assert.ok(b>g&&g>r&&r>=9,'cool glass at '+v);
        for(const s of [-1,1]){
          const [x,z,w]=wash(main+s*5.912,v,y);
          assert.ok(x>z&&z>w&&x>r+32,'edge lamp at '+[s,v]);
        }
      }
      const warm=(u,v,h)=>{
        const [r,g,b]=wash(u,v,deck+h);
        assert.ok(r>g&&g>b&&b>7,'theatre light at '+[u,v]);
      };
      // Follow the two outer lamps past the urns at the door.
      for(const s of [-1,1])warm(theatre+s*7.085,30.756,0);
      for(const i of [-3,-1,1,3]){
        // Follow each of the inner four over the slats and tactile strip.
        const bay=11.479/8,n=Math.floor((i*1.49+5.7395)/bay);
        const a=theatre-5.7395+n*bay;
        const j=Math.max(0,Math.min(4,Math.floor((theatre+i*1.49-a)/bay*5)));
        warm(a+.135+bay*j/5,29.849,.033);
        warm(a+.237+bay*j/5,29.849,.022);
        warm(a+bay*.551,30.362,.046);
      }
    }
    wall(41.644,3.147,deck+31.224,true);
    wall(-49.501,19.755,deck+7.684,true);
    wall(28.646,22.561,deck+6.857,true);
    // Both entrances share the last level landing. The slopes from
    // the road are different, including the cross-tile one at the hall.
    for(const [axis,n,span,v,mid,base]of [
      [main,6,8.137,22.416,1.52,.167],
      [theatre,8,11.479,28.8773,.398,-1.905],
    ]){
      if(sight){
        const u=axis+2.41;
        const sign=sight(u,v+1.767,deck+3.567,u,v+.263);
        assert.ok(sign.emissiveMap,'light above the doors at '+axis);
      }
      for(let j=0;j<n;j++){
        const u=axis+((j+.5)/n-.5)*span;
        walk([[u,43.481,base],[u,36.456,mid],[u,31.617,deck],[u,v+.692,deck]]);
        wall(u,v-.204,deck+1.617,true);
        sight?.(u,v+2.329,deck+1.617,u,v+.049);
      }
    }
    // The route to City Hall runs along the face of the parapet.
    walk([[theatre,31.162,deck],[-33.483,31.162,deck]]);
    for(const k of [-1,1]){
      wall(main+k*5.912,41.115,1.541,true);
      wall(theatre+k*6.79,29.2093,deck+.823,true);
      // Turn from the last door towards the square beside the planter.
      wall(theatre+k*6.38,30.449,deck+.5,false);
      wall(theatre+k*7.355,29.979,deck+.5,true);
    }
    // The crossfall changes across the diagonal. Both paved triangles
    // must follow the surface underfoot, even after a change of ground.
    for(const [u,v,y]of [[-13.6,42.37,-.6582],[-6.87,38.18,.6818]]){
      floor?.(u,v,y);
      roof?.(u,v,y,.014,3.4);
    }
    // The two rows of trees frame a passage in front of the west wing.
    wall(-20.975,27.681,deck+1.341,true);
    walk([[-17.344,30.673,deck],[-17.344,17.218,deck]]);
    // The eastern gateway is open below the lintel. The little
    // square perforations look through to the original curtain wall.
    wall(74.909,36.204,deck+2.944,false);
    wall(74.909,36.204,deck+5.376,true);
    wall(77.643,35.921,deck+1.15,true);
    if(sight){
      const L=Math.hypot(40.124,10.662);
      for(const [s,t]of [[7.268,.043],[7.91,.643]]){
        const p=d=>[71.948-(40.124*s+10.662*d)/L,36.085+(40.124*d-10.662*s)/L];
        sight(...p(3.247),deck+.791,...p(t));
      }
    }
    roof?.(main+.542,35.611,deck+5.412,.03);
    roof?.(main+.644,29.514,deck,.04,5.431);
    roof?.(theatre+.744,32.172,deck+5.979,.026,12.883);
    roof?.(74.909,36.204,deck+5.973,.03);
    roof?.(35.752,4.122,deck+44.762,.034);
  }
});
