// Towers at Hoehyeon junction in place of plain blocks: MESA, Leaders View Namsan, the new wing of the Shinsegae main store and two 32
// storey apartment towers. One model, one draw.
// node scripts/gen-hoehyeon-towers.mjs --write | --check
import { gzipSync } from 'node:zlib';
import { heightAt } from './bake-props.mjs';
import { inset } from './lib/hanok-roof.mjs';
import { installSlab, pruneSigns } from './lib/slab-site.mjs';
import * as T from './lib/hoehyeon-towers.mjs';
import { minAreaRect } from '../src/footprint-metrics.js';

const [x,z]=T.CENTRE, dem=heightAt(x,z), ground=+(T.BASE-dem).toFixed(2);
// The old lots stay as low blocks. MESA stands a hand outside the wall and carries the street's own shop fronts and signs.
const lot=({q},d)=>inset(q,d).map(([a,b])=>[+(a+x).toFixed(1),+(b+z).toFixed(1)]);
const far=({q},level,h,color)=>{const {cx,cz,w,d,yaw}=minAreaRect(q.flat()),g=ground+level-T.BASE;return [cx,-6,cz,w-.6,g+h+6,d-.6,-yaw,color];}, L=T.LEVEL, H=T.HEIGHTS;
const site={
  id:'hoehyeon-towers',name:'회현사거리 고층가',english:'Towers at Hoehyeon Junction',gu:'중구',x,z,dem,ground,r:195,tile:'0_1',
  pins:[
    {x:140,z:679,h:T.MESA,name:'메사',english:'MESA',previous:'MESA'},
    {x:236,z:813,h:T.LEADERS,name:'리더스뷰남산',english:'Leaders View Namsan'},
  ],
  parcels:[
    {index:276,was:95,h:5.2,tint:[162,155,144],at:[137.58,679.94],key:'85e25dd971680e0a670cd3845fb00577f7d16507683d3524f62ec54dd8d0a521',pts:lot(T.MESARING,-.25)},
    {index:357,was:90,h:6,tint:[110,102,96],at:[265.14,688.43],key:'72bc4d1babd6a9f68d8981a56391b88b8965e780a3edfdd93ecaf7be4af56f02',pts:lot(T.STORERING,1.5)},
    {index:277,was:106.8,h:7.2,tint:[169,165,157],at:[235.07,811.73],key:'16d1a5f9be4fe061c6a680e582720e34968cfd271f4ae07c87828567d639ce04',pts:lot(T.LEADERA,1.5)},
    {index:375,was:112,h:6.6,tint:[196,202,200],at:[329.56,918.32],key:'de6af1088e5e04fc5f923034fa3b190413130704ebf8ef0b12cd2fea808b25aa',pts:lot(T.WEST,1.5)},
    {index:379,was:110,h:6.6,tint:[196,202,200],at:[382.17,901.61],key:'ce94640d677e1115624a6fa94ebd2a0838f193cabc17d65729c29bd052957c15',pts:lot(T.EAST,1.5)},
  ],
};
site.h=+(ground+L.east-T.BASE+T.IRIS).toFixed(2);
const {asset,coll}=await T.hoehyeon(site), {buffer,tris,low}=asset;
const blocks=[far(T.STORERING,L.store,H.podium,0x6e655f),far(T.OFFICES,L.store,T.STORE,0x6a625d),far(T.MESARING,L.mesa,H.mesaRoof,0x8f887c),far(T.LEADERA,L.leaders,H.upper,0x7d8a85),far(T.LEADERB,L.leaders,H.upper,0x7d8a85),far(T.EAST,L.east,H.wing,0x98a5a3),far(T.WEST,L.west,H.wing,0x98a5a3),far(T.EARM,L.east,T.IRIS,0x98a5a3),far(T.WARM,L.west,T.IRIS,0x98a5a3)];
console.log(site.name,{tris,low,bytes:buffer.length,gzip:gzipSync(buffer).length});
installSlab(site,asset,coll,blocks,blocks.map(()=>2));
pruneSigns(site.tile);
