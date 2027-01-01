// Overture 2026-11-18, segment f1f7e354-6d1e-4096-b661-7630e7ce25ef
// (OpenStreetMap contributors, ODbL), is a footway between the hotel and
// Namdaemun-ro. The simplified collision shell covers 10.61 m of its path.
// Fit four interior controls to the existing available strip in game space.
// Keep both connections, the curb-side tangent, width and byte count.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, lstatSync, realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { decodeChunk, encodeChunk } from '../src/chunk-format.js';

const file=p=>fileURLToPath(new URL('../public/'+p,import.meta.url));
const hash=b=>createHash('sha256').update(b).digest('hex');
const tile=file('chunks/c_0_0.bin'), inst=file('data/arch-inst/0_0.bin'), index=file('data/arch-map/index.json');
const original=readFileSync(tile), before=hash(original);
const {buildings,roads}=decodeChunk(Uint8Array.from(original).buffer);
// Pin the two sides of this passage and the curb, not other blocks in the
// same 500 m tile. Roof-only edits at Noon Square remain independent.
const boundary=hash(JSON.stringify([buildings[163],buildings[164],roads[132]]));
assert.equal(boundary,'bf2a4dfb884262f437f4a9c70d14bb89b46c8ce7dca41fb516b960010950733a','review hotel access');
const path=roads[134];
const pts=Array.from(path.pts,v=>+v.toFixed(1));
const from=[341.1,460.6,338.7,460.8,336,460.7,331.8,460.2];
const to=[347.3,455.1,343.3,455.1,338.6,456.6,332.7,458.8];
const start=[352,458.7], end=[327.8,459.1,318.9,455.3];
assert.ok(path.c===7 && path.w===2.6 && !path.flags);
assert.deepEqual(pts.slice(0,2),start);
assert.deepEqual(pts.slice(10),end);
assert.ok([from,to].some(p=>p.every((v,i)=>v===pts[i+2])));
const pack=()=>Buffer.from(encodeChunk(0,0,buildings,roads));
assert.ok(original.equals(pack()),'lossy tile update');
path.pts=[...start,...to,...end];
const out=pack(), after=hash(out);
const changed=decodeChunk(Uint8Array.from(out).buffer);
assert.deepEqual(changed.buildings,buildings);
assert.deepEqual(changed.roads.filter(r=>r!==changed.roads[134]),roads.filter(r=>r!==path));
assert.deepEqual(Array.from(changed.roads[134].pts,v=>+v.toFixed(1)),path.pts);
assert.equal(original.length,out.length);
const db=readFileSync(index,'utf8');
assert.equal(JSON.parse(db).chunks['c_0_0.bin'].chunkSha256,before);
assert.equal(db.split(before).length,2);
const archive=readFileSync(inst);
assert.equal(archive.toString('ascii',0,4),'ARCH');
assert.equal(archive.readUInt16LE(14),buildings.length);
assert.equal(archive.toString('hex',16,48),before);
if(before!==after){
  assert.equal(original.reduce((n,v,i)=>n+(v!==out[i]),0),8,'only move four points');
  assert.ok(process.argv.includes('--write'),'run with --write to fit hotel path');
  for(const p of [tile,inst,index]){
    const state=lstatSync(p);
    assert.ok(state.isFile() && state.nlink===1 && realpathSync(p)===p,'private file required: '+p);
  }
  archive.write(after,16,'hex');
  writeFileSync(tile,out);
  writeFileSync(inst,archive);
  writeFileSync(index,db.replace(before,after));
}
console.log('Namdaemun-ro hotel footway',before===after?'current':'updated',out.length);
