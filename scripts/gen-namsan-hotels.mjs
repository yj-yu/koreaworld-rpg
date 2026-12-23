// Seoul Shilla with its Yeongbingwan guest house, and Grand Hyatt Seoul.
// Both lots used to be extruded whole to the height of the tower.
import assert from 'node:assert/strict';
import { gzipSync } from 'node:zlib';
import { readFileSync } from 'node:fs';
import { heightAt } from './bake-props.mjs';
import { installSlab } from './lib/slab-site.mjs';
import { shilla, hyatt, inset, simplify } from './lib/namsan-hotels.mjs';

const plan=JSON.parse(readFileSync(new URL('./lib/shilla-plan.json',import.meta.url)));
const report=(name,{buffer,tris,low})=>console.log(name,{tris,low,bytes:buffer.length,gzip:gzipSync(buffer).length});

{
  const x=2394.6,z=1166.6,dem=heightAt(x,z), rel=v=>+(v-dem).toFixed(2);
  const guest=[2492,1118], gate=[2495,1153];
  const site={
    id:'shilla-seoul',name:'서울신라호텔',english:'The Shilla Seoul',gu:'중구',x,z,h:83.2,r:140,
    podium:rel(59.08+9), signSide:1, open:[0,1,2,3,11],
    // Mapped building part: 20 floors, 78.5 m, with a part of 83.2 m behind the name.
    tower:[[-14.9,-46.4],[-8,-46.9],[-8.2,-49.2],[.5,-49.8],[4,-6.7],[10.7,-7.2],[16.4,67.6],[9.5,68.1],[9.7,70.9],[1.8,71.5],[-1.8,24.6],[-9.5,25.2]],
    crown:[[-8.2,-49.2],[.5,-49.8],[9.5,68.2],[9.7,70.9],[1.8,71.5]],
    facades:{
      2:{bays:1,span:l=>[l/2-2.15,l/2+2.15],extra:3},
      3:{bays:10,span:l=>[1.2,l-.1],shaft:9,extra:3},
      5:{bays:16,span:l=>[3.4,l-1.8]},
      8:{bays:1,span:l=>[l/2-2.15,l/2+2.15]},
      9:{bays:10,span:l=>[1.8,l-1.4]},
      11:{bays:16,span:l=>[1.4,l-1.6]},
    },
    wing:[[14.4,-9.1],[62.9,-12.6],[64.4,10.9],[15.9,14.4]],
    floors:{guest:[rel(53.9),rel(52)],gate:[rel(56.75),rel(54)]},
    eaves:{guest:4.3,gate:4.7}, pitch:{guest:.72,gate:.74},
    tile:'4_2', oldLabel:'서울신라호텔',
    // The pond by the guest house stood on a false 15 m peak of the grid.
    levels:[[2420,1110,53.9,53.2],[2430,1110,55.6,53.1],[2430,1120,65.5,53.1],[2440,1120,65.8,53.1],[2440,1130,68.1,53.2]],
    pins:[
      {x,z,h:83,name:'서울신라호텔',english:'The Shilla Seoul'},
      {x:guest[0],z:guest[1],h:9,name:'서울신라호텔 영빈관',english:'The Shilla Seoul Yeongbingwan guest house'},
    ],
    parcels:[
      {index:13,was:88,h:9,tint:[134,91,65],at:[2397.17,1204.7],key:'2237eccf43e2dd347df49ba84ec430a5925420ef805cb9ba9745fbbb305303d0'},
      {index:15,was:77,h:3,at:[2491.99,1118.18],pts:inset(simplify(plan.guest.outline,.75),2.7),key:'ab0359dd5cd4121da7c66a14bed45126c58a8630fe73685c9c4e0bea5ee9efc9'},
      {index:16,was:12,h:3,at:[2495.65,1155.04],pts:inset(simplify(plan.gate.outline,.75),2.7),key:'d1b7790f984524307776f9ee24d23f9a9c2d4a87bf050366ba68b8306d87cc55'},
    ],
  };
  const {asset,coll}=await shilla(site,plan);
  report(site.name,asset);
  assert.ok(asset.tris<24000 && asset.low<14000);
  const brick=0x8a4c33,ry=.083;
  const roofs=[[74,.6,-52,17,4.6,30],[118,.6,-48,17,4.6,34],[98,.6,-61,33,4.6,16],[99,3.4,-14,47,4.6,17]];
  installSlab(site,asset,coll,[
    [-4.3,-5,-11.2,15.6,83.5,73.5,ry,brick],[6.4,-5,32.3,15.2,83.5,77,ry,brick],
    [.9,78.5,10.8,8.6,4.7,120,ry,brick],
    ...roofs.map(([a,y,b,w,h,d])=>[a,-5,b,w,h+y+5,d,.08,0x66706f]),
  ],[10,10,0,0,0,0,0]);
}
{
  const x=1702.8,z=3012.8,dem=heightAt(x,z), rel=v=>+(v-dem).toFixed(2);
  const site={
    id:'grand-hyatt-seoul',name:'그랜드 하얏트 서울',english:'Grand Hyatt Seoul',gu:'용산구',x,z,h:81.6,r:105,
    podium:rel(102.9+10), top:72, ground:rel(100.5), drive:rel(102),
    front:[[-42.9,28.3],[-6.6,-12.2],[47.2,-41.6]], back:[[56.6,-25.5],[7.6,.6],[-27.1,39.8]],
    sign:{from:8,to:14,depth:5,h:9.6},
    hall:[[-24,-69.9],[1.9,-34.9]], door:0,
    tile:'3_6',
    pins:[{x,z,h:72,name:'그랜드 하얏트 서울',english:'Grand Hyatt Seoul',previous:'하얏트 호텔 (부속 나,다,마,바,사)'}],
    parcels:[{index:312,was:71.6,h:10,tint:[142,132,121],at:[1695.26,3012.82],key:'9f6c75cc6124c34f825d610fd47266863fb302aff3a17034bdd79bf818fbbbbd'}],
  };
  const {asset,coll,outer,inner}=await hyatt(site);
  report(site.name,asset);
  assert.ok(asset.tris<12000);
  // Three chords keep the curve of the glass wall in the skyline.
  const n=outer.length-1, slabs=[0,1,2].map(i=>{
    const [a,b]=[outer[i*n/3],outer[(i+1)*n/3]],[c,d]=[inner[n-(i+1)*n/3],inner[n-i*n/3]];
    const w=Math.hypot(b[0]-a[0],b[1]-a[1]),X=(a[0]+b[0]+c[0]+d[0])/4,Z=(a[1]+b[1]+c[1]+d[1])/4;
    return [X,-7,Z,w+1.5,site.top+7,17,Math.atan2(a[1]-b[1],b[0]-a[0]),0x8fb0c6];
  });
  const [p,q]=[outer[site.sign.from],outer[site.sign.to]],ry=Math.atan2(p[1]-q[1],q[0]-p[0]);
  installSlab(site,asset,coll,[...slabs,
    [(p[0]+q[0])/2+Math.sin(ry)*2.6,site.top,(p[1]+q[1])/2+Math.cos(ry)*2.6,Math.hypot(q[0]-p[0],q[1]-p[1]),site.sign.h,5,ry,0x3a3c40]],[2,2,2,0]);
}
