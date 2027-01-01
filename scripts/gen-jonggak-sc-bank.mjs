// The main office and its five-floor wing meet across a tile edge.
// Both surveyed heights stay in the source. fitLots changes the two
// worker copies, so the street and the skyline share a single tower.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {decodeChunk} from '../src/chunk-format.js';
import {heightAt} from './bake-props.mjs';
import {installHighrise} from './lib/highrise-site.mjs';
import {jonggakBank} from './lib/jonggak-sc-bank.mjs';

const site={
  id:'jonggak-sc-bank',name:'한국스탠다드차타드은행 빌딩',english:'Standard Chartered Bank Korea Building',
  gu:'종로구',x:389,z:-506,ry:-2.2*Math.PI/180,h:98.7,floors:22,r:58,ground:heightAt,
  keepHeight:true,
};
const parcels=[
  {tile:'0_-2',index:388,previous:987*.1,flags:40,
    // The north shopping street retains both projecting signs above
    // the panels. The first continuous stone lintel starts at 7.4 m.
    signMountCm:{5:[5,9,0,124]},
    key:'b8a2084518d7b42b612be79791b30ef6954623ddf67446c077a34e4bee0cd85a'},
  {tile:'0_-1',index:95,previous:778*.1,flags:4,
    labelOrigin:[384.6,-476.9],oldLabel:'제일은행빌딩',
    key:'5aa7ac1f12528d7e27a14bbf655ba2a6f906904f8d8c012c4812f12adf0340d2'},
];
// Verify both outlines before installing either part of the building.
const rings=parcels.map(({tile,index,key})=>{
  const {buildings}=decodeChunk(readFileSync('public/chunks/c_'+tile+'.bin'));
  const lot=buildings[index];
  assert.equal(createHash('sha256').update(JSON.stringify(lot)).digest('hex'),key,tile);
  return lot.pts;
});
const {asset,coll,far,walls,porch,landing}=await jonggakBank(site,rings);
const size=gzipSync(asset.buffer).length;
assert.ok(asset.tris<11000 && asset.buffer.length<450*1024 && size<196*1024,site.id);
console.log(site.id,asset.tris,asset.buffer.length,size,porch,landing);
// The id, address, porch and destination are identical on both passes.
// Only the tile, lot, label and low street proxy change between them.
for(const part of parcels){
  installHighrise({...site,...part,lobby:part.index,porch,landing},asset,coll,far,walls);
}
