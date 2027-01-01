// The city parcel groups A and B. Only the two storeys at the sky
// gym connect above the shared street floor.
import assert from 'node:assert/strict';
import { gzipSync } from 'node:zlib';
import { heightAt } from './bake-props.mjs';
import { installHighrise } from './lib/highrise-site.mjs';
import { residences } from './lib/dcube-residences.mjs';

const site={
  id:'dcube-residences',name:'디큐브시티 아파트동',english:'D-Cube City Residences',gu:'구로구',
  tile:'-16_12',index:41,lobby:41,flags:12,kind:1,
  key:'6c5df3e99cba8eba5bf338380bb99a6564b236aeccfce8debc73ef01f5dfd4b4',
  x:-7915,z:6474,ry:.674,r:67,previous:1856*.1,h:185.6,
  ground:heightAt,unitsPerMetre:170,panelOpacity:.38,
  // Estimate level 30 from the measured top occupied level (173.45 m).
  landings:[[-16,-18.6,51],[14,29.4,51],[0,5.9,30,102.05]],
};
const {asset,coll,far,walls,porch}=await residences(site);
const zipped=gzipSync(asset.buffer).length;
console.log(site.name,asset.tris,asset.buffer.length,zipped,porch);
assert.ok(asset.tris<12000&&asset.buffer.length<450*1024&&zipped<196*1024);
installHighrise({...site,porch},asset,coll,far,walls);
