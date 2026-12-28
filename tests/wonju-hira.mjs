import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {toWorld} from '../scripts/lib/modern-kit.mjs';
import {Vector3} from 'three';
import {landmarkSight} from './helpers/landmark-sight.mjs';
import {checkCivic} from './helpers/civic-landmark.mjs';

// The south roof extends more than 200 m beyond the entry. Check
// the full length and the surviving gardens on both banks.
const {origin}=JSON.parse(readFileSync('public/chunks/manifest.json'));
const clear=JSON.parse(readFileSync('public/data/landmark-tree-clear.json')).circles
  .filter(c=>c[3]?.includes('건강보험심사평가원 본원'));
assert.equal(clear.length,6);
assert.equal(new Set(clear.map(c=>c[3])).size,6);
function covered(u,v){
  const [a,b]=toWorld(u,v,-.15572);
  return clear.some(([lat,lon,r])=>Math.hypot((lon-origin.lon)*origin.kx-88471-a,
    (origin.lat-lat)*origin.kz-27078-b)<r);
}
for(const [u,v] of [[58.14,211.51],[58.63,220.59],[55.97,211.21],[59.04,199.13],
  [56.39,214.24],[61.18,222.72],[64.07,188.86],[65.84,199.49],[68.62,211.95],
  [62.87,187.98],[74.53,187.3],[73.1,194.75],[75.59,186.46],[65,199.43],
  [67.2,207.05],[73.41,198.36],[73.36,208.88],[77.14,208.67],[78.18,207.59],
  [76.24,195.75],[63.24,209.67],[77.18,211.98],[72.13,218.95],[78.8,216.3]])
  assert.ok(covered(u,v),'unprotected roof edge at '+[u,v]);
for(const [u,v] of [[-119,46.2],[-121.6,43.2],[-120.6,38.7],[53.3,223.4],[81.13,217.19]])
  assert.ok(!covered(u,v),'neighbouring garden at '+[u,v]);

const site=JSON.parse(readFileSync('public/data/world-static.json')).heroLandmarks
  .find(e=>e.id==='wonju-hira');
assert.ok(site.excludeYards && site.preserveRelief);
assert.deepEqual(site.yardFootprints.map(b=>[b.tx,b.tz,b.pts.length/2]),
  [[176,54,15],[176,54,15],[177,54,14]],'keep the three mapped footprints for yard layout');

