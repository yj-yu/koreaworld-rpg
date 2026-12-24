// District offices: only the towers are tall, the low wings are low, and gates stay open.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { NodeIO } from '@gltf-transform/core';
import { KHRMeshQuantization } from '@gltf-transform/extensions';
import { decodeChunk, decodeHLOD } from '../src/chunk-format.js';
import { isHiddenFootprint } from '../scripts/lib/carriageway-buildings.mjs';

const read=p=>readFileSync('public/'+p), json=p=>JSON.parse(read(p));
execFileSync(process.execPath,['scripts/gen-district-offices.mjs','--check'],{stdio:'pipe'});
const catalog=json('data/landmarks-meta.json'), en=json('i18n/en.json'), manifest=json('chunks/manifest.json'), O=manifest.origin;
const inside=(p,a,b)=>{let hit=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const [c,d]=p[i],[e,f]=p[j];if((d>b)!==(f>b)&&a<(e-c)*(b-d)/(f-d)+c)hit=!hit;}return hit;};
const site=(id,name,english)=>{
  const m=catalog.meta.find(m=>m.id===id); assert.ok(m?.approxDims && m.approxFacade,id); assert.equal(en[name],english);
  const x=(m.lon-O.lon)*O.kx, z=(O.lat-m.lat)*O.kz;
  return (a,b)=>Math.max(0,...m.coll.filter(c=>inside(c.pts,a-x,b-z)).map(c=>c.h));
};
const lots=tile=>decodeChunk(read(`chunks/c_${tile}.bin`)).buildings;
const hidden=(roof,b)=>{for(let i=0;i<b.pts.length;i+=2)assert.ok(roof(b.pts[i],b.pts[i+1])>b.h,'old wall outside the model');};

const mapo=site('mapo-gu-office','마포구청','Mapo-gu Office');
assert.ok(mapo(-6780,5)>55,'bar'); assert.ok(mapo(-6795,33)<16,'council'); assert.ok(mapo(-6690,50)<18,'youth centre');
assert.equal(mapo(-6757,60),0,'open plaza before the hall');
hidden(mapo,lots('-14_0')[37]);
assert.equal(lots('-14_0')[38].h,19); assert.equal(lots('-14_-1')[9].h,19);

const dobong=site('dobong-gu-office','도봉구청','Dobong-gu Office');
assert.ok(dobong(6123,-11346)>80,'tower'); assert.ok(dobong(6060,-11368)<20,'wing'); assert.ok(dobong(6084,-11319)<20,'round hall');
assert.equal(dobong(6060,-11340),0,'forecourt');
hidden(dobong,lots('12_-23')[0]);

const seongbuk=site('seongbuk-gu-office','성북구청','Seongbuk-gu Office');
assert.ok(seongbuk(3417,-2540)>45,'towers and bridge');
{ const m=catalog.meta.find(m=>m.id==='seongbuk-gu-office'), x=(m.lon-O.lon)*O.kx, z=(O.lat-m.lat)*O.kz, gate=[3412.7,-2527.3];
  const over=m.coll.filter(c=>inside(c.pts,gate[0]-x,gate[1]-z)); assert.ok(over.length&&over.every(c=>c.low>20),'one can walk under the bridge'); }
hidden(seongbuk,lots('6_-6')[521]);

const seongdong=site('seongdong-gu-office','성동구청','Seongdong-gu Office');
assert.ok(seongdong(5185,340)>60,'tower'); assert.ok(seongdong(5212,365)<18,'low wing'); assert.equal(seongdong(5160,335),0,'forecourt');
hidden(seongdong,lots('10_0')[424]);

// The market of Sangdo-dong made way for the new office. Its slab floats over an open plaza on level ground.
const dongjak=site('dongjak-gu-office','동작구청','Dongjak-gu Office');
assert.ok(dongjak(-3340,6920)>48,'tower'); assert.ok(dongjak(-3294,6898)<17,'low hall'); assert.equal(dongjak(-3384,6930),0,'plaza');
{ const m=catalog.meta.find(m=>m.id==='dongjak-gu-office'), x=(m.lon-O.lon)*O.kx, z=(O.lat-m.lat)*O.kz;
  const over=m.coll.filter(c=>inside(c.pts,-3375-x,6918-z)); assert.ok(over.length&&over.every(c=>c.low>5),'one can walk under the slab'); }
hidden(dongjak,lots('-7_13')[442]);
for(const i of [439,446,450,451,457,464,465])assert.ok(isHiddenFootprint(lots('-7_13')[i].pts),'old shop '+i);

assert.ok(!JSON.parse(read('chunks/bake.json')).some(([slot,x,,z])=>slot===17&&Math.hypot(x+3369,z-6904)<20),'an entrance of a lost house stands on the plaza');

const guro=site('guro-gu-office','구로구청','Guro-gu Office');
assert.ok(guro(-7990,7885)>20,'main building'); assert.ok(guro(-8018,7945)>28,'annex'); assert.equal(guro(-7985,7930),0,'parking lot');
hidden(guro,lots('-16_15')[183]);
for(const i of [180,181])assert.ok(isHiddenFootprint(lots('-16_15')[i].pts),'block on the parking lot '+i);

const far=decodeHLOD(Uint8Array.from(read(manifest.hlod.file)).buffer);
for(const [x,z] of [[-6739.5,37.3],[6089.4,-11333.7],[5194.2,329.5]])assert.ok(!far.some(b=>Math.hypot(b.cx-x,b.cz-z)<5&&b.h>30),'old block in the far city');
// Fine near by, light from 170 m on: clear panes over rooms in two draws, the small parts last in the index buffer.
for(const [id,near,plain] of [['mapo-gu-office',20000,5000],['dobong-gu-office',22400,9200],['seongbuk-gu-office',13000,4600],['seongdong-gu-office',12000,4000],['dongjak-gu-office',13000,6600],['guro-gu-office',18600,10900]]) {
  const root=(await new NodeIO().registerExtensions([KHRMeshQuantization]).readBinary(read(`models/heroes/${id}.glb`))).getRoot(), nodes=root.listNodes().filter(n=>n.getMesh());
  const total=nodes.map(n=>n.getMesh().listPrimitives()[0].getIndices().getCount()), kept=nodes.map((n,i)=>n.getExtras().standardCount??total[i]), sum=a=>a.reduce((x,y)=>x+y,0)/3;
  assert.equal(nodes.length,2); assert.ok(sum(total)>near*.8&&sum(total)<near&&sum(kept)<plain,`${id}: ${sum(total)} near, ${sum(kept)} far`);
  assert.ok(nodes[0].getExtras().detailWithin<=170&&root.listMaterials().every(m=>!m.getDoubleSided()));
}
console.log('district offices ok');
