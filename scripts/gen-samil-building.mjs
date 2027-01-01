// Samil Building, 85 Cheonggyecheon-ro. Keep the survey, ARCH index,
// address and street below the replacement curtain wall intact.
import assert from 'node:assert/strict';
import {gzipSync} from 'node:zlib';
import {heightAt} from './bake-props.mjs';
import {installHighrise} from './lib/highrise-site.mjs';
import {samilBuilding} from './lib/samil-building.mjs';

const site={
  id:'samil-building',name:'31빌딩',english:'Samil Building',gu:'종로구',
  tile:'1_-1',index:32,lobby:32,flags:20,x:806,z:-244,h:110.8,r:32,
  floors:31,ry:-Math.atan2(.7,39.7),ground:heightAt,
  keepHeight:true,previous:1108*.1,
  key:'eacc4783cd1f5292025a0a0d9a585265ccd6e048fadbf3ecde5774254cf806c9',
  // The retained skyline box predates the corrected eight-point outline.
  skylineCenter:[805.6875,-243.7125],
  signMountCm:{1:[0,8],5:[0,8],7:[0,8]},
};
const {asset,coll,far,walls,porch,landing}=await samilBuilding(site);
const size=gzipSync(asset.buffer).length;
assert.ok(asset.tris<11500 && asset.buffer.length<450*1024 && size<196*1024,site.id);
console.log(site.id,asset.tris,asset.buffer.length,size,porch,landing);
installHighrise({...site,porch,landing},asset,coll,far,walls);
