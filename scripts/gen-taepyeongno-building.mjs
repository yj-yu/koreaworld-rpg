// Taepyeongno Building, 73 Sejong-daero, before the proposed recladding.
// Retain the 107.7 m survey and the 108 m map label. An 8.8 m
// double-height street front accommodates all four projecting signs.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {heightAt} from './bake-props.mjs';
import {installHighrise} from './lib/highrise-site.mjs';
import {taepyeongnoBuilding} from './lib/taepyeongno-building.mjs';

const site={
  id:'taepyeongno-building',name:'태평로빌딩',english:'Taepyeongno Building',
  gu:'중구',tile:'-1_0',index:173,lobby:173,flags:40,x:-180,z:400,
  h:107.7,previous:107.7,r:31,floors:26,ground:heightAt,ry:Math.atan2(28.4,8.6),
  keepHeight:true,podium:8.8,labelOrigin:[-180.7,394.8],
  // The end of path 78 is 1.620 m from the old northwest edge.
  // Recess only that corner by 30 cm. Retain all six vertex indices,
  // the original skyline box and the full width of the path.
  skylineCenter:[-180.3,400.15],
  newPts:[-171.1,416.3,-189.8,410.6,-200.7,407.4,-190.2,374.1,-160.7,382.2,-169.3,410.6],
  revisedKey:'76352af8c05c986884a48607f8d19b4b54befda9b1416e284534905cb2183363',
  signMountCm:{1:[14,12],2:[14,12],3:[0,12],4:[14,12]},
  key:'be23baca547e01ad61751d957de609b18c0536376430a7038893fa044b9b090c',
};
const {asset,coll,far,walls,porch,landing}=await taepyeongnoBuilding(site);
const size=gzipSync(asset.buffer).length;
assert.ok(asset.tris<11000 && asset.buffer.length<450*1024 && size<196*1024,site.id);
console.log(site.id,asset.tris,asset.buffer.length,size,porch,landing);
const readMap=()=>JSON.parse(readFileSync('public/chunks/manifest.json'));
const before=readMap();
installHighrise({...site,porch,landing},asset,coll,far,walls);

// A new footprint participates in the school-field input fingerprint.
if(process.argv.includes('--write') || process.argv.includes('--check')){
  const mode=process.argv.includes('--check')?['--check']:[];
  execFileSync(process.execPath,['scripts/build-playgrounds.mjs',...mode],{stdio:'inherit'});
  const after=readMap();
  assert.deepEqual(after.playgrounds,before.playgrounds,'unexpected school field changes');
  const metrics=({playgroundsMeta:{inputSum,...rest}})=>rest;
  assert.deepEqual(metrics(after),metrics(before));
}
