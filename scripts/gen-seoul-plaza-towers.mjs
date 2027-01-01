// Buildings round Seoul Plaza in place of plain blocks: President Hotel, the brown office block beside it, Westin Josun, Korea Press
// Center and Koreana Hotel. Two models, one draw each.
// node scripts/gen-seoul-plaza-towers.mjs --write | --check
import { gzipSync } from 'node:zlib';
import { heightAt } from './bake-props.mjs';
import { inset } from './lib/hanok-roof.mjs';
import { hideParcels, installSlab, pruneSigns } from './lib/slab-site.mjs';
import { insetEach } from './lib/ring-walls.mjs';
import * as T from './lib/seoul-plaza-towers.mjs';
import { minAreaRect } from '../src/footprint-metrics.js';

const place=([x,z],level)=>{const dem=heightAt(x,z);return {x,z,dem,ground:+(level-dem).toFixed(2)};};
// The old lots stay as low blocks, so doors, addresses and collision keep their place. Where shops face the street the block stands a
// hand outside the wall of the model and carries the street's own shop fronts and signs.
const lot=([x,z],ring,d)=>inset(ring,d).map(([a,b])=>[+(a+x).toFixed(1),+(b+z).toFixed(1)]);
// Shop fronts on the street walls only. Walls towards the garden of Hwangudan, where behind([x, z]) holds, stay d metres inside.
const street=([x,z],ring,d,behind)=>insetEach(ring,i=>{const a=ring[i],b=ring[(i+1)%ring.length];return behind([(a[0]+b[0])/2+x,(a[1]+b[1])/2+z])?d:-.25;}).map(([a,b])=>[+(a+x).toFixed(1),+(b+z).toFixed(1)]);
const far=(ground,ring,h,color,foot=-6)=>{const {cx,cz,w,d,yaw}=minAreaRect(ring.flat());return [cx,foot<0?foot:ground+foot,cz,w-.6,foot<0?ground+h-foot:h-foot,d-.6,-yaw,color];};

const east={
  id:'seoul-plaza-east',name:'서울광장 동쪽 호텔가',english:'Hotels east of Seoul Plaza',gu:'중구',...place(T.EAST,44.7),r:110,tile:'0_0',
  pins:[
    {x:120,z:98,h:T.PRESIDENT,name:'프레지던트호텔',english:'President Hotel'},
    {x:180,z:230,h:T.WESTIN,name:'웨스틴 조선 서울',previous:'웨스틴 조선호텔',english:'The Westin Josun Seoul'},
  ],
  oldLabel:[['프레지던트호텔',123.2,97.9]],
  parcels:[
    {index:6,was:90,h:5.2,earlier:9,tint:[205,190,170],at:[118.22,84.16],key:'d3bfa31d5abac11028e56587bfde55e8987c881d540655377d19a60dcecdf599',pts:street(T.EAST,T.PODIUMRING,3,([x,z])=>x>141||z>100&&x>105)},
    {index:7,was:55.2,h:5,earlier:9,tint:[130,106,82],at:[106.11,132.42],key:'0487ea68ffcd91c5ae03c8050df4e2dfb44167a5b2cf4cbaa479792f50e2a750',pts:street(T.EAST,T.BROWNRING,1.5,([x,z])=>x>112&&z>115)},
    {index:42,was:56.5,h:9,tint:[150,132,124],at:[179.4,241.77],key:'14d30a91ba4346db9a26e9f30b390dbd8b032c00f09d74b3838cc8b9434db760',pts:lot(T.EAST,T.WESTINRING,2)},
  ],
};
const north={
  id:'seoul-plaza-north',name:'서울광장 북쪽 고층가',english:'Towers north of Seoul Plaza',gu:'중구',...place(T.NORTH,40.8),r:90,tile:'-1_-1',
  pins:[
    {x:-13,z:-100,h:T.PRESS,name:'한국프레스센터',english:'Korea Press Center'},
    {x:-118,z:-192,h:T.KOREANA,name:'코리아나호텔',english:'Koreana Hotel'},
  ],
  oldLabel:[['프레스센터',-9.7,-102.4],['호텔코리아나',-124.1,-193.1]],
  parcels:[
    {index:70,was:70,h:9,tint:[182,178,170],at:[-9.42,-105.44],key:'51194737b234aba23961f1b08a74c1196980907179fae888515cbdd972f7ba4f',pts:lot(T.NORTH,T.PRESSRING,3)},
    {index:77,was:84,h:5.6,earlier:9,tint:[128,144,160],at:[-128.29,-199.24],key:'087ab78c15feae7499215a39ba46b80515c541f857a90bc888b4c5fc1cd14458',pts:lot(T.NORTH,T.KOREANARING,-.25)},
  ],
};
east.h=+(east.ground+T.PRESIDENT).toFixed(2); north.h=+(north.ground+T.PRESS).toFixed(2);
// The low wing that the model draws itself.
hideParcels('0_0',[{index:185,key:'2710c1a04ec5f1fe75abbf8952c4807c8cacdd808dec6ff192ca9cbd91a02da1'}]);
for(const [site,build,shapes] of [
  [east,T.plazaEast,g=>[far(g,T.PODIUMRING,T.PODIUM,0xb79c78),far(g,T.FRONTSLAB,T.PRESIDENT,0xc4a692),far(g,T.REARSLAB,T.REAR,0xcfc6b2),far(g,T.BROWNRING,T.BROWN,0x7d6a55),far(g,T.WESTINRING,T.WESTIN,0x8f7f78),far(g,T.BALLRING,T.BALL,0x9a8a82)]],
  [north,T.plazaNorth,g=>[far(g,T.PRESSRING,T.PRESS,0x9f9d98),far(g,T.KOREANARING,T.KOREANA,0x74879c),far(g,T.WINGRING,T.WING,0x9aa2a6)]],
]) {
  const {asset,coll}=await build(site), {buffer,tris,low}=asset, blocks=shapes(site.ground);
  console.log(site.name,{tris,low,bytes:buffer.length,gzip:gzipSync(buffer).length});
  installSlab(site,asset,coll,blocks,blocks.map(b=>b[4]<30?0:2));
  pruneSigns(site.tile);
}
