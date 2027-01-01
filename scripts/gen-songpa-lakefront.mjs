// Two independent survey records, one complex at 209 Jamsil-ro.
// Keep both 130 m parcels and all roads in the published street tile.
import assert from 'node:assert/strict';
import {gzipSync} from 'node:zlib';
import {heightAt} from './bake-props.mjs';
import {installHighrise} from './lib/highrise-site.mjs';
import {songpaLakefront} from './lib/songpa-lakefront.mjs';

const towers=[
  {id:'jamsil-sofitel',name:'소피텔 앰배서더',english:'Sofitel Ambassador Seoul',
    x:11314,z:5838,index:86,flags:20,floors:32,r:43,
    signMountCm:{1:[12,10],2:[12,10],3:[12,10,0,180],4:[12,10,0,330]},
    key:'a35a92e9dac20c3716c1086a2d5a2aadcab38e694bdbc28b5717f28665540e40'},
  {id:'kt-songpa-tower',name:'KT송파빌딩',english:'KT Songpa Building',
    x:11354,z:5818,index:88,flags:24,floors:28,r:36,labelOrigin:[11360.2,5818.2],
    // The office has three commercial levels below the first office
    // floor (14.64 m). Keep its glass wall tall enough for both rows
    // of shops and all five projecting signs, including the stacked pair.
    podium:13,signMountCm:{0:[12,10],1:[12,10],4:[12,10]},
    key:'776549e250339dcd2753f65edc1b4053e8eb2b93a27014d10c66617ef8cf69b1'},
];
for(const tower of towers){
  const site={...tower,tile:'22_11',gu:'송파구',lobby:tower.index,kind:2,
    h:130,previous:130,keepHeight:true,ry:Math.PI/8,ground:heightAt};
  const {asset,coll,far,walls,porch,landing}=await songpaLakefront(site);
  const size=gzipSync(asset.buffer).length;
  assert.ok(asset.tris<11500 && asset.buffer.length<450*1024 && size<196*1024,site.id);
  console.log(site.id,asset.tris,asset.buffer.length,size,porch,landing);
  installHighrise({...site,porch,landing},asset,coll,far,walls);
}
