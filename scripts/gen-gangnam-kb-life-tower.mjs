// Keep the original curved parcel and road widths at Bangbang junction.
import assert from 'node:assert/strict';
import {gzipSync} from 'node:zlib';
import {heightAt} from './bake-props.mjs';
import {installHighrise} from './lib/highrise-site.mjs';
import {gangnamKbLifeTower} from './lib/gangnam-kb-life-tower.mjs';

const site={
  id:'gangnam-kb-life-tower',name:'KB라이프타워',english:'KB Life Tower',gu:'강남구',
  tile:'9_16',index:236,lobby:236,kind:3,flags:48,previous:99.4,keepHeight:true,
  x:4771,z:8487,ry:20.75*Math.PI/180,h:99.4,floors:22,r:45,ground:heightAt,
  labelOrigin:[4778,8482.1],oldLabel:'푸르덴셜타워',
  // Keep the old street plaque and both real businesses on the north
  // elevation. The vertical cosmetics board rises into the second floor.
  signMountCm:{40:[15,14],42:[15,14,0,240]},
  key:'3b24ea084de9d7c6e02665b8c96f0317a7a4ffc278ad493bb4e95b18f689a9f4',
};
const {asset,coll,far,walls,porch,landing}=await gangnamKbLifeTower(site);
const size=gzipSync(asset.buffer).length;
assert.ok(asset.tris<11000 && asset.buffer.length<450*1024 && size<196*1024,site.id);
console.log(site.id,asset.tris,asset.buffer.length,size,porch,landing);
installHighrise({...site,porch,landing},asset,coll,far,walls);
