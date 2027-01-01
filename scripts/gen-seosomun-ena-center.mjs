// ENA Center, 120 Seosomun-ro. The original 18-sided lot stays in
// the survey. Only the worker copy stops at the top of the shops.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {decodeChunk} from '../src/chunk-format.js';
import {heightAt} from './bake-props.mjs';
import {installHighrise} from './lib/highrise-site.mjs';
import {enaCenter} from './lib/seosomun-ena-center.mjs';

const site={
  id:'seosomun-ena-center',name:'이엔에이센터빌딩',english:'ENA Center',
  gu:'중구',x:-288,z:397,ry:24.6*Math.PI/180,h:95.1,r:36,floors:20,ground:heightAt,
  tile:'-1_0',index:187,lobby:187,keepHeight:true,previous:951*.1,flags:20,
  key:'e45b194e7851190ea8bc9a3ecc40f7638bb6a466446d6f1f31a8ec006615c044',
  labelOrigin:[-292.1,400.5],
  // Keep the two tiers of original projecting signs, including
  // the upper board at 9.62 m on the north facade.
  podium:10.6,signMountCm:{0:[6,9],12:[6,9],13:[6,9]},
};
const {buildings}=decodeChunk(readFileSync('public/chunks/c_-1_0.bin'));
const lot=buildings[site.index];
assert.equal(createHash('sha256').update(JSON.stringify(lot)).digest('hex'),site.key);
const {asset,coll,far,walls,porch,landing}=await enaCenter(site,lot.pts);
const size=gzipSync(asset.buffer).length;
assert.ok(asset.tris<11000 && asset.buffer.length<450*1024 && size<196*1024,site.id);
console.log(site.id,asset.tris,asset.buffer.length,size,porch,landing);
// Preserve the original English search pin and the Korean building name.
const addresses=[{name:'ENA Center',english:site.english,x:site.x,z:site.z,h:site.h,porch}];
installHighrise({...site,addresses,porch,landing},asset,coll,far,walls);
