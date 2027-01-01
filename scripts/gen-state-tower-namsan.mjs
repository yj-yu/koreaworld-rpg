// State Tower Namsan, 100 Toegye-ro. Keep the old survey and address.
// The south side climbs 4.74 m above the anchor. A 9.6 m fitted lobby
// preserves the original wall and lintel of the shop on the high corner.
import assert from 'node:assert/strict';
import {gzipSync} from 'node:zlib';
import {heightAt} from './bake-props.mjs';
import {installHighrise} from './lib/highrise-site.mjs';
import {stateTowerNamsan} from './lib/state-tower-namsan.mjs';

const site={
  id:'state-tower-namsan',name:'스테이트타워남산',english:'State Tower Namsan',
  gu:'중구',tile:'0_1',index:325,lobby:325,flags:48,x:430,z:700,
  h:107,previous:107,r:39,floors:24,ground:heightAt,ry:Math.atan2(4.1,47.4),
  keepHeight:true,podium:9.6,hEst:0,
  signMountCm:{1:[8,11],3:[0,8],4:[0,11]},
  labelOrigin:[436.2,700.2],
  key:'7d80d6ba7ed0b3a8c194b19d7711fdb81bc89e090993be0d9cf9e8ca09531da4',
};
const {asset,coll,far,walls,porch,landing}=await stateTowerNamsan(site);
const size=gzipSync(asset.buffer).length;
assert.ok(asset.tris<11500 && asset.buffer.length<450*1024 && size<196*1024,site.id);
console.log(site.id,asset.tris,asset.buffer.length,size,porch,landing);
installHighrise({...site,porch,landing},asset,coll,far,walls);
