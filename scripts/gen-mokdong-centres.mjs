// Mok-dong, Seoul. Keep the studio wing's shop parcel intact. The
// completed broadcast centre has 22 levels per the builder's listing.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { decodeChunk } from '../src/chunk-format.js';
import { heightAt } from './bake-props.mjs';
import { installHighrise } from './lib/highrise-site.mjs';
import { mokdongCentre } from './lib/mokdong-centres.mjs';

const tile='-19_8';
const profiles=[
  {id:'mokdong-broadcast-center',name:'SBS방송센터',english:'SBS Broadcasting Center',sign:'방송센터',
    index:27,x:-9218,z:4164,flags:40,kind:7,previous:1629*.1,
    key:'955159aded12c4570a37f59fc7027df6a4a80cb25a8692dbeadd8b8c0fd5eaf5',
    // Roof and antenna tip are separate estimates. The lift ends on the pad.
    h:117,tip:145,floors:22,r:93,ry:-.177,door:6,landing:[-8.78,.38]},
  {id:'mokdong-41-tower',name:'현대41타워',english:'Hyundai 41 Tower',sign:'41타워',
    index:14,x:-9026,z:4244,flags:16,kind:3,previous:168,
    signMountCm:{0:[0,16],1:[0,20],4:[0,19]},
    key:'d9f6a8f11f55e618335f926b15b296a4f8692c2d10080128ff6f8e0b545fc3b6',
    h:167.95,floors:41,r:57,ry:-.178,door:0,landing:[7.25,3.4],
    oldLabel:'현대 41타워',labelOrigin:[-9020.4,4249.5]},
];

// A future survey may change this adjoining lot without touching #27.
const studio=decodeChunk(readFileSync('public/chunks/c_'+tile+'.bin')).buildings[26];
assert.equal(createHash('sha256').update(JSON.stringify(studio)).digest('hex'),
  '8fb15dfbeccf57c0ed56ab325a916f9032d6a2e9e0544d984262df439cbe01f6','refit the north studio');

for(const data of profiles){
  const site={...data,gu:'양천구',tile,lobby:data.index,ground:heightAt,unitsPerMetre:188};
  const {asset,coll,far,walls,porch}=await mokdongCentre(site);
  const zipped=gzipSync(asset.buffer).length;
  console.log(data.name,asset.tris,asset.buffer.length,zipped,porch);
  assert.ok(asset.tris<11500 && asset.buffer.length<450*1024 && zipped<196*1024);
  installHighrise({...site,porch},asset,coll,far,walls);
}
