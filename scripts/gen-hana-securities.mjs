// Keep the surveyed 23-storey office in the chunk. The worker replaces
// only its displayed upper floors. The footpath and shops keep their IDs.
import assert from 'node:assert/strict';
import {gzipSync} from 'node:zlib';
import {heightAt} from './bake-props.mjs';
import {installHighrise} from './lib/highrise-site.mjs';
import {hanaSecurities} from './lib/hana-securities.mjs';

const site={
  id:'hana-securities-yeouido',name:'하나증권빌딩',english:'Hana Securities Building',
  gu:'영등포구',tile:'-10_9',index:39,lobby:39,flags:12,x:-4955,z:4862,r:43,
  h:110.6,floors:23,ry:38.2*Math.PI/180,ground:heightAt,keepHeight:true,
  // Match the exact decimetre conversion used by decodeChunk.
  previous:1106*.1,key:'7c9857c66af8edc5a7b5c887e2186c02ed0f3ae4ac4360e6efb34f924e0da7b2',
  // Retire the former high label only. The independent street plaque
  // and clinic share this long wall, clear of the new northeast lobby.
  oldLabel:'하나금용투자빌딩',labelOrigin:[-4955.8,4864],signMountCm:{6:[0,10]},
};
const {asset,coll,far,walls,porch,landing}=await hanaSecurities(site);
const size=gzipSync(asset.buffer).length;
assert.ok(asset.tris<11500 && asset.buffer.length<450*1024 && size<196*1024,site.id);
console.log(site.id,asset.tris,asset.buffer.length,size,porch,landing);
installHighrise({...site,porch,landing},asset,coll,far,walls);
