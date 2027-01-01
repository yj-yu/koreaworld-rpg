import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {toLocal} from '../scripts/lib/modern-kit.mjs';
import {createKoreaTiles} from '../scripts/lib/korea-tiles.mjs';
import {heroLandmarkExclusion} from '../src/districts.js';
import {checkCivic} from './helpers/civic-landmark.mjs';

const x=66350,z=-34943,ry=-.8804;
const {pads}=JSON.parse(readFileSync('public/data/korea-atlas.json')).cfg;
const keys=new Set(['66,-35,877','66,-35,979','66,-35,980','66,-35,872']);
const rows=pads.filter(row=>keys.has(row.slice(0,3).join(',')));
assert.equal(rows.length,keys.size,'separate the hall, terrace slopes and apron');
const K=createKoreaTiles('.');
K.around(x,z);
const roads=K.segsNear(x,z,282);
assert.ok(roads.length);
const levels=new Set(),used=new Set();
for(const row of pads){
  if(rows.includes(row))continue;
  const [i,j,q,cells]=row;
  used.add([i,j,q].join(','));
  for(const [d]of cells)used.add([i,j,q+d].join(','));
}
for(const [i,j,q,cells,needsDem]of rows){
  assert.ok(needsDem===false);
  assert.equal(cells.some(([d])=>d===0),q!==872,'read the outer reference without moving it');
  for(const [d,h]of cells){
    const n=q+d,key=[i,j,n].join(',');
    assert.ok(!used.has(key)&&Number.isInteger(h)&&n>=0&&n<105*105,key);
    used.add(key);
    const a=i*1000+10*(n%105-2),b=j*1000+10*(Math.floor(n/105)-2);
    for(const [u,v,s,t,w]of roads)
      assert.ok(K.segP(a,b,u,v,s,t)[0]>w+10,'terrain near the road');
    assert.ok(n%105>=6&&n%105<99&&n>=6*105&&n<99*105,'outside the tile seam');
    levels.add(key);
  }
}
assert.equal(levels.size,52);

// Leave room for the gate east of the council drive and the bicycle
// rack north of the offices. Both lie inside the large search circle.
const {origin}=JSON.parse(readFileSync('public/chunks/manifest.json'));
const {heroLandmarks}=JSON.parse(readFileSync('public/data/world-static.json'));
const site=heroLandmarks.find(p=>p.id==='chuncheon-city-hall');
assert.ok(site.groundsByOutline);
const {poly}=heroLandmarkExclusion(site,lon=>(lon-origin.lon)*origin.kx,lat=>(origin.lat-lat)*origin.kz);
for(const [a,b,gap]of [[66369.9,-34870,3.7],[66422.5,-35019.6,3.75]]){
  assert.ok(!K.pip(a,b,poly),'fitting inside the hall grounds');
  for(let i=0,j=poly.length-2;i<poly.length;j=i,i+=2)
    assert.ok(K.segP(a,b,poly[j],poly[j+1],poly[i],poly[i+1])[0]>gap,'gate or rack clearance');
}

