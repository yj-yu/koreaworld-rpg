// Eulji-ro, Seoul. Keep the mapped address, original shop records and
// pedestrian parcel. Use the game's existing SKT roof label for the height.
import assert from 'node:assert/strict';
import { gzipSync } from 'node:zlib';
import { heightAt } from './bake-props.mjs';
import { installHighrise } from './lib/highrise-site.mjs';
import { skTower } from './lib/euljiro-t-tower.mjs';

const site={
  id:'euljiro-t-tower',name:'SK T-타워',english:'SK T-Tower',gu:'중구',sign:'T타워',
  tile:'1_0',index:354,lobby:354,x:624,z:3,ry:0,flags:20,kind:3,previous:115.5,
  key:'bfc8147480c94308e1103b01e067de8250a40e6e6e3901b1f5b59ed8823509a8',
  h:148.7,floors:33,r:51,ground:heightAt,unitsPerMetre:208,
  oldLabel:'SKT타워',labelOrigin:[627.4,3.4],landing:[24.47,5.11],
};
const {asset,coll,far,walls,porch}=await skTower(site);
const zipped=gzipSync(asset.buffer).length;
console.log(site.name,asset.tris,asset.buffer.length,zipped,porch);
assert.ok(asset.tris<11500 && asset.buffer.length<450*1024 && zipped<196*1024);
installHighrise({...site,porch},asset,coll,far,walls);
