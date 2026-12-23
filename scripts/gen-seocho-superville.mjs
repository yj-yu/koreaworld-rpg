// Hyundai Superville, Seocho. The 150.6 m site originally held the tallest
// box in this complex, but it is the T-shaped shopping block. Keep that
// address for retail and move the tall silhouettes to the actual lots.
import assert from 'node:assert/strict';
import {gzipSync} from 'node:zlib';
import {heightAt} from './bake-props.mjs';
import {installHighrise} from './lib/highrise-site.mjs';
import {superville} from './lib/superville.mjs';

const sites=[
  {id:'seocho-superville-a',wing:'a',name:'현대슈퍼빌 A동',english:'Hyundai Superville A',
    index:16,x:3375,z:9233,flags:8,kind:3,previous:131.9,h:162,floors:46,door:13,sign:'A동',
    signMountCm:{13:[0,24]},
    landing:[3.45,1.31],r:33,base:8.57,addPin:true,
    key:'5167df63f3978b27b001e73f9f7da9684670111e23f8569ba80fe40f9936773f'},
  {id:'seocho-superville-b',wing:'b',name:'현대슈퍼빌 B동',english:'Hyundai Superville B',
    index:12,x:3324,z:9258,flags:12,kind:3,previous:106.30000000000001,h:130,floors:37,door:13,sign:'B동',
    signMountCm:{12:[0,28],21:[0,40]},
    landing:[-5.53,3.45],r:33,base:8.57,addPin:true,
    key:'5360ddbb9c74e640edf6e5c4a00d0cd051de8a78270a0140b24ff47c52854181'},
  {id:'seocho-superville-c',wing:'c',name:'현대슈퍼빌 C동',english:'Hyundai Superville C',
    index:15,x:3308,z:9323,flags:4,kind:3,previous:69.2,h:86,floors:24,door:15,sign:'C동',
    landing:[1.12,1.37],r:30,base:9.64,addPin:true,
    key:'6ecfdd9007469674750bd83f11ce63c2356620d77003326e4e56743065187244'},
  {id:'seocho-superville-d',wing:'d',name:'현대슈퍼빌 D동',english:'Hyundai Superville D',
    index:18,x:3434,z:9253,flags:12,kind:3,previous:63.5,h:78,floors:22,door:14,sign:'D동',
    landing:[-0.84,3.55],r:30,base:8.57,addPin:true,
    key:'60ecb692ca695e2298285295909cea83335fc75580cdaaddddff07205f5c79cc'},
  {id:'seocho-superville-shops',wing:'shops',name:'현대슈퍼빌 상가',english:'Hyundai Superville Shops',
    index:11,x:3408,z:9186,flags:56,kind:1,previous:150.6,h:51,floors:13,door:4,sign:'15',
    landing:[-1.37,-9.74],r:46,base:8.57,previousName:'현대슈퍼빌',
    key:'bff283da1c3ca622965ae1bde6e80e994c2a5acd4d068a512b0acf5e532ccec6'},
];

for(const block of sites){
  const site={...block,tile:'6_18',lobby:block.index,ground:heightAt,ry:Math.PI*.15,
    gu:'서초구',unitsPerMetre:180,letters:{
      동:'81 21 24 84/54 56/16 96/37 67 78 79 6a 3a 29 28 37',
    }};
  const {asset,coll,far,walls,doors}=await superville(site);
  const packed=gzipSync(asset.buffer).length;
  console.log(site.name,asset.tris,asset.buffer.length,packed,doors[0]);
  assert.ok(asset.tris<11500 && asset.buffer.length<450*1024 && packed<196*1024,site.id);
  assert.equal(doors.length,1);
  installHighrise({...site,porch:doors[0]},asset,coll,far,walls);
}
