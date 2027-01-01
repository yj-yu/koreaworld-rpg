import assert from 'node:assert/strict';
import {checkCivic} from './helpers/civic-landmark.mjs';
import {readFileSync} from 'node:fs';
import {toWorld} from '../scripts/lib/modern-kit.mjs';

// The entrance clearing reaches the library drive but leaves most
// of the reading rooms outside it. Check both ends of each facade.
const ry=-.193;
const {origin}=JSON.parse(readFileSync('public/chunks/manifest.json'));
const circles=JSON.parse(readFileSync('public/data/landmark-tree-clear.json')).circles
  .filter(c=>c[3]?.includes('충남도서관'));
assert.equal(new Set(circles.map(c=>c[3])).size,circles.length);
function covered(u,v){
  const [a,b]=toWorld(u,v,ry);
  return circles.some(([lat,lon,r])=>Math.hypot((lon-origin.lon)*origin.kx+27212-a,
    (origin.lat-lat)*origin.kz-101029-b)<Math.min(60,r));
}
for(const p of [[-35.64,21.5],[-34.31,10.99],[-5,14.1],[10.38,14.02],
  [26.33,3.9],[36.61,3.03],[-59.31,-49.14],[-54.4,-27.31]]){
  assert.ok(covered(...p),'tree inside library at '+p);
}
for(let i=0;i<=100;i++){
  const t=i/100;
  assert.ok(covered(-36.4+75.23*t,22.46-.91*t),'park facade at '+i);
  assert.ok(covered(40.85-2.02*t,-21.85+43.4*t),'east facade at '+i);
}
for(const p of [[-42.3,8.8],[-44.2,21.9],[42.3,6.8],[45.9,-13.4],[0,29]]){
  assert.ok(!covered(...p),'keep the park trees at '+p);
}

await checkCivic({
  id:'hongseong-library',x:-27212,z:101029,ry,h:24.36,dem:40.81,
  excludeYards:true,entry:[1.2,-22.6],fallback:74.954,hidden:[4,6],clearance:40.9,pathClearance:54.9,meshClearance:40.9,
  clearWalk:[[-5.86,-22.51],[12.7,-39],[8.23,-72.7],[-5.54,-72.7],[-29.3,-22.95],[29.07,-53.06]],
  check({wall,floor,roof,walk,sight}){
    if(sight){
      // The metal stops at both ends of the book wall. On the park
      // side the west pane meets the opaque fin instead of covering it.
      for(const u of [-9.66,20.44]){
        const z=-22.622+.018916*u+1.12;
        assert.ok(sight(u,-25.4,8.604,u,z).map,'book wall at '+u);
      }
      assert.ok(!sight(-39,21.76,10.42,-35.98,21.76).map,'west corner fin');
      // Follow the narrowing strip of high windows up to its metal
      // closure. Aim through the middle of each opening and above it.
      for(let i=0;i<24;i++){
        const t=(i+.5)/28,u=-23.14+59.73*t,v=1.16+(22.46-72.99*.0121-1.16)*t;
        const sill=22.43-.000924*(36.59-u)*(86.7+u);
        assert.ok(sight(u,v+1.2,(sill+21.65)/2,u,v).map,'upper pane '+i);
        assert.ok(!sight(u,v+1.2,22.03,u,v).map,'fascia '+i);
      }
    }
    // Three doors share the same platform profile. Check every tread.
    for(const u of [-2.68,1.2,5.08]){
      const lane=[-23.22,-29,-39,-54,-63.91,...Array.from({length:15},(_,i)=>-64.24-i*.58)];
      walk(lane.map(v=>[u,v]),(_,v)=>{
        if(v>=-29)return .869;
        if(v>=-39)return .869+(v+29)*.0255;
        if(v>=-54)return .614+(v+39)*.086;
        if(v>=-64)return -.676+(v+54)*.1;
        return -1.828-.152*Math.floor((-64-v)/.58);
      });
      roof?.(u,-24.63,.869,.066,3);
      for(const [i,v] of lane.slice(5).entries())roof?.(u,v,-1.828-i*.152,.045);
    }
    walk([[1.2,-25.15,.869],[-5.86,-25.15,.869],[-18.67,-25.15,1.654],
      [-23.76,-25.15,1.654],[-23.76,-26.59,1.654]]);
    // Thread the gaps between the stone seats, including both flights
    // of stairs and the long intermediate landing.
    for(const u of [17.42,22.46,27.34]){
      const stair=[-36.8,-38.97];
      for(let i=0;i<26;i++){
        if(i===13)stair.push(-46.03);
        const v=-39.22-.475*i-(i<13?0:1.71);
        stair.push(v);
        roof?.(u,v,.46-.154*i,.05);
      }
      walk(stair.map(v=>[u,v]),(_,v)=>{
        if(v>-39)return .869+(v+29)*.0255;
        const d=-39-v;
        if(d>=6.175&&d<=7.885)return -1.388;
        return .46-.154*Math.floor((d-(d>7.885?1.71:0))/.475);
      });
    }
    wall(1.2,-22.32,2.24,true);
    wall(1.2,-23.64,4.43,false);
    wall(1.2,-23.64,5.91,true);
    wall(-23.76,-27.24,3.21,true);
    wall(-13.84,-25.13,3.74,false);
    wall(-13.84,-25.13,6.71,true);
    wall(-11.99,-42.8,3.34,true);
    wall(-8.73,-42.8,3.34,false);
    wall(-8.73,-42.8,6.7,true);
    wall(28.29,-49.76,-.25,false);
    wall(34.44,-50,1.43,true);
    wall(22.41,-34.3,2.24,true);
    wall(22.41,-32.1,2.24,false);
    wall(14.93,-38.24,1.13,true);
    roof?.(22.41,-34.38,3.77,.083);
    wall(35,-12,9.19,false);
    wall(35,-12,15.22,true);
    wall(-35.9,12,10.6,true);
    wall(-5.31,-64.07,-.94,true);
    wall(-5.31,-72.42,-1.61,false);
    roof?.(-30.12,-3.13,19.56,.063);
    roof?.(-39,-37,8.55,.27);
    roof?.(1.2,-24.14,6.09,.08);
    roof?.(-10.67,-10.33,24.36,.066);
    // Probe the centre bar and the grille behind it. A solid cap at
    // parapet height used to cover all eight fans.
    for(const u of [-12.93,-10.67,-8.41,-6.15])for(const v of [-10.33,-7.86]){
      roof?.(u+.095,v,24.28,.012);
      roof?.(u,v,24.35,.014);
    }
  },
});
