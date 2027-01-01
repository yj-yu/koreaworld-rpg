// The B wing at 67 Toegye-ro has 25 physical storeys. Floors 12 and
// 14 are consecutive and the restaurant on top is marked 26.
// Retain the map address, seven-corner hotel lot and its south sign.
import assert from 'node:assert/strict';
import {gzipSync} from 'node:zlib';
import {heightAt} from './bake-props.mjs';
import {installHighrise} from './lib/highrise-site.mjs';
import {lescapeHotel} from './lib/lescape-hotel.mjs';

const site={
  id:'lescape-hotel',name:'레스케이프 호텔',english:"L'Escape Hotel",
  gu:'중구',tile:'0_1',index:366,lobby:366,flags:28,kind:2,x:130,z:753,
  h:101,previous:101,r:29,floors:25,ground:heightAt,ry:Math.atan2(10.1,29.3),
  keepHeight:true,signMountCm:{5:[0,11]},labelOrigin:[128.6,754.4],
  key:'9e1fc8ee2eae6c9fc1522cdb3fe16665c36e58791c07ee652e0e709027661006',
};
const {asset,coll,far,walls,porch,landing}=await lescapeHotel(site);
const size=gzipSync(asset.buffer).length;
assert.ok(asset.tris<11500 && asset.buffer.length<450*1024 && size<196*1024,site.id);
console.log(site.id,asset.tris,asset.buffer.length,size,porch,landing);
installHighrise({...site,porch,landing},asset,coll,far,walls);
