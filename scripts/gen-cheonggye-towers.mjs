// Buildings along Cheonggyecheon between Cheonggye Plaza and Gwanggyo in place of plain blocks: six on the south bank and three on
// the north bank. Two models, one draw each.
// node scripts/gen-cheonggye-towers.mjs --write | --check
import { gzipSync } from 'node:zlib';
import { heightAt } from './bake-props.mjs';
import { inset } from './lib/hanok-roof.mjs';
import { installSlab, pruneSigns } from './lib/slab-site.mjs';
import * as T from './lib/cheonggye-towers.mjs';
import { minAreaRect } from '../src/footprint-metrics.js';

const place=([x,z],level)=>{const dem=heightAt(x,z);return {x,z,dem,ground:+(level-dem).toFixed(2)};};
// The old lots stay as low blocks, so doors, addresses and collision keep their place. Where shops face the street the block stands a
// hand outside the wall of the model and carries the street's own shop fronts and signs. A stone foot keeps its block inside.
const lot=([x,z],ring,d)=>inset(ring,d).map(([a,b])=>[+(a+x).toFixed(1),+(b+z).toFixed(1)]);
const far=(ground,ring,h,color)=>{const {cx,cz,w,d,yaw}=minAreaRect(ring.flat());return [cx,-6,cz,w-.6,ground+h+6,d-.6,-yaw,color];};

const south={
  id:'cheonggye-south',name:'청계천 남쪽 고층가',english:'Towers south of Cheonggyecheon',gu:'중구',...place(T.SOUTH,40.2),r:185,tile:'0_-1',
  pins:[
    {x:21,z:-258,h:T.TWIN,name:'프리미어플레이스',english:'Premier Place',previous:'서울특별시청 청계청사'},
    {x:142,z:-251,h:T.HYO,name:'효령빌딩',english:'Hyoryeong Building'},
    {x:193,z:-228,h:T.CITI,name:'씨티은행',english:'Citibank Korea'},
    {x:244,z:-226,h:T.KDIC,name:'예금보험공사',english:'Korea Deposit Insurance Corporation'},
    {x:320,z:-225,h:T.TOUR,name:'한국관광공사 서울센터',english:'Korea Tourism Organization Seoul Center'},
  ],
  parcels:[
    {index:107,was:52.5,h:5.2,tint:[196,176,148],at:[142.2,-253.76],key:'64fb3e7faa357e5bede70200d6f902a700e946ec2fa40b17c5adf1a01f8c1a39',pts:lot(T.SOUTH,T.HYORING,-.25)},
    {index:129,was:64.6,h:6.9,tint:[164,158,146],at:[76.55,-250.3],key:'f0b42d84ae307188d9fadad314dcbd155535cb152f4b8952cc85d20d734dabbd',pts:lot(T.SOUTH,T.TWINA,-.25)},
    {index:131,was:65.5,h:6.9,tint:[164,158,146],at:[21.4,-258.16],key:'c5207bd6f33aa9e2fc35d4977d4c98f96ff05d93abdc0629d23de4cdb84078bb',pts:lot(T.SOUTH,T.TWINB,-.25)},
    {index:133,was:70.4,h:5,tint:[204,203,197],at:[319.66,-224.94],key:'71cffe0c1f60772f16bbbb96ea7fe3f481820c4dcff92a246fbec387e11349ee',pts:lot(T.SOUTH,T.TOURRING,-.25)},
    {index:134,was:102.2,h:9,tint:[158,136,122],at:[244.01,-226.43],key:'a6fa95b880f4ab204488fcd99eca6e64bf5801384fa77f49bb3b26703075007f',pts:lot(T.SOUTH,T.KDICRING,2)},
    {index:137,was:105.7,h:7.9,tint:[92,122,146],at:[193.24,-229.91],key:'66a0d58b6ca50da4dc0f27b1034be40604eaab50cc60eab4db5caff289ab1130',pts:lot(T.SOUTH,T.CITIRING,-.25)},
  ],
};
const north={
  id:'cheonggye-north',name:'청계천 북쪽 고층가',english:'Towers north of Cheonggyecheon',gu:'종로구',...place(T.NORTH,39.5),r:150,tile:'0_-1',
  pins:[
    {x:75,z:-334,h:T.ELEVEN,name:'청계11빌딩',english:'Cheonggye 11 Building'},
    {x:76,z:-369,h:T.TRADE,name:'한국무역보험공사',english:'Korea Trade Insurance Corporation',previous:'한국무역보혐공사'},
    {x:298,z:-316,h:T.GWAN,name:'관정빌딩',english:'Gwanjeong Building'},
  ],
  parcels:[
    {index:63,was:81.8,h:6.9,tint:[196,197,198],at:[298.04,-316.15],key:'e78e9d8874eb0c79b6f71b693d3ea2ef589c08ae9781ae5c3143dd143482e30e',pts:lot(T.NORTH,T.GWANRING,-.25)},
    {index:72,was:70.4,h:5.9,tint:[200,199,194],at:[76.1,-368.65],key:'8a1a6e7bef183d723cd9f087ed97fdc22ec2cea321f3ee19d0a24cd15d4ce035',pts:lot(T.NORTH,T.TRADERING,-.25)},
    {index:75,was:71.6,h:6.3,tint:[116,100,92],at:[76,-336.86],key:'94536c2170a568dc4eec2faba1928cd24ecffd81568bff8152978944acd95ada',pts:lot(T.NORTH,T.ELEVENRING,-.25)},
  ],
};
south.h=+(south.ground+T.CITI).toFixed(2); north.h=+(north.ground+T.GWAN).toFixed(2);
for(const [site,build,shapes] of [
  [south,T.cheonggyeSouth,g=>[far(g,T.TWINA,T.TWIN,0x8b877e),far(g,T.TWINB,T.TWIN,0x8b877e),far(g,T.HYORING,T.HYO,0xa5988a),far(g,T.CITIRING,T.CITI,0x587590),far(g,T.KDICRING,T.KDIC-9,0x8b7c76),far(g,T.KDICTOP,T.KDIC-1,0x8b7c76),far(g,T.TOURRING,T.TOUR,0xb3b2ad)]],
  [north,T.cheonggyeNorth,g=>[far(g,T.ELEVENRING,T.ELEVEN,0x74675f),far(g,T.TRADERING,T.TRADE,0x9a9b9b),far(g,T.GWANRING,T.GWAN,0xa9abad)]],
]) {
  const {asset,coll}=await build(site), {buffer,tris,low}=asset, blocks=shapes(site.ground);
  console.log(site.name,{tris,low,bytes:buffer.length,gzip:gzipSync(buffer).length});
  installSlab(site,asset,coll,blocks,blocks.map(()=>2));
  pruneSigns(site.tile);
}
