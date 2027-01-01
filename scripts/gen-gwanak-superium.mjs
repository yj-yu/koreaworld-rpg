// Gwanak-ro south of Seoul National University station. The existing survey
// pins and street parcels are also the local metre origins and the shop walls.
// Run with --write to install or --check to compare with the generated files.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { decodeChunk } from '../src/chunk-format.js';
import { heightAt } from './bake-props.mjs';
import { installHighrise } from './lib/highrise-site.mjs';
import { superium } from './lib/gwanak-superium.mjs';

const sites=[
  {id:'gwanak-superium-2',name:'대우디오슈페리움2단지',english:'Daewoo Dio Superium 2',
    index:16,x:-2203,z:9579,flags:16,h:56.9,previous:569*.1,r:35,floors:15,
    skylineCenter:[-2203.15380859375,9578.5732421875],
    landing:[3,-6],entrance:[23,16.5],mounts:[0,5],
    key:'c706b73a474d8058a70ccfd1d774187ccd2fdffcd9d89f86f44b62f184b55b15'},
  {id:'gwanak-superium-1',name:'대우디오슈페리움1단지',english:'Daewoo Dio Superium 1',
    index:17,x:-2215,z:9628,flags:40,h:72,previous:72,r:42,floors:19,
    skylineCenter:[-2215.447265625,9628.3818359375],
    landing:[-5,12],entrance:[30,11],mounts:[10,13,15,16,29,30],
    key:'b4e11c1f2ea0c8d79dd74678976e775cb9e1c76a1e66f485d8967dedce011062'},
];

const tile='-5_19';
const {buildings,roads}=decodeChunk(readFileSync('public/chunks/c_'+tile+'.bin'));
let total=0;
for(const item of sites){
  // This street has tenants on two rows. Keep their host above both
  // sign rails. Only the worker substitutes the 9.3 m two-storey lobby.
  const signMountCm=Object.fromEntries(item.mounts.map(i=>[i,[32,30]]));
  const site={...item,gu:'관악구',tile,ry:0,lobby:item.index,kind:1,
    signMountCm,podium:9.3,keepHeight:true};
  const {asset,coll,porch,far,walls,plat}=await superium(site,buildings[item.index].pts,heightAt,roads[62].pts);
  total+=asset.tris;
  assert.ok(asset.tris<11500 && asset.buffer.length<450*1024 && gzipSync(asset.buffer).length<196*1024);
  installHighrise({...site,porch,plat},asset,coll,far,walls);
}
assert.ok(total<19800,'two tower triangle budget');
