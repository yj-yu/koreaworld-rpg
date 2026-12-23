// Yeouidong-ro and 63-ro, west of the existing 63 Building model.
// The two 40-storey blocks have one original parcel. Keep its southwest
// address, and give the northeast block its own porch and lift.
import assert from 'node:assert/strict';
import {gzipSync} from 'node:zlib';
import {heightAt} from './bake-props.mjs';
import {installHighrise} from './lib/highrise-site.mjs';
import {richensia} from './lib/yeouido-riverside-richensia.mjs';
import {riverTower,combi} from './lib/yeouido-riverside-63-ro.mjs';

// The assignment of the two reported heights is an estimate. Directions
// avoid assigning the A and B names on the basis of a single map pin.
const wings=[
  {side:1,x:-3361,z:5292,h:152,door:51,label:'북동관',english:'Northeast'},
  {side:-1,x:-3415,z:5339,h:146,door:26,label:'남서관',english:'Southwest'},
];
const sites=[
  {id:'yeouido-richensia',name:'여의도금호리첸시아',english:'Yeouido Kumho Richensia',
    index:13,flags:16,kind:1,previous:140,angle:38.4,x:-3415,z:5339,
    floors:40,h:152,r:99,wings,build:richensia,
    key:'e00530098da4cf7edd29eeb2627199b7c0717fd9e12f31d808e697e0165f898d'},
  {id:'yeouido-river-tower',name:'리버타워',english:'River Tower',
    index:11,flags:12,kind:1,previous:129.5,angle:37.8,x:-3476,z:5220,
    floors:37,h:129.5,r:42,build:riverTower,
    key:'5c929a94255d9bc4715baaa02a6e7310fab52052b538c2d0a75dd36c89c9da61'},
  {id:'yeouido-combi',name:'콤비빌딩',english:'Combi Building',
    index:8,flags:16,kind:3,previous:88.2,angle:38.2,x:-3447,z:5282,
    floors:24,h:88.2,r:45,build:combi,
    // The seventh wall reaches 7.11 m. Clear its projecting trim by
    // moving the blade faces 2 cm out. Keep the shop fronts in place.
    signMountCm:{6:[2,0,0,61]},
    key:'95fd7bc06a993d3a5b408b439da5f19c012a37a1fe7cc7deed6b623d4df9f7b9'},
];

for(const block of sites){
  const site={...block,gu:'영등포구',tile:'-7_10',ground:heightAt,lobby:block.index,
    ry:block.angle*Math.PI/180,unitsPerMetre:180};
  const {asset,coll,far,walls,doors,landings}=await site.build(site);
  const addresses=site.wings?.map(({x,z,h,english,label},i)=>({
    x,z,h,porch:doors[i],addPin:i===0,previousName:site.name,
    name:site.name+' '+label,english:site.english+' '+english,
  }));
  const packed=gzipSync(asset.buffer).length;
  console.log(site.id,asset.tris,asset.buffer.length,packed,doors,landings);
  assert.ok(asset.tris<11500 && asset.buffer.length<450*1024 && packed<196*1024,site.id);
  installHighrise({...site,addresses,landings,porch:doors[0]},asset,coll,far,walls);
}
