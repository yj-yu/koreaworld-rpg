// Office towers of Seoul that stood as low-poly boxes. LS Yongsan Tower was one block of 122 m over its whole lot, without its steps.
// Hana Bank head office wore the mirror image of the hotel opposite as a band of upright fins.
// node scripts/gen-office-towers.mjs --write | --check
import { readFileSync } from 'node:fs';
import { channels, hlodByte } from './lib/hlod-colour.mjs';
import { gzipSync } from 'node:zlib';
import { heightAt } from './bake-props.mjs';
import { hideParcels, installSlab, pruneSigns, setUse } from './lib/slab-site.mjs';
import { ROOF, skSeorin } from './lib/sk-seorin.mjs';
import { TOWERS, castleGold } from './lib/castle-gold.mjs';
import { FRONT, REAR, PEAK, TOPS as FLATS, weverpolis } from './lib/gwanak-weverpolis.mjs';
import { LOW, TOP, sigmaTower } from './lib/sigma-tower.mjs';
import { TOP as HANA, hanaTower } from './lib/hana-tower.mjs';
import { PARTS, levelOf, lsYongsan } from './lib/ls-yongsan.mjs';

const report=(name,{buffer,tris,low})=>console.log(name,{tris,low,bytes:buffer.length,gzip:gzipSync(buffer).length});
{
  const x=-900.71,z=4267.32,dem=heightAt(x,z), lot=q=>q.map(([a,b])=>[+(a+x).toFixed(1),+(b+z).toFixed(1)]);
  const site={
    id:'ls-yongsan-tower',name:'LS용산타워',english:'LS Yongsan Tower',gu:'용산구',x,z,dem,h:121.7,r:62,low:15,
    canopies:[{from:[-27.8,-1.2],to:[-29.1,-10.3],y:3.7,deep:4.5},{from:[-30.4,15],to:[-26.9,10.2],y:3.7,deep:4}],
    yard:[[-38,-19],[-30.6,-21.7],[-29.1,-10.3],[-27.8,-1.2],[-26.4,9.5],[-39.7,28.2],[-47,33],[-68,21]],
    beds:[[[-44,-8],[-41,-6],[-46,1],[-49,-1]],[[-52,3],[-49,5],[-55,13],[-58,11]]], pines:[],
    tile:'-2_8',pins:[{x,z,h:122,name:'LS용산타워',english:'LS Yongsan Tower'}],
    parcels:[{index:94,was:121.7,h:10,tint:[190,194,198],at:[-900.72,4267.31],key:'a096685b4ee3331a3ce7c5bfeb41ca4c1317fbf7b8d5457b64b8e6a3920b9303',pts:lot([[-12,-6],[16,-9],[34,0],[36,14],[0,20],[-18,8]])}],
  };
  const {asset,coll}=await lsYongsan(site);
  report(site.name,asset);
  // Far blocks: a rectangle round each step, given as middle, width, depth and turn. The last one is the bowl on the roof.
  const far=(cx,cz,w,d,turn,n,color=0xb4bac2)=>[cx,-6,cz,w,levelOf(n-1)+5.6+6,d,turn,color];
  installSlab(site,asset,coll,[far(9,3,64,30,-.14,25),far(-25,20,24,17,.93,20),far(42,-12,11,11,.95,20),[3,110,1,27,site.h-110,20,0,0xb9bec4]],[2,2,2,0]);
}
{
  // Metres along the south wall from its right end as seen, and metres back from it.
  const x=203.02,z=-366.3,dem=heightAt(x,z),at=(a,d)=>[+(25.7-a).toFixed(2),+(16.75-d).toFixed(2)], lot=q=>q.map(([a,d])=>at(a,d)).map(([a,b])=>[+(a+x).toFixed(1),+(b+z).toFixed(1)]);
  const site={
    id:'sk-seorin',name:'SK 서린빌딩',english:'SK Seorin Building',gu:'종로구',x,z,dem,h:160.2,r:48,at,wide:51.4,back:33.4,
    yards:[[[-3,-9],[54.4,-9],[54.4,2],[-3,2]],[[-3,2],[1,2],[1,35],[-3,35]],[[51,2],[54.4,2],[54.4,35],[51,35]],[[-3,32],[54.4,32],[54.4,37.4],[-3,37.4]]],
    beds:[[2,17,-8,-6],[34,49,-8,-6]],pines:[],
    tile:'0_-1',pins:[{x,z,h:160,name:'SK 서린빌딩',english:'SK Seorin Building'}],
    parcels:[{index:64,was:160.2,h:8,tint:[92,94,94],at:[203.02,-366.3],key:'be04fad4da66d445fb0e928dbafc3cd9682ad331b5dd8c91e8c40edbbbbfd74c',pts:lot([[10,9],[41,9],[41,24],[10,24]])}],
  };
  const {asset,coll}=await skSeorin(site);
  report(site.name,asset);
  installSlab(site,asset,coll,[[0,-6,0,51.4,ROOF+7,33.4,0,0x64686a],[0,ROOF-6,0,43,site.h-ROOF+6,22,0,0x55524d]],[2,2]);
}
{
  const x=10818.11,z=5786.85,dem=heightAt(x,z),lot=q=>q.map(([a,b])=>[+(a+x).toFixed(1),+(b+z).toFixed(1)]);
  const site={
    id:'lotte-castle-gold',name:'롯데캐슬골드',english:'Lotte Castle Gold',gu:'송파구',x,z,dem,h:148.4,r:92,
    yard:[[-66,8],[-56,30],[-38,46],[-14,58],[14,61],[44,55],[60,48],[60,24],[44,30],[31,34],[19,34],[5,30],[-6,25],[-17,19],[-28,17.5],[-44,6]],
    tile:'21_11',pins:[{x,z,h:148,name:'롯데캐슬골드',english:'Lotte Castle Gold'}],
    parcels:[{index:15,was:148.4,h:7,tint:[176,150,96],at:[10818.12,5786.85],key:'a6809dfb53811fdf19fda8d8c21a88fe3c09ec714414565b01e8138e44e5cb19',pts:lot([[-18,-36],[20,-22],[20,14],[-8,16],[-36,0]])}],
  };
  const {asset,coll}=await castleGold(site);
  report(site.name,asset);
  // Two squares across each other and the core for either tower, then the shops.
  const far=([cx,cz])=>[[cx,-6,cz,43.8,122,43.8,.384,0x8a6c38],[cx,-6,cz,43.8,142,43.8,1.169,0x8f713c],[cx,130,cz,22,site.h-130,22,.384,0x6e5a36]];
  installSlab(site,asset,coll,[...TOWERS.flatMap(far),[-4,-6,-4,68,39.5,46,-.34,0x8e8a7c]],[2,2,0,2,2,0,0]);
}
{
  const x=10991.67,z=5753.83,dem=heightAt(x,z),at=(a,d)=>[+(29.9-.922*a-.389*d).toFixed(2),+(8.1+.389*a-.922*d).toFixed(2)];
  const site={
    id:'jamsil-sigma-tower',name:'잠실시그마타워',english:'Jamsil Sigma Tower',gu:'송파구',x,z,dem,h:116.2,r:42,at,
    tile:'21_11',pins:[{x,z,h:116,name:'잠실시그마타워',english:'Jamsil Sigma Tower'}],
    parcels:[{index:19,was:116.2,h:8,tint:[134,130,123],at:[10991.67,5753.83],key:'bf1b2838b5a9fff8ae5f28027708d38336c73c798e71bf9a6516713e09f8effa',pts:[[8,4],[48,4],[48,11],[8,11]].map(([a,d])=>at(a,d)).map(([a,b])=>[+(a+x).toFixed(1),+(b+z).toFixed(1)])}],
  };
  const {asset,coll}=await sigmaTower(site);
  report(site.name,asset);
  // The slab along the street, the bays behind it at both ends, the lower house.
  const far=(a,d,w,D,h,turn,color)=>{const [cx,cz]=at(a,d);return [cx,-6,cz,w,h+6,D,.399+turn,color];};
  installSlab(site,asset,coll,[far(26,8.3,52,12.6,site.h,0,0x7f8483),far(47,21,19,16,TOP,.76,0xa08a80),far(4,20,16,13,TOP,0,0xa08a80),far(28,5,57,14,LOW,0,0x85817a)],[2,2,2,0]);
}
{
  const x=345,z=9,dem=heightAt(x,z), lot=q=>q.map(([a,b])=>[a+x,b+z]);
  const site={
    id:'hana-bank-hq',name:'하나은행 본점',english:'Hana Bank HQ',gu:'중구',x,z,dem,h:108.1,r:36,
    tile:'0_0',oldLabel:'하나은행',pins:[{x,z,h:110,name:'하나은행 본점',previous:'하나은행',english:'Hana Bank HQ'}],
    parcels:[{index:189,was:110,h:6,tint:[112,136,156],at:[348.1,9.485],key:'0e076612cdbdb29626d849b1d0779d183415ade45ca575544fbbcec8280a55b4',pts:lot([[-18,-18],[12,-18],[12,11],[-18,11]])}],
  };
  const {asset,coll}=await hanaTower(site);
  report(site.name,asset);
  // The house, the deeper part beside the crossing, and the raised frame over the corner.
  installSlab(site,asset,coll,[[-3.4,-6,-3.3,40.6,HANA+6,40,0,0x7088a0],[10,HANA-6,5,17,16,24,0,0x8498a8]],[2,2]);
  // A two storey shop house on the open corner. The photographs show paving and planting there.
  hideParcels(site.tile,[{index:191,key:'e9608f0bd4b44a90a879b16d832a22bd3860cbe25a03306e4cff91cba583c010'}],false);
}
{
  // Metres above sea of the pavement along Gwanak-ro. The lots keep one storey of street shops.
  const x=-2187,z=9297,dem=heightAt(x,z),ground=+(40.3-dem).toFixed(2);
  setUse('-5_18',[367],3);
  // The two podiums are also in the station survey. Reinstalling the
  // towers must not undo recolor-hlod --area snu-station.
  const {buildings}=JSON.parse(readFileSync(new URL('../data/snu-station/north.json',import.meta.url),'utf8'));
  const tint=index=>channels(buildings.find(b=>b.id==='-5_18/'+index).wall).map(v=>hlodByte(v));
  const site={
    id:'gwanak-weverpolis',name:'관악위버폴리스',english:'Gwanak Weverpolis',gu:'관악구',x,z,dem,h:+(ground+PEAK+5.6).toFixed(2),r:52,ground,
    cores:[[-2202.5,9318],[-2171,9275]],
    tile:'-5_18',pins:[{x:-2192,z:9308,h:73,name:'관악위버폴리스',english:'Gwanak Weverpolis'}],
    parcels:[
      {index:367,was:72.8,h:6.2,tint:tint(367),at:[-2192.41,9308.39],key:'369ee0f06e41c862d0d38e5f61592584b88a8341b6d32aecce1c46ad6df2362b',pts:FRONT},
      {index:368,was:57.8,h:6.2,tint:tint(368),at:[-2175.8,9283.35],key:'59ac3e0a254105b02b7d34506d4d47f539774cea1f57b51cbe665dbb0c052abb',pts:REAR},
    ],
  };
  const {asset,coll}=await weverpolis(site);
  report(site.name,asset);
  // Main slab and the two wings beside the court of either house, then the lift houses.
  const turn=-.583, far=(cx,cz,w,d,h,color)=>[cx-x,-6,cz-z,w,ground+h+6,d,turn,color];
  installSlab(site,asset,coll,[
    far(-2204.6,9318,30.7,18.4,FLATS[0],0xa8a294),far(-2205.2,9305.4,11,14,FLATS[0],0x989690),far(-2188.5,9311.5,11.6,14,FLATS[0],0x989690),
    far(-2168.4,9273.6,25,20.5,FLATS[1],0x9c9a94),far(-2183.4,9283,9.2,14,FLATS[1],0x989690),far(-2168,9291.6,8.2,13,FLATS[1],0x989690),
    far(-2205.6,9318.6,23,14,PEAK,0xa8a294),far(...site.cores[0],10,7,PEAK+5,0x8a8a88),far(...site.cores[1],10,7,FLATS[1]+5,0x8a8a88),
  ],[2,2,2,2,2,2,2,0,0]);
}
for(const tile of ['-2_8','-5_18','0_-1','0_0','21_11'])pruneSigns(tile);
