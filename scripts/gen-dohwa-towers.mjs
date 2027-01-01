// Towers on Mapo-daero at Dohwa-dong in place of plain blocks: Mapo Trapalace, Mapo Hanwha Obelisk (whose south western half stood as a
// 12 m box) Samchang, Seongu, Iljin and Daenong Building, and across the road the Garden Hotel and the pink block next to it. One model, one draw.
// node scripts/gen-dohwa-towers.mjs --write | --check
import { gzipSync } from 'node:zlib';
import { heightAt } from './bake-props.mjs';
import { inset } from './lib/hanok-roof.mjs';
import { installSlab, pruneSigns } from './lib/slab-site.mjs';
import * as T from './lib/dohwa-towers.mjs';
import { minAreaRect } from '../src/footprint-metrics.js';

const [x,z]=T.CENTRE, dem=heightAt(x,z), ground=+(T.BASE-dem).toFixed(2), L=T.LEVEL, H=T.HEIGHTS;
// The old lots stay as low blocks. Those with street shops stand a hand outside the wall and carry the street's own fronts and signs.
const lot=({q},d)=>inset(q,d).map(([a,b])=>[+(a+x).toFixed(1),+(b+z).toFixed(1)]);
const far=({q},level,h,color)=>{const {cx,cz,w,d,yaw}=minAreaRect(q.flat()),g=ground+level-T.BASE;return [cx,-6,cz,w-.6,g+h+6,d-.6,-yaw,color];};
const site={
  id:'dohwa-towers',name:'마포대로 도화동 고층가',english:'Towers on Mapo-daero at Dohwa-dong',gu:'마포구',x,z,dem,ground,r:200,tile:'-6_5',
  oldLabel:[['김명자굴국밥',-2664.9,2690.6]],
  pins:[
    {x:-2716,z:2778,h:T.TRAPALACE,name:'마포트라팰리스',english:'Mapo Trapalace'},
    {x:-2850,z:2917,h:T.OBELISK,name:'마포 한화 오벨리스크',english:'Mapo Hanwha Obelisk'},
    {x:-2662,z:2691,h:T.SAMCHANG,name:'삼창빌딩',english:'Samchang Building'},
    {x:-2618,z:2857,h:T.GARDEN,name:'서울가든호텔',english:'Seoul Garden Hotel'},
  ],
  parcels:[
    {index:149,was:109.9,h:5.3,tint:[154,139,115],at:[-2716.14,2777.54],key:'4c37183297cabacac7b8de10539a1ef1b33b095d204e0e3a9bbd48b1673eb083',pts:lot(T.TRAPLOT,-.25)},
    {index:143,was:109.9,h:7,tint:[201,192,171],at:[-2849.76,2916.82],key:'6a70f66774c0bbc1575fce2ef938951266fd45fc036000e604e14b2719c64cc3',pts:lot(T.OBNE,1)},
    {index:145,was:12,h:7,tint:[201,192,171],at:[-2901.38,2961.64],key:'db243d0c4b93b7418ef5950a0f74efeff297d5d82a924b49462793d3fb1b0fbf',pts:lot(T.OBSW,.6)},
    {index:12,was:56,h:6,tint:[210,209,204],at:[-2744.53,2843.88],key:'1760d724588dfa40669eab94fa59d3dd1330dc0a2c211720617a30af8616f8ef',pts:lot(T.SEONG,1)},
    {index:11,was:60.9,h:5.4,tint:[127,119,111],at:[-2790.56,2887.63],key:'41bcdbd0549cb99264b143a84e91b94bccbb176dd1e82e7de67a46183be6d5c3',pts:lot(T.ILJ,1)},
    {index:19,was:54,h:5.1,tint:[213,212,207],at:[-2661.85,2690.83],key:'33355d1818ffa06458f7f73ec4e4e567cadc2746d2aa63037726cf0b3eb3ff10',pts:lot(T.SAM,-.25)},
    {index:17,was:60.5,h:6,tint:[204,176,140],at:[-2612.06,2869.75],key:'7fafe4c36fc90616b163323a3e07db6e01974dd47dcbb7cbcfe81140edce1fad',pts:lot(T.GARDENLOT,4)},
    {index:7,was:59.5,h:5.3,tint:[206,178,174],at:[-2679.27,2908.41],key:'30315ebbbf590e972ab2fddc2a81daef9d2f0ebd651d8eb7cc78d97112e1f9c0',pts:lot(T.ROSY,-.25)},
  ],
  neighbours:[{tile:'-6_6',parcels:[{index:307,was:59,h:5.8,tint:[120,108,92],at:[-2926.22,3008.62],key:'49c161eb9a29a806309fded2229bd8865dbfdede17222a9568674935dc045a5b',pts:lot(T.DAE,1)}]}],
};
site.h=+(ground+L.trapalace-T.BASE+T.TRAPALACE).toFixed(2);
const {asset,coll}=await T.dohwa(site), {buffer,tris,low}=asset;
const blocks=[far(T.T1,L.trapalace,T.TRAPALACE,0x8f8a78),far(T.T2,L.trapalace,T.TRAPALACE,0x8f8a78),far(T.PODIUM,L.trapalace,H.podium,0x7c7a70),far(T.WING,L.trapalace,H.wing,0x7c7a70),far(T.OBNE,L.obelisk,H.wings,0xb8ae95),far(T.OBSW,L.obelisk,H.wings,0xb8ae95),far(T.SEONG,L.seongu,T.SEONGU,0xb4b3af),far(T.ILJ,L.iljin,T.ILJIN,0x716a64),far(T.DAE,L.daenong,T.DAENONG,0x81766a),far(T.SAM,L.samchang,T.SAMCHANG,0xa6a6a3),far(T.SLAB,L.garden,T.H2.slab,0xa08467),far(T.REAR,L.garden,T.H2.rear,0xb5a68d),far(T.ROSY,L.pink,T.PINK,0xa08a86)];
console.log(site.name,{tris,low,bytes:buffer.length,gzip:gzipSync(buffer).length});
installSlab(site,asset,coll,blocks,blocks.map(()=>2));
pruneSigns(site.tile); pruneSigns('-6_6');
