// Only the tower of the Korea Exchange is 104 m tall. The whole site was.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { decodeChunk, decodeHLOD } from '../src/chunk-format.js';

const read=p=>readFileSync('public/'+p), json=p=>JSON.parse(read(p)), id='korea-exchange';
execFileSync(process.execPath,['scripts/gen-korea-exchange.mjs','--check'],{stdio:'pipe'});
const catalog=json('data/landmarks-meta.json'), manifest=json('chunks/manifest.json'), O=manifest.origin;
const meta=catalog.meta.find(m=>m.id===id), x=(meta.lon-O.lon)*O.kx, z=(O.lat-meta.lat)*O.kz;
assert.ok(meta.approxDims && meta.approxFacade);
assert.equal(json('i18n/en.json')['한국거래소 서울사옥'],'Korea Exchange Seoul office');
const inside=(p,a,b)=>{let hit=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const [c,d]=p[i],[e,f]=p[j];if((d>b)!==(f>b)&&a<(e-c)*(b-d)/(f-d)+c)hit=!hit;}return hit;};
const roof=(px,pz)=>Math.max(0,...meta.coll.filter(c=>inside(c.pts,px-x,pz-z)).map(c=>c.h));
assert.ok(roof(-4455,4889)>103,'tower');
assert.ok(Math.abs(roof(-4372,4763)-60)<1,'slab');
assert.ok(Math.abs(roof(-4408,4842)-24)<1,'trading hall');
assert.equal(roof(-4425,4780),0,'open forecourt');
// What is left of the old lot hides inside the trading hall.
const lot=decodeChunk(read('chunks/c_-9_9.bin')).buildings[28], hall=meta.coll.find(c=>c.pts.length===8);
assert.ok(lot.h<20);
for(let i=0;i<lot.pts.length;i+=2)assert.ok(inside(hall.pts,lot.pts[i]-x,lot.pts[i+1]-z),'old wall outside the hall');
const far=decodeHLOD(Uint8Array.from(read(manifest.hlod.file)).buffer);
assert.ok(!far.some(b=>Math.hypot(b.cx-x,b.cz-z)<20 && b.h>30),'the old block is gone from the far city');
assert.equal(catalog.farShapes[id].length,3);
console.log('korea exchange ok');
