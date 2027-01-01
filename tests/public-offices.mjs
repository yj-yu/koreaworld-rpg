// Two prosecution buildings in Seocho-dong and the Woori Bank head office.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { NodeIO } from '@gltf-transform/core';
import { KHRMeshQuantization } from '@gltf-transform/extensions';
import { decodeChunk, decodeHLOD } from '../src/chunk-format.js';

const read=p=>readFileSync('public/'+p), json=p=>JSON.parse(read(p));
for(const g of ['seocho-prosecution','woori-bank'])execFileSync(process.execPath,[`scripts/gen-${g}.mjs`,'--check'],{stdio:'pipe'});
const catalog=json('data/landmarks-meta.json'), en=json('i18n/en.json'), manifest=json('chunks/manifest.json'), O=manifest.origin;
const far=decodeHLOD(Uint8Array.from(read(manifest.hlod.file)).buffer);
const inside=(p,a,b)=>{let hit=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const [c,d]=p[i],[e,f]=p[j];if((d>b)!==(f>b)&&a<(e-c)*(b-d)/(f-d)+c)hit=!hit;}return hit;};
const site=id=>{
  const m=catalog.meta.find(m=>m.id===id); assert.ok(m?.approxDims && m.approxFacade,id); assert.ok(en[m.name],m.name);
  const x=(m.lon-O.lon)*O.kx, z=(O.lat-m.lat)*O.kz;
  return {m,x,z,roof:(a,b)=>Math.max(0,...m.coll.filter(c=>inside(c.pts,a-x,b-z)).map(c=>c.h))};
};
const lot=(tile,i)=>decodeChunk(read(`chunks/c_${tile}.bin`)).buildings[i];
const hidden=(s,b)=>{for(let i=0;i<b.pts.length;i+=2)assert.ok(s.roof(b.pts[i],b.pts[i+1])>b.h,'old wall outside the model');};

const main=site('prosecution-main-office');
assert.ok(Math.abs(main.roof(2404,8051)-71.4)<1); assert.equal(main.roof(2404,8090),0);
hidden(main,lot('4_16',50));
// The wing to the west is less than half as high, with a taller head beside the tower.
const wing=main.roof(2320,8085),head=main.roof(2348.5,8072); assert.ok(wing>27&&wing<30&&head>wing+2&&head<34,'wing '+wing+' '+head); hidden(main,lot('4_16',48));

// Only a slab 20 m deep is tall. The podium around it is low.
const central=site('seoul-central-prosecution'), podium=lot('5_15',28);
assert.ok(central.roof(2655,7924)>71); assert.ok(central.roof(2600,7965)>13&&central.roof(2600,7965)<17); assert.equal(central.roof(2640,7890),0,'open court to the north');
hidden(central,podium);

// Deep windows near by, a light far version, one draw each.
for(const [id,near,plain] of [['prosecution-main-office',15600,5600],['seoul-central-prosecution',10000,5000]]) {
  const root=(await new NodeIO().registerExtensions([KHRMeshQuantization]).readBinary(read(`models/heroes/${id}.glb`))).getRoot(), nodes=root.listNodes().filter(n=>n.getMesh());
  assert.equal(nodes.length,1); const total=nodes[0].getMesh().listPrimitives()[0].getIndices().getCount(), kept=nodes[0].getExtras().standardCount??total;
  assert.ok(total/3>near*.8&&total/3<near&&kept/3<plain,`${id}: ${total/3} near, ${kept/3} far`);
}

const bank=site('woori-bank-head-office');
assert.equal(bank.m.coll.length,5); hidden(bank,lot('0_1',274));
const tops=[[308,775],[342,770],[356,797],[324,810]].map(([a,b])=>bank.roof(a,b));
assert.ok(tops.every(v=>v>105),'four towers '+tops);
assert.ok(bank.roof(334,788)<tops[0]-3,'the core is lower'); assert.equal(bank.roof(329,772),0,'recess between the towers');

for(const [x,z] of [[2396,8052.3],[2652,7914.8],[326.8,790.4]])assert.ok(!far.some(b=>Math.hypot(b.cx-x,b.cz-z)<5&&b.h>30),'old block in the far city');
console.log('public offices ok');
