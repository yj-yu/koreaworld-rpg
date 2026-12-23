// Jungnim-dong. One shop parcel carries two separately addressed towers.
// The north office and south residential tower have distinct roof heights.
import assert from 'node:assert/strict';
import {gzipSync} from 'node:zlib';
import {heightAt} from './bake-props.mjs';
import {installHighrise} from './lib/highrise-site.mjs';
import {brownstone} from './lib/brownstone.mjs';

const towers=[
  {number:101,x:-876,z:592,h:154.4,floors:39,cz:-46.7,roof:143.4,entry:-45.5},
  {number:102,x:-851,z:665,h:138.6,floors:35,cz:28.6,roof:128.6,entry:29},
];
const site={
  id:'jungnim-brownstone',name:'브라운스톤 서울',english:'Brownstone Seoul',
  gu:'중구',tile:'-2_1',index:255,lobby:255,flags:40,previous:136.5,
    signMountCm:{19:[0,17]},
  key:'1aec38f8ec843a5a22f38d1d9993babeaf8f681e173526b5a8c87cdebed8137a',
  x:-859,z:638,ry:20.8*Math.PI/180,r:74,h:towers[0].h,unitsPerMetre:180,
  ground:heightAt,towers,base:29.6,deck:11.8,
  oldNumbers:[
    [-876,591.5,-.346,-.938,13.1,11.4,150.4,'1'],
    [-851.2,663.4,-.365,-.931,12.7,11.5,150.4,'1'],
  ],
};
const {asset,coll,far,walls,doors,landings}=await brownstone(site);
const addresses=towers.map(({number,x,z,h},index)=>({
  x,z,h,porch:doors[index],previousName:'브라운스톤서울',
  name:site.name+' '+number+'동',english:site.english+' '+number,
}));
const packed=gzipSync(asset.buffer).length;
console.log(site.name,asset.tris,asset.buffer.length,packed,doors);
assert.ok(asset.tris<11500 && asset.buffer.length<450*1024 && packed<196*1024);
installHighrise({...site,porch:doors[0],landings,addresses},asset,coll,far,walls);
