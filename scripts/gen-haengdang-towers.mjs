// The three addresses are the original map pins along Wangsimni-ro.
// Keep the 42, 40 and 38 storeys and model the four levels of shops
// together. The address heights, deck level and finishes are estimates.
import assert from 'node:assert/strict';
import {gzipSync} from 'node:zlib';
import {heightAt} from './bake-props.mjs';
import {installHighrise} from './lib/highrise-site.mjs';
import {forestTower} from './lib/haengdang-towers.mjs';

const sites=[
  {id:'seoul-forest-sharp-101',wing:'101',name:'서울숲 더샵 101동',english:'Seoul Forest The Sharp 101',
    index:333,tile:'10_2',x:5490,z:1035,angle:-25.8,flags:16,kind:1,previous:147,
    floors:42,h:150,door:13,sign:'101',landing:[-8,6],r:62,base:8.88,
    previousName:'101',
    key:'23c02e63e4313a3fe0396ce15cd0b7a99bd7621e5db164a8d2877c973a556f22'},
  {id:'seoul-forest-sharp-102',wing:'102',name:'서울숲 더샵 102동',english:'Seoul Forest The Sharp 102',
    index:334,tile:'10_2',x:5498,z:1108,angle:-25.3,flags:16,kind:1,previous:140,
    floors:40,h:147,door:13,sign:'102',landing:[-5,4],r:62,base:8.94,
    previousName:'102',
    key:'c5cf6b8e369749814374f3ed5129e4191fe27a74cb9a579f6cf3021f0b41a9f9'},
  {id:'seoul-forest-sharp-103',wing:'103',name:'서울숲 더샵 103동',english:'Seoul Forest The Sharp 103',
    index:338,tile:'10_2',x:5504,z:1182,angle:-26.2,flags:16,kind:1,previous:133,
    floors:38,h:144,door:13,sign:'103',landing:[-6,5],r:62,base:8.13,
    previousName:'103',
    key:'d31db35d591145afebc0c8cbd1bbbc8bd18e660caf4168ee7ad5d6f842f2798d'},
];

for(const block of sites){
  const site={...block,lobby:block.index,ground:heightAt,ry:block.angle*Math.PI/180,
    gu:'성동구',unitsPerMetre:180};
  const {asset,coll,far,walls,doors,landings}=await forestTower(site);
  const packed=gzipSync(asset.buffer).length;
  console.log(site.name,asset.tris,asset.buffer.length,packed,doors[0]);
  assert.ok(asset.tris<11500 && asset.buffer.length<450*1024 && packed<196*1024,site.id);
  assert.equal(doors.length,2);
  installHighrise({...site,porch:doors[0],landings},asset,coll,far,walls);
}
