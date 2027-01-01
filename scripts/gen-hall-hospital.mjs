// aT Center in Yangjae and the main building of Kyung Hee University Medical Center in Hoegi-dong.
// Both lots stood as one block of the height of their tallest part.
// node scripts/gen-hall-hospital.mjs --write | --check
import { gzipSync } from 'node:zlib';
import { heightAt } from './bake-props.mjs';
import { installSlab, pruneSigns } from './lib/slab-site.mjs';
import { DEEP, DRUM, HALL, HOUSE, PEAK as SHAFT, SOUTH, TOWER, atCenter, slab, west } from './lib/at-center.mjs';
import { BASE, PEAK, RING, TERRACE, TOP, WARDS, WING, front, kyungheeHospital } from './lib/kyunghee-hospital.mjs';

const report=(name,{buffer,tris,low})=>console.log(name,{tris,low,bytes:buffer.length,gzip:gzipSync(buffer).length});
const middle=q=>[0,1].map(i=>+(q.reduce((s,p)=>s+p[i],0)/q.length).toFixed(2));
{
  const x=5391,z=10875,dem=heightAt(x,z),ground=+(25.4-dem).toFixed(2), lot=q=>q.map(([a,b])=>[+(a+x).toFixed(1),+(b+z).toFixed(1)]);
  const site={
    id:'at-center',name:'aT센터',english:'aT Center',gu:'서초구',x,z,dem,h:+(ground+SHAFT).toFixed(2),r:104,ground,
    tile:'10_21',oldLabel:'aT센터',pins:[{x,z,h:66,name:'aT센터',english:'aT Center'}],
    parcels:[{index:77,was:51,h:9,tint:[150,156,162],at:[5391.89,10875.7],key:'95c1c8a97d732da53da2465bd56fcc773d977b3972f4c98be2574682d3c89a36',pts:lot([west(125,8),west(125,30),west(8,38),west(8,8)])}],
  };
  const {asset,coll}=await atCenter(site);
  report(site.name,asset);
  // The hall, its round end, the high house, the low glass hall, the office slab and its lift shaft.
  const far=(q,w,d,h,turn,color)=>{const [cx,cz]=middle(q);return [cx,-6,cz,w,ground+h+6,d,turn,color];}, line=-.0752, wall=.714;
  installSlab(site,asset,coll,[far([west(35),west(35,45),west(125,45),west(125)],45,90,HALL,line,0x8e959c),[-15,-6,-46,38,ground+DRUM+6,30,line,0x8e959c],
    far(HOUSE,43,35,SOUTH,line,0x92979c),far([slab(6,30),slab(44,30)],38,14,20,wall,0x60809c),
    far([slab(0),slab(0,DEEP),slab(50.7,DEEP),slab(50.7)],50.7,DEEP,TOWER+3,wall,0x5c7c9c),far([slab(33,24),slab(33,26)],7.4,7,SHAFT,wall,0x6c8ca4)],[2,2,2,2,2,0]);
}
{
  const x=6525,z=-3090,dem=heightAt(x,z),ground=+(40.6-dem).toFixed(2), lot=q=>q.map(([a,b])=>[+(a+x).toFixed(1),+(b+z).toFixed(1)]);
  const site={
    id:'kyunghee-hospital',name:'경희의료원',english:'Kyung Hee University Medical Center',gu:'동대문구',x,z,dem,h:+(ground+PEAK).toFixed(2),r:62,ground,
    tile:'13_-7',pins:[{x:6528,z:-3050,h:63,name:'경희의료원',previous:'경희대학교 의료원본관(27)',english:'Kyung Hee University Medical Center'}],
    parcels:[
      {index:46,was:65.5,h:9,tint:[176,177,174],at:[6525.95,-3090.36],key:'06ab47f1f547d9a669f8a6e30628af8f075c8fed6e6c67767d964f948e468251',pts:lot([front(8,6),front(66,6),front(66,26),front(8,26)])},
      // Two neighbours that threw no such shadow on the satellite pictures, and do not show in the photograph.
      {index:194,was:56,h:12,at:[6504.42,-3113.48],key:'d1f0375d02f976456ed28c47623dffd07df03dce4de1923f41af89736deebfec'},
      {index:13,was:93.9,h:12,at:[6603.93,-3016.97],key:'47da85114a3dd8f8009dd8283d62628f4bbc7ae991992e419741876222084af8'},
    ],
    neighbours:[{tile:'12_-7',parcels:[{index:24,was:56.8,h:26,at:[6463.5,-3079],key:'bea605c022ddcf9d7f0ea5cddcd993cf9b6ca2a75c80257651dcd1222d051f75'}]}],
  };
  const {asset,coll}=await kyungheeHospital(site);
  report(site.name,asset);
  const far=(s0,s1,d0,d1,h,color)=>{const [cx,cz]=middle([front(s0,d0),front(s1,d1)]);return [cx,-7,cz,d1-d0,ground+h+7,s1-s0,-.0638,color];};
  installSlab(site,asset,coll,[far(0,72,0,34,BASE,0xa6a7a4),[-1,-7,-9,31,ground+BASE+7,18,-.0638,0xa6a7a4],far(1,71,1.5,19.5,TERRACE,0x9a9c9a),
    far(...WARDS,1,18,WING,0x9b9e9e),far(29,51,-1,14,TOP,0xa2a4a2),far(30.5,39,4,10,PEAK,0xa2a4a2)],[2,2,0,2,2,0]);
}
for(const tile of ['10_21','13_-7'])pruneSigns(tile);
