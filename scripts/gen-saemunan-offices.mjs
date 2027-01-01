// Four offices along the southern side of Saemunan-ro. Heights remain
// those of the four existing parcels, including the sloping western site.
import assert from 'node:assert/strict';
import { gzipSync } from 'node:zlib';
import { heightAt } from './bake-props.mjs';
import { installHighrise } from './lib/highrise-site.mjs';
import { saemunanOffice } from './lib/saemunan-offices.mjs';

const sites=[
  {id:'saemunan-heungkuk',name:'흥국생명빌딩',english:'Heungkuk Life Building',wing:'H',
    tile:'-2_-1',index:6,previous:122.5,x:-524,z:-346,flags:40,kind:3,
    signMountCm:{0:[0,20],4:[0,16],5:[0,21]},
    ry:25.48*Math.PI/180,r:44,floors:23,h:122.5,base:10.1,roof:114.12,
    entrance:[4,21.8],landing:[-10,-.6],labelOrigin:[-519.1,-350.7],
    key:'6458e68021d936b94bb6c143030b427b61265ca1d268c7c8ed29572cfe486f0e'},
  {id:'saemunan-concordian',name:'콘코디언',english:'Concordian',wing:'C',
    tile:'-1_-1',index:63,previous:119,x:-430,z:-363,flags:8,kind:2,
    signMountCm:{0:[0,20],2:[0,20]},
    ry:0,r:40,floors:29,h:119,base:8.24,roof:112.21,
    entrance:[0,28.85],landing:[19.97,-4.4],labelOrigin:[-430.5,-363],
    key:'b43e6d31e063977c03226a751d4b633636df55181b968df370bc94a60ac95107'},
  {id:'saemunan-s-tower',name:'S타워',english:'S Tower',wing:'S',
    previousName:'S-TOWER(에스타워)',tile:'-1_-1',index:51,previous:839*.1,
    signMountCm:{1:[0,26],3:[0,16]},
    x:-359,z:-367,flags:40,kind:3,ry:0,r:34,floors:20,h:83.9,base:8.31,roof:79.32,
    entrance:[3,23.36],landing:[15.54,4.31],labelOrigin:[-358.8,-366.7],
    key:'cb74088cf23e36721295221be96742d344ea5ca3ff71bb51ede3a52e1d0a420b'},
  // The pavement at the main entrance is 4.46 m above the map anchor.
  {id:'saemunan-officia',name:'광화문오피시아빌딩',english:'Gwanghwamun Officia',wing:'O',
    tile:'-1_-1',index:59,previous:1006*.1,x:-271,z:-360,flags:16,kind:3,
    signMountCm:{3:[0,22],4:[0,22],5:[0,22],7:[0,16]},
    ry:0,r:41,floors:24,h:100.6,base:12.68,roof:93.33,
    entrance:[10,27.55],landing:[-1.53,.07],
    key:'6fa07e6fc8331aa04b36e301431bf0e8ebdc5cdcf45c16b86046fe7aa319c39c'},
];

for(const item of sites){
  const site={...item,lobby:item.index,gu:'종로구',phase:2,sign:item.floors+'F',
    ground:heightAt,unitsPerMetre:180};
  const {asset,coll,far,walls,porch}=await saemunanOffice(site);
  const packed=gzipSync(asset.buffer).length;
  console.log(item.id,asset.tris,asset.buffer.length,packed,porch);
  assert.ok(asset.tris<11500 && asset.buffer.length<450*1024 && packed<196*1024);
  installHighrise({...site,porch},asset,coll,far,walls);
}
