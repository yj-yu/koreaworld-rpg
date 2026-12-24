// Two independent office lobbies on the block between Uisadang-daero and
// Yeoui-daero. Leave the nearby S-Trenue and The-K generator independent.
import assert from 'node:assert/strict';
import {gzipSync} from 'node:zlib';
import {heightAt} from './bake-props.mjs';
import {installHighrise} from './lib/highrise-site.mjs';
import {o2Tower} from './lib/yeouido-station-o2.mjs';
import {oneCentinel} from './lib/yeouido-station-centinel.mjs';

const sites=[
  {id:'o2-tower',name:'오투타워',english:'O2 Tower',x:-4813,z:4786,
    index:17,flags:12,angle:37.7,h:134.5,floors:23,r:36,build:o2Tower,
    // The dark transition strip reaches 7.197 m above the datum.
    // On the street face only, the blades also clear 437 mm piers.
    // Six blades face the lane. At 47 cm wide they clear the road.
    // A 34 cm pitch fits seven letters beneath the first office window.
    signMountCm:{9:[34,23,0,108],33:[0,0,0,108,47,34]},
    labelOrigin:[-4814.1,4785.7],
    key:'ede3191d61b91d33ed0be3b2dd22895271839af6374e03670a4a71d77f3f8d12'},
  {id:'one-centinel',name:'ONE CENTINEL',english:'ONE CENTINEL',x:-4747,z:4621,
    index:12,flags:40,angle:37.76,h:134,floors:30,r:37,build:oneCentinel,
    signMountCm:{23:[0,19]},
    labelOrigin:[-4747.4,4622],oldLabel:'신한금융투자타워',
    key:'475b7cc46e3be0e088f8e6e7a66f280ff40974a6694976d8b0d7f04bc13e3fda'},
];
for(const parcel of sites){
  const site={...parcel,tile:'-10_9',gu:'영등포구',lobby:parcel.index,previous:parcel.h,keepHeight:true,
    ground:heightAt,ry:parcel.angle*Math.PI/180};
  const {asset,coll,far,walls,porch,landing}=await site.build(site);
  const size=gzipSync(asset.buffer).length;
  assert.ok(asset.tris<11500 && asset.buffer.length<450*1024 && size<196*1024,site.id);
  console.log(site.id,asset.tris,asset.buffer.length,size,porch,landing);
  installHighrise({...site,porch,landing},asset,coll,far,walls);
}
