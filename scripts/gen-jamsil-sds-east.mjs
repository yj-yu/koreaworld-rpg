// The original 105 m street record stays in c_21_11.bin. Only the
// fitted lot in the working set is reduced to the glazed lobby.
import assert from 'node:assert/strict';
import {gzipSync} from 'node:zlib';
import {heightAt} from './bake-props.mjs';
import {installHighrise} from './lib/highrise-site.mjs';
import {sdsEast} from './lib/jamsil-sds-east.mjs';

const site={
  id:'jamsil-sds-east',name:'향군타워',english:'Hyanggun Tower',gu:'송파구',
  tile:'21_11',index:29,lobby:29,flags:0,previous:105,keepHeight:true,
  x:10887,z:5548,ry:23.05*Math.PI/180,h:129.8,floors:30,r:54,
  address:'123',ground:heightAt,
  key:'afc380cff5a3ba85367932718c94e27bcf4f9eeb42020f849f7c8719d631e819',
};
const {asset,coll,far,walls,porch,landing}=await sdsEast(site);
const size=gzipSync(asset.buffer).length;
assert.ok(asset.tris<11500 && asset.buffer.length<450*1024 && size<196*1024,site.id);
console.log(site.id,asset.tris,asset.buffer.length,size,porch,landing);
installHighrise({...site,porch,landing},asset,coll,far,walls);
