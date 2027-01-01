// Office towers round Gongdeok junction in place of plain blocks: S-OIL, the Hyosung Building, the white building beside it and the KPX
// Tower. One model, one draw.
// node scripts/gen-gongdeok-towers.mjs --write | --check
import { gzipSync } from 'node:zlib';
import { heightAt } from './bake-props.mjs';
import { inset } from './lib/hanok-roof.mjs';
import { installSlab, pruneSigns } from './lib/slab-site.mjs';
import * as T from './lib/gongdeok-towers.mjs';
import { minAreaRect } from '../src/footprint-metrics.js';

const [x,z]=T.CENTRE, dem=heightAt(x,z), ground=+(T.BASE-dem).toFixed(2), L=T.LEVEL;
// The old lots stay as low blocks. The one with street shops stands a hand outside the wall and carries the street's own fronts and signs.
const lot=({q},d)=>inset(q,d).map(([a,b])=>[+(a+x).toFixed(1),+(b+z).toFixed(1)]);
const far=({q},level,h,color)=>{const {cx,cz,w,d,yaw}=minAreaRect(q.flat()),g=ground+level-T.BASE;return [cx,-6,cz,w-.6,g+h+6,d-.6,-yaw,color];};
const site={
  id:'gongdeok-towers',name:'공덕로터리 고층가',english:'Towers at Gongdeok junction',gu:'마포구',x,z,dem,ground,r:225,tile:'-5_4',
  oldLabel:[],
  pins:[
    {x:-2333,z:2580,h:T.OIL,name:'에쓰오일사옥빌딩',english:'S-OIL Headquarters'},
    {x:-2326,z:2323,h:T.HYO,name:'효성빌딩',english:'Hyosung Building'},
    {x:-2241,z:2187,h:T.KPX,name:'KPX빌딩',english:'KPX Tower'},
  ],
  parcels:[
    {index:197,was:67.6,h:5.5,tint:[60,68,76],at:[-2326.33,2322.85],key:'de0c2b2fced89fd4960607b9b27a5eb7268d69ea0d6671fe9dc95f66edd8cf88',pts:lot(T.HYORING,1)},
    {index:195,was:63.3,h:5.3,tint:[222,222,218],at:[-2280.12,2251.25],key:'9d73e781fcf62c28131bd9ad014218a33616e1b066a19b2042a9f4ec48067a52',pts:lot(T.WHITERING,-.25)},
    {index:218,was:72,h:5.5,tint:[74,92,100],at:[-2240.87,2181.53],key:'7430c1df1ec75cd001fde2eade38a2b8f3ace9eeb647837bb25fff16d4fca1dc',pts:lot(T.KPXRING,1)},
  ],
  neighbours:[{tile:'-5_5',parcels:[{index:1,was:109.1,h:7,tint:[52,64,78],at:[-2332.93,2579.93],key:'1ad86303c2beef7427aa62515d115671a620ae2dac7b8a2d0568b7ac89f5482e',pts:lot(T.OILRING,1)}]}],
};
site.h=+(ground+L.oil-T.BASE+T.OIL).toFixed(2);
const {asset,coll}=await T.gongdeok(site), {buffer,tris,low}=asset;
const blocks=[far(T.OILRING,L.oil,T.OIL,0x3a4654),far(T.HYORING,L.hyo,T.HEIGHTS.hyo,0x353e47),far(T.HYOBOX,L.hyo,T.HYO,0x30373d),far(T.WHITERING,L.white,T.WHITE,0xb4b5b2),far(T.KPXRING,L.kpx,T.KPX,0x4a626b)];
console.log(site.name,{tris,low,bytes:buffer.length,gzip:gzipSync(buffer).length});
installSlab(site,asset,coll,blocks,blocks.map(()=>2));
pruneSigns(site.tile); pruneSigns('-5_5');
