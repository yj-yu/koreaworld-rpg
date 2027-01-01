// The buildings round Seoul Plaza stand in two models with one draw each, at the mapped outlines, off the roads and off their neighbours.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { NodeIO } from '@gltf-transform/core';
import { KHRMeshQuantization } from '@gltf-transform/extensions';
import { decodeChunk } from '../src/chunk-format.js';
import { ringWalls, turn } from '../scripts/lib/ring-walls.mjs';
import * as T from '../scripts/lib/seoul-plaza-towers.mjs';

const read=p=>readFileSync('public/'+p), json=p=>JSON.parse(read(p));
execFileSync(process.execPath,['scripts/gen-seoul-plaza-towers.mjs','--check'],{stdio:'pipe'});
const meta=json('data/landmarks-meta.json').meta, dem=json('data/world-static.json').landmarkDemY, en=json('i18n/en.json');
const inside=(p,a,b)=>{let hit=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const [c,d]=p[i],[e,f]=p[j];if((d>b)!==(f>b)&&a<(e-c)*(b-d)/(f-d)+c)hit=!hit;}return hit;};
const solids=[];
for(const [id,[x,z],level] of [['seoul-plaza-east',T.EAST,44.7],['seoul-plaza-north',T.NORTH,40.8]]) {
  const m=meta.find(m=>m.id===id); assert.ok(m.approxDims&&m.approxFacade&&m.far); assert.ok(en[m.name]);
  for(const c of m.coll)solids.push({id,pts:c.pts.map(([a,b])=>[a+x,b+z]),h:c.h+dem[id]-level});
}
const top=(a,b)=>Math.max(0,...solids.filter(s=>inside(s.pts,a,b)).map(s=>s.h)), near=(a,b,h)=>assert.ok(Math.abs(top(a,b)-h)<1.6,`${top(a,b)} instead of ${h} at ${a}, ${b}`);
near(125,95,T.PRESIDENT); near(127,113,T.REAR); near(108,90,T.PODIUM); near(100,125,T.BROWN); near(183,230,T.WESTIN); near(213,232,T.BALL); near(165,262,T.LOBE); near(-13,-100,T.PRESS); near(-118,-192,T.KOREANA);
assert.equal(top(145,165),0,'Hwangudan stays free'); assert.equal(top(20,60),0,'the plaza stays free');

const fronts=new Set(['0_0#6','0_0#7','-1_-1#77']);
const lots={'0_0':[6,7,42],'-1_-1':[70,77]}, inner={'0_0':new Set([6,7,42]),'-1_-1':new Set([70,77])};
for(const tile of ['0_0','-1_-1','0_-1','-1_0']) {
  const c=decodeChunk(read(`chunks/c_${tile}.bin`));
  for(const i of lots[tile]??[]){const b=c.buildings[i], shops=fronts.has(tile+'#'+i);assert.ok(b.h<=9,'the old block is gone');
    // Shop fronts stand a hand outside the wall, the other blocks stay hidden. The low wing of the brown block covers its southern walls.
    for(let k=0;k<b.pts.length;k+=2){const [x,z]=[b.pts[k],b.pts[k+1]],close=[-.8,.8].some(e=>[-.8,.8].some(f=>top(x+e,z+f)>0));assert.ok(shops?close:top(x,z)>b.h-1.8,`old wall of ${tile}#${i}`);}
    if(shops){let free=0;const n=b.pts.length;for(let k=0;k<n;k+=2)free+=top((b.pts[k]+b.pts[(k+2)%n])/2,(b.pts[k+1]+b.pts[(k+3)%n])/2)===0;assert.ok(free>=(i===7?2:4),`the street keeps the shop fronts of ${tile}#${i}`);}}
  for(const r of c.roads)if(r.c<=5&&!r.b)for(let k=2;k<r.pts.length;k+=2)for(let t=0;t<=1;t+=.1){
    const a=r.pts[k-2]+(r.pts[k]-r.pts[k-2])*t,b=r.pts[k-1]+(r.pts[k+1]-r.pts[k-1])*t;assert.equal(top(a,b),0,`a road runs through a building at ${a}, ${b}`);}
  // Middles of the other lots are not built over.
  c.buildings.forEach((b,i)=>{if(inner[tile]?.has(i))return;const n=b.pts.length/2;let a=0,d=0,w=0;for(let k=0;k<n;k++){a+=b.pts[2*k]/n;d+=b.pts[2*k+1]/n;w=Math.max(w,Math.abs(b.pts[2*k]-b.pts[0]));}
    if(w>1)assert.equal(top(a,d),0,`lot ${tile}#${i} stands in a model`);});
}
const names=json('chunks/manifest.json').namedBuildings.map(n=>n[3]);
for(const n of ['프레지던트호텔','웨스틴 조선 서울','한국프레스센터','코리아나호텔'])assert.ok(names.includes(n)&&en[n],n);
let all=0;
for(const [id,most] of [['seoul-plaza-east',9000],['seoul-plaza-north',4000]]) {
  const nodes=(await new NodeIO().registerExtensions([KHRMeshQuantization]).readBinary(read(`models/heroes/${id}.glb`))).getRoot().listNodes().filter(n=>n.getMesh());
  assert.equal(nodes.length,1,'one draw'); const n=nodes[0].getMesh().listPrimitives()[0].getIndices().getCount()/3; assert.ok(n<most,`${id}: ${n} triangles`); all+=n;
}

// The helpers: a rim leans inwards, a ring keeps its turn, letters along a bow stay on it.
const square=turn([[0,0],[0,10],[10,10],[10,0]]), tools=ringWalls({strip(){},roof(){},put(){},write(){},uv(){}});
assert.deepEqual(tools.inner(square,1).map(p=>p.map(v=>+v.toFixed(6))).sort(),[[1,1],[1,9],[9,1],[9,9]]);
assert.deepEqual(turn(square),square);
console.log('buildings round Seoul Plaza ok,',all,'triangles');
