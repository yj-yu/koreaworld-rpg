// Four towers around Sungnyemun stand in one model and one draw. The plain blocks they replace are gone, and nothing stands on a road.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { NodeIO } from '@gltf-transform/core';
import { KHRMeshQuantization } from '@gltf-transform/extensions';
import { heightAt } from '../scripts/bake-props.mjs';
import { decodeChunk } from '../src/chunk-format.js';
import { BANK, CENTRE, CHAMBER, HALL, LIFE, PODIUM, SAMSUNG } from '../scripts/lib/sungnyemun-towers.mjs';

const read=p=>readFileSync('public/'+p), json=p=>JSON.parse(read(p));
execFileSync(process.execPath,['scripts/gen-sungnyemun-towers.mjs','--check'],{stdio:'pipe'});
const m=json('data/landmarks-meta.json').meta.find(m=>m.id==='sungnyemun-towers'), en=json('i18n/en.json'), [x,z]=CENTRE;
assert.ok(m.approxDims&&m.approxFacade&&m.far); assert.equal(en[m.name],'Towers around Sungnyemun');
const inside=(p,a,b)=>{let hit=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const [c,d]=p[i],[e,f]=p[j];if((d>b)!==(f>b)&&a<(e-c)*(b-d)/(f-d)+c)hit=!hit;}return hit;};
const g=44.95-heightAt(x,z), top=(a,b)=>Math.max(0,...m.coll.filter(c=>inside(c.pts,a-x,b-z)).map(c=>c.h-g)), near=(a,b)=>assert.ok(Math.abs(a-b)<2.6,a+' instead of '+b);

near(top(-299,608),BANK); near(top(-270,535),LIFE); near(top(-235,565),PODIUM); near(top(-186,440),SAMSUNG); near(top(-347,650),HALL); near(top(-405,630),CHAMBER);
assert.equal(top(-238,721),0,'the gate itself stays free');
const chunks={'-1_0':decodeChunk(read('chunks/c_-1_0.bin')),'-1_1':decodeChunk(read('chunks/c_-1_1.bin'))};
for(const [tile,index] of [['-1_1',100],['-1_1',105],['-1_1',158],['-1_0',78]]){
  const b=chunks[tile].buildings[index]; assert.ok(b.h<=9,'the old block is gone');
  for(let i=0;i<b.pts.length;i+=2)assert.ok(top(b.pts[i],b.pts[i+1])>b.h,'old wall outside the model');
}
const names=json('chunks/manifest.json').namedBuildings.map(n=>n[3]);
for(const n of ['신한은행 본점','부영태평빌딩','삼성본관빌딩','대한상공회의소'])assert.ok(names.includes(n)&&en[n],n);
const nodes=(await new NodeIO().registerExtensions([KHRMeshQuantization]).readBinary(read('models/heroes/sungnyemun-towers.glb'))).getRoot().listNodes().filter(n=>n.getMesh());
assert.equal(nodes.length,1,'one draw'); const total=nodes[0].getMesh().listPrimitives()[0].getIndices().getCount()/3, kept=nodes[0].getExtras().standardCount/3;
assert.ok(total<16500&&kept<11000,`${total} near, ${kept} far`);
console.log('towers around Sungnyemun ok');
