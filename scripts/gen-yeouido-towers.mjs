// Run from the repository root with --write or --check.
// Source links and estimated dimensions are in contributions/assets.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { installHighrise } from './lib/highrise-site.mjs';
import { postTower } from './lib/yeouido-post.mjs';
import { anchorOne } from './lib/anchor-one.mjs';

import { yeouidoGrade } from './lib/yeouido-grade.mjs';
import { decodeTerrainTile } from '../src/chunk-format.js';
import { sampleTri } from '../src/streamer.js';

const sites=[{
  id:'yeouido-post-tower',name:'여의도우체국',english:'Yeouido Post Office',gu:'영등포구',
  tile:'-10_9',index:41,flags:12,previous:1568*.1,
  key:'fb3559c989025502b041cb38e91302aacbc67854b5dd41c5378a0141f4002008',
  x:-4565,z:4890,ry:.664,h:156.8,r:45,landing:[-16.25,12.65],floors:33,
  lobby:41,door:[14.23,-2.43,6.24],labelOrigin:[-4561.8,4901.2],build:postTower,
},{
  id:'anchor-one',name:'앵커원',english:'Anchor One',gu:'영등포구',sign:'ANCHOR1',
  tile:'-9_9',index:48,kind:2,flags:12,previous:168,
  key:'8c7a7c6d0c704e50cf8bf9448f97e85a3e7890f05d6d38ee90f66d71646c9ce3',
  x:-4300,z:4692,ry:-.121,h:168,r:36,landing:[-2,-1.4],floors:32,
  lobby:48,door:[-23.55,-5.85,10],labelOrigin:[-4298.8,4693.3],build:anchorOne,
}];

const terrain=decodeTerrainTile(yeouidoGrade(readFileSync('public/chunks/height_-5_4.bin')));
const {heights,n,x0,z0,cell,cover}=terrain;
const ground=(x,z)=>sampleTri(heights,n,n,x0,z0,cell,x,z,cover);
for(const site of sites) {
  const {x,z,ry,door:[u,v,r]}=site,c=Math.cos(ry),s=Math.sin(ry);
  site.porch=[+(x+c*u+s*v).toFixed(2),+(z+c*v-s*u).toFixed(2),r];
  site.ground=ground;
  const entry=ground(site.porch[0],site.porch[1])-ground(x,z);
  site.threshold=+entry.toFixed(2);
  const {asset,coll,far,walls}=await site.build(site);
  assert.ok(asset.tris<12000 && asset.buffer.length<465*1024);
  assert.ok(gzipSync(asset.buffer).length<210*1024);
  installHighrise(site,asset,coll,far,walls,yeouidoGrade);
}
