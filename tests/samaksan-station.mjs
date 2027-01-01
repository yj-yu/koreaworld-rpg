// Uiamho station. Use the registered GLB, both index ranges, the keyboard
// driver and two 10 m windows of processed terrain (decimetres, not survey).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { approach } from './lib/landmark-walk.mjs';
import { checkCameras } from './lib/door-camera.mjs';
import { readParts } from './lib/packed-surfaces.mjs';
import { createLine } from '../public/cableways/line.js';
import { xz } from '../public/visit/places.js';

const id='cablecar-chuncheon-samaksan';
const data=JSON.parse(readFileSync('public/data/cableways/ropeways.json'));
const line=data.lines.find(l=>l.ends[0].hero===id);
const deck=line.ends[0].deck;
const detailed=[
  739,741,742,749,760,759,761,766,772,779,786,795,
  739,741,742,749,760,760,761,766,773,779,786,794,
  740,741,742,750,763,764,765,767,772,775,781,790,
  740,742,743,751,765,768,769,770,770,770,774,784,
  740,742,743,751,761,765,769,770,768,764,768,779,
  741,743,744,750,758,763,769,770,766,759,761,774,
  741,743,745,749,757,763,768,769,764,754,757,771,
  742,744,745,749,756,763,768,765,759,753,756,770,
  743,744,746,750,756,763,768,764,758,756,760,773,
  743,745,747,750,756,763,768,765,761,761,765,777,
  744,746,748,751,756,763,768,768,765,762,766,777,
  745,747,749,752,756,763,769,770,768,766,770,781,
  746,748,751,753,756,763,769,770,770,772,778,790,
  747,749,752,754,756,763,769,770,772,778,788,803,
];
const offline=[
  773,774,775,776,777,778,779,779,780,781,782,783,
  774,775,776,777,778,778,779,780,781,782,783,784,
  775,776,777,777,778,779,780,781,782,783,783,784,
  776,776,777,778,779,780,781,782,782,783,784,785,
  776,777,778,779,780,781,781,782,783,784,785,786,
  777,778,779,780,780,781,782,783,784,785,786,786,
  778,779,780,780,781,782,783,784,785,785,786,787,
  779,779,780,781,782,783,784,784,785,786,787,788,
  779,780,781,782,783,783,784,785,786,787,788,789,
  780,781,782,783,783,784,785,786,787,788,788,789,
  781,782,782,783,784,785,786,787,788,788,789,790,
  781,782,783,784,785,786,787,787,788,789,790,791,
  782,783,784,785,786,786,787,788,789,790,791,792,
  783,784,785,785,786,787,788,789,790,791,791,793,
];
const parts=await readParts(id);
assert.equal(parts.length,1);
assert.ok(parts[0].indices.length<=9000*3 && parts[0].standardCount<=4876*3);
const {site,e,lm,world,coll,heightAt,floor,ray,load,probe,citizen,walk}=await approach(id,62890,-33120,12,14);
assert.ok(site.walkSlope && site.emissiveNight>0 && site.yOff===0);
const {sin,cos,hypot,abs}=Math;
const route=createLine(line,xz), leg=route.legs[0];
assert.ok(hypot(e.x-leg.a.x,e.z-leg.a.z)<.002);
const angle=leg.yaw-e.ry, c=cos(angle),s=sin(angle);
const axis=(u,v)=>[c*u+s*v,c*v-s*u];
const cafe=(u,v)=>[-18+cos(.505)*u+sin(.505)*v,-5.5+cos(.505)*v-sin(.505)*u];

// The station guide and pylon must survive even before the live line loads.
// Keep both ropes clear of the exit lip down to the least favourable pitch.
for (const low of [true,false]) {
  const [x,z]=axis(0,31);
  assert.ok(ray(x,17,z,0,-1,0,low)<3.5,'missing tower');
  for (const side of [-route.gauge,route.gauge]) {
    const [u,v]=axis(side,24.34);
    assert.ok(ray(u,13,v,0,1,0,low)<1.8,'missing guide');
    const exitX=(side+s*20.9)/c;
    assert.ok(ray(exitX,deck+.5,20.84,0,-1,0,low)>.825,'sill under cabin');
    assert.ok(ray(exitX,deck+.5,20.84,0,-1,0,low)<.85,'missing sill');
  }
}
function down(u,v,low,stats) {
  const p=world(u,v), y=heightAt(...p), h=floor(...p,y,.6)-e.y;
  const top=h+.18-ray(u,h+.18,v,0,-1,0,low);
  stats.gap=Math.max(stats.gap,abs(h-Math.max(y-e.y,top)));
  stats.clear=Math.min(stats.clear,.18+ray(u,h+.18,v,0,1,0,low));
  stats.probes++;
}
for (const [grid,y] of [[detailed,76.550893],[offline,78.284639],[detailed,76.550893]]) {
  const stats=load(grid,y);
  // Gate offset is six metres to the side, fourteen towards the square.
  const [u,v]=axis(6,-14);
  const p=world(u,v), ground=heightAt(...p);
  assert.ok(abs(floor(...p,ground,.6)-ground)<.03);
  assert.ok(abs(floor(...p)-e.y-deck)<.01);
  assert.ok(!coll.push({x:p[0],z:p[1]},.35,ground+.5));
  // The two existing trees used to fall inside the 5.2 m shoreline road.
  // Stay on the lane across the whole frontage with a .35 m body.
  for(let x=-39;x<=-17;x+=.25){
    const z=93.67+(x-58.28)*306.81/359.73;
    for(const edge of [-2.19,2.19]){
      const [a,b]=world(x-edge*.649,z+edge*.761);
      assert.ok(!coll.push({x:a,z:b},.35,heightAt(a,b)+.5),'lake road '+x);
    }
  }
  for (const run of [false,true]) {
    walk([36.8,-29],[36.8,-13.3,null],run);
    walk([u,-29],[u,v,null],run);
    for (const z of [-14.55,-13.3,-12.25]) {
      walk([37.47,z],[6.25,z,deck],run);
      walk([6.25,z],[37.47,z,null],run);
    }
    for (const x of [-11.1,-5.23,2,5.74,9.1]) {
      walk(cafe(x,-21.1),[...cafe(x,-12.91),.4],run);
      walk(cafe(x,-12.91),[...cafe(x,-21.1),null],run);
    }
  }
  for (const x of [1.82,4.86,7.61,8.95]) {
    walk([x,-29],[x,-10.3],true);
    citizen(x,-10.3);
  }
  for(const low of [false,true]){
    for(const z of [-14.55,-12.25]){
      for(let i=0;i<3;i++) {
        for(let j=0;j<16;j++) probe(35.8-i*6.92-(j+.5)*.34,z,low);
        probe(35.8-i*6.92-6.14,z,low);
      }
    }
    probe(u,v,low);
    for(const x of [-5.23,5.74]) for(let j=0;j<=5;j++) probe(...cafe(x,-18.2+(j+.5)*.34),low);
    for(const x of [1.82,4.86,7.61,8.95]) {
      for(const z of [-15.2,-13.2,-11.9,-10.3]) down(x,z,low,stats);
    }
  }
  console.log(id,y,stats);
  assert.ok(stats.clear>2.25 && stats.gap<.035,'geometry and foot level');
}
lm.dispose();
await checkCameras({[id]:{
  doors:[[6,-9.44,0,-1,.43],[6,-8.35,0,-1,deck]],
  posts:[[10.96,-13.92,0,-1,0]]
}});
