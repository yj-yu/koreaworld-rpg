// Lotte Castle Gold is two stars with low shops between them. LS Yongsan Tower steps back towards its middle, SK Seorin stands on free columns. Fine near by, light from 170 m on.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { NodeIO } from '@gltf-transform/core';
import { KHRMeshQuantization } from '@gltf-transform/extensions';
import { decodeChunk } from '../src/chunk-format.js';
import { TOWERS, star } from '../scripts/lib/castle-gold.mjs';

const read=p=>readFileSync('public/'+p), json=p=>JSON.parse(read(p));
execFileSync(process.execPath,['scripts/gen-office-towers.mjs','--check'],{stdio:'pipe'});
const catalog=json('data/landmarks-meta.json'), en=json('i18n/en.json'), O=json('chunks/manifest.json').origin;
const inside=(p,a,b)=>{let hit=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const [c,d]=p[i],[e,f]=p[j];if((d>b)!==(f>b)&&a<(e-c)*(b-d)/(f-d)+c)hit=!hit;}return hit;};
const tower=(id,name,english)=>{
  const m=catalog.meta.find(m=>m.id===id); assert.ok(m?.approxDims&&m.approxFacade&&m.far&&!m.yOff,id); assert.equal(m.name,name); assert.equal(en[name],english);
  return {x:(m.lon-O.lon)*O.kx,z:(O.lat-m.lat)*O.kz,at:(a,b)=>m.coll.filter(c=>inside(c.pts,a,b)),top:(a,b)=>Math.max(0,...m.coll.filter(c=>inside(c.pts,a,b)).map(c=>c.h))};
};
const lot=(tile,index)=>decodeChunk(read(`chunks/c_${tile}.bin`)).buildings[index];

const ls=tower('ls-yongsan-tower','LS용산타워','LS Yongsan Tower');
const steps=[[-35,28],[-26,24],[-15,20],[0,10]].map(p=>ls.top(...p));               // from the tip of the south wing inwards
steps.forEach((h,i)=>assert.ok(i?h-steps[i-1]>12&&h-steps[i-1]<17:h>70&&h<80,'step '+i+': '+steps));
assert.ok(ls.top(46,-16)<ls.top(41,-12)&&ls.top(41,-12)<ls.top(30,-5),'the east wing steps up too');
assert.equal(ls.top(-24,-20),0,'the low wing is no tower');

const sk=tower('sk-seorin','SK 서린빌딩','SK Seorin Building');
assert.ok(sk.top(0,0)>158&&sk.top(24.5,0)>150&&sk.top(24.5,0)<155,'roof storey stands back');
assert.ok(sk.at(24.5,0).every(c=>c.low>8),'one can walk under the edge of the tower');

const gold=tower('lotte-castle-gold','롯데캐슬골드','Lotte Castle Gold');
for(const t of TOWERS)assert.ok(gold.top(t[0],t[1])>148,'both towers stand');
assert.ok(gold.top(0,0)>30&&gold.top(0,0)<40,'low shops between the towers');
const [east]=TOWERS, points=star(east), gap=points[2], out=[east[0]+(gap[0]-east[0])*1.15,east[1]+(gap[1]-east[1])*1.15];
assert.equal(gold.top(...out),0,'open notch between two points of the star');

for(const [t,tile,index] of [[gold,'21_11',15],[ls,'-2_8',94],[sk,'0_-1',64]]) {
  const b=lot(tile,index); assert.ok(b.h<=10,'the old block is gone');
  for(let i=0;i<b.pts.length;i+=2)assert.ok(t.top(b.pts[i]-t.x,b.pts[i+1]-t.z)>b.h,'old wall outside the model');
}
for(const [id,near,plain] of [['lotte-castle-gold',14600,5500],['ls-yongsan-tower',16400,7500],['sk-seorin',9000,7900]]) {
  const root=(await new NodeIO().registerExtensions([KHRMeshQuantization]).readBinary(read(`models/heroes/${id}.glb`))).getRoot(), nodes=root.listNodes().filter(n=>n.getMesh());
  const total=nodes.map(n=>n.getMesh().listPrimitives()[0].getIndices().getCount()), kept=nodes.map((n,i)=>n.getExtras().standardCount??total[i]), sum=a=>a.reduce((x,y)=>x+y,0)/3;
  assert.equal(nodes.length,2); assert.ok(sum(total)>near*.8&&sum(total)<near&&sum(kept)<plain,`${id}: ${sum(total)} near, ${sum(kept)} far`);
}
console.log('office towers ok');