// Only the narrow grass joining the pavement can cross the old
// setback. Each face and its walking surface stay within it.
function clearance(pts){
  const local=pts.map(p=>toLocal(p[0],p[1],ry));
  const shoulder=local.every(([u,v])=>
    u>=-32.187&&u<=-30.525&&v>=33.545&&v<=57.93);
  return shoulder?2.55:3.4;
}
const deck=.812;
await checkCivic({
  id:'chuncheon-city-hall',x,z,ry,h:39.169,dem:105,fallback:89.3,
  hidden:[15],clearance:5.5,pathClearance:clearance,meshClearance:clearance,excludeYards:true,
  clearWalk:[[-2.328,31.412,'본관 현관'],[52.369,-14.755,'의회 현관'],
    [-18.757,76.038,'광장 기와지붕'],
    [-1.46,49.827,'잔디 마당'],[-2.622,64.865,'바닥 분수']],
  check({wall,walk,roof,nightBelow}){
    if(nightBelow){
      // A lantern hangs in each bay. Measure its reflection on the
      // level crossing, including the joint running under the roof.
      const light=(u,v)=>{
        const [r,g,b]=nightBelow(u,v,-.342,.012,.512);
        assert.ok(r>g&&g>b&&b>6,'lantern at '+[u,v]);
        return r;
      };
      const mid=light(-18.757,76.038);
      for(const u of [-20.2485,-17.2655]){
        const peak=light(u,76.038);
        assert.ok(peak>mid+25);
        for(const v of [73.766,78.702])assert.ok(peak>light(u,v)+43);
      }
      assert.ok(Math.abs(light(-17.916,76.038)-light(-17.845,76.038))<16);
    }
    wall(-10.829,38.832,1.672,true);
    wall(18.091,45.556,.401,true);
    wall(49.341,44.785,.562,true);
    roof?.(39.573,43.218,4.679-3.026*(43.218-35.241)/(60.389-35.241)-.014*(39.573-36.756),.032);
    wall(33.243,12.088,4.894,true);
    wall(33.243,12.088,2.455,false);
    walk([[31.332,24.093,deck],[31.332,-12.314,deck]]);
    wall(12.179,-4.618,21.548,true);
    wall(-2.278,2.449,21.417,false);
    wall(54.872,-29.728,11.836,true);
    // The diagonal from the main doors to the west sidewalk passes
    // the corner of the bench on the gently sloping grass strip.
    function verge(u){
      const v=35.263-(u+2.328)*20.05/29.618;
      return [u,v,deck-.278*(v-33.546)/4.286+.186*(u+17.881)/3.635];
    }
    walk([verge(-18.41),verge(-20.368)]);
    // Sample both sides of the new join. The first segment lies
    // inside the strip. The next continues onto the existing bank.
    for(const v of [37.832,42.118,46.404,50.69]){
      const h=-3.325-.0533*(v-45)+.00089*Math.min(0,v-45)**2;
      const toe=-3.184-(v-33.546)*.061;
      const inner=-.514-(v-33.546)*.107;
      const at=u=>u< -31.786?h-(u+32.186)*.021/.4:
        h-.021-(u+31.786)*.17/.572;
      const under=u=>toe+(u+30.526)*(inner-toe)/5.143;
      for(const u of [-32.12,-31.925,-31.251])roof?.(u,v,at(u),.018,at(u)+1.136);
      walk([[-32.12,v,at(-32.12)],[-31.786,v,h-.021],[-31.214,v,h-.191],
        [-30.526,v,toe],[-29.997,v,under(-29.997)]]);
    }
    for(const side of [-1,1])
      walk([[-2.328+side*4.478,32.476,deck],[-2.328+side*4.237,29.976,deck]]);
    walk([[-2.328,33.534,deck],[-2.328,29.911,deck]]);
    walk([[52.369,-6.235,deck],[52.369,-17.887,deck]]);
    walk([[31.342,26.242,deck],[31.342,-10.117,deck],[52.369,-10.117,deck]]);
    // The view of the threshold crosses the far lip of the fountain.
    walk([[-2.328,98.718,-3.743],[-2.328,91.003,-2.263],[-2.328,82.792,-1.563]]);
    walk([[-2.328,69.994,-.482],[-2.328,54.632,-.482]]);
    for(const u of [-16.217,12.438]){
      walk([[u,50.69,-.3],[u,33.546,deck]]);
    }
    // Walk through both bays, then across the central aisle. The
    // centre of the roof ridge stays well above the paving.
    wall(-18.757,74.283,1.2,true);
    wall(-18.757,76.038,1.2,false);
    wall(-18.757,76.038,3.337,true);
    roof?.(-18.763,76.029,5.167,.074);
    for(const u of [-20.17,-17.04])walk([[u,73.711,-.342],[u,78.776,-.342]]);
    // The diagonal from the west walk just clears the post beside
    // the entrance to the pavilion.
    const diagonal=v=>[-22.749+(92.841-v)*20.421/60.282,v,-.342];
    walk([diagonal(77.943),diagonal(73.589)]);
    walk([[-21.431,76.031,-.342],[-14.632,76.031,-.342]]);
    roof?.(-1.839,-2.113,deck+4.528,.047);
    roof?.(-.225,-18.711,39.169,.035);
  }
});
