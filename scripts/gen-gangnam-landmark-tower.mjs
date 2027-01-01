// Preserve the surveyed 9_16 street parcel. Only the streaming
// work copy receives a low storefront in place of the office block.
import assert from 'node:assert/strict';
import {gzipSync} from 'node:zlib';
import {heightAt} from './bake-props.mjs';
import {installHighrise} from './lib/highrise-site.mjs';
import {gangnamLandmarkTower} from './lib/gangnam-landmark-tower.mjs';

const site={
  id:'gangnam-landmark-tower',name:'랜드마크타워',english:'Landmark Tower',gu:'강남구',
  tile:'9_16',index:235,lobby:235,kind:3,flags:12,previous:1121*.1,keepHeight:true,
  x:4742,z:8417,ry:20.75*Math.PI/180,h:112.1,floors:23,r:32,ground:heightAt,
  labelOrigin:[4741.8,8417.3],oldLabel:'랜드마크 타워',
  // The south and east blade signs extend above the worker's 6.5 m
  // lobby. The upper glass is inset behind the original shop lines.
  signMountCm:{0:[15,14,0,300],1:[15,14],2:[15,14],3:[15,14,0,320]},
  key:'d9edaf377a6de46892f177ff2165858e1e7414957fc24a9e8730e5539f711535',
};
const {asset,coll,far,walls,porch,landing}=await gangnamLandmarkTower(site);
const size=gzipSync(asset.buffer).length;
assert.ok(asset.tris<11000 && asset.buffer.length<450*1024 && size<196*1024,site.id);
console.log(site.id,asset.tris,asset.buffer.length,size,porch,landing);
installHighrise({...site,porch,landing},asset,coll,far,walls);
