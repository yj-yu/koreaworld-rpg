// TP Tower and Centerfield: real outlines and heights in place of plain blocks.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { decodeChunk, decodeHLOD } from '../src/chunk-format.js';

const read=p=>readFileSync('public/'+p), json=p=>JSON.parse(read(p));
execFileSync(process.execPath,['scripts/gen-centerfield-tp-tower.mjs','--check'],{stdio:'pipe'});
const catalog=json('data/landmarks-meta.json'), en=json('i18n/en.json'), manifest=json('chunks/manifest.json'), O=manifest.origin;
const inside=(p,a,b)=>{let hit=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const [c,d]=p[i],[e,f]=p[j];if((d>b)!==(f>b)&&a<(e-c)*(b-d)/(f-d)+c)hit=!hit;}return hit;};
const site=(id,name,english)=>{
  const m=catalog.meta.find(m=>m.id===id); assert.ok(m?.approxDims && m.approxFacade,id); assert.equal(en[name],english);
  const x=(m.lon-O.lon)*O.kx, z=(O.lat-m.lat)*O.kz;
  return (a,b)=>Math.max(0,...m.coll.filter(c=>inside(c.pts,a-x,b-z)).map(c=>c.h));
};
const hidden=(roof,tile,index)=>{const b=decodeChunk(read(`chunks/c_${tile}.bin`)).buildings[index];for(let i=0;i<b.pts.length;i+=2)assert.ok(roof(b.pts[i],b.pts[i+1])>b.h,'old wall outside the model');};

const tp=site('tp-tower','TP타워','TP Tower');
assert.ok(Math.abs(tp(-4867,4974)-220)<2,'height of TP Tower');
assert.ok(tp(-4867+18.2*.95,4974+23*.95)<100,'the tower is narrower above the waist');
assert.ok(tp(-4850,5012)>10&&tp(-4850,5012)<20,'low wing at the rear');
hidden(tp,'-10_9',48);

const cf=site('centerfield','센터필드','Centerfield');
const dem=cf(5605,7030);
assert.ok(dem>145,'west tower'); assert.ok(cf(5614,6958)>145,'east tower');
assert.equal(cf(5595,6987),0,'open ground between the towers');
assert.ok(cf(5645,7035)>0&&cf(5645,7035)<30,'shops at the corner');
hidden(cf,'11_14',0); hidden(cf,'11_13',41);

const far=decodeHLOD(Uint8Array.from(read(manifest.hlod.file)).buffer);
for(const [x,z] of [[-4875.1,4992.1],[5606.6,7035.4],[5620.9,6966.9]])assert.ok(!far.some(b=>Math.hypot(b.cx-x,b.cz-z)<5&&b.h>30),'old block in the far city');
console.log('Centerfield and TP Tower ok');
