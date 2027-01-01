// Two existing parcels north of Jamsil Station. Leave the street pins,
// the shops and the adjacent Hyanggun Tower A in place.
import assert from 'node:assert/strict';
import {gzipSync} from 'node:zlib';
import {heightAt} from './bake-props.mjs';
import {installHighrise} from './lib/highrise-site.mjs';
import {tower730} from './lib/jamsil-tower-730.mjs';
import {sdsWest} from './lib/jamsil-sds-west.mjs';

const parcels=[
  {id:'jamsil-tower-730',address:'570',name:'Tower730',english:'Tower 730',x:10679,z:5625,
    index:24,flags:40,angle:25.3,h:120,floors:27,r:47,build:tower730,
    // Three projecting shop signs continue above the 6.5 m worker shell.
    // Use only the signed walls, measured to the lintel above each sign.
    signMountCm:{1:[5,8,0,70],7:[5,8,0,190]},
    labelOrigin:[10681,5628.2],oldLabel:'타워730',
    key:'a37bafce7107a23e8ee6aa7b0e73ab4605da5f38d36f12d00341c52281e673ee'},
  {id:'jamsil-sds-west',address:'125',name:'삼성SDS',english:'Samsung SDS',x:10807,z:5573,
    index:6,flags:16,angle:22.02,h:129.7,floors:30,r:41,build:sdsWest,
    labelOrigin:[10806.9,5572.6],oldLabel:'향군타워',
    key:'8ecb57f2a2efac194964a344568e82cd0819f26fc727f705c7de017ecc6e63b1'},
];
for(const parcel of parcels){
  const site={...parcel,tile:'21_11',gu:'송파구',lobby:parcel.index,keepHeight:true,
    previous:Math.round(parcel.h*10)*.1,ground:heightAt,ry:parcel.angle*Math.PI/180};
  const {asset,coll,far,walls,porch,landing}=await site.build(site);
  const size=gzipSync(asset.buffer).length;
  assert.ok(asset.tris<11500 && asset.buffer.length<450*1024 && size<196*1024,site.id);
  console.log(site.id,asset.tris,asset.buffer.length,size,porch,landing);
  installHighrise({...site,porch,landing},asset,coll,far,walls);
}
