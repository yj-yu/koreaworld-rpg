// Mokdong Hospital and the Munjeong-dong court and prosecution office: slabs on low podiums.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { decodeChunk, decodeHLOD } from '../src/chunk-format.js';

const read=p=>readFileSync('public/'+p), json=p=>JSON.parse(read(p));
execFileSync(process.execPath,['scripts/gen-courts-hospital.mjs','--check'],{stdio:'pipe'});
const catalog=json('data/landmarks-meta.json'), en=json('i18n/en.json'), manifest=json('chunks/manifest.json'), O=manifest.origin;
const inside=(p,a,b)=>{let hit=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const [c,d]=p[i],[e,f]=p[j];if((d>b)!==(f>b)&&a<(e-c)*(b-d)/(f-d)+c)hit=!hit;}return hit;};
const site=(id,name,english)=>{
  const m=catalog.meta.find(m=>m.id===id); assert.ok(m?.approxDims && m.approxFacade,id); assert.equal(en[name],english);
  const x=(m.lon-O.lon)*O.kx, z=(O.lat-m.lat)*O.kz;
  return (a,b)=>Math.max(0,...m.coll.filter(c=>inside(c.pts,a-x,b-z)).map(c=>c.h));
};
const lots=tile=>decodeChunk(read(`chunks/c_${tile}.bin`)).buildings;
const hidden=(roof,b)=>{for(let i=0;i<b.pts.length;i+=2)assert.ok(roof(b.pts[i],b.pts[i+1])>b.h,'old wall outside the model');};

const mok=site('ewha-mokdong-hospital','이대목동병원','Ewha Womans University Mokdong Hospital');
assert.ok(mok(-8110,3322)>50,'ward slab'); const pod=mok(-8080,3355); assert.ok(pod>10&&pod<18,'podium'); assert.ok(mok(-8012,3365)>40,'annex');
assert.equal(mok(-8045,3345),0,'gap between the buildings');
hidden(mok,lots('-17_6')[49]); hidden(mok,lots('-17_6')[55]);

const court=site('seoul-eastern-court','서울동부지방법원','Seoul Eastern District Court');
assert.ok(court(12526,9205)>50,'east slab'); assert.ok(court(12495,9226)>45,'rear slab'); assert.ok(court(12450,9205)<20,'wing');
assert.equal(court(12490,9185),0,'courtyard');
hidden(court,lots('25_18')[92]);

const office=site('seoul-eastern-prosecution','서울동부지방공소청',"Seoul Eastern District Prosecutors' Office");
assert.ok(office(12347,9290)>50,'slab'); assert.ok(office(12387,9300)<20,'wing'); assert.equal(office(12350,9325),0,'south court');
hidden(office,lots('24_18')[12]);

const far=decodeHLOD(Uint8Array.from(read(manifest.hlod.file)).buffer);
for(const [x,z] of [[-8088,3324.8],[-8011.4,3372],[12507.4,9210],[12346.1,9288.6]])assert.ok(!far.some(b=>Math.hypot(b.cx-x,b.cz-z)<5&&b.h>30),'old block in the far city');
console.log('courts and hospital ok');
