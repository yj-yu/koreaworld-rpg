// The west and east towers share the shop footprint in the Seoul map.
// Reported heights are different. The assignment of the two heights to
// the wings and the level of the garden terrace are visual estimates.
import assert from 'node:assert/strict';
import {gzipSync} from 'node:zlib';
import {heightAt} from './bake-props.mjs';
import {installHighrise} from './lib/highrise-site.mjs';
import {leaders,central} from './lib/mullae-towers.mjs';

const common={
  tile:'-14_10',kind:3,flags:16,gu:'영등포구',ground:heightAt,
  ry:-Math.PI/30,unitsPerMetre:180,
  letters:{
    동:'71 21 24 81/53 56/16 96/37 67 78 79 6a 3a 29 28 37',
    서:'31 35 19/35 59/55 85/81 8a',
    관:'11 51 55/34 37/17 67/71 78/74 94/29 2a 8a',
    정:'11 51/31 34 16/34 56/54 74/71 76/37 67 78 79 6a 3a 29 28 37',
    원:'21 41 52 43 23 12 21/15 65/45 47/81 88/67 87/28 2a 8a',
  },
};
const towers=[
  {label:'동관',side:1,x:-6872,z:5427,h:155.7,door:5,english:'East'},
  {label:'서관',side:-1,x:-6911,z:5440,h:152,door:14,english:'West'},
];
const sites=[
  {id:'mullae-leaders-view',name:'영등포 SK 리더스뷰',english:'Yeongdeungpo SK Leaders View',
    x:-6872,z:5427,previous:155.70000000000002,h:155.7,r:90,towers,
    index:516,base:20.8,floors:40,build:leaders,
    key:'0ca362b934fe851a64bde57f6b6382b6378c8d56100421b435f42984c7cf014c'},
  {id:'mullae-central-prugio',name:'영등포 센트럴 푸르지오 시티',english:'Yeongdeungpo Central Prugio City',
    x:-6721,z:5384,previous:93.4,h:93.4,r:49,index:159,sign:'180',
    base:14.42,floors:24,build:central,
    key:'031686e1c14f451c75316aa2d2058610f2ba0d0d0598c80455476a2ce720d7db'},
];

for(const t of sites){
  const site={...common,...t,lobby:t.index};
  const {asset,coll,far,walls,doors,landings}=await t.build(site);
  const addresses=t.towers?.map(({label,x,z,h,english},i)=>({
    x,z,h,porch:doors[i],previousName:t.name,addPin:i===1,
    name:t.name+' '+label,english:t.english+' '+english,
  }));
  const packed=gzipSync(asset.buffer).length;
  console.log(t.name,asset.tris,asset.buffer.length,packed,doors,landings);
  assert.ok(asset.tris<11500 && asset.buffer.length<450*1024 && packed<196*1024);
  installHighrise({...site,porch:doors[0],landings,addresses},asset,coll,far,walls);
}
