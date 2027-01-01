// The entrance, skyline and near model share one anchor per street parcel.
// Duotris occupies one retail parcel but has two separate tower lifts.
import assert from 'node:assert/strict';
import { gzipSync } from 'node:zlib';
import { heightAt } from './bake-props.mjs';
import { installHighrise } from './lib/highrise-site.mjs';
import { manguRoad } from './lib/mangu-road.mjs';

const towers=[
  {id:'sangbong-amco-a',name:'상봉 프레미어스 엠코 A동',english:"Sangbong Premier's AMCO A",previousName:'A동',
    wing:'A',sign:'상봉A',tile:'19_-7',index:632,previous:159,x:9851,z:-3490,flags:40,kind:1,r:58,
    floors:43,h:159,base:8.68,roof:152.82,entrance:[13,15.86],landing:[11.93,15.35],
    skylineCenter:[9851.40625,-3489.52490234375],
    key:'011f78e76a860aa1f3966a36c61f6e090cde7a29ea1308e3fec426d0b42c79f7',deg:-25.6},
  {id:'sangbong-amco-b',name:'상봉 프레미어스 엠코 B동',english:"Sangbong Premier's AMCO B",previousName:'B동',
    wing:'B',sign:'상봉B',tile:'19_-8',index:668,previous:159,x:9965,z:-3527,flags:56,kind:1,r:125,
    floors:43,h:159,base:8.91,roof:152.82,entrance:[13,16.06],landing:[11.93,15.35],
    key:'e257f29cc965ba8ae12c22eb61f56df6f96c02a97aad514c5cfcf81f3eee3c4c',deg:-25.6},
  {id:'sangbong-amco-c',name:'상봉 프레미어스 엠코 C동',english:"Sangbong Premier's AMCO C",addPin:true,wing:'C',
    sign:'상봉C',tile:'20_-8',index:345,previous:168,x:10026,z:-3532,flags:0,kind:1,r:64,floors:48,h:184.7,
    base:9.04,roof:179.08,entrance:[9,21.5],landing:[3.9,2.6],
    key:'1d1049dace2c0387189436a958e3f746fab263848cd5ac2647f81719872a2b84',deg:15},
  {id:'sangbong-duotris',name:'상봉 듀오트리스',english:'Sangbong Duotris',wing:'D',sign:'동관',tile:'20_-7',
    index:114,previous:134,x:10089,z:-3430,flags:16,kind:1,r:75,floors:41,h:155,base:8.4,roof:147.8,
    entrance:[17,41.5],landing:[-22.2,-17.4],landings:[[-22.2,-17.4,41],[10.49,27.19,41]],
    key:'bcc885e0c0089b8e11b55662c3123657fc9d59fc75b425fd0b6d640699b28b3e',deg:-45},
];

for(const definition of towers){
  const site={...definition,gu:'중랑구',phase:2,lobby:definition.index,ground:heightAt,
    ry:definition.deg*Math.PI/180,unitsPerMetre:160};
  const {asset,coll,far,walls,porch,landings}=await manguRoad(site);
  const packed=gzipSync(asset.buffer).length;
  console.log(site.name,asset.tris,asset.buffer.length,packed,porch);
  assert.ok(asset.tris<12000 && asset.buffer.length<450*1024 && packed<196*1024);
  installHighrise({...site,porch,landings},asset,coll,far,walls);
}
