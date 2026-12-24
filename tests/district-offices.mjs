// Mapo-gu and Dobong-gu offices: only the tower is tall, the low wings are low.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { decodeChunk, decodeHLOD } from '../src/chunk-format.js';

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

const far=decodeHLOD(Uint8Array.from(read(manifest.hlod.file)).buffer);
for(const [x,z] of [[-6739.5,37.3],[6089.4,-11333.7]])assert.ok(!far.some(b=>Math.hypot(b.cx-x,b.cz-z)<5&&b.h>30),'old block in the far city');
console.log('district offices ok');
