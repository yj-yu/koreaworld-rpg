// LINA Tower, 48 Sambong-ro. The 104 m height matches Hanlim's report.
// Parcel 163 keeps its original estimated-height bit and geometry.
import assert from 'node:assert/strict';
import {gzipSync} from 'node:zlib';
import {heightAt} from './bake-props.mjs';
import {installHighrise} from './lib/highrise-site.mjs';
import {linaTower} from './lib/lina-tower.mjs';

const site={
  id:'lina-tower',name:'라이나타워',english:'LINA Tower',gu:'종로구',
  tile:'0_-2',index:163,lobby:163,flags:4,kind:4,hEst:1,
  x:174,z:-618,h:104,previous:104,r:34,floors:23,ground:heightAt,
  keepHeight:true,podium:8.8,ry:Math.atan2(36.1,-5.3),
  // This skyline record follows the bounds of the original survey.
  // The many short returns on the west skew its vertex mean by 7.5 m.
  skylineCenter:[173.9,-618.27],skylineBounds:[37.92,49.48],
  signMountCm:{2:[0,14],5:[0,14]},
  key:'161707601e12d844e7a64d2f0e0e99ecdcfefc4f151d93deb6a25c839f017c84',
};
const {asset,coll,far,walls,porch,landing}=await linaTower(site);
const size=gzipSync(asset.buffer).length;
assert.ok(asset.tris<11000 && asset.buffer.length<450*1024 && size<196*1024,site.id);
console.log(site.id,asset.tris,asset.buffer.length,size,porch,landing);
// The previous pin sits in the forecourt. Keep it on the entrance side
// and move only its search point inside the signed parcel.
const addresses=[{name:site.name,english:site.english,h:site.h,porch,
  previousAddress:[195,-613],x:187,z:-613}];
installHighrise({...site,porch,landing,addresses},asset,coll,far,walls);
