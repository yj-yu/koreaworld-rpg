import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three';
import {heightAt} from '../scripts/bake-props.mjs';
import cells from '../public/hanriver/yeouido-grid-data.js';
import {tileHeight} from '../public/hanriver/yeouido-grid.js';
import {createYeouido} from '../public/hanriver/yeouido.js';

import {decodeTerrainTile} from '../src/chunk-format.js';
const tiles=new Map();
function getMeter(i,j){
  const key=Math.floor(i/20)+'_'+Math.floor(j/20);
  if(!tiles.has(key))tiles.set(key,decodeTerrainTile(Uint8Array.from(readFileSync(new URL('../public/chunks/height_'+key+'.bin',import.meta.url))).buffer));
  return tiles.get(key).fine.get(i*2048+j);
}
const keys=new Set(),areas=new Map(),doors=[],sources=new Set();
let area=0,maxError=0;
for(const [x,z,h,polys,marks,rail,sq,axes] of cells){
  for(const [i,normal] of Object.entries(axes||{})){
    assert([31,32].includes(polys[i][0]));
    assert(Math.abs(Math.hypot(...normal)-1)<1e-6);
  }
  assert(!keys.has(x+','+z));keys.add(x+','+z);
  assert.equal(getMeter(x,z).length,2601);assert.equal(h.length,36);assert(h.every(Number.isFinite));
  assert(sq>=0&&sq<=2500);area+=sq;
  for(const [kind,id,...rings] of polys){
    assert(kind>=0&&kind<=40);
    if(id)sources.add(id);
    for(const loop of rings){
      assert(loop.length>=6&&loop.length%2===0);
      assert(loop.every(n=>Number.isInteger(n)&&n>=0&&n<=5000));
    }
  }
  for(const [kind,a,b,v] of marks){if(kind>=11&&kind<=14)doors.push([kind,x*50+a/100,z*50+b/100]);if(kind===1)assert(v>=4&&v<=17);}
  for(const r of rail)assert.equal(r.length,4);
  for(const [u,v] of [[0,0],[50,50],[17.2,31.3],[49.3,39.7]]){
    maxError=Math.max(maxError,Math.abs(tileHeight(getMeter(x,z),u,v)-heightAt(50*x+u,50*z+v)));
  }
  areas.set(Math.floor(x/5)+','+Math.floor(z/5),[x*50,z*50]);
}
const survey=readFileSync(new URL('../scripts/yeouido-survey.csv',import.meta.url),'utf8').trimEnd().split(/\r?\n/).slice(1);
assert.equal(survey.length,477);
const surveyed=new Set();
let adjacent=0;
for(const [i,line] of survey.entries()){
  const [id,x,z,status,k,kDate,,n,nDate]=line.split(',');
  assert.equal(Number(id),i);
  const key=x+','+z;
  assert(keys.has(key)&&!surveyed.has(key));
  surveyed.add(key);
  for(const date of [kDate,nDate])assert.match(date,/^20\d\d-(0[1-9]|1[0-2])$/);
  assert(['칸 안 추정','인접 칸'].includes(k));
  assert(['칸 안 추정','인접 칸','항공 제외'].includes(n));
  assert.equal(status,[k,n].includes('칸 안 추정')?'칸 안 추정':'인접 칸만');
  if(status==='인접 칸만')adjacent++;
}
assert.equal(adjacent,5);
const fixtures=cells.flatMap(c=>c[4]);
assert.equal(fixtures.filter(([k])=>k===17).length,1);
for(const k of [4,5,6,7,8,9,10,15,16,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34])assert(fixtures.some(([kind])=>kind===k));
for(const mark of fixtures.filter(([kind])=>kind===26)){
  assert(mark.every(Number.isFinite));
  assert(mark[4]>0&&mark[4]<=1.62);
  assert([0,1].includes(mark[5]));
}
assert(sources.has(1103219397)&&sources.has(1103219398)&&sources.has(628566353));
assert(Math.abs(area-1424265)<5);
assert(maxError<.011);
assert.equal(doors.length,4);
for(const [kind,x,z] of [[11,-4030.09,4387],[12,-4014.09,4375.67],[14,-3991.6,4423.66]]){
  assert(doors.some(([k,a,b])=>k===kind&&Math.hypot(a-x,b-z)<.1));
}
const coverage=new Set(cells.flatMap(c=>c[3].map(r=>r[0])));
for(let i=27;i<=40;i++)assert(coverage.has(i));
const shared=new Map();
for(const [x,z,h,,marks] of cells){
  for(let j=0;j<=50;j++)for(let i=0;i<=50;i++){
    if(j%10 && i%10)continue;
    const id=[x*50+i,z*50+j].join(','),y=getMeter(x,z)[j*51+i];
    if(shared.has(id))assert.equal(shared.get(id),y);
    shared.set(id,y);
    assert(Math.abs(y/100-heightAt(x*50+i,z*50+j))<.011);
  }
  for(const m of marks){
    assert(m.every(Number.isFinite));
    if(m[0]>=30&&m[0]<=33)assert(m[4]>0&&m[4]<=3.61);
  }
}
assert(cells.some(([x,z,,,m])=>x===-76&&z===89&&m.some(([k])=>k===34)));

assert(doors.some(([k,x,z])=>k===13&&Math.hypot(x+3979.64,z-4408.68)<.1));
assert(sources.has(617983159)&&sources.has(473697340));
const scene=new T.Scene(),park=createYeouido(T,scene,getMeter);
for(const [x,z] of areas.values())park.update(.016,{x,z});
const terrain=scene.children.filter(m=>m.name.startsWith('yeouido-grid-')&&!m.isInstancedMesh);
assert.equal(terrain.length,areas.size);
const parked=scene.children.filter(m=>m.name.startsWith('yeouido-grid-cars-'));
assert(parked.length>0);
assert.equal(parked.reduce((total,m)=>total+m.count,0),fixtures.filter(([k])=>k===18).length);
assert(parked.every(m=>m.instanceMatrix.array.every(Number.isFinite)));
for(const m of terrain){
  assert(m.geometry.attributes.position.array.every(Number.isFinite));
  assert(m.geometry.attributes.normal.array.every(Number.isFinite));
}
park.update(.016,{x:0,z:0});
assert([...terrain,...parked].every(m=>!m.visible));
park.dispose();assert.equal(scene.children.length,0);
console.log({tiles:cells.length,parkTiles:cells.filter(c=>c[6]>0).length,area,maxError,groups:areas.size});