await checkCivic({
  id:'wonju-hira',x:88471,z:27078,ry:-.15572,h:125,dem:180.12,excludeYards:true,
  entry:[10.4,17.45],fallback:182.486,hidden:[14,15,15],clearance:19.02,pathClearance:47.05,meshClearance:19.02,
  clearWalk:[[10.44,17.47],[12.81,17.47],[15.18,17.47],[12.81,23.9]],
  check({wall,roof,walk,sight}){
    if(sight){
      // Trace the outer lip where the seven-storey wall and two-storey
      // podium run along the same angled and rounded edges.
      const rim=[[59.86,114],[79.89,138.98],[80.62,142.57],[80.23,144.81],
        [78.52,146.93],[66.26,154.47]];
      for(let i=1;i<rim.length;i++){
        const [u,v]=rim[i-1],[x,z]=rim[i];
        const L=Math.hypot(x-u,z-v),dx=(z-v)/L,dz=(u-x)/L;
        for(const f of [.15,.5,.85]){
          const a=u+f*(x-u),b=v+f*(z-v);
          sight(a+dx,b+dz,21.85,a+.16*dx,b+.16*dz,.006);
        }
      }
      for(let j=0;j<3;j++){
        for(const d of [-.124,.124]){
          const v=-14.22+j*1.124+d;
          for(const y of [8.64,9.26])sight(-16.233,v-.076,y,-16.233,v-.021,.005);
        }
      }
      for(const u of [10.44,12.81,15.18]){
        for(const side of [-1,1]){
          const x=u+.29*side;
          sight(x,18,1.731,x,17.176,.005);
          sight(x-.119,17.09,2.37,x-.022,17.09,.005);
        }
      }
    }
    // Three clear approaches under the link. The two outer lines pass
    // inside the paired supports and converge on the doors.
    const axis=v=>16.32-(v-36)*.073;
    for(const k of [-1,0,1]){
      const path=[[12.81+2.37*k,17.47,.76],[12.81+1.13*k,24.6,.76]];
      for(const [v,y] of [[35.82,.84],[52,.78],[74,2.166],[82.8,1.2596]])
        path.push([axis(v)+k*1.2,v,y]);
      walk(path);
      const steps=Array.from({length:9},(_,i)=>83.19+.38*i);
      walk([82.8,...steps].map(v=>[axis(v)+k*1.2,v]),
        (_,v)=>v<83?1.239+(83-v)*.103:1.088-.151*Math.floor((v-83)/.38));
      for(const [i,v] of steps.entries())roof?.(axis(v)+k*1.2,v,1.088-.151*i,.032,3);
    }
    walk([[-16.87,-13.15,7.69906],[-29,-12.54,8.34],[-56,-10.72,9.28],
      [-72,-10.23,9.69],[-85.8,-9.77,8.172]]);
    // The western staircase reaches the low offline terrain. Include
    // each landing and the join between pavement and first riser.
    const west=[[-85.8,-9.76]];
    for(let f=0;f<5;f++){
      for(let j=0;j<14;j++){
        const u=-86-5.84*f-.32*(j+.5);
        west.push([u,-9.76]);
        roof?.(u,-9.76,8.003-2.058*f-.147*j,.031);
      }
      if(f<4)west.push([-91.16-5.84*f,-9.76]);
    }
    west.push([-114.31,-9.76]);
    walk(west,u=>{
      const s=-86-u,f=Math.floor(s/5.84);
      if(s<0)return 8.15-.11*s;
      if(s>27.84)return -2.14-.18*(s-27.84);
      return 8.15-2.058*f-.147*Math.min(14,1+Math.floor((s-5.84*f)/.32));
    });
    wall(-87,-14.56,8.48,true);
    wall(-16,-13,9.24,true);
    wall(-19,-13,11.88,false);
    wall(-19,-13,12.28,true);
    wall(12.81,16.89,2.1,true);
    wall(12.81,19.24,2.1,false);
    wall(12.81,19.24,6.78,true);
    wall(13.12,22.05,6.32,true);
    wall(13.12,22.05,6.11,false);
    wall(25.3,32.66,3.8,true);
    for(const v of [49.6,63.38,77.16]){
      wall(axis(v),v,3.73,false);
      wall(axis(v)+3.74,v,3.73,true);
      wall(axis(v),v,11.35+(v-36)*.0875,true);
    }
    wall(30,0,91,true);
    wall(-36,4,20,true);
    wall(-29,138,34,false);
    wall(40,152,43,true);
    wall(54,119,10,true);
    wall(-9,56,11,false);
    // The narrowest part of the court should expose the connecting
    // roof instead of crossing the two higher eaves.
    for(const u of [-15,-14,-13]){
      wall(u,-13.19,23.12,false);
      wall(u,-12.02,23.12,true);
      wall(u,-14.31,23.12,true);
      roof?.(u,-13.19,22.53,.04);
    }
    roof?.(-39,-11.86,8.69,.08);
    roof?.(28,-7,117.79,.13);
    roof?.(19,154,54.33,.2);
    roof?.(44,103,52.02,.07);
    roof?.(1.42,114.95,22.97,.24);
    roof?.(-15.54,110.01,22.97,.24);
    roof?.(axis(60),60,15.78,.06);
  },
});

// The entrance ceiling stays upstairs. Trace the light strip and
// the adjacent soffit from below, through the same space as the walk.
const {finish}=await landmarkSight('wonju-hira');
for(const x of [9.69,13.61,17.53,23.41]){
  for(const v of [18.84,26.02,33.2]){
    finish(new Vector3(x,5.74,v),new Vector3(x,6.292,v),'light at '+[x,v]);
    finish(new Vector3(x+.49,5.74,v),new Vector3(x+.49,6.255,v),'slat at '+[x,v]);
  }
}

// Four separate spans climb towards the second building. Look up
// from the walk for a pair of light fittings on each one.
for(let i=0;i<4;i++){
  const v=35.82+13.78*i+3.445,u=16.32-(v-36)*.073;
  const h=9.04+(v-36)*.0875;
  for(const d of [-1.97,1.97]){
    finish(new Vector3(u+d,h-1,v),new Vector3(u+d,h-.145,v),'link lamp at '+[u+d,v]);
  }
}
// On the shorter southern stair the first and last marks must be
// visible from above. The centre of each step is left clear.
for(const j of [0,8]){
  const v=83+j*.38+.261,u=16.32-(v-36)*.073,y=1.239-(j+1)*.151;
  for(const d of [-2.01,2.01]){
    finish(new Vector3(u+d,y+.5,v),new Vector3(u+d,y+.017,v),'landing cue at '+[u+d,v]);
  }
}

// The tread is hidden on the ascent. Trace the face of the small
// recessed light on either side, looking upslope from the next step.
for(let flight=0;flight<5;flight++)for(let j=0;j<14;j++){
  const u=-86-flight*5.84-j*.32,y=8.15-(flight*14+j)*.147-.071;
  for(const d of [-4.28,4.28]){
    const v=-9.76+d;
    finish(new Vector3(u-.236,y,v),new Vector3(u-.027,y,v),'west riser light at '+[u,v]);
  }
}
for(let j=0;j<9;j++){
  const v=83+j*.38+.027,u=16.32-(v-36)*.073,y=1.239-j*.151-.071;
  for(const d of [-2.01,2.01]){
    finish(new Vector3(u+d,y,v+.2),new Vector3(u+d,y,v),'south riser light at '+[u+d,v]);
  }
}
