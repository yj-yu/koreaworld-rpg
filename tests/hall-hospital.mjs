// aT Center: a long hall, a high house at its south end and an office slab behind. Kyung Hee Medical Center: a slim ward tower on a
// wide base. Neither lot is one block of the height of its tallest part any more.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { NodeIO } from '@gltf-transform/core';
import { KHRMeshQuantization } from '@gltf-transform/extensions';
import { heightAt } from '../scripts/bake-props.mjs';
import { decodeChunk } from '../src/chunk-format.js';
import { DEEP, HALL, SOUTH, TOWER, slab, west } from '../scripts/lib/at-center.mjs';
import { BASE, TERRACE, WARDS, WING, front } from '../scripts/lib/kyunghee-hospital.mjs';

const read=p=>readFileSync('public/'+p), json=p=>JSON.parse(read(p));
execFileSync(process.execPath,['scripts/gen-hall-hospital.mjs','--check'],{stdio:'pipe'});
const catalog=json('data/landmarks-meta.json'), en=json('i18n/en.json'), O=json('chunks/manifest.json').origin;
const inside=(p,a,b)=>{let hit=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const [c,d]=p[i],[e,f]=p[j];if((d>b)!==(f>b)&&a<(e-c)*(b-d)/(f-d)+c)hit=!hit;}return hit;};
// level: metres above sea that the model counts its heights from.
const site=(id,name,english,level)=>{
  const m=catalog.meta.find(m=>m.id===id); assert.ok(m?.approxDims&&m.approxFacade&&m.far,id); assert.equal(m.name,name); assert.equal(en[name],english);
  const x=(m.lon-O.lon)*O.kx,z=(O.lat-m.lat)*O.kz,g=level-heightAt(x,z);
  return {x,z,top:([a,b])=>Math.max(0,...m.coll.filter(c=>inside(c.pts,a,b)).map(c=>c.h-g))};
};
const lot=(tile,index)=>decodeChunk(read(`chunks/c_${tile}.bin`)).buildings[index], near=(a,b)=>assert.ok(Math.abs(a-b)<2.6,a+' instead of '+b);

const at=site('at-center','aT센터','aT Center',25.4);
near(at.top(west(80,20)),HALL); near(at.top(west(10,20)),SOUTH); near(at.top(slab(25,DEEP/2)),TOWER+2);
assert.ok(at.top(slab(25,DEEP+10))<at.top(slab(25,DEEP/2))-30,'the glass hall between them is low');
assert.ok(!json('data/tower-names.json').some(r=>r[7]==='aT센터'&&Math.hypot(r[0]-at.x,r[1]-at.z)<60),'the model carries its own name');

const kh=site('kyunghee-hospital','경희의료원','Kyung Hee University Medical Center',40.6), mid=(WARDS[0]+WARDS[1])/2;
near(kh.top(front(mid,30)),BASE); near(kh.top(front(8,10)),TERRACE); near(kh.top(front(mid+15.5,8)),WING);
assert.ok(kh.top(front(mid,5))>kh.top(front(mid+15.5,5)),'the bowed middle rises above the wings');
for(const [tile,index,h] of [['12_-7',24,30],['13_-7',194,15],['13_-7',13,15]])assert.ok(lot(tile,index).h<h,'no tower without a shadow beside the hospital');

for(const [s,tile,index] of [[at,'10_21',77],[kh,'13_-7',46]]) {
  const b=lot(tile,index); assert.ok(b.h<=10,'the old block is gone');
  for(let i=0;i<b.pts.length;i+=2)assert.ok(s.top([b.pts[i]-s.x,b.pts[i+1]-s.z])>b.h,'old wall outside the model');
}
for(const [id,most,plain] of [['at-center',5600,1700],['kyunghee-hospital',7500,3900]]) {
  const nodes=(await new NodeIO().registerExtensions([KHRMeshQuantization]).readBinary(read(`models/heroes/${id}.glb`))).getRoot().listNodes().filter(n=>n.getMesh());
  assert.equal(nodes.length,1,'one draw'); const total=nodes[0].getMesh().listPrimitives()[0].getIndices().getCount()/3, kept=nodes[0].getExtras().standardCount/3;
  assert.ok(total>most*.8&&total<most&&kept<plain,`${id}: ${total} near, ${kept} far`);
}
console.log('hall and hospital ok');
